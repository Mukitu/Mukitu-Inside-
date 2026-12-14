import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronDown,
  Copy,
  Download,
  ExternalLink,
  Link2,
  List,
} from 'lucide-react';
import type { AppRoute, AuthorProfile, Post } from '../types/content';
import { formatPostDate } from '../services/postsService';
import { sanitizeHref, sanitizeImageUrl } from '../utils/url';
import { EditorialMedia } from './EditorialMedia';
import {
  MarkdownContent,
  extractHeadingsFromMarkdown,
} from './MarkdownContent';

interface ArticleDetailViewProps {
  post: Post;
  allPosts: Post[];
  relatedPosts: Post[];
  profile: AuthorProfile;
  onNavigate: (route: AppRoute) => void;
}

interface TocItem {
  id: string;
  label: string;
  level: 2 | 3;
}

function getExternalLinkLabel(url: string): string {
  const lower = url.toLowerCase();
  if (lower.includes('ssrn.com')) return 'Read on SSRN';
  if (lower.includes('arxiv.org')) return 'Read on arXiv';
  if (lower.includes('scholar.google')) return 'View on Google Scholar';
  return 'External Resource / Live Demo';
}

export function ArticleDetailView({
  post,
  allPosts,
  relatedPosts,
  profile,
  onNavigate,
}: ArticleDetailViewProps) {
  const [readProgress, setReadProgress] = useState(0);
  const [activeSectionId, setActiveSectionId] = useState<string>('');
  const [mobileTocOpen, setMobileTocOpen] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [bibtexCopied, setBibtexCopied] = useState(false);

  useEffect(() => {
    setMobileTocOpen(false);
  }, [post.slug]);

  const isTagCategory =
    post.category === 'Projects' || post.category === 'Articles';
  const parsedTags = useMemo(
    () =>
      isTagCategory && post.subtitle
        ? post.subtitle
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean)
        : [],
    [isTagCategory, post.subtitle]
  );
  const showBibtex = Boolean(post.bibtex) && post.category !== 'Articles';
  const showRepo = Boolean(sanitizeHref(post.repo_url)) && post.category !== 'Articles';

  const tocItems = useMemo<TocItem[]>(() => {
    const items: TocItem[] = [];
    if (post.excerpt) {
      items.push({ id: 'sec-summary', label: 'Summary', level: 2 });
    }
    items.push(...extractHeadingsFromMarkdown(post.content));
    if (showBibtex) {
      items.push({ id: 'sec-bibtex', label: 'BibTeX Citation', level: 2 });
    }
    return items;
  }, [post, showBibtex]);

  const { prevPost, nextPost } = useMemo(() => {
    const currentIndex = allPosts.findIndex((p) => p.slug === post.slug);
    if (currentIndex === -1) return { prevPost: null, nextPost: null };
    return {
      prevPost: allPosts[currentIndex + 1] ?? null,
      nextPost: allPosts[currentIndex - 1] ?? null,
    };
  }, [allPosts, post.slug]);

  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) {
        setReadProgress(0);
        return;
      }
      setReadProgress(Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)));
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [post.slug]);

  useEffect(() => {
    if (tocItems.length === 0) return;
    setActiveSectionId(tocItems[0].id);

    const elements = tocItems
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0 && visible[0].target.id) {
          setActiveSectionId(visible[0].target.id);
        }
      },
      {
        rootMargin: '-96px 0px -62% 0px',
        threshold: 0.1,
      }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [tocItems]);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - 112;
    window.scrollTo({ top, behavior: 'smooth' });
    setActiveSectionId(id);
  };

  const copyText = async (text: string): Promise<boolean> => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      try {
        const el = document.createElement('textarea');
        el.value = text;
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
        return true;
      } catch {
        return false;
      }
    }
  };

  const handleCopyLink = async () => {
    const shareUrl = `${window.location.origin}/post/${encodeURIComponent(post.slug)}`;
    if (await copyText(shareUrl)) {
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2200);
    }
  };

  const handleCopyBibtex = async () => {
    if (!post.bibtex) return;
    if (await copyText(post.bibtex)) {
      setBibtexCopied(true);
      setTimeout(() => setBibtexCopied(false), 2400);
    }
  };

  const handleDownloadBibtex = () => {
    if (!post.bibtex) return;
    const blob = new Blob([`${post.bibtex}\n`], {
      type: 'application/x-bibtex;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${post.slug}.bib`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <div
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 z-50 h-[2px] bg-transparent pointer-events-none"
      >
        <div
          className="h-full bg-[#0D9488] dark:bg-[#2DD4BF] transition-[width] duration-150"
          style={{ width: `${readProgress}%` }}
        />
      </div>

      <div className="mx-auto max-w-[1140px] px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,780px)_256px] lg:justify-between gap-12 items-start">
          {/* Primary 780px Editorial Reading Column */}
          <article className="min-w-0">
            <div className="mb-8 flex items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => onNavigate({ view: 'home' })}
                className="inline-flex min-h-[38px] items-center gap-1.5 text-xs font-medium text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#0D9488] dark:hover:text-[#2DD4BF] transition-colors"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back to Front Page</span>
              </button>

              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] px-3 py-1.5 text-xs font-medium text-[#374151] dark:text-[#D1D5DB] hover:border-[#0D9488] dark:hover:border-[#2DD4BF] transition-colors whitespace-nowrap shrink-0"
              >
                {linkCopied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#0D9488] dark:text-[#2DD4BF]" />
                    <span className="text-[#0D9488] dark:text-[#2DD4BF]">
                      Link Copied!
                    </span>
                  </>
                ) : (
                  <>
                    <Link2 className="h-3.5 w-3.5" />
                    <span>Share Link</span>
                  </>
                )}
              </button>
            </div>

            <header className="border-b border-[#E5E7EB] dark:border-[#262D38] pb-8">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                <button
                  type="button"
                  onClick={() =>
                    onNavigate({ view: 'category', category: post.category })
                  }
                  className={`font-semibold hover:underline underline-offset-4 ${
                    post.category === 'Projects'
                      ? 'text-[#D97706] dark:text-[#F59E0B]'
                      : 'text-[#0D9488] dark:text-[#2DD4BF]'
                  }`}
                >
                  {post.category}
                </button>
                <span aria-hidden="true" className="text-[#9CA3AF]">
                  ·
                </span>
                <time dateTime={post.created_at} className="text-[#4B5563] dark:text-[#9CA3AF]">
                  {formatPostDate(post.created_at)}
                </time>
                <span aria-hidden="true" className="text-[#9CA3AF]">
                  ·
                </span>
                <span className="text-[#4B5563] dark:text-[#9CA3AF] tabular-nums">
                  {post.reading_time} min read
                </span>
              </div>

              <h1 className="mt-3 font-serif text-2xl sm:text-3xl md:text-[2.45rem] font-semibold leading-[1.16] tracking-tight text-[#111827] dark:text-[#F9FAFB] break-words">
                {post.title}
              </h1>

              {parsedTags.length > 0 ? (
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-medium text-[#6B7280] dark:text-[#9CA3AF]">
                    {post.category === 'Projects' ? 'Stack:' : 'Topics:'}
                  </span>
                  {parsedTags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-2 py-0.5 font-mono text-[11px] text-[#374151] dark:text-[#D1D5DB]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              ) : (
                post.subtitle && (
                  <p className="mt-4 text-base sm:text-lg leading-relaxed text-[#4B5563] dark:text-[#9CA3AF] break-words">
                    {post.subtitle}
                  </p>
                )
              )}

              <div className="mt-5 text-xs text-[#4B5563] dark:text-[#9CA3AF]">
                By{' '}
                <span className="font-semibold text-[#111827] dark:text-[#F3F4F6]">
                  {profile.name}
                </span>
              </div>

              {/* External Resource Action Bar */}
              {(sanitizeHref(post.external_url) || showRepo || showBibtex) && (
                <div className="mt-6 flex flex-wrap items-center gap-2.5 pt-1">
                  {sanitizeHref(post.external_url) && (
                    <a
                      href={sanitizeHref(post.external_url)!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-md bg-[#111827] dark:bg-[#0D9488] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#0D9488] dark:hover:bg-[#14B8A6] transition-colors whitespace-nowrap shrink-0"
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      <span>{getExternalLinkLabel(post.external_url!)}</span>
                      <ArrowUpRight className="h-3.5 w-3.5 opacity-75" />
                    </a>
                  )}

                  {showRepo && (
                    <a
                      href={sanitizeHref(post.repo_url)!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] px-3.5 py-2 text-xs font-medium text-[#111827] dark:text-[#E5E7EB] hover:border-[#0D9488] dark:hover:border-[#2DD4BF] transition-colors whitespace-nowrap shrink-0"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>GitHub Repository</span>
                      <ArrowUpRight className="h-3.5 w-3.5 opacity-75" />
                    </a>
                  )}

                  {showBibtex && (
                    <button
                      type="button"
                      onClick={handleCopyBibtex}
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] px-3.5 py-2 text-xs font-medium text-[#111827] dark:text-[#E5E7EB] hover:border-[#0D9488] dark:hover:border-[#2DD4BF] transition-colors whitespace-nowrap shrink-0"
                    >
                      {bibtexCopied ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-[#0D9488] dark:text-[#2DD4BF]" />
                          <span className="text-[#0D9488] dark:text-[#2DD4BF]">
                            Copied!
                          </span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5 text-[#6B7280]" />
                          <span>Copy BibTeX</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              )}
            </header>

            {/* Mobile & Tablet Collapsible "On This Page" TOC Accordion Drawer (< 1024px) */}
            {tocItems.length > 0 && (
              <div className="lg:hidden mt-6 rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setMobileTocOpen((prev) => !prev)}
                  aria-expanded={mobileTocOpen}
                  aria-controls="mobile-toc-panel"
                  className="flex min-h-[48px] w-full items-center justify-between gap-3 px-4 py-3 text-left text-xs font-semibold text-[#111827] dark:text-[#F9FAFB] hover:bg-[#FAF9F6] dark:hover:bg-[#19202A] transition-colors"
                >
                  <span className="inline-flex items-center gap-2">
                    <List className="h-4 w-4 text-[#0D9488] dark:text-[#2DD4BF]" />
                    <span>On This Page</span>
                    <span className="font-mono text-[11px] font-normal text-[#6B7280] dark:text-[#9CA3AF]">
                      ({tocItems.length})
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-2 text-[#6B7280] dark:text-[#9CA3AF]">
                    <span className="font-mono text-[11px] tabular-nums">
                      {Math.round(readProgress)}%
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 transition-transform duration-200 ${
                        mobileTocOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </span>
                </button>
                {mobileTocOpen && (
                  <nav
                    id="mobile-toc-panel"
                    aria-label="Mobile table of contents"
                    className="border-t border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0F131A] px-3 py-2"
                  >
                    <ul className="space-y-0.5 text-xs">
                      {tocItems.map((item) => {
                        const active = activeSectionId === item.id;
                        return (
                          <li
                            key={item.id}
                            className={item.level === 3 ? 'pl-3' : undefined}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                scrollToSection(item.id);
                                setMobileTocOpen(false);
                              }}
                              className={`flex min-h-[42px] w-full items-center rounded px-2.5 py-2 text-left leading-snug transition-colors ${
                                active
                                  ? 'bg-[#0D9488]/10 font-semibold text-[#0D9488] dark:text-[#2DD4BF]'
                                  : 'text-[#374151] dark:text-[#D1D5DB] hover:bg-[#FFFFFF] dark:hover:bg-[#141920]'
                              }`}
                            >
                              {item.label}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </nav>
                )}
              </div>
            )}

            {sanitizeImageUrl(post.cover_image_url) && (
              <figure className="my-8">
                <EditorialMedia
                  src={sanitizeImageUrl(post.cover_image_url)}
                  alt={post.title}
                  category={post.category}
                  aspectClass="aspect-[16/9]"
                  className="rounded-sm"
                  priority
                />
              </figure>
            )}

            {post.excerpt && (
              <section
                id="sec-summary"
                aria-label="Summary"
                className="scroll-mt-28 my-8 rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] p-6 sm:p-7"
              >
                <h2 className="font-sans text-xs font-semibold tracking-wide text-[#0D9488] dark:text-[#2DD4BF]">
                  {post.category === 'Research' ? 'Abstract' : 'Overview'}
                </h2>
                <p className="mt-2.5 text-[15px] leading-[1.78] text-[#1F2937] dark:text-[#D1D5DB]">
                  {post.excerpt}
                </p>
              </section>
            )}

            {/* Safe Markdown Body */}
            <div className="mt-6">
              <MarkdownContent content={post.content} />
            </div>

            {/* BibTeX Citation Card */}
            {showBibtex && (
              <section
                id="sec-bibtex"
                aria-label="BibTeX Citation"
                className="scroll-mt-28 mt-12 max-w-full rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] overflow-hidden"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0F131A] px-4 sm:px-5 py-3.5">
                  <div className="min-w-0">
                    <h2 className="font-sans text-xs font-semibold text-[#111827] dark:text-[#F9FAFB]">
                      Cite This Paper (BibTeX)
                    </h2>
                    <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                      Ready for LaTeX, Overleaf, Zotero, and Google Scholar.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handleCopyBibtex}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-[#0D9488] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#0F766E] dark:hover:bg-[#14B8A6] transition-colors whitespace-nowrap shrink-0"
                    >
                      {bibtexCopied ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          <span>Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>Copy BibTeX</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={handleDownloadBibtex}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] px-3.5 py-1.5 text-xs font-medium text-[#111827] dark:text-[#F3F4F6] hover:border-[#0D9488] dark:hover:border-[#2DD4BF] transition-colors whitespace-nowrap shrink-0"
                    >
                      <Download className="h-3.5 w-3.5 text-[#0D9488] dark:text-[#2DD4BF]" />
                      <span>Download .bib</span>
                    </button>
                  </div>
                </div>
                <pre className="max-w-full overflow-x-auto p-4 sm:p-5 font-mono text-xs sm:text-[13px] leading-relaxed text-[#1F2937] dark:text-[#E5E7EB]">
                  <code>{post.bibtex}</code>
                </pre>
              </section>
            )}

            {/* Author Bio Card */}
            <section
              aria-label="About the Author"
              className="mt-12 rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] p-6"
            >
              <div className="flex flex-col sm:flex-row items-start gap-5">
                <div
                  aria-hidden="true"
                  className="flex h-14 w-14 shrink-0 items-center justify-center rounded-sm bg-[#111827] dark:bg-[#1E293B] font-serif text-xl font-semibold text-[#FAF9F6]"
                >
                  MN
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="font-serif text-lg font-semibold text-[#111827] dark:text-[#F9FAFB]">
                    {profile.name}{' '}
                    <span className="font-normal text-sm text-[#6B7280] dark:text-[#9CA3AF]">
                      ({profile.bengaliName})
                    </span>
                  </h2>
                  <p className="text-xs text-[#0D9488] dark:text-[#2DD4BF]">
                    B.Sc. CSE Candidate, NBIU &rsquo;28 · Founder, MukiSoft Technology · NASA Space
                    Apps 2026 Global Nominee
                  </p>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">
                    {profile.bioShort}
                  </p>
                  <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium">
                    <button
                      type="button"
                      onClick={() => onNavigate({ view: 'about' })}
                      className="text-[#111827] dark:text-[#F3F4F6] hover:text-[#0D9488] dark:hover:text-[#2DD4BF] hover:underline underline-offset-4"
                    >
                      Author Biography
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate({ view: 'cv' })}
                      className="text-[#111827] dark:text-[#F3F4F6] hover:text-[#0D9488] dark:hover:text-[#2DD4BF] hover:underline underline-offset-4"
                    >
                      Academic CV
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate({ view: 'contact' })}
                      className="text-[#0D9488] dark:text-[#2DD4BF] hover:underline underline-offset-4"
                    >
                      Contact &amp; Inquiries
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* Previous / Next Article Navigation */}
            {(prevPost || nextPost) && (
              <nav
                aria-label="Adjacent Publications"
                className="mt-10 grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-[#E5E7EB] dark:border-[#262D38] pt-8"
              >
                <div>
                  {prevPost && (
                    <button
                      type="button"
                      onClick={() =>
                        onNavigate({ view: 'post', slug: prevPost.slug })
                      }
                      className="group w-full h-full rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] p-5 text-left hover:border-[#0D9488] dark:hover:border-[#2DD4BF] transition-colors flex flex-col"
                    >
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF]">
                        <ArrowLeft className="h-3.5 w-3.5" />
                        <span>Previous Entry</span>
                      </span>
                      <span className="mt-2 font-serif text-base font-semibold leading-snug text-[#111827] dark:text-[#F9FAFB] group-hover:text-[#0D9488] dark:group-hover:text-[#2DD4BF] transition-colors">
                        {prevPost.title}
                      </span>
                      <span className="mt-auto pt-2 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                        {prevPost.category} · {formatPostDate(prevPost.created_at)}
                      </span>
                    </button>
                  )}
                </div>

                <div>
                  {nextPost && (
                    <button
                      type="button"
                      onClick={() =>
                        onNavigate({ view: 'post', slug: nextPost.slug })
                      }
                      className="group w-full h-full rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] p-5 text-left sm:text-right hover:border-[#0D9488] dark:hover:border-[#2DD4BF] transition-colors flex flex-col sm:items-end"
                    >
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF]">
                        <span>Next Entry</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                      <span className="mt-2 font-serif text-base font-semibold leading-snug text-[#111827] dark:text-[#F9FAFB] group-hover:text-[#0D9488] dark:group-hover:text-[#2DD4BF] transition-colors">
                        {nextPost.title}
                      </span>
                      <span className="mt-auto pt-2 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                        {nextPost.category} · {formatPostDate(nextPost.created_at)}
                      </span>
                    </button>
                  )}
                </div>
              </nav>
            )}

            {/* Related Reading */}
            {relatedPosts.length > 0 && (
              <section className="mt-12 border-t border-[#E5E7EB] dark:border-[#262D38] pt-10">
                <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#111827] dark:text-[#F9FAFB]">
                  Further Reading
                </h2>
                <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-6">
                  {relatedPosts.map((rel) => (
                    <button
                      key={rel.id}
                      type="button"
                      onClick={() => onNavigate({ view: 'post', slug: rel.slug })}
                      className="group text-left flex flex-col border-t border-[#E5E7EB] dark:border-[#262D38] pt-4 hover:border-[#0D9488] dark:hover:border-[#2DD4BF] transition-colors"
                    >
                      <span className="text-xs font-medium text-[#0D9488] dark:text-[#2DD4BF]">
                        {rel.category} · {formatPostDate(rel.created_at)}
                      </span>
                      <h3 className="mt-2 font-serif text-base font-semibold leading-snug text-[#111827] dark:text-[#F9FAFB] group-hover:text-[#0D9488] dark:group-hover:text-[#2DD4BF] transition-colors">
                        {rel.title}
                      </h3>
                      <span className="mt-auto pt-3 inline-flex items-center gap-1 text-xs font-medium text-[#4B5563] dark:text-[#9CA3AF] group-hover:text-[#0D9488]">
                        Read entry <ArrowRight className="h-3 w-3" />
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </article>

          {/* Sticky Table of Contents Sidebar ("On This Page") */}
          <aside className="hidden lg:block sticky top-32">
            <div className="border-t border-[#E5E7EB] dark:border-[#262D38] pt-5">
              <p className="font-sans text-xs font-semibold text-[#111827] dark:text-[#F9FAFB]">
                On This Page
              </p>

              {tocItems.length > 0 ? (
                <nav aria-label="Table of contents" className="mt-4">
                  <ul className="space-y-2.5 text-xs">
                    {tocItems.map((item) => {
                      const active = activeSectionId === item.id;
                      return (
                        <li
                          key={item.id}
                          className={item.level === 3 ? 'pl-3' : undefined}
                        >
                          <button
                            type="button"
                            onClick={() => scrollToSection(item.id)}
                            className={`text-left leading-relaxed transition-colors ${
                              active
                                ? 'font-semibold text-[#0D9488] dark:text-[#2DD4BF]'
                                : 'text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F3F4F6]'
                            }`}
                          >
                            {item.label}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </nav>
              ) : (
                <p className="mt-3 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                  Single-section article
                </p>
              )}

              <div className="mt-7 border-t border-[#E5E7EB] dark:border-[#262D38] pt-5 space-y-3 text-xs">
                <div className="flex items-center justify-between text-[#6B7280] dark:text-[#9CA3AF] tabular-nums">
                  <span>Reading progress</span>
                  <span className="font-mono">{Math.round(readProgress)}%</span>
                </div>

                {showBibtex && (
                  <div className="flex flex-col gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handleCopyBibtex}
                      className="inline-flex min-h-[36px] w-full items-center justify-center gap-1.5 rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] px-3 py-1.5 text-xs font-medium text-[#111827] dark:text-[#F3F4F6] hover:border-[#0D9488] dark:hover:border-[#2DD4BF] transition-colors"
                    >
                      {bibtexCopied ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-[#0D9488] dark:text-[#2DD4BF]" />
                          <span className="text-[#0D9488] dark:text-[#2DD4BF]">
                            Copied!
                          </span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5 text-[#6B7280]" />
                          <span>Copy BibTeX</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={handleDownloadBibtex}
                      className="inline-flex min-h-[36px] w-full items-center justify-center gap-1.5 rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-transparent px-3 py-1.5 text-xs font-medium text-[#4B5563] dark:text-[#9CA3AF] hover:border-[#0D9488] hover:text-[#111827] dark:hover:text-[#F3F4F6] transition-colors"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Download .bib</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}
