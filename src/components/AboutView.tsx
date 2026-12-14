import { useEffect, useState } from 'react';
import { ArrowRight, ArrowUpRight, FileText, Mail } from 'lucide-react';
import type {
  AboutSettings,
  AppRoute,
  ContactSettings,
  PostCategory,
  SeoPersonSettings,
} from '../types/content';
import { isSafeHttpUrl, sanitizeHref, sanitizeImageUrl } from '../utils/url';
import { EditorialMedia } from './EditorialMedia';
import { MarkdownContent } from './MarkdownContent';

interface AboutViewProps {
  aboutSettings: AboutSettings;
  seoPerson: SeoPersonSettings;
  contactSettings: ContactSettings;
  onNavigate: (route: AppRoute) => void;
}

function parseInternalRoute(rawUrl?: string): AppRoute | null {
  if (!rawUrl) return null;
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
  if (normalized === 'research') return { view: 'category', category: 'Research' };
  if (normalized === 'ai-systems') return { view: 'category', category: 'AI & Systems' };
  if (normalized === 'projects') return { view: 'category', category: 'Projects' };
  if (normalized === 'articles' || normalized === 'notes') {
    return { view: 'category', category: 'Articles' };
  }
  if (normalized.startsWith('post/')) {
    const slug = decodeURIComponent(path.slice('post/'.length));
    if (slug) return { view: 'post', slug };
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

function extractDomainLabel(domain: string, url: string): string {
  const trimmed = domain.trim();
  if (trimmed) return trimmed;
  try {
    const parsed = new URL(url);
    return parsed.hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

export function AboutView({
  aboutSettings,
  seoPerson,
  contactSettings,
  onNavigate,
}: AboutViewProps) {
  const safeAvatar = sanitizeImageUrl(aboutSettings.avatarUrl);
  const [avatarFailed, setAvatarFailed] = useState(false);

  useEffect(() => {
    setAvatarFailed(false);
  }, [safeAvatar]);

  const showAvatarPhoto = Boolean(safeAvatar && !avatarFailed);

  // Header subtitle line derived dynamically from Bengali Name + Site Tag (falling back to subtitle if both empty)
  const headerSublineParts = [
    aboutSettings.bengaliName?.trim(),
    aboutSettings.siteTag?.trim(),
  ].filter(Boolean);
  const headerSubline =
    headerSublineParts.length > 0
      ? headerSublineParts.join(' · ')
      : aboutSettings.subtitle?.trim();

  // Dynamic Profile Links (uses About profileLinks; filters out empty or unsafe URLs)
  const visibleProfileLinks = (aboutSettings.profileLinks ?? []).filter(
    (item) => item.label.trim() && isSafeHttpUrl(item.url)
  );

  const visibleNarrativeParagraphs = (aboutSettings.narrativeParagraphs ?? []).filter(
    (p) => p.trim().length > 0
  );
  const hasOpeningNarrative =
    Boolean(aboutSettings.narrativeHeading?.trim()) ||
    visibleNarrativeParagraphs.length > 0;

  const visibleCustomSections = (aboutSettings.customSections ?? []).filter(
    (sec) => sec.heading.trim().length > 0 || sec.content.trim().length > 0
  );

  const visibleHighlights = (aboutSettings.highlights ?? []).filter(
    (hl) =>
      hl.eyebrow.trim() ||
      hl.heading.trim() ||
      hl.description.trim() ||
      hl.items.some((i) => i.trim())
  );

  const visiblePlatforms = (aboutSettings.platforms ?? []).filter(
    (item) => item.name.trim() || item.summary.trim()
  );

  const hasAffiliation =
    aboutSettings.affiliationShort.trim() || aboutSettings.affiliationDetail.trim();
  const hasOrganization =
    aboutSettings.organizationName.trim() || aboutSettings.organizationDetail.trim();
  const hasPhdTarget =
    aboutSettings.phdTargetTitle.trim() || aboutSettings.phdTargetDetail.trim();
  const hasLocation = Boolean(aboutSettings.location.trim());

  const cardDisplayName = seoPerson.fullName?.trim() || aboutSettings.heading?.trim();
  const cardAlternateName =
    aboutSettings.bengaliName?.trim() || seoPerson.alternateName?.trim();

  return (
    <div className="mx-auto max-w-[1140px] px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      {/* Dynamic Monograph Header */}
      <header className="border-b border-[#E5E7EB] dark:border-[#262D38] pb-8">
        {aboutSettings.eyebrow?.trim() && (
          <p className="text-xs font-medium text-[#0D9488] dark:text-[#2DD4BF]">
            {aboutSettings.eyebrow}
          </p>
        )}
        <h1 className="mt-2 font-serif text-3xl sm:text-5xl font-semibold leading-[1.12] text-[#111827] dark:text-[#F9FAFB] break-words">
          {aboutSettings.heading || cardDisplayName}
        </h1>
        {headerSubline && (
          <p className="mt-2.5 font-serif text-lg italic text-[#6B7280] dark:text-[#9CA3AF] break-words">
            {headerSubline}
          </p>
        )}
      </header>

      {/* Editorial Two-Column Academic Biography Layout */}
      <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        {/* Left Column: Dynamic Profile Photo / Monogram Card, Affiliation Details & Profile Links */}
        <aside className="min-w-0 lg:col-span-4 space-y-6 lg:sticky lg:top-28">
          <div className="rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] overflow-hidden">
            {/* Profile Photo or High-Contrast Monogram Block */}
            <div className="relative bg-[#111827] dark:bg-[#0B0F17] px-8 py-10 text-center border-b border-[#E5E7EB] dark:border-[#262D38]">
              {showAvatarPhoto && safeAvatar ? (
                <div className="mx-auto h-28 w-28 overflow-hidden rounded-md border-2 border-[#0D9488]/60 bg-[#19212E] shadow-sm">
                  <img
                    src={safeAvatar}
                    alt={`${cardDisplayName} profile portrait`}
                    referrerPolicy="no-referrer"
                    loading="eager"
                    decoding="async"
                    onError={() => setAvatarFailed(true)}
                    className="h-full w-full object-cover object-top"
                  />
                </div>
              ) : (
                <div
                  aria-hidden="true"
                  className="mx-auto flex h-28 w-28 items-center justify-center rounded-md border border-white/15 bg-[#19212E] font-serif text-4xl font-semibold tracking-tight text-[#FAF9F6]"
                >
                  {aboutSettings.monogram?.trim() || 'MN'}
                </div>
              )}
              {cardDisplayName && (
                <p className="mt-4 font-serif text-xl font-semibold text-[#FAF9F6] break-words">
                  {cardDisplayName}
                </p>
              )}
              {cardAlternateName && (
                <p className="mt-1 text-xs text-[#9CA3AF] break-words">
                  {cardAlternateName}
                </p>
              )}
            </div>

            {/* Affiliation Details */}
            <div className="p-6">
              {(hasAffiliation || hasOrganization || hasPhdTarget || hasLocation) && (
                <dl className="divide-y divide-[#E5E7EB] dark:divide-[#262D38] text-xs">
                  {hasAffiliation && (
                    <div className="py-3 first:pt-0">
                      <dt className="font-medium text-[#6B7280] dark:text-[#9CA3AF]">
                        Academic Affiliation
                      </dt>
                      {aboutSettings.affiliationShort.trim() && (
                        <dd className="mt-1 font-semibold text-[#111827] dark:text-[#F3F4F6] break-words">
                          {aboutSettings.affiliationShort}
                        </dd>
                      )}
                      {aboutSettings.affiliationDetail.trim() && (
                        <dd className="mt-0.5 text-[#4B5563] dark:text-[#9CA3AF] break-words">
                          {aboutSettings.affiliationDetail}
                        </dd>
                      )}
                    </div>
                  )}

                  {hasOrganization && (
                    <div className="py-3 first:pt-0">
                      <dt className="font-medium text-[#6B7280] dark:text-[#9CA3AF]">
                        Organization
                      </dt>
                      {aboutSettings.organizationName.trim() && (
                        <dd className="mt-1 font-semibold text-[#111827] dark:text-[#F3F4F6] break-words">
                          {aboutSettings.organizationName}
                        </dd>
                      )}
                      {aboutSettings.organizationDetail.trim() && (
                        <dd className="mt-0.5 text-[#4B5563] dark:text-[#9CA3AF] break-words">
                          {aboutSettings.organizationDetail}
                        </dd>
                      )}
                    </div>
                  )}

                  {hasPhdTarget && (
                    <div className="py-3 first:pt-0">
                      <dt className="font-medium text-[#6B7280] dark:text-[#9CA3AF]">
                        Graduate Research Target
                      </dt>
                      {aboutSettings.phdTargetTitle.trim() && (
                        <dd className="mt-1 font-medium text-[#0D9488] dark:text-[#2DD4BF] break-words">
                          {aboutSettings.phdTargetTitle}
                        </dd>
                      )}
                      {aboutSettings.phdTargetDetail.trim() && (
                        <dd className="mt-0.5 text-[#4B5563] dark:text-[#9CA3AF] break-words">
                          {aboutSettings.phdTargetDetail}
                        </dd>
                      )}
                    </div>
                  )}

                  {hasLocation && (
                    <div className="py-3 last:pb-0">
                      <dt className="font-medium text-[#6B7280] dark:text-[#9CA3AF]">
                        Location
                      </dt>
                      <dd className="mt-1 text-[#111827] dark:text-[#F3F4F6] break-words">
                        {aboutSettings.location}
                      </dd>
                    </div>
                  )}
                </dl>
              )}

              {/* Dynamic Profile Links & Academic Email */}
              {(visibleProfileLinks.length > 0 || contactSettings.academicEmail) && (
                <div className="mt-5 border-t border-[#E5E7EB] dark:border-[#262D38] pt-5 space-y-2.5 text-xs font-medium">
                  {visibleProfileLinks.map((link) => (
                    <a
                      key={link.id || `${link.label}-${link.url}`}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between gap-2 text-[#111827] dark:text-[#E5E7EB] hover:text-[#0D9488] dark:hover:text-[#2DD4BF] transition-colors"
                    >
                      <span className="truncate">{link.label}</span>
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                    </a>
                  ))}
                  {contactSettings.academicEmail && (
                    <a
                      href={`mailto:${contactSettings.academicEmail}`}
                      className="flex items-center justify-between text-[#0D9488] dark:text-[#2DD4BF] hover:underline underline-offset-4 pt-1"
                    >
                      <span className="inline-flex min-w-0 items-center gap-1.5">
                        <Mail className="h-3.5 w-3.5 shrink-0" />
                        <span className="break-all">{contactSettings.academicEmail}</span>
                      </span>
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>
        </aside>

        {/* Right Column: Dynamic Narrative, Custom Essay Sections, Highlights & Platforms */}
        <div className="min-w-0 lg:col-span-8 space-y-10">
          {/* Primary Narrative / Research Statement */}
          {hasOpeningNarrative && (
            <section className="space-y-5 text-[16px] leading-[1.82] text-[#1F2937] dark:text-[#D1D5DB]">
              {aboutSettings.narrativeHeading?.trim() && (
                <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#111827] dark:text-[#F9FAFB] break-words">
                  {aboutSettings.narrativeHeading}
                </h2>
              )}

              {visibleNarrativeParagraphs.map((paragraph, idx) => (
                <p
                  key={idx}
                  className={idx === 0 ? 'editorial-dropcap break-words' : 'break-words'}
                >
                  {paragraph}
                </p>
              ))}

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate({ view: 'cv' })}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#111827] dark:bg-[#0D9488] px-5 py-2 text-xs font-medium text-white hover:bg-[#0D9488] dark:hover:bg-[#14B8A6] transition-colors"
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>View Full Academic CV</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate({ view: 'contact' })}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] px-5 py-2 text-xs font-medium text-[#111827] dark:text-[#F3F4F6] hover:border-[#0D9488] dark:hover:border-[#2DD4BF] transition-colors"
                >
                  <span>Ph.D. &amp; Research Inquiries</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </section>
          )}

          {/* Custom Narrative / Essay Sections (Rich Markdown) */}
          {visibleCustomSections.map((section) => (
            <section
              key={section.id}
              className="border-t border-[#E5E7EB] dark:border-[#262D38] pt-8 space-y-3"
            >
              {section.heading.trim() && (
                <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#111827] dark:text-[#F9FAFB] break-words">
                  {section.heading}
                </h2>
              )}
              {section.content.trim() && (
                <MarkdownContent content={section.content} disableDropcap />
              )}
            </section>
          ))}

          {/* Dynamic Highlights / Research & Team Blocks */}
          {visibleHighlights.map((block) => {
            const safeBlockImage = sanitizeImageUrl(block.imageUrl);
            const cleanItems = block.items.filter((item) => item.trim().length > 0);
            const internalRoute = parseInternalRoute(block.ctaUrl);
            const safeExternalCta =
              !internalRoute && block.ctaUrl ? sanitizeHref(block.ctaUrl) : null;

            return (
              <section
                key={block.id}
                className="rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] overflow-hidden"
              >
                <div
                  className={
                    safeBlockImage
                      ? 'grid grid-cols-1 md:grid-cols-12 items-stretch'
                      : 'block'
                  }
                >
                  {safeBlockImage && (
                    <div className="md:col-span-5">
                      <EditorialMedia
                        src={safeBlockImage}
                        alt={block.heading || block.eyebrow || 'Research highlight'}
                        category="Projects"
                        aspectClass="aspect-[4/3] md:aspect-auto md:h-full"
                        className="border-0 border-b md:border-b-0 md:border-r"
                      />
                    </div>
                  )}

                  <div
                    className={`${
                      safeBlockImage ? 'md:col-span-7' : ''
                    } p-6 sm:p-7 flex flex-col justify-between`}
                  >
                    <div>
                      {block.eyebrow.trim() && (
                        <p className="text-xs font-semibold text-[#D97706] dark:text-[#F59E0B] break-words">
                          {block.eyebrow}
                        </p>
                      )}
                      {block.heading.trim() && (
                        <h3 className="mt-1.5 font-serif text-xl sm:text-2xl font-semibold text-[#111827] dark:text-[#F9FAFB] break-words">
                          {block.heading}
                        </h3>
                      )}
                      {block.description.trim() && (
                        <p className="mt-2.5 text-sm leading-relaxed text-[#4B5563] dark:text-[#9CA3AF] break-words">
                          {block.description}
                        </p>
                      )}

                      {cleanItems.length > 0 && (
                        <ul className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-xs text-[#374151] dark:text-[#D1D5DB]">
                          {cleanItems.map((item, idx) => (
                            <li
                              key={`${item}-${idx}`}
                              className={
                                idx === 0
                                  ? 'font-semibold text-[#111827] dark:text-[#F9FAFB] break-words'
                                  : 'break-words'
                              }
                            >
                              {item}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    {block.ctaLabel?.trim() && (internalRoute || safeExternalCta) && (
                      <div className="mt-5 pt-4 border-t border-[#E5E7EB] dark:border-[#262D38]">
                        {internalRoute ? (
                          <button
                            type="button"
                            onClick={() => onNavigate(internalRoute)}
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0D9488] dark:text-[#2DD4BF] hover:underline underline-offset-4"
                          >
                            <span>{block.ctaLabel}</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        ) : (
                          safeExternalCta && (
                            <a
                              href={safeExternalCta}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0D9488] dark:text-[#2DD4BF] hover:underline underline-offset-4"
                            >
                              <span>{block.ctaLabel}</span>
                              <ArrowUpRight className="h-3.5 w-3.5" />
                            </a>
                          )
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </section>
            );
          })}

          {/* Dynamic Platforms Grid */}
          {visiblePlatforms.length > 0 && (
            <section className="border-t border-[#E5E7EB] dark:border-[#262D38] pt-8">
              {aboutSettings.platformsHeading?.trim() && (
                <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#111827] dark:text-[#F9FAFB] break-words">
                  {aboutSettings.platformsHeading}
                </h2>
              )}
              {aboutSettings.platformsSubtitle?.trim() && (
                <p className="mt-1.5 text-sm text-[#4B5563] dark:text-[#9CA3AF] break-words">
                  {aboutSettings.platformsSubtitle}
                </p>
              )}
              <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {visiblePlatforms.map((item, idx) => {
                  const safeUrl = sanitizeHref(item.url);
                  const displayDomain = extractDomainLabel(item.domain, item.url);
                  const cardContent = (
                    <>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-serif text-base font-semibold text-[#111827] dark:text-[#F9FAFB] group-hover:text-[#0D9488] dark:group-hover:text-[#2DD4BF] transition-colors break-words">
                          {item.name}
                        </span>
                        {safeUrl && (
                          <ArrowUpRight className="h-4 w-4 shrink-0 text-[#9CA3AF] group-hover:text-[#0D9488] dark:group-hover:text-[#2DD4BF]" />
                        )}
                      </div>
                      {displayDomain && (
                        <p className="mt-1 font-mono text-[11px] text-[#0D9488] dark:text-[#2DD4BF] break-all">
                          {displayDomain}
                        </p>
                      )}
                      {item.summary.trim() && (
                        <p className="mt-2 text-xs leading-relaxed text-[#4B5563] dark:text-[#9CA3AF] break-words">
                          {item.summary}
                        </p>
                      )}
                    </>
                  );

                  if (safeUrl) {
                    return (
                      <a
                        key={item.id || `${item.name}-${idx}`}
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] p-5 hover:border-[#0D9488] dark:hover:border-[#2DD4BF] transition-colors"
                      >
                        {cardContent}
                      </a>
                    );
                  }

                  return (
                    <div
                      key={item.id || `${item.name}-${idx}`}
                      className="rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] p-5"
                    >
                      {cardContent}
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
