import { Fragment, useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  Copy,
  FileText,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import type {
  AboutSettings,
  AppRoute,
  ContactSettings,
  HomeSettings,
  Post,
  PostCategory,
  SeoPersonSettings,
} from '../types/content';
import { formatPostDate } from '../services/postsService';
import { getSupabaseConfigStatus } from '../lib/supabase';
import { isSafeHttpUrl, sanitizeHref, sanitizeImageUrl } from '../utils/url';
import { EditorialMedia } from './EditorialMedia';

interface HomeViewProps {
  homeSettings: HomeSettings;
  aboutSettings: AboutSettings;
  contactSettings: ContactSettings;
  seoPerson: SeoPersonSettings;
  posts: Post[];
  isLoading: boolean;
  isConfigured: boolean;
  loadError: string | null;
  isAdminLoggedIn: boolean;
  onRetry: () => void;
  onNavigate: (route: AppRoute) => void;
}

const FILTER_TABS: Array<PostCategory | 'All'> = [
  'All',
  'Research',
  'AI & Systems',
  'Projects',
  'Articles',
];

function parseInternalRoute(rawUrl: string): AppRoute | null {
  const trimmed = rawUrl.trim();
  let path = '';
  if (trimmed.startsWith('#/')) {
    path = trimmed.slice(2);
  } else if (trimmed.startsWith('/')) {
    path = trimmed.slice(1);
  } else {
    return null;
  }

  const normalized = path.replace(/^\/+|\/+$/g, '').toLowerCase();
  if (!normalized || normalized === 'home') return { view: 'home' };
  if (normalized === 'cv') return { view: 'cv' };
  if (normalized === 'about') return { view: 'about' };
  if (normalized === 'contact') return { view: 'contact' };
  if (normalized === 'admin') return { view: 'admin' };
  if (normalized === 'research') return { view: 'category', category: 'Research' };
  if (normalized === 'ai-systems') return { view: 'category', category: 'AI & Systems' };
  if (normalized === 'projects') return { view: 'category', category: 'Projects' };
  if (normalized === 'articles' || normalized === 'notes') {
    return { view: 'category', category: 'Articles' };
  }
  if (normalized.startsWith('category/')) {
    const rawCat = decodeURIComponent(path.slice('category/'.length));
    const cat = (rawCat === 'Notes' ? 'Articles' : rawCat) as PostCategory;
    if (['Research', 'AI & Systems', 'Projects', 'Articles'].includes(cat)) {
      return { view: 'category', category: cat };
    }
  }
  return null;
}

/**
 * Turns known bare domains (such as mukisoft.tech or ssrn.com/abstract=...)
 * inside CMS-editable profile copy into clean clickable external links.
 */
function renderLinkedCredentialText(text: string) {
  const tokenRegex =
    /(https?:\/\/[^\s]+|(?:www\.)?mukisoft\.tech(?:\/[^\s]*)?|ssrn\.com\/abstract=\d+)/gi;
  const parts = text.split(tokenRegex);
  if (parts.length === 1) return text;

  return parts.map((part, idx) => {
    if (idx % 2 === 1) {
      const normalizedHref = /^https?:\/\//i.test(part)
        ? part
        : `https://${part}`;
      const safeUrl = sanitizeHref(normalizedHref);
      if (safeUrl) {
        return (
          <a
            key={`${part}-${idx}`}
            href={safeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-0.5 font-mono text-[11px] text-[#0D9488] dark:text-[#2DD4BF] hover:underline underline-offset-2 break-all"
          >
            <span>{part.replace(/^https?:\/\//i, '')}</span>
            <ArrowUpRight className="h-3 w-3 shrink-0" />
          </a>
        );
      }
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
}

export function HomeView({
  homeSettings,
  aboutSettings,
  contactSettings,
  seoPerson,
  posts,
  isLoading,
  isConfigured,
  loadError,
  isAdminLoggedIn,
  onRetry,
  onNavigate,
}: HomeViewProps) {
  const [activeCategory, setActiveCategory] = useState<PostCategory | 'All'>('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [activeInterest, setActiveInterest] = useState<string | null>(null);
  const [copiedBibId, setCopiedBibId] = useState<string | null>(null);

  const configStatus = getSupabaseConfigStatus();

  const filteredPosts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return posts.filter((post) => {
      if (activeCategory !== 'All' && post.category !== activeCategory) {
        return false;
      }
      if (activeInterest) {
        const lowerInterest = activeInterest.toLowerCase();
        const matchesInterest =
          post.title.toLowerCase().includes(lowerInterest) ||
          (post.subtitle ?? '').toLowerCase().includes(lowerInterest) ||
          (post.excerpt ?? '').toLowerCase().includes(lowerInterest) ||
          post.category.toLowerCase().includes(lowerInterest) ||
          post.content.toLowerCase().includes(lowerInterest);
        if (!matchesInterest) return false;
      }
      if (!q) return true;
      return (
        post.title.toLowerCase().includes(q) ||
        (post.subtitle ?? '').toLowerCase().includes(q) ||
        (post.excerpt ?? '').toLowerCase().includes(q) ||
        post.category.toLowerCase().includes(q) ||
        post.content.toLowerCase().includes(q)
      );
    });
  }, [posts, activeCategory, searchTerm, activeInterest]);

  const handleCopyBibTeX = async (e: React.MouseEvent, post: Post) => {
    e.stopPropagation();
    if (!post.bibtex) return;
    try {
      await navigator.clipboard.writeText(post.bibtex);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = post.bibtex;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedBibId(post.id);
    setTimeout(() => setCopiedBibId(null), 2200);
  };

  const handleInterestSelect = (interest: string) => {
    if (activeInterest === interest) {
      setActiveInterest(null);
      return;
    }
    setActiveCategory('All');
    setActiveInterest(interest);
    const feedEl = document.getElementById('latest-feed');
    if (feedEl) {
      feedEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Prioritize explicitly featured posts first, then newest live Supabase posts
  const prioritizedPosts = useMemo(
    () => [...posts].sort((a, b) => Number(b.featured) - Number(a.featured)),
    [posts]
  );

  const centerPost = prioritizedPosts[0] ?? null;
  const leftPost = prioritizedPosts[1] ?? null;
  const rightPost = prioritizedPosts[2] ?? null;

  const safeSsrnUrl = sanitizeHref(homeSettings.ssrnUrl);
  const safeAvatar = sanitizeImageUrl(aboutSettings.avatarUrl);
  const safeSameAs = seoPerson.sameAs.filter((item) => isSafeHttpUrl(item.url));

  return (
    <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
      {/* 1. Authoritative Academic Hero Banner (Live CMS Bound) */}
      <section className="border-b border-[#E5E7EB] dark:border-[#262D38] py-10 sm:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Left: Primary Identity, Bio, Quick-Action Pill CTAs & Research Interests */}
          <div className="min-w-0 lg:col-span-7 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-[#0D9488] dark:text-[#2DD4BF]">
                <span>{homeSettings.heroEyebrow}</span>
                {homeSettings.phdBadge && (
                  <>
                    <span aria-hidden="true" className="text-[#9CA3AF]">
                      ·
                    </span>
                    <span className="text-[#4B5563] dark:text-[#9CA3AF]">
                      {homeSettings.phdBadge}
                    </span>
                  </>
                )}
              </div>

              <h1 className="mt-3 font-serif text-3xl sm:text-4xl lg:text-[2.95rem] font-semibold leading-[1.12] tracking-tight text-[#111827] dark:text-[#F9FAFB]">
                {homeSettings.heroTitle}{' '}
                {homeSettings.heroAlternateName && (
                  <span className="block sm:inline font-normal text-xl sm:text-2xl text-[#6B7280] dark:text-[#9CA3AF] sm:ml-2">
                    ({homeSettings.heroAlternateName})
                  </span>
                )}
              </h1>

              <p className="mt-4 max-w-2xl text-[15px] sm:text-[17px] leading-relaxed text-[#374151] dark:text-[#D1D5DB]">
                {homeSettings.heroBio}
              </p>

              {/* Quick-Action Pill Buttons */}
              {homeSettings.quickActions.length > 0 && (
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  {homeSettings.quickActions.map((cta, idx) => {
                    const internal = parseInternalRoute(cta.url);
                    const safeUrl = sanitizeHref(cta.url);
                    const variantClass =
                      cta.variant === 'primary'
                        ? 'bg-[#111827] dark:bg-[#0D9488] text-white hover:bg-[#0D9488] dark:hover:bg-[#14B8A6]'
                        : cta.variant === 'secondary'
                        ? 'border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] text-[#111827] dark:text-[#F3F4F6] hover:border-[#0D9488] dark:hover:border-[#2DD4BF] hover:text-[#0D9488] dark:hover:text-[#2DD4BF]'
                        : 'border border-[#E5E7EB] dark:border-[#262D38] bg-transparent text-[#374151] dark:text-[#D1D5DB] hover:border-[#111827] dark:hover:border-[#F3F4F6] hover:text-[#111827] dark:hover:text-[#F9FAFB]';

                    if (internal) {
                      return (
                        <button
                          key={`${cta.label}-${idx}`}
                          type="button"
                          onClick={() => onNavigate(internal)}
                          className={`inline-flex min-h-[42px] items-center gap-2 rounded-full px-5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488] ${variantClass}`}
                        >
                          {cta.variant === 'primary' && (
                            <FileText className="h-3.5 w-3.5" />
                          )}
                          <span>{cta.label}</span>
                          {cta.variant === 'outline' && (
                            <ArrowRight className="h-3.5 w-3.5" />
                          )}
                        </button>
                      );
                    }

                    if (!safeUrl) return null;

                    return (
                      <a
                        key={`${cta.label}-${idx}`}
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-full px-5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488] ${variantClass}`}
                      >
                        <span>{cta.label}</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Interactive Current Research Interests */}
            {homeSettings.researchInterests.length > 0 && (
              <div className="mt-7 border-t border-[#E5E7EB] dark:border-[#262D38] pt-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="mr-1 text-xs font-semibold text-[#4B5563] dark:text-[#9CA3AF]">
                    Research Focus:
                  </span>
                  {homeSettings.researchInterests.map((interest) => {
                    const selected = activeInterest === interest;
                    return (
                      <button
                        key={interest}
                        type="button"
                        onClick={() => handleInterestSelect(interest)}
                        className={`min-h-[34px] rounded-md border px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488] ${
                          selected
                            ? 'border-[#0D9488] bg-[#0D9488] text-white dark:border-[#2DD4BF] dark:bg-[#0D9488]'
                            : 'border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] text-[#1F2937] dark:text-[#E5E7EB] hover:border-[#0D9488] dark:hover:border-[#2DD4BF]'
                        }`}
                      >
                        {interest}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Right: Verified Academic Profile Summary Card */}
          <aside className="min-w-0 lg:col-span-5">
            <div className="h-full rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] p-5 sm:p-7 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-3 border-b border-[#E5E7EB] dark:border-[#262D38] pb-4">
                  <div className="flex min-w-0 items-center gap-3.5">
                    {safeAvatar ? (
                      <img
                        src={safeAvatar}
                        alt={homeSettings.heroTitle}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        decoding="async"
                        className="h-12 w-12 shrink-0 rounded-sm object-cover border border-[#E5E7EB] dark:border-[#262D38]"
                      />
                    ) : (
                      <div
                        aria-hidden="true"
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-sm bg-[#111827] dark:bg-[#1E293B] font-serif text-lg font-semibold tracking-tight text-[#FAF9F6]"
                      >
                        {aboutSettings.monogram || 'MN'}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="font-serif text-base font-semibold text-[#111827] dark:text-[#F9FAFB] break-words">
                        {homeSettings.heroTitle}
                      </p>
                      <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF] break-words">
                        {homeSettings.profileShortAffiliation}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate({ view: 'about' })}
                    className="text-xs font-medium text-[#0D9488] dark:text-[#2DD4BF] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
                  >
                    Full Bio
                  </button>
                </div>

                {/* Verified Academic & Engineering Credentials */}
                <dl className="mt-4 divide-y divide-[#E5E7EB] dark:divide-[#262D38] text-xs">
                  <div className="py-3 first:pt-0">
                    <dt className="font-medium text-[#6B7280] dark:text-[#9CA3AF]">
                      Academic Status
                    </dt>
                    <dd className="mt-1 font-medium text-[#111827] dark:text-[#F3F4F6] leading-relaxed break-words">
                      {homeSettings.academicStatus}
                    </dd>
                  </div>

                  <div className="py-3">
                    <dt className="font-medium text-[#D97706] dark:text-[#F59E0B]">
                      {homeSettings.nasaMilestoneTitle}
                    </dt>
                    <dd className="mt-1 text-[#374151] dark:text-[#D1D5DB] leading-relaxed break-words">
                      {homeSettings.nasaMilestoneDetail}
                    </dd>
                  </div>

                  <div className="py-3">
                    <dt className="font-medium text-[#0D9488] dark:text-[#2DD4BF]">
                      <a
                        href="https://mukisoft.tech"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 hover:underline underline-offset-2"
                      >
                        <span>{homeSettings.founderBadgeTitle}</span>
                        <ArrowUpRight className="h-3 w-3 shrink-0" />
                      </a>
                    </dt>
                    <dd className="mt-1 text-[#374151] dark:text-[#D1D5DB] leading-relaxed break-words">
                      {renderLinkedCredentialText(homeSettings.founderBadgeDetail)}
                    </dd>
                  </div>

                  {safeSsrnUrl && (
                    <div className="py-3 last:pb-0">
                      <dt className="font-medium text-[#6B7280] dark:text-[#9CA3AF]">
                        SSRN Preprint
                      </dt>
                      <dd className="mt-1 leading-relaxed">
                        <a
                          href={safeSsrnUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex max-w-full items-center gap-1 font-mono text-[11px] text-[#0D9488] dark:text-[#2DD4BF] hover:underline underline-offset-2 break-all"
                        >
                          <span className="break-all">
                            {homeSettings.ssrnLabel || safeSsrnUrl.replace(/^https?:\/\//, '')}
                          </span>
                          <ArrowUpRight className="h-3 w-3 shrink-0" />
                        </a>
                      </dd>
                    </div>
                  )}
                </dl>
              </div>

              {/* Quiet External Profile Strip */}
              <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-[#E5E7EB] dark:border-[#262D38] pt-4 text-xs font-medium text-[#4B5563] dark:text-[#9CA3AF]">
                {safeSameAs.slice(0, 3).map((link, idx) => (
                  <span
                    key={`${link.label}-${link.url}`}
                    className="inline-flex items-center gap-4"
                  >
                    {idx > 0 && <span aria-hidden="true">·</span>}
                    <a
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 hover:text-[#0D9488] dark:hover:text-[#2DD4BF] whitespace-nowrap"
                    >
                      {link.label} <ArrowUpRight className="h-3 w-3" />
                    </a>
                  </span>
                ))}
                {contactSettings.academicEmail && (
                  <>
                    {safeSameAs.length > 0 && <span aria-hidden="true">·</span>}
                    <a
                      href={`mailto:${contactSettings.academicEmail}`}
                      className="inline-flex items-center gap-1 hover:text-[#0D9488] dark:hover:text-[#2DD4BF] whitespace-nowrap"
                    >
                      Email
                    </a>
                  </>
                )}
              </div>
            </div>
          </aside>
        </div>
      </section>

      {/* 1.5 Verified Milestones Highlight Strip (Balanced 2x2 on Mobile/Tablet, 4-col on Desktop) */}
      {homeSettings.metrics.length > 0 && (
        <section
          aria-label="Selected Publications and Milestones"
          className="border-b border-[#E5E7EB] dark:border-[#262D38] py-7"
        >
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-0 lg:divide-x lg:divide-[#E5E7EB] dark:lg:divide-[#262D38]">
            {homeSettings.metrics.map((card, idx) => {
              const internal = parseInternalRoute(card.url);
              const safeUrl = sanitizeHref(card.url);
              const padClass =
                idx === 0
                  ? 'lg:pr-6 lg:pl-0'
                  : idx === homeSettings.metrics.length - 1
                  ? 'lg:pl-6 lg:pr-0'
                  : 'lg:px-6';
              const cardSurfaceClass =
                'min-w-0 rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] p-3.5 sm:p-4 lg:rounded-none lg:border-0 lg:bg-transparent lg:py-1';
              const accentClass =
                card.accent === 'amber'
                  ? 'text-[#D97706] dark:text-[#F59E0B]'
                  : card.accent === 'ink'
                  ? 'text-[#111827] dark:text-[#F9FAFB]'
                  : 'text-[#0D9488] dark:text-[#2DD4BF]';

              if (internal) {
                return (
                  <button
                    key={`${card.metric}-${idx}`}
                    type="button"
                    onClick={() => onNavigate(internal)}
                    className={`group text-left ${cardSurfaceClass} ${padClass} hover:border-[#0D9488]/60 dark:hover:border-[#2DD4BF]/50 transition-colors`}
                  >
                    <p
                      className={`font-serif text-[15px] sm:text-lg lg:text-[1.15rem] font-semibold leading-snug tabular-nums ${accentClass} group-hover:underline underline-offset-4 break-words`}
                    >
                      {card.metric}
                    </p>
                    <p className="mt-1 text-[11px] sm:text-xs leading-relaxed text-[#4B5563] dark:text-[#9CA3AF] break-words">
                      {card.detail}
                    </p>
                  </button>
                );
              }

              if (safeUrl) {
                return (
                  <a
                    key={`${card.metric}-${idx}`}
                    href={safeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`group text-left ${cardSurfaceClass} ${padClass} hover:border-[#0D9488]/60 dark:hover:border-[#2DD4BF]/50 transition-colors`}
                  >
                    <p
                      className={`font-serif text-[15px] sm:text-lg lg:text-[1.15rem] font-semibold leading-snug tabular-nums ${accentClass} group-hover:underline underline-offset-4 break-words`}
                    >
                      {card.metric}
                    </p>
                    <p className="mt-1 text-[11px] sm:text-xs leading-relaxed text-[#4B5563] dark:text-[#9CA3AF] break-words">
                      {card.detail}
                    </p>
                  </a>
                );
              }

              return (
                <div
                  key={`${card.metric}-${idx}`}
                  className={`text-left ${cardSurfaceClass} ${padClass}`}
                >
                  <p
                    className={`font-serif text-[15px] sm:text-lg lg:text-[1.15rem] font-semibold leading-snug tabular-nums ${accentClass} break-words`}
                  >
                    {card.metric}
                  </p>
                  <p className="mt-1 text-[11px] sm:text-xs leading-relaxed text-[#4B5563] dark:text-[#9CA3AF] break-words">
                    {card.detail}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 2. Featured Editorial Grid (Renders dynamically only when real Supabase posts exist) */}
      {!isLoading && !loadError && centerPost && (
        <section
          aria-label="Featured Publications and Projects"
          className="border-b border-[#E5E7EB] dark:border-[#262D38] py-10 sm:py-12"
        >
          {leftPost && rightPost ? (
            /* Full 3-Column Broadsheet Grid (25% / 50% / 25%) when 3+ posts exist */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-y-10 lg:gap-y-0 lg:divide-x lg:divide-[#E5E7EB] dark:lg:divide-[#262D38]">
              {/* Left Highlighted Story */}
              <article className="order-2 lg:order-1 lg:col-span-3 lg:pr-7 flex flex-col">
                <div
                  onClick={() => onNavigate({ view: 'post', slug: leftPost.slug })}
                  className="group cursor-pointer flex-1 flex flex-col"
                >
                  <EditorialMedia
                    src={sanitizeImageUrl(leftPost.cover_image_url)}
                    alt={leftPost.title}
                    category={leftPost.category}
                    aspectClass="aspect-[4/3]"
                    className="rounded-sm"
                  />
                  <div className="mt-4 flex items-center gap-2 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                    <span className="font-medium text-[#D97706] dark:text-[#F59E0B]">
                      {leftPost.category}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{formatPostDate(leftPost.created_at)}</span>
                  </div>
                  <h2 className="mt-2 font-serif text-xl font-semibold leading-snug text-[#111827] dark:text-[#F9FAFB] group-hover:text-[#0D9488] dark:group-hover:text-[#2DD4BF] transition-colors">
                    {leftPost.title}
                  </h2>
                  {leftPost.excerpt && (
                    <p className="mt-2.5 text-sm leading-relaxed text-[#4B5563] dark:text-[#9CA3AF] line-clamp-4">
                      {leftPost.excerpt}
                    </p>
                  )}
                  <div className="mt-auto pt-4 flex items-center justify-between text-xs font-medium">
                    <span className="text-[#6B7280] dark:text-[#9CA3AF] tabular-nums">
                      {leftPost.reading_time} min read
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#0D9488] dark:text-[#2DD4BF] group-hover:translate-x-0.5 transition-transform">
                      Read Entry <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </div>
              </article>

              {/* Center Featured Cover Story */}
              <article className="order-1 lg:order-2 lg:col-span-6 lg:px-8 flex flex-col">
                <div
                  onClick={() => onNavigate({ view: 'post', slug: centerPost.slug })}
                  className="group cursor-pointer flex-1 flex flex-col"
                >
                  <EditorialMedia
                    src={sanitizeImageUrl(centerPost.cover_image_url)}
                    alt={centerPost.title}
                    category={centerPost.category}
                    aspectClass="aspect-[16/9]"
                    className="rounded-sm"
                    priority
                  />
                  <div className="mt-5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                    <span className="font-semibold text-[#0D9488] dark:text-[#2DD4BF]">
                      {centerPost.featured ? 'Featured · ' : ''}
                      {centerPost.category}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{formatPostDate(centerPost.created_at)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{centerPost.reading_time} min read</span>
                  </div>
                  <h2 className="mt-2.5 font-serif text-2xl sm:text-[1.95rem] font-semibold leading-[1.2] tracking-tight text-[#111827] dark:text-[#F9FAFB] group-hover:text-[#0D9488] dark:group-hover:text-[#2DD4BF] transition-colors">
                    {centerPost.title}
                  </h2>
                  {(centerPost.excerpt || centerPost.subtitle) && (
                    <p className="mt-3 text-[15px] leading-relaxed text-[#374151] dark:text-[#D1D5DB]">
                      {centerPost.excerpt ?? centerPost.subtitle}
                    </p>
                  )}

                  <div className="mt-5 flex flex-wrap items-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onNavigate({ view: 'post', slug: centerPost.slug });
                      }}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-[#111827] dark:bg-[#0D9488] px-4 py-2 text-xs font-medium text-white hover:bg-[#0D9488] dark:hover:bg-[#14B8A6] transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>Read Full Entry</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>

                    {centerPost.bibtex && (
                      <button
                        type="button"
                        onClick={(e) => handleCopyBibTeX(e, centerPost)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] px-3.5 py-2 text-xs font-medium text-[#111827] dark:text-[#E5E7EB] hover:border-[#0D9488] dark:hover:border-[#2DD4BF] transition-colors whitespace-nowrap shrink-0"
                      >
                        {copiedBibId === centerPost.id ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-[#0D9488] dark:text-[#2DD4BF]" />
                            <span>Copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5 text-[#6B7280]" />
                            <span>Copy BibTeX</span>
                          </>
                        )}
                      </button>
                    )}

                    {sanitizeHref(centerPost.external_url) && (
                      <a
                        href={sanitizeHref(centerPost.external_url)!}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex min-h-[40px] items-center gap-1 text-xs font-medium text-[#0D9488] dark:text-[#2DD4BF] hover:underline underline-offset-4 px-1 whitespace-nowrap shrink-0"
                      >
                        <span>External Link</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              </article>

              {/* Right Highlighted Story */}
              <article className="order-3 lg:col-span-3 lg:pl-7 flex flex-col">
                <div
                  onClick={() => onNavigate({ view: 'post', slug: rightPost.slug })}
                  className="group cursor-pointer flex-1 flex flex-col"
                >
                  <EditorialMedia
                    src={sanitizeImageUrl(rightPost.cover_image_url)}
                    alt={rightPost.title}
                    category={rightPost.category}
                    aspectClass="aspect-[4/3]"
                    className="rounded-sm"
                  />
                  <div className="mt-4 flex items-center gap-2 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                    <span className="font-medium text-[#0D9488] dark:text-[#2DD4BF]">
                      {rightPost.category}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{formatPostDate(rightPost.created_at)}</span>
                  </div>
                  <h2 className="mt-2 font-serif text-xl font-semibold leading-snug text-[#111827] dark:text-[#F9FAFB] group-hover:text-[#0D9488] dark:group-hover:text-[#2DD4BF] transition-colors">
                    {rightPost.title}
                  </h2>
                  {rightPost.excerpt && (
                    <p className="mt-2.5 text-sm leading-relaxed text-[#4B5563] dark:text-[#9CA3AF] line-clamp-4">
                      {rightPost.excerpt}
                    </p>
                  )}
                  <div className="mt-auto pt-4 flex items-center justify-between text-xs font-medium">
                    <span className="text-[#6B7280] dark:text-[#9CA3AF] tabular-nums">
                      {rightPost.reading_time} min read
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#0D9488] dark:text-[#2DD4BF] group-hover:translate-x-0.5 transition-transform">
                      Read Entry <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </div>
              </article>
            </div>
          ) : (
            /* Balanced Editorial Lead Layout when 1–2 published posts exist */
            <article
              onClick={() => onNavigate({ view: 'post', slug: centerPost.slug })}
              className="group cursor-pointer grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
            >
              <div className="lg:col-span-6">
                <EditorialMedia
                  src={sanitizeImageUrl(centerPost.cover_image_url)}
                  alt={centerPost.title}
                  category={centerPost.category}
                  aspectClass="aspect-[16/9]"
                  className="rounded-sm"
                  priority
                />
              </div>
              <div className="lg:col-span-6">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                  <span className="font-semibold text-[#0D9488] dark:text-[#2DD4BF]">
                    {centerPost.featured ? 'Featured · ' : 'Latest Publication · '}
                    {centerPost.category}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{formatPostDate(centerPost.created_at)}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{centerPost.reading_time} min read</span>
                </div>
                <h2 className="mt-3 font-serif text-2xl sm:text-3xl font-semibold leading-snug text-[#111827] dark:text-[#F9FAFB] group-hover:text-[#0D9488] dark:group-hover:text-[#2DD4BF] transition-colors">
                  {centerPost.title}
                </h2>
                {(centerPost.excerpt || centerPost.subtitle) && (
                  <p className="mt-3 text-[15px] leading-relaxed text-[#374151] dark:text-[#D1D5DB]">
                    {centerPost.excerpt ?? centerPost.subtitle}
                  </p>
                )}
                <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-[#0D9488] dark:text-[#2DD4BF]">
                  Read Full Entry <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </article>
          )}
        </section>
      )}

      {/* 3. Latest Research & Engineering Feed (100% Live Supabase Archive) */}
      <section id="latest-feed" className="py-12 sm:py-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[#E5E7EB] dark:border-[#262D38] pb-6">
          <div>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#111827] dark:text-[#F9FAFB]">
              Latest Research &amp; Engineering
            </h2>
            <p className="mt-1.5 text-sm text-[#4B5563] dark:text-[#9CA3AF]">
              Live publication archive covering research papers, AI systems, projects, and
              editorial articles.
            </p>
          </div>

          {/* Instant Keyword Search Input */}
          <div className="relative w-full md:w-72 shrink-0">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280] dark:text-[#9CA3AF]" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filter by keyword, topic, model..."
              aria-label="Filter articles by keyword"
              className="h-10 w-full rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] pl-9 pr-8 text-sm text-[#111827] dark:text-[#F3F4F6] placeholder:text-[#9CA3AF] focus:border-[#0D9488] dark:focus:border-[#2DD4BF] focus:outline-none transition-colors"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                aria-label="Clear search filter"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B7280] hover:text-[#111827] dark:hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Category Filter Tabs (Horizontally scrollable on mobile with hidden scrollbar) */}
        <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="max-w-full overflow-x-auto no-scrollbar">
            <div
              role="tablist"
              aria-label="Filter publications by category"
              className="inline-flex flex-nowrap items-center gap-1.5 rounded-lg bg-[#F2EFE9] dark:bg-[#141920] p-1 border border-[#E5E7EB] dark:border-[#262D38]"
            >
              {FILTER_TABS.map((tab) => {
                const active = activeCategory === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveCategory(tab)}
                    className={`min-h-[38px] rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0D9488] ${
                      active
                        ? 'bg-[#FFFFFF] dark:bg-[#1F2733] text-[#111827] dark:text-[#F9FAFB] shadow-xs'
                        : 'text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F3F4F6]'
                    }`}
                  >
                    {tab}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
            {activeInterest && (
              <button
                type="button"
                onClick={() => setActiveInterest(null)}
                className="inline-flex min-h-[32px] items-center gap-1.5 rounded-md border border-[#0D9488]/40 bg-[#0D9488]/10 px-2.5 py-1 text-xs font-medium text-[#0D9488] dark:text-[#2DD4BF] hover:bg-[#0D9488]/15"
              >
                <span>Interest: {activeInterest}</span>
                <X className="h-3 w-3" />
              </button>
            )}
            <span className="tabular-nums">
              {filteredPosts.length} {filteredPosts.length === 1 ? 'entry' : 'entries'}
            </span>
          </div>
        </div>

        {/* Loading, Error, Empty, or Live Feed States */}
        {isLoading ? (
          <div className="mt-8 space-y-6" aria-busy="true" aria-label="Loading publications">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
              {[0, 1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] p-5 sm:p-6 animate-pulse"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
                    <div className="sm:col-span-5 aspect-[4/3] rounded-xs bg-[#EAE6DC] dark:bg-[#1D2430]" />
                    <div className="sm:col-span-7 space-y-3">
                      <div className="h-3 w-28 rounded bg-[#E5E7EB] dark:bg-[#262D38]" />
                      <div className="h-5 w-11/12 rounded bg-[#E5E7EB] dark:bg-[#262D38]" />
                      <div className="h-3.5 w-full rounded bg-[#F1EFE9] dark:bg-[#1D2430]" />
                      <div className="h-3.5 w-3/4 rounded bg-[#F1EFE9] dark:bg-[#1D2430]" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : loadError ? (
          <div
            role="alert"
            className="mt-10 rounded-md border border-[#D97706]/40 bg-[#FFFFFF] dark:bg-[#141920] p-8 text-center"
          >
            <p className="font-serif text-xl font-semibold text-[#111827] dark:text-[#F9FAFB]">
              Unable to reach the publication archive
            </p>
            <p className="mt-2 max-w-lg mx-auto text-sm text-[#4B5563] dark:text-[#9CA3AF]">
              {loadError}
            </p>
            <button
              type="button"
              onClick={onRetry}
              className="mt-5 inline-flex min-h-[40px] items-center gap-2 rounded-full bg-[#111827] dark:bg-[#0D9488] px-5 py-2 text-xs font-medium text-white hover:bg-[#0D9488] transition-colors"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Retry Connection</span>
            </button>
          </div>
        ) : posts.length === 0 ? (
          /* Intentional Clean Empty State (Zero Demo / Fabricated Data) */
          <div className="mt-10 rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] p-8 sm:p-12 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] text-[#0D9488] dark:text-[#2DD4BF]">
              <BookOpen className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-serif text-2xl font-semibold text-[#111827] dark:text-[#F9FAFB]">
              No published entries yet
            </h3>
            <p className="mt-2.5 mx-auto max-w-xl text-sm sm:text-[15px] leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">
              No published entries yet. New research papers, AI systems, projects, and articles
              will appear here automatically in real time as they are published.
            </p>

            {!isConfigured && (
              <div className="mt-6 mx-auto max-w-xl rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] p-4 text-left text-xs leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">
                <p className="font-semibold text-[#111827] dark:text-[#F9FAFB]">
                  Supabase Setup Required
                </p>
                <p className="mt-1">{configStatus.setupHint}</p>
                <p className="mt-2 font-mono text-[11px] text-[#0D9488] dark:text-[#2DD4BF]">
                  Missing: {configStatus.missingVars.join(', ')}
                </p>
              </div>
            )}

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              {isAdminLoggedIn && (
                <button
                  type="button"
                  onClick={() => onNavigate({ view: 'admin' })}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#0D9488] px-5 py-2 text-xs font-medium text-white hover:bg-[#0F766E] transition-colors"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>Open Admin CMS</span>
                </button>
              )}
              {safeSsrnUrl && (
                <a
                  href={safeSsrnUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#111827] dark:bg-[#0D9488] px-5 py-2 text-xs font-medium text-white hover:bg-[#0D9488] dark:hover:bg-[#14B8A6] transition-colors"
                >
                  <span>Read SSRN Preprint #7405518</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              )}
              <button
                type="button"
                onClick={() => onNavigate({ view: 'cv' })}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#E5E7EB] dark:border-[#262D38] px-5 py-2 text-xs font-medium text-[#111827] dark:text-[#F3F4F6] hover:border-[#0D9488]"
              >
                <span>Explore Academic CV</span>
              </button>
            </div>
          </div>
        ) : filteredPosts.length === 0 ? (
          <div className="mt-10 rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] p-10 text-center">
            <p className="font-serif text-lg font-semibold text-[#111827] dark:text-[#F9FAFB]">
              No matching published entries
            </p>
            <p className="mt-1.5 text-sm text-[#6B7280] dark:text-[#9CA3AF]">
              Try clearing your keyword search or switching to All categories.
            </p>
            <button
              type="button"
              onClick={() => {
                setActiveCategory('All');
                setSearchTerm('');
                setActiveInterest(null);
              }}
              className="mt-4 inline-flex min-h-[40px] items-center rounded-md border border-[#E5E7EB] dark:border-[#262D38] px-4 py-2 text-xs font-medium text-[#111827] dark:text-[#F3F4F6] hover:border-[#0D9488]"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          /* Live 2-Column Editorial Feed */
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-10">
            {filteredPosts.map((post) => (
              <article
                key={post.id}
                onClick={() => onNavigate({ view: 'post', slug: post.slug })}
                className="group cursor-pointer flex flex-col rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] p-6 transition-colors duration-200 hover:border-[#0D9488]/60 dark:hover:border-[#2DD4BF]/50"
              >
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-start">
                  <div className="sm:col-span-5">
                    <EditorialMedia
                      src={sanitizeImageUrl(post.cover_image_url)}
                      alt={post.title}
                      category={post.category}
                      aspectClass="aspect-[4/3]"
                      className="rounded-xs"
                    />
                  </div>

                  <div className="sm:col-span-7 flex flex-col">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                      <span
                        className={`font-medium ${
                          post.category === 'Projects'
                            ? 'text-[#D97706] dark:text-[#F59E0B]'
                            : 'text-[#0D9488] dark:text-[#2DD4BF]'
                        }`}
                      >
                        {post.category}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{formatPostDate(post.created_at)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{post.reading_time} min read</span>
                    </div>

                    <h3 className="mt-2 font-serif text-lg sm:text-[1.2rem] font-semibold leading-snug text-[#111827] dark:text-[#F9FAFB] group-hover:text-[#0D9488] dark:group-hover:text-[#2DD4BF] transition-colors">
                      {post.title}
                    </h3>

                    {(post.excerpt || post.subtitle) && (
                      <p className="mt-2 text-sm leading-relaxed text-[#4B5563] dark:text-[#9CA3AF] line-clamp-3">
                        {post.excerpt ?? post.subtitle}
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E7EB] dark:border-[#262D38] pt-4 text-xs">
                  <span className="text-[#6B7280] dark:text-[#9CA3AF] truncate max-w-[65%]">
                    {post.subtitle ?? post.category}
                  </span>

                  <div className="flex items-center gap-3 shrink-0">
                    {post.bibtex && (
                      <button
                        type="button"
                        onClick={(e) => handleCopyBibTeX(e, post)}
                        className="inline-flex items-center gap-1 font-medium text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#0D9488] dark:hover:text-[#2DD4BF] transition-colors whitespace-nowrap"
                      >
                        {copiedBibId === post.id ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-[#0D9488] dark:text-[#2DD4BF]" />
                            <span className="text-[#0D9488] dark:text-[#2DD4BF]">
                              Copied!
                            </span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            <span>BibTeX</span>
                          </>
                        )}
                      </button>
                    )}
                    <span className="inline-flex items-center gap-1 font-medium text-[#0D9488] dark:text-[#2DD4BF] group-hover:translate-x-0.5 transition-transform whitespace-nowrap">
                      Read <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
