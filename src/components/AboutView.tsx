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

  // Strictly respect empty Bengali Name — never fall back to stale or hardcoded values
  const bengaliName = (aboutSettings.bengaliName ?? '').trim();
  const siteTag = (aboutSettings.siteTag ?? '').trim();
  const headerSubline = [bengaliName, siteTag].filter(Boolean).join(' · ');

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

  return (
    <div className="mx-auto max-w-[1160px] px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
      {/* Authoritative Monograph Masthead */}
      <header className="border-b border-[#E5E7EB] dark:border-[#262D38] pb-7 sm:pb-9">
        {aboutSettings.eyebrow?.trim() && (
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#0D9488] dark:text-[#2DD4BF]">
            {aboutSettings.eyebrow}
          </p>
        )}
        <h1 className="mt-2.5 font-serif text-3xl sm:text-[2.9rem] font-semibold leading-[1.1] tracking-tight text-[#111827] dark:text-[#F9FAFB] break-words">
          {aboutSettings.heading || cardDisplayName}
        </h1>
        {headerSubline && (
          <p className="mt-3 font-serif text-base sm:text-lg italic text-[#6B7280] dark:text-[#9CA3AF] break-words">
            {headerSubline}
          </p>
        )}
      </header>

      {/* Editorial Two-Column Researcher Monograph Layout */}
      <div className="mt-10 sm:mt-12 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        {/* Left Column: Prominent Portrait Card, Academic Credentials & Verified Profile Links */}
        <aside className="min-w-0 lg:col-span-4 lg:sticky lg:top-24">
          <div className="rounded-lg border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            {/* Large, Full-Width Portrait Photograph or Editorial Monogram Fallback */}
            {showAvatarPhoto && safeAvatar ? (
              <div className="relative w-full aspect-[4/4.6] overflow-hidden bg-[#ECEAE4] dark:bg-[#19202B] border-b border-[#E5E7EB] dark:border-[#262D38]">
                <img
                  src={safeAvatar}
                  alt={`${cardDisplayName} portrait`}
                  referrerPolicy="no-referrer"
                  loading="eager"
                  decoding="async"
                  onError={() => setAvatarFailed(true)}
                  className="h-full w-full object-cover object-top"
                />
              </div>
            ) : (
              <div className="relative flex w-full aspect-[4/3] items-center justify-center bg-[#111827] dark:bg-[#0B0F17] border-b border-[#E5E7EB] dark:border-[#262D38]">
                <div className="absolute inset-x-0 top-0 h-1 bg-[#0D9488]" />
                <div
                  aria-hidden="true"
                  className="flex h-24 w-24 items-center justify-center rounded-md border border-white/15 bg-[#19212E] font-serif text-4xl font-semibold tracking-tight text-[#FAF9F6]"
                >
                  {aboutSettings.monogram?.trim() || 'MN'}
                </div>
              </div>
            )}

            {/* Identity Header Block */}
            <div className="px-6 pt-6 pb-5 border-b border-[#E5E7EB] dark:border-[#262D38]">
              {cardDisplayName && (
                <h2 className="font-serif text-[1.4rem] leading-snug font-semibold tracking-tight text-[#111827] dark:text-[#F9FAFB] break-words">
                  {cardDisplayName}
                </h2>
              )}
              {bengaliName && (
                <p className="mt-1 text-xs text-[#6B7280] dark:text-[#9CA3AF] break-words">
                  {bengaliName}
                </p>
              )}
              {aboutSettings.affiliationShort.trim() && (
                <p className="mt-2 font-mono text-[11px] font-medium tracking-wide text-[#0D9488] dark:text-[#2DD4BF] break-words">
                  {aboutSettings.affiliationShort}
                </p>
              )}
            </div>

            {/* Scannable Academic & Affiliation Credentials */}
            <div className="p-6">
              {(hasAffiliation || hasOrganization || hasPhdTarget || hasLocation) && (
                <dl className="divide-y divide-[#E5E7EB] dark:divide-[#262D38] text-xs">
                  {hasAffiliation && (
                    <div className="py-3.5 first:pt-0">
                      <dt className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#6B7280] dark:text-[#9CA3AF]">
                        Academic Status
                      </dt>
                      {aboutSettings.affiliationDetail.trim() ? (
                        <dd className="mt-1.5 leading-relaxed text-[#1F2937] dark:text-[#E5E7EB] break-words">
                          {aboutSettings.affiliationDetail}
                        </dd>
                      ) : (
                        <dd className="mt-1.5 font-medium text-[#111827] dark:text-[#F3F4F6] break-words">
                          {aboutSettings.affiliationShort}
                        </dd>
                      )}
                    </div>
                  )}

                  {hasOrganization && (
                    <div className="py-3.5 first:pt-0">
                      <dt className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#6B7280] dark:text-[#9CA3AF]">
                        Organization
                      </dt>
                      {aboutSettings.organizationName.trim() && (
                        <dd className="mt-1.5 font-semibold text-[#111827] dark:text-[#F3F4F6] break-words">
                          {aboutSettings.organizationName}
                        </dd>
                      )}
                      {aboutSettings.organizationDetail.trim() && (
                        <dd className="mt-0.5 leading-relaxed text-[#4B5563] dark:text-[#9CA3AF] break-words">
                          {aboutSettings.organizationDetail}
                        </dd>
                      )}
                    </div>
                  )}

                  {hasPhdTarget && (
                    <div className="py-3.5 first:pt-0">
                      <dt className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#6B7280] dark:text-[#9CA3AF]">
                        Graduate Research Target
                      </dt>
                      {aboutSettings.phdTargetTitle.trim() && (
                        <dd className="mt-1.5 font-semibold text-[#0D9488] dark:text-[#2DD4BF] break-words">
                          {aboutSettings.phdTargetTitle}
                        </dd>
                      )}
                      {aboutSettings.phdTargetDetail.trim() && (
                        <dd className="mt-0.5 leading-relaxed text-[#4B5563] dark:text-[#9CA3AF] break-words">
                          {aboutSettings.phdTargetDetail}
                        </dd>
                      )}
                    </div>
                  )}

                  {hasLocation && (
                    <div className="py-3.5 last:pb-0">
                      <dt className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#6B7280] dark:text-[#9CA3AF]">
                        Location
                      </dt>
                      <dd className="mt-1.5 text-[#111827] dark:text-[#F3F4F6] break-words">
                        {aboutSettings.location}
                      </dd>
                    </div>
                  )}
                </dl>
              )}

              {/* Verified Scholarly & Engineering Links */}
              {(visibleProfileLinks.length > 0 || contactSettings.academicEmail) && (
                <div className="mt-5 border-t border-[#E5E7EB] dark:border-[#262D38] pt-5">
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#6B7280] dark:text-[#9CA3AF] mb-2.5">
                    Profiles &amp; Contact
                  </p>
                  <div className="divide-y divide-[#F1EFE9] dark:divide-[#1E2530] text-xs font-medium">
                    {visibleProfileLinks.map((link) => (
                      <a
                        key={link.id || `${link.label}-${link.url}`}
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between gap-2 py-2 first:pt-0 text-[#111827] dark:text-[#E5E7EB] hover:text-[#0D9488] dark:hover:text-[#2DD4BF] transition-colors"
                      >
                        <span className="truncate">{link.label}</span>
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#9CA3AF]" />
                      </a>
                    ))}
                    {contactSettings.academicEmail && (
                      <a
                        href={`mailto:${contactSettings.academicEmail}`}
                        className="flex items-center justify-between gap-2 pt-2.5 text-[#0D9488] dark:text-[#2DD4BF] hover:underline underline-offset-4"
                      >
                        <span className="inline-flex min-w-0 items-center gap-1.5">
                          <Mail className="h-3.5 w-3.5 shrink-0" />
                          <span className="font-mono text-[11px] break-all">
                            {contactSettings.academicEmail}
                          </span>
                        </span>
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </aside>

        {/* Right Column: Research Statement, Custom Essay Sections, Highlights & Platforms */}
        <div className="min-w-0 lg:col-span-8 space-y-12">
          {/* Primary Research Statement / Narrative */}
          {hasOpeningNarrative && (
            <section className="space-y-5 text-[16px] sm:text-[16.5px] leading-[1.85] text-[#1F2937] dark:text-[#D1D5DB]">
              {aboutSettings.narrativeHeading?.trim() && (
                <h2 className="font-serif text-2xl sm:text-[1.95rem] font-semibold leading-[1.2] tracking-tight text-[#111827] dark:text-[#F9FAFB] break-words">
                  {aboutSettings.narrativeHeading}
                </h2>
              )}

              <div className="space-y-5">
                {visibleNarrativeParagraphs.map((paragraph, idx) => (
                  <p
                    key={idx}
                    className={
                      idx === 0 ? 'editorial-dropcap break-words' : 'break-words'
                    }
                  >
                    {paragraph}
                  </p>
                ))}
              </div>

              <div className="pt-3 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate({ view: 'cv' })}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#111827] dark:bg-[#0D9488] px-5 py-2.5 text-xs font-medium text-white hover:bg-[#0D9488] dark:hover:bg-[#14B8A6] transition-colors"
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>View Academic CV</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate({ view: 'contact' })}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] px-5 py-2.5 text-xs font-medium text-[#111827] dark:text-[#F3F4F6] hover:border-[#0D9488] dark:hover:border-[#2DD4BF] transition-colors"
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
              className="border-t border-[#E5E7EB] dark:border-[#262D38] pt-9 space-y-3"
            >
              {section.heading.trim() && (
                <h2 className="font-serif text-xl sm:text-2xl font-semibold tracking-tight text-[#111827] dark:text-[#F9FAFB] break-words">
                  {section.heading}
                </h2>
              )}
              {section.content.trim() && (
                <MarkdownContent content={section.content} disableDropcap />
              )}
            </section>
          ))}

          {/* Research Milestones & Team Highlights */}
          {visibleHighlights.length > 0 && (
            <div className="space-y-6">
              {visibleHighlights.map((block) => {
                const safeBlockImage = sanitizeImageUrl(block.imageUrl);
                const cleanItems = block.items.filter((item) => item.trim().length > 0);
                const internalRoute = parseInternalRoute(block.ctaUrl);
                const safeExternalCta =
                  !internalRoute && block.ctaUrl ? sanitizeHref(block.ctaUrl) : null;

                return (
                  <section
                    key={block.id}
                    className="rounded-lg border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
                  >
                    <div
                      className={
                        safeBlockImage
                          ? 'grid grid-cols-1 md:grid-cols-12 items-stretch'
                          : 'border-l-[3px] border-l-[#0D9488] dark:border-l-[#2DD4BF]'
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
                        } p-6 sm:p-8 flex flex-col justify-between`}
                      >
                        <div>
                          {block.eyebrow.trim() && (
                            <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#D97706] dark:text-[#F59E0B] break-words">
                              {block.eyebrow}
                            </p>
                          )}
                          {block.heading.trim() && (
                            <h3 className="mt-2 font-serif text-xl sm:text-2xl font-semibold tracking-tight text-[#111827] dark:text-[#F9FAFB] break-words">
                              {block.heading}
                            </h3>
                          )}
                          {block.description.trim() && (
                            <p className="mt-3 text-sm leading-relaxed text-[#4B5563] dark:text-[#9CA3AF] break-words">
                              {block.description}
                            </p>
                          )}

                          {cleanItems.length > 0 && (
                            <ul className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 border-t border-[#F1EFE9] dark:border-[#1E2530] pt-4 text-xs text-[#374151] dark:text-[#D1D5DB]">
                              {cleanItems.map((item, idx) => (
                                <li
                                  key={`${item}-${idx}`}
                                  className={`flex items-start gap-2 break-words ${
                                    idx === 0
                                      ? 'font-semibold text-[#111827] dark:text-[#F9FAFB]'
                                      : ''
                                  }`}
                                >
                                  <span
                                    aria-hidden="true"
                                    className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#0D9488] dark:bg-[#2DD4BF]"
                                  />
                                  <span>{item}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>

                        {block.ctaLabel?.trim() && (internalRoute || safeExternalCta) && (
                          <div className="mt-6 pt-4 border-t border-[#E5E7EB] dark:border-[#262D38]">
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
            </div>
          )}

          {/* MukiSoft Technology Platforms Grid */}
          {visiblePlatforms.length > 0 && (
            <section className="border-t border-[#E5E7EB] dark:border-[#262D38] pt-9">
              {aboutSettings.platformsHeading?.trim() && (
                <h2 className="font-serif text-xl sm:text-2xl font-semibold tracking-tight text-[#111827] dark:text-[#F9FAFB] break-words">
                  {aboutSettings.platformsHeading}
                </h2>
              )}
              {aboutSettings.platformsSubtitle?.trim() && (
                <p className="mt-2 text-sm text-[#4B5563] dark:text-[#9CA3AF] break-words">
                  {aboutSettings.platformsSubtitle}
                </p>
              )}
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {visiblePlatforms.map((item, idx) => {
                  const safeUrl = sanitizeHref(item.url);
                  const displayDomain = extractDomainLabel(item.domain, item.url);
                  const cardContent = (
                    <>
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-serif text-[1.05rem] font-semibold text-[#111827] dark:text-[#F9FAFB] group-hover:text-[#0D9488] dark:group-hover:text-[#2DD4BF] transition-colors break-words">
                          {item.name}
                        </span>
                        {safeUrl && (
                          <ArrowUpRight className="h-4 w-4 mt-0.5 shrink-0 text-[#9CA3AF] group-hover:text-[#0D9488] dark:group-hover:text-[#2DD4BF] transition-colors" />
                        )}
                      </div>
                      {displayDomain && (
                        <p className="mt-1 font-mono text-[11px] text-[#0D9488] dark:text-[#2DD4BF] break-all">
                          {displayDomain}
                        </p>
                      )}
                      {item.summary.trim() && (
                        <p className="mt-2.5 text-xs leading-relaxed text-[#4B5563] dark:text-[#9CA3AF] break-words">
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
                        className="group flex flex-col rounded-lg border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] p-5 sm:p-6 hover:border-[#0D9488] dark:hover:border-[#2DD4BF] transition-colors"
                      >
                        {cardContent}
                      </a>
                    );
                  }

                  return (
                    <div
                      key={item.id || `${item.name}-${idx}`}
                      className="flex flex-col rounded-lg border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] p-5 sm:p-6"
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
