import { useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Copy,
  Download,
  FileDown,
  Printer,
} from 'lucide-react';
import type { AppRoute, CvSettings, Post } from '../types/content';
import { formatPostDate } from '../services/postsService';
import { isSafeHttpUrl, sanitizeHref } from '../utils/url';

interface CvViewProps {
  cvSettings: CvSettings;
  posts: Post[];
  onNavigate: (route: AppRoute) => void;
}

export function CvView({ cvSettings, posts, onNavigate }: CvViewProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const liveResearchPosts = posts.filter((p) => p.category === 'Research');
  const safePdfUrl = isSafeHttpUrl(cvSettings.pdfUrl)
    ? cvSettings.pdfUrl.trim()
    : null;

  const handleCopyBibtex = async (id: string, bibtex: string) => {
    try {
      await navigator.clipboard.writeText(bibtex);
    } catch {
      const el = document.createElement('textarea');
      el.value = bibtex;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2200);
  };

  const handleDownloadBibtex = (filename: string, bibtex: string) => {
    const blob = new Blob([`${bibtex}\n`], {
      type: 'application/x-bibtex;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${filename}.bib`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-[940px] px-4 sm:px-6 lg:px-8 py-10 sm:py-14 cv-print-container">
      {/* Top Action Bar (Hidden in Print) */}
      <div className="no-print mb-8 flex flex-wrap items-center justify-between gap-4 rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
          <span className="font-semibold text-[#111827] dark:text-[#F9FAFB]">
            Curriculum Vitae
          </span>
          <span aria-hidden="true" className="text-[#9CA3AF]">
            ·
          </span>
          <span className="font-mono text-[#0D9488] dark:text-[#2DD4BF]">
            Last Updated: {cvSettings.lastUpdated}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {safePdfUrl && (
            <a
              href={safePdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-4 py-2 text-xs font-medium text-[#111827] dark:text-[#F3F4F6] hover:border-[#0D9488] transition-colors whitespace-nowrap shrink-0"
            >
              <FileDown className="h-4 w-4 text-[#0D9488] dark:text-[#2DD4BF]" />
              <span>Download PDF</span>
            </a>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-[#111827] dark:bg-[#0D9488] px-5 py-2 text-xs font-medium text-white hover:bg-[#0D9488] dark:hover:bg-[#14B8A6] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488]"
          >
            <Printer className="h-4 w-4" />
            <span>Print / Save as PDF</span>
          </button>
        </div>
      </div>

      {/* Print-Ready Academic CV Sheet */}
      <div className="rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] p-6 sm:p-10 lg:p-12 cv-sheet">
        {/* CV Header */}
        <header className="border-b border-[#111827]/20 dark:border-[#262D38] pb-7">
          <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2">
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-[#111827] dark:text-[#F9FAFB]">
              {cvSettings.fullName}{' '}
              {cvSettings.bengaliName && (
                <span className="block sm:inline font-normal text-lg sm:text-xl text-[#6B7280] dark:text-[#9CA3AF] sm:ml-1.5">
                  ({cvSettings.bengaliName})
                </span>
              )}
            </h1>
            <span className="hidden print:inline font-mono text-xs text-[#4B5563]">
              Updated {cvSettings.lastUpdated}
            </span>
          </div>

          <p className="mt-2.5 text-sm sm:text-[15px] font-medium text-[#1F2937] dark:text-[#E5E7EB]">
            {cvSettings.headline}
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[#4B5563] dark:text-[#9CA3AF]">
            {cvSettings.emails.map((addr, idx) => (
              <span key={addr} className="inline-flex items-center gap-3">
                {idx > 0 && <span aria-hidden="true">·</span>}
                <a
                  href={`mailto:${addr}`}
                  className="font-mono hover:text-[#0D9488] dark:hover:text-[#2DD4BF]"
                >
                  {addr}
                </a>
              </span>
            ))}
            {cvSettings.websites.map((rawUrl) => {
              const safeUrl = sanitizeHref(rawUrl);
              const display = rawUrl.replace(/^https?:\/\//, '');
              return (
                <span key={rawUrl} className="inline-flex items-center gap-3">
                  <span aria-hidden="true">·</span>
                  {safeUrl ? (
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono hover:text-[#0D9488] dark:hover:text-[#2DD4BF]"
                    >
                      {display}
                    </a>
                  ) : (
                    <span className="font-mono">{display}</span>
                  )}
                </span>
              );
            })}
          </div>
        </header>

        <div className="mt-8 space-y-10">
          {/* 1. Research Interests */}
          {cvSettings.researchInterestsSummary && (
            <section className="cv-section">
              <h2 className="font-serif text-xl font-semibold text-[#111827] dark:text-[#F9FAFB] border-b border-[#E5E7EB] dark:border-[#262D38] pb-2">
                Research Interests
              </h2>
              <p className="mt-3.5 text-sm sm:text-[15px] leading-relaxed text-[#374151] dark:text-[#D1D5DB]">
                {cvSettings.researchInterestsSummary}
              </p>
            </section>
          )}

          {/* 2. Education */}
          {cvSettings.education.length > 0 && (
            <section className="cv-section">
              <h2 className="font-serif text-xl font-semibold text-[#111827] dark:text-[#F9FAFB] border-b border-[#E5E7EB] dark:border-[#262D38] pb-2">
                Education
              </h2>
              <div className="mt-4 divide-y divide-[#E5E7EB] dark:divide-[#262D38]">
                {cvSettings.education.map((edu, idx) => (
                  <div
                    key={edu.id}
                    className="py-4 first:pt-0 last:pb-0 grid grid-cols-1 sm:grid-cols-12 gap-1.5 sm:gap-6"
                  >
                    <div
                      className={`sm:col-span-3 font-mono text-xs pt-0.5 tabular-nums ${
                        idx === 0
                          ? 'text-[#0D9488] dark:text-[#2DD4BF]'
                          : 'text-[#6B7280] dark:text-[#9CA3AF]'
                      }`}
                    >
                      {edu.period}
                    </div>
                    <div className="sm:col-span-9">
                      <h3 className="font-sans text-[15px] font-semibold text-[#111827] dark:text-[#F9FAFB]">
                        {edu.degree}
                      </h3>
                      <p className="mt-0.5 text-sm text-[#374151] dark:text-[#D1D5DB]">
                        {edu.institution}
                      </p>
                      {edu.details && (
                        <p className="mt-1.5 text-xs leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">
                          {edu.details}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 3. Publications & Preprints (Live Research Posts + Structured CV Publications) */}
          <section className="cv-section">
            <h2 className="font-serif text-xl font-semibold text-[#111827] dark:text-[#F9FAFB] border-b border-[#E5E7EB] dark:border-[#262D38] pb-2">
              Publications &amp; Preprints
            </h2>

            {liveResearchPosts.length > 0 ? (
              <ol className="mt-4 divide-y divide-[#E5E7EB] dark:divide-[#262D38]">
                {liveResearchPosts.map((paper, idx) => {
                  const safeExt = sanitizeHref(paper.external_url);
                  return (
                    <li
                      key={paper.id}
                      className="py-4 first:pt-0 last:pb-0 grid grid-cols-1 sm:grid-cols-12 gap-1.5 sm:gap-6"
                    >
                      <div className="sm:col-span-3 font-mono text-xs text-[#6B7280] dark:text-[#9CA3AF] pt-0.5 tabular-nums">
                        [P{idx + 1}] {formatPostDate(paper.created_at)}
                      </div>
                      <div className="sm:col-span-9">
                        <button
                          type="button"
                          onClick={() => onNavigate({ view: 'post', slug: paper.slug })}
                          className="text-left font-serif text-[17px] font-semibold leading-snug text-[#111827] dark:text-[#F9FAFB] hover:text-[#0D9488] dark:hover:text-[#2DD4BF] transition-colors"
                        >
                          {paper.title}
                        </button>
                        {paper.subtitle && (
                          <p className="mt-1 text-xs text-[#4B5563] dark:text-[#9CA3AF]">
                            {paper.subtitle}
                          </p>
                        )}
                        <div className="no-print mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium">
                          <button
                            type="button"
                            onClick={() => onNavigate({ view: 'post', slug: paper.slug })}
                            className="inline-flex items-center gap-1 text-[#0D9488] dark:text-[#2DD4BF] hover:underline underline-offset-4"
                          >
                            <span>Read Entry</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                          {safeExt && (
                            <a
                              href={safeExt}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[#374151] dark:text-[#D1D5DB] hover:text-[#0D9488] dark:hover:text-[#2DD4BF]"
                            >
                              <span>External Link</span>
                              <ArrowUpRight className="h-3.5 w-3.5" />
                            </a>
                          )}
                          {paper.bibtex && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleCopyBibtex(paper.id, paper.bibtex!)}
                                className="inline-flex items-center gap-1 text-[#374151] dark:text-[#D1D5DB] hover:text-[#0D9488] dark:hover:text-[#2DD4BF]"
                              >
                                {copiedId === paper.id ? (
                                  <>
                                    <Check className="h-3.5 w-3.5 text-[#0D9488] dark:text-[#2DD4BF]" />
                                    <span className="text-[#0D9488] dark:text-[#2DD4BF]">
                                      Copied!
                                    </span>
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
                                onClick={() =>
                                  handleDownloadBibtex(paper.slug, paper.bibtex!)
                                }
                                className="inline-flex items-center gap-1 text-[#374151] dark:text-[#D1D5DB] hover:text-[#0D9488] dark:hover:text-[#2DD4BF]"
                              >
                                <Download className="h-3.5 w-3.5" />
                                <span>.bib</span>
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <ol className="mt-4 divide-y divide-[#E5E7EB] dark:divide-[#262D38]">
                {cvSettings.publications.map((pub, idx) => {
                  const safeUrl = sanitizeHref(pub.url);
                  return (
                    <li
                      key={pub.id}
                      className="py-4 first:pt-0 last:pb-0 grid grid-cols-1 sm:grid-cols-12 gap-1.5 sm:gap-6"
                    >
                      <div className="sm:col-span-3 font-mono text-xs text-[#6B7280] dark:text-[#9CA3AF] pt-0.5 tabular-nums">
                        [P{idx + 1}] {pub.year}
                      </div>
                      <div className="sm:col-span-9">
                        <p className="font-serif text-[17px] font-semibold leading-snug text-[#111827] dark:text-[#F9FAFB]">
                          {pub.title}
                        </p>
                        <p className="mt-1 text-xs text-[#4B5563] dark:text-[#9CA3AF]">
                          <strong className="font-medium text-[#111827] dark:text-[#E5E7EB]">
                            {pub.authors}
                          </strong>
                          {pub.venue ? ` · ${pub.venue}` : ''}
                        </p>
                        {safeUrl && (
                          <p className="mt-1 font-mono text-[11px] text-[#0D9488] dark:text-[#2DD4BF] break-all">
                            {safeUrl}
                          </p>
                        )}
                        {(safeUrl || pub.bibtex) && (
                          <div className="no-print mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium">
                            {safeUrl && (
                              <a
                                href={safeUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[#0D9488] dark:text-[#2DD4BF] hover:underline underline-offset-4"
                              >
                                <span>View Publication</span>
                                <ArrowUpRight className="h-3.5 w-3.5" />
                              </a>
                            )}
                            {pub.bibtex && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleCopyBibtex(pub.id, pub.bibtex)}
                                  className="inline-flex items-center gap-1 text-[#374151] dark:text-[#D1D5DB] hover:text-[#0D9488] dark:hover:text-[#2DD4BF]"
                                >
                                  {copiedId === pub.id ? (
                                    <>
                                      <Check className="h-3.5 w-3.5 text-[#0D9488] dark:text-[#2DD4BF]" />
                                      <span className="text-[#0D9488] dark:text-[#2DD4BF]">
                                        Copied!
                                      </span>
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
                                  onClick={() => handleDownloadBibtex(pub.id, pub.bibtex)}
                                  className="inline-flex items-center gap-1 text-[#374151] dark:text-[#D1D5DB] hover:text-[#0D9488] dark:hover:text-[#2DD4BF]"
                                >
                                  <Download className="h-3.5 w-3.5" />
                                  <span>.bib</span>
                                </button>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>

          {/* 4. Honors & Competitions */}
          {cvSettings.honors.length > 0 && (
            <section className="cv-section">
              <h2 className="font-serif text-xl font-semibold text-[#111827] dark:text-[#F9FAFB] border-b border-[#E5E7EB] dark:border-[#262D38] pb-2">
                Honors &amp; Competitions
              </h2>
              <div className="mt-4 divide-y divide-[#E5E7EB] dark:divide-[#262D38]">
                {cvSettings.honors.map((hon, idx) => (
                  <div
                    key={hon.id}
                    className="py-4 first:pt-0 last:pb-0 grid grid-cols-1 sm:grid-cols-12 gap-1.5 sm:gap-6"
                  >
                    <div
                      className={`sm:col-span-3 font-mono text-xs pt-0.5 tabular-nums ${
                        idx === 0
                          ? 'text-[#D97706] dark:text-[#F59E0B]'
                          : 'text-[#6B7280] dark:text-[#9CA3AF]'
                      }`}
                    >
                      {hon.period}
                    </div>
                    <div className="sm:col-span-9">
                      <h3 className="font-sans text-[15px] font-semibold text-[#111827] dark:text-[#F9FAFB]">
                        {hon.title}
                      </h3>
                      {hon.organization && (
                        <p className="mt-0.5 text-sm text-[#374151] dark:text-[#D1D5DB]">
                          {hon.organization}
                        </p>
                      )}
                      {hon.details && (
                        <p className="mt-1.5 text-xs leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">
                          {hon.details}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 5. Research & Engineering Experience */}
          {cvSettings.experience.length > 0 && (
            <section className="cv-section">
              <h2 className="font-serif text-xl font-semibold text-[#111827] dark:text-[#F9FAFB] border-b border-[#E5E7EB] dark:border-[#262D38] pb-2">
                Research &amp; Engineering Experience
              </h2>
              <div className="mt-4 divide-y divide-[#E5E7EB] dark:divide-[#262D38]">
                {cvSettings.experience.map((exp, idx) => {
                  const safeUrl = sanitizeHref(exp.url);
                  return (
                    <div
                      key={exp.id}
                      className="py-4 first:pt-0 last:pb-0 grid grid-cols-1 sm:grid-cols-12 gap-1.5 sm:gap-6"
                    >
                      <div
                        className={`sm:col-span-3 font-mono text-xs pt-0.5 tabular-nums ${
                          idx === 0
                            ? 'text-[#0D9488] dark:text-[#2DD4BF]'
                            : 'text-[#6B7280] dark:text-[#9CA3AF]'
                        }`}
                      >
                        {exp.period}
                      </div>
                      <div className="sm:col-span-9">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="font-sans text-[15px] font-semibold text-[#111827] dark:text-[#F9FAFB]">
                            {exp.role}
                            {exp.organization ? ` — ${exp.organization}` : ''}
                          </h3>
                          {safeUrl && (
                            <a
                              href={safeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 font-mono text-xs text-[#0D9488] dark:text-[#2DD4BF] hover:underline"
                            >
                              <span>{safeUrl.replace(/^https?:\/\//, '')}</span>
                              <ArrowUpRight className="h-3 w-3 no-print" />
                            </a>
                          )}
                        </div>
                        {exp.bullets.length > 0 && (
                          <ul className="mt-2.5 space-y-2 pl-4 list-disc text-sm leading-relaxed text-[#4B5563] dark:text-[#9CA3AF] marker:text-[#0D9488]">
                            {exp.bullets.map((bullet, bIdx) => (
                              <li key={bIdx}>{bullet}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* 6. Technical Skills */}
          {cvSettings.skillGroups.length > 0 && (
            <section className="cv-section">
              <h2 className="font-serif text-xl font-semibold text-[#111827] dark:text-[#F9FAFB] border-b border-[#E5E7EB] dark:border-[#262D38] pb-2">
                Technical Skills
              </h2>
              <dl className="mt-4 divide-y divide-[#E5E7EB] dark:divide-[#262D38] text-sm">
                {cvSettings.skillGroups.map((group) => (
                  <div
                    key={group.id}
                    className="py-3 first:pt-0 last:pb-0 grid grid-cols-1 sm:grid-cols-12 gap-1.5 sm:gap-6"
                  >
                    <dt className="sm:col-span-3 font-medium text-[#111827] dark:text-[#F3F4F6]">
                      {group.category}
                    </dt>
                    <dd className="sm:col-span-9 text-[#4B5563] dark:text-[#9CA3AF]">
                      {group.skills.join(', ')}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
