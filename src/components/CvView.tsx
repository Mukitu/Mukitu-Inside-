import { useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Code2,
  Copy,
  Download,
  FileDown,
  Printer,
} from 'lucide-react';
import type { AppRoute, CvSettings, Post } from '../types/content';
import { formatPostDate } from '../services/postsService';
import { downloadTexFile, generateLatexFromStructuredCv } from '../utils/latexCv';
import { isSafeHttpUrl, sanitizeHref } from '../utils/url';
import { LatexCvRenderer } from './LatexCvRenderer';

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

  const isLatexMode =
    cvSettings.renderMode === 'latex' && Boolean(cvSettings.latexSource?.trim());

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

  const handleDownloadTex = () => {
    const tex =
      isLatexMode && cvSettings.latexSource.trim()
        ? cvSettings.latexSource
        : generateLatexFromStructuredCv(cvSettings);
    const baseName = `${cvSettings.fullName.replace(/\s+/g, '_')}_CV`;
    downloadTexFile(baseName, tex);
  };

  return (
    <div className="mx-auto max-w-[920px] px-3 sm:px-6 lg:px-8 py-8 sm:py-14 cv-print-container">
      {/* Top Action Bar (Hidden in Print) */}
      <div className="no-print mb-6 sm:mb-7 flex flex-wrap items-center justify-between gap-3 sm:gap-4 rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] px-4 sm:px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
          <span className="font-semibold text-[#111827] dark:text-[#F9FAFB]">
            Curriculum Vitae
          </span>
          <span aria-hidden="true" className="text-[#9CA3AF]">
            ·
          </span>
          <span className="font-mono text-[#0D9488] dark:text-[#2DD4BF]">
            Updated {cvSettings.lastUpdated}
          </span>
          {isLatexMode && (
            <>
              <span aria-hidden="true" className="text-[#9CA3AF]">
                ·
              </span>
              <span className="font-mono text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
                LaTeX Typeset
              </span>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadTex}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3.5 py-1.5 text-xs font-medium text-[#111827] dark:text-[#F3F4F6] hover:border-[#0D9488] transition-colors whitespace-nowrap shrink-0"
          >
            <Code2 className="h-3.5 w-3.5 text-[#0D9488] dark:text-[#2DD4BF]" />
            <span>Download .tex</span>
          </button>

          {safePdfUrl && (
            <a
              href={safePdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3.5 py-1.5 text-xs font-medium text-[#111827] dark:text-[#F3F4F6] hover:border-[#0D9488] transition-colors whitespace-nowrap shrink-0"
            >
              <FileDown className="h-3.5 w-3.5 text-[#0D9488] dark:text-[#2DD4BF]" />
              <span>Download PDF</span>
            </a>
          )}

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#111827] dark:bg-[#0D9488] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#0D9488] dark:hover:bg-[#14B8A6] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488]"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Print / Save as PDF</span>
          </button>
        </div>
      </div>

      {/* Authentic LaTeX / Overleaf Academic CV Sheet */}
      <div className="max-w-full overflow-hidden rounded-sm border border-[#D1D5DB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#12171E] p-4 sm:p-10 lg:p-14 shadow-[0_1px_3px_rgba(0,0,0,0.04)] cv-sheet">
        {isLatexMode ? (
          <LatexCvRenderer source={cvSettings.latexSource} />
        ) : (
          <div className="latex-cv-paper text-[14px] sm:text-[14.5px] leading-[1.52] text-[#1F2937] dark:text-[#E5E7EB] print:text-[#111827] break-words">
            {/* Centered Classic LaTeX Header */}
            <header className="cv-sheet-header text-center pb-4 border-b border-[#111827]/25 dark:border-[#4B5563]/60 print:border-[#111827]/35">
              <h1 className="text-[1.6rem] sm:text-[2.15rem] font-bold tracking-tight text-[#111827] dark:text-[#F9FAFB] print:text-[#111827] break-words">
                {cvSettings.fullName}
                {cvSettings.bengaliName && (
                  <span className="block sm:inline font-normal text-base sm:text-lg text-[#4B5563] dark:text-[#9CA3AF] print:text-[#4B5563] sm:ml-2">
                    ({cvSettings.bengaliName})
                  </span>
                )}
              </h1>

              {cvSettings.headline && (
                <p className="mt-1.5 text-[13px] sm:text-[13.5px] italic text-[#374151] dark:text-[#CBD5E1] print:text-[#374151] break-words">
                  {cvSettings.headline}
                </p>
              )}

              <div className="mt-2.5 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-[12px] sm:text-[12.5px] text-[#374151] dark:text-[#CBD5E1] print:text-[#1F2937]">
                {cvSettings.location && <span>{cvSettings.location}</span>}
                {cvSettings.emails.map((addr) => (
                  <span key={addr} className="inline-flex max-w-full items-center gap-2">
                    <span aria-hidden="true">·</span>
                    <a
                      href={`mailto:${addr}`}
                      className="text-[#0F766E] dark:text-[#2DD4BF] print:text-[#111827] hover:underline underline-offset-2 break-all"
                    >
                      {addr}
                    </a>
                  </span>
                ))}
                {cvSettings.websites.map((rawUrl) => {
                  const safeUrl = sanitizeHref(rawUrl);
                  const display = rawUrl.replace(/^https?:\/\//, '');
                  return (
                    <span key={rawUrl} className="inline-flex max-w-full items-center gap-2">
                      <span aria-hidden="true">·</span>
                      {safeUrl ? (
                        <a
                          href={safeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#0F766E] dark:text-[#2DD4BF] print:text-[#111827] hover:underline underline-offset-2 break-all"
                        >
                          {display}
                        </a>
                      ) : (
                        <span className="break-all">{display}</span>
                      )}
                    </span>
                  );
                })}
              </div>
            </header>

            <div className="mt-6 space-y-6">
              {/* 1. Research Interests */}
              {cvSettings.researchInterestsSummary && (
                <section className="cv-section">
                  <h2 className="cv-latex-section-heading pb-1 text-[13.5px] font-bold uppercase tracking-[0.11em] text-[#111827] dark:text-[#F9FAFB] print:text-[#111827] border-b-[1.5px] border-[#111827] dark:border-[#9CA3AF] print:border-[#111827]">
                    Research Interests
                  </h2>
                  <p className="mt-2.5 text-[14px] leading-[1.58] text-[#1F2937] dark:text-[#E5E7EB] print:text-[#111827]">
                    {cvSettings.researchInterestsSummary}
                  </p>
                </section>
              )}

              {/* 2. Education */}
              {cvSettings.education.length > 0 && (
                <section className="cv-section">
                  <h2 className="cv-latex-section-heading pb-1 text-[13.5px] font-bold uppercase tracking-[0.11em] text-[#111827] dark:text-[#F9FAFB] print:text-[#111827] border-b-[1.5px] border-[#111827] dark:border-[#9CA3AF] print:border-[#111827]">
                    Education
                  </h2>
                  <div className="mt-3 space-y-3.5">
                    {cvSettings.education.map((edu) => (
                      <div key={edu.id} className="space-y-0.5">
                        <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-0.5 sm:gap-4">
                          <h3 className="text-[14.5px] font-bold text-[#111827] dark:text-[#F9FAFB] print:text-[#111827]">
                            {edu.institution}
                          </h3>
                          <span className="shrink-0 text-[13px] italic text-[#374151] dark:text-[#CBD5E1] print:text-[#374151] tabular-nums">
                            {edu.period}
                          </span>
                        </div>
                        <p className="text-[14px] italic text-[#1F2937] dark:text-[#D1D5DB] print:text-[#1F2937]">
                          {edu.degree}
                        </p>
                        {edu.details && (
                          <p className="pt-0.5 text-[13.5px] leading-[1.5] text-[#374151] dark:text-[#CBD5E1] print:text-[#374151]">
                            {edu.details}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* 3. Publications & Preprints */}
              <section className="cv-section">
                <h2 className="cv-latex-section-heading pb-1 text-[13.5px] font-bold uppercase tracking-[0.11em] text-[#111827] dark:text-[#F9FAFB] print:text-[#111827] border-b-[1.5px] border-[#111827] dark:border-[#9CA3AF] print:border-[#111827]">
                  Publications &amp; Preprints
                </h2>

                {liveResearchPosts.length > 0 ? (
                  <ol className="mt-3 space-y-3.5">
                    {liveResearchPosts.map((paper, idx) => {
                      const safeExt = sanitizeHref(paper.external_url);
                      return (
                        <li key={paper.id} className="space-y-1">
                          <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-0.5 sm:gap-4">
                            <div className="min-w-0">
                              <span className="font-mono text-[12px] text-[#4B5563] dark:text-[#9CA3AF] print:text-[#374151] mr-2">
                                [{idx + 1}]
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  onNavigate({ view: 'post', slug: paper.slug })
                                }
                                className="inline text-left font-bold text-[#111827] dark:text-[#F9FAFB] print:text-[#111827] hover:text-[#0D9488] dark:hover:text-[#2DD4BF] transition-colors"
                              >
                                {paper.title}
                              </button>
                            </div>
                            <span className="shrink-0 text-[13px] italic text-[#374151] dark:text-[#CBD5E1] print:text-[#374151] tabular-nums">
                              {formatPostDate(paper.created_at)}
                            </span>
                          </div>
                          {paper.subtitle && (
                            <p className="pl-7 text-[13.5px] italic text-[#374151] dark:text-[#CBD5E1] print:text-[#374151]">
                              {cvSettings.fullName} · {paper.subtitle}
                            </p>
                          )}
                          <div className="no-print pl-7 pt-0.5 flex flex-wrap items-center gap-x-4 gap-y-1 font-sans text-[11.5px] font-medium">
                            <button
                              type="button"
                              onClick={() =>
                                onNavigate({ view: 'post', slug: paper.slug })
                              }
                              className="inline-flex items-center gap-1 text-[#0D9488] dark:text-[#2DD4BF] hover:underline underline-offset-4"
                            >
                              <span>Read Entry</span>
                              <ArrowRight className="h-3 w-3" />
                            </button>
                            {safeExt && (
                              <a
                                href={safeExt}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[#374151] dark:text-[#D1D5DB] hover:text-[#0D9488] dark:hover:text-[#2DD4BF]"
                              >
                                <span>Paper Link</span>
                                <ArrowUpRight className="h-3 w-3" />
                              </a>
                            )}
                            {paper.bibtex && (
                              <>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleCopyBibtex(paper.id, paper.bibtex!)
                                  }
                                  className="inline-flex items-center gap-1 text-[#374151] dark:text-[#D1D5DB] hover:text-[#0D9488] dark:hover:text-[#2DD4BF]"
                                >
                                  {copiedId === paper.id ? (
                                    <>
                                      <Check className="h-3 w-3 text-[#0D9488] dark:text-[#2DD4BF]" />
                                      <span className="text-[#0D9488] dark:text-[#2DD4BF]">
                                        Copied!
                                      </span>
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="h-3 w-3" />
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
                                  <Download className="h-3 w-3" />
                                  <span>.bib</span>
                                </button>
                              </>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                ) : (
                  <ol className="mt-3 space-y-3.5">
                    {cvSettings.publications.map((pub, idx) => {
                      const safeUrl = sanitizeHref(pub.url);
                      return (
                        <li key={pub.id} className="space-y-0.5">
                          <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-0.5 sm:gap-4">
                            <div className="min-w-0">
                              <span className="font-mono text-[12px] text-[#4B5563] dark:text-[#9CA3AF] print:text-[#374151] mr-2">
                                [{idx + 1}]
                              </span>
                              <span className="font-bold text-[#111827] dark:text-[#F9FAFB] print:text-[#111827]">
                                {pub.title}
                              </span>
                            </div>
                            <span className="shrink-0 text-[13px] italic text-[#374151] dark:text-[#CBD5E1] print:text-[#374151] tabular-nums">
                              {pub.year}
                            </span>
                          </div>
                          <p className="pl-7 text-[13.5px] text-[#374151] dark:text-[#CBD5E1] print:text-[#374151]">
                            <span className="font-medium text-[#111827] dark:text-[#F3F4F6] print:text-[#111827]">
                              {pub.authors}
                            </span>
                            {pub.venue && (
                              <>
                                {' · '}
                                <em className="italic">{pub.venue}</em>
                              </>
                            )}
                          </p>
                          {safeUrl && (
                            <p className="pl-7 font-mono text-[11.5px] text-[#0F766E] dark:text-[#2DD4BF] print:text-[#374151] break-all">
                              {safeUrl}
                            </p>
                          )}
                          {(safeUrl || pub.bibtex) && (
                            <div className="no-print pl-7 pt-1 flex flex-wrap items-center gap-x-4 gap-y-1 font-sans text-[11.5px] font-medium">
                              {safeUrl && (
                                <a
                                  href={safeUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-[#0D9488] dark:text-[#2DD4BF] hover:underline underline-offset-4"
                                >
                                  <span>View Publication</span>
                                  <ArrowUpRight className="h-3 w-3" />
                                </a>
                              )}
                              {pub.bibtex && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleCopyBibtex(pub.id, pub.bibtex)
                                    }
                                    className="inline-flex items-center gap-1 text-[#374151] dark:text-[#D1D5DB] hover:text-[#0D9488] dark:hover:text-[#2DD4BF]"
                                  >
                                    {copiedId === pub.id ? (
                                      <>
                                        <Check className="h-3 w-3 text-[#0D9488] dark:text-[#2DD4BF]" />
                                        <span className="text-[#0D9488] dark:text-[#2DD4BF]">
                                          Copied!
                                        </span>
                                      </>
                                    ) : (
                                      <>
                                        <Copy className="h-3 w-3" />
                                        <span>Copy BibTeX</span>
                                      </>
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleDownloadBibtex(pub.id, pub.bibtex)
                                    }
                                    className="inline-flex items-center gap-1 text-[#374151] dark:text-[#D1D5DB] hover:text-[#0D9488] dark:hover:text-[#2DD4BF]"
                                  >
                                    <Download className="h-3 w-3" />
                                    <span>.bib</span>
                                  </button>
                                </>
                              )}
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ol>
                )}
              </section>

              {/* 4. Honors & Competitions */}
              {cvSettings.honors.length > 0 && (
                <section className="cv-section">
                  <h2 className="cv-latex-section-heading pb-1 text-[13.5px] font-bold uppercase tracking-[0.11em] text-[#111827] dark:text-[#F9FAFB] print:text-[#111827] border-b-[1.5px] border-[#111827] dark:border-[#9CA3AF] print:border-[#111827]">
                    Honors &amp; Competitions
                  </h2>
                  <div className="mt-3 space-y-3">
                    {cvSettings.honors.map((hon) => (
                      <div key={hon.id} className="space-y-0.5">
                        <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-0.5 sm:gap-4">
                          <h3 className="text-[14.5px] font-bold text-[#111827] dark:text-[#F9FAFB] print:text-[#111827]">
                            {hon.title}
                          </h3>
                          <span className="shrink-0 text-[13px] italic text-[#374151] dark:text-[#CBD5E1] print:text-[#374151] tabular-nums">
                            {hon.period}
                          </span>
                        </div>
                        {hon.organization && (
                          <p className="text-[13.5px] italic text-[#374151] dark:text-[#CBD5E1] print:text-[#374151]">
                            {hon.organization}
                          </p>
                        )}
                        {hon.details && (
                          <p className="text-[13.5px] text-[#374151] dark:text-[#CBD5E1] print:text-[#374151]">
                            {hon.details}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* 5. Research & Engineering Experience */}
              {cvSettings.experience.length > 0 && (
                <section className="cv-section">
                  <h2 className="cv-latex-section-heading pb-1 text-[13.5px] font-bold uppercase tracking-[0.11em] text-[#111827] dark:text-[#F9FAFB] print:text-[#111827] border-b-[1.5px] border-[#111827] dark:border-[#9CA3AF] print:border-[#111827]">
                    Research &amp; Engineering Experience
                  </h2>
                  <div className="mt-3 space-y-4">
                    {cvSettings.experience.map((exp) => {
                      const safeUrl = sanitizeHref(exp.url);
                      return (
                        <div key={exp.id} className="space-y-1">
                          <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-0.5 sm:gap-4">
                            <h3 className="text-[14.5px] font-bold text-[#111827] dark:text-[#F9FAFB] print:text-[#111827]">
                              {exp.role}
                              {exp.organization && (
                                <span className="font-normal">
                                  {' — '}
                                  {safeUrl ? (
                                    <a
                                      href={safeUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="italic text-[#0F766E] dark:text-[#2DD4BF] print:text-[#111827] hover:underline underline-offset-2"
                                    >
                                      {exp.organization}
                                    </a>
                                  ) : (
                                    <em className="italic">{exp.organization}</em>
                                  )}
                                </span>
                              )}
                            </h3>
                            <span className="shrink-0 text-[13px] italic text-[#374151] dark:text-[#CBD5E1] print:text-[#374151] tabular-nums">
                              {exp.period}
                            </span>
                          </div>
                          {exp.bullets.length > 0 && (
                            <ul className="pl-5 list-disc space-y-1 text-[13.8px] leading-[1.5] text-[#1F2937] dark:text-[#D1D5DB] print:text-[#1F2937] marker:text-[#4B5563] dark:marker:text-[#9CA3AF] print:marker:text-[#111827]">
                              {exp.bullets.map((bullet, bIdx) => (
                                <li key={bIdx}>{bullet}</li>
                              ))}
                            </ul>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* 6. Technical Skills */}
              {cvSettings.skillGroups.length > 0 && (
                <section className="cv-section">
                  <h2 className="cv-latex-section-heading pb-1 text-[13.5px] font-bold uppercase tracking-[0.11em] text-[#111827] dark:text-[#F9FAFB] print:text-[#111827] border-b-[1.5px] border-[#111827] dark:border-[#9CA3AF] print:border-[#111827]">
                    Technical Skills
                  </h2>
                  <ul className="mt-2.5 space-y-1.5 text-[14px]">
                    {cvSettings.skillGroups.map((group) => (
                      <li key={group.id}>
                        <strong className="font-bold text-[#111827] dark:text-[#F9FAFB] print:text-[#111827]">
                          {group.category}:
                        </strong>{' '}
                        <span className="text-[#1F2937] dark:text-[#D1D5DB] print:text-[#1F2937]">
                          {group.skills.join(', ')}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
