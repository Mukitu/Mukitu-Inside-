import { forwardRef } from 'react';
import { AcademicBodyRenderer } from './mathAndMarkdown';
import {
  PAGE_SIZE_SPECS,
  type StudioMediaRecord,
  type StudioPage,
  type StudioProject,
} from './types';

interface StudioPageCanvasProps {
  project: StudioProject;
  page: StudioPage;
  pageNumber: number;
  totalPages: number;
  mediaMap: Record<string, StudioMediaRecord>;
  mode?: 'preview' | 'print';
}

const LINE_HEIGHT_CLASS: Record<StudioProject['lineSpacing'], string> = {
  single: 'leading-[1.48]',
  onehalf: 'leading-[1.72]',
  double: 'leading-[2.0]',
};

const FONT_SIZE_PX: Record<StudioProject['fontSizePt'], number> = {
  10: 13.33,
  11: 14.66,
  12: 16,
};

/**
 * 100% white-label academic paper sheet renderer.
 * Renders an authentic A4, US Letter, or US Legal page with zero watermarks,
 * zero site branding, crisp serif typography, KaTeX mathematics, and bounded figures.
 */
export const StudioPageCanvas = forwardRef<HTMLDivElement, StudioPageCanvasProps>(
  function StudioPageCanvas(
    { project, page, pageNumber, totalPages, mediaMap, mode = 'preview' },
    ref
  ) {
    const spec = PAGE_SIZE_SPECS[project.pageSize];
    const isThesis = project.format === 'thesis';
    const fontSizePx = FONT_SIZE_PX[project.fontSizePt];
    const lineHeightClass = LINE_HEIGHT_CLASS[project.lineSpacing];
    const isTitlePage = page.kind === 'title';

    const marginPaddingClass = isThesis
      ? 'px-[76px] py-[72px]'
      : 'px-[64px] py-[60px]';

    const dimensionStyle =
      mode === 'print'
        ? {
            width: `${spec.widthMm}mm`,
            minHeight: `${spec.heightMm}mm`,
            fontSize: `${fontSizePx}px`,
          }
        : {
            width: `${spec.previewWidthPx}px`,
            minHeight: `${spec.previewHeightPx}px`,
            fontSize: `${fontSizePx}px`,
          };

    return (
      <div
        ref={ref}
        style={dimensionStyle}
        className={`latex-cv-paper relative flex flex-col bg-[#FFFFFF] text-[#111827] ${
          mode === 'preview'
            ? 'shadow-[0_10px_35px_rgba(15,23,42,0.14)] ring-1 ring-[#CBD5E1]/80'
            : 'studio-print-page'
        } ${marginPaddingClass} box-border overflow-hidden`}
      >
        {/* Running Header (Omitted on formal Title Page) */}
        {project.showRunningHeader && !isTitlePage && (
          <div className="mb-6 flex items-center justify-between gap-4 border-b border-[#CBD5E1] pb-2 text-[11px] text-[#475569]">
            <span className="truncate italic">
              {project.title || 'Untitled Manuscript'}
            </span>
            <span className="shrink-0 font-normal">
              {page.chapterLabel || page.title}
            </span>
          </div>
        )}

        {/* Main Page Body */}
        <div className={`flex-1 flex flex-col ${lineHeightClass}`}>
          {isTitlePage ? (
            isThesis ? (
              /* Formal Thesis / Monograph Cover Page */
              <div className="my-auto flex flex-col items-center text-center py-8">
                {project.institution.trim() && (
                  <p className="text-[13px] tracking-[0.14em] uppercase text-[#334155]">
                    {project.institution}
                  </p>
                )}
                {project.department.trim() && (
                  <p className="mt-1.5 text-[13px] text-[#475569]">
                    {project.department}
                  </p>
                )}

                <div className="my-10 w-24 border-t border-[#0F172A]" />

                <h1 className="max-w-[580px] text-[28px] font-bold leading-[1.24] tracking-tight text-[#0F172A]">
                  {project.title || 'Untitled Thesis'}
                </h1>

                {project.subtitle.trim() && (
                  <p className="mt-3 max-w-[520px] text-[16px] italic text-[#334155]">
                    {project.subtitle}
                  </p>
                )}

                <div className="my-10 w-24 border-t border-[#CBD5E1]" />

                {project.author.trim() && (
                  <div className="space-y-1">
                    <p className="text-[12px] uppercase tracking-[0.12em] text-[#64748B]">
                      By
                    </p>
                    <p className="text-[18px] font-semibold text-[#0F172A]">
                      {project.author}
                    </p>
                  </div>
                )}

                {project.advisor.trim() && (
                  <p className="mt-4 text-[13px] text-[#475569]">
                    Supervisor / Advisor: <span className="text-[#0F172A]">{project.advisor}</span>
                  </p>
                )}

                {page.content.trim() && (
                  <div className="mt-10 max-w-[520px] text-[13px] text-[#334155] text-center">
                    <AcademicBodyRenderer content={page.content} isThesis={false} />
                  </div>
                )}

                {project.dateLabel.trim() && (
                  <p className="mt-14 text-[13px] font-medium text-[#334155]">
                    {project.dateLabel}
                  </p>
                )}
              </div>
            ) : (
              /* Clean English Academic / Report Cover Header */
              <div className="flex flex-col">
                <div className="border-b-2 border-[#0F172A] pb-6 text-center">
                  <h1 className="text-[24px] font-bold leading-[1.24] text-[#0F172A]">
                    {project.title || 'Untitled Academic Document'}
                  </h1>
                  {project.subtitle.trim() && (
                    <p className="mt-2 text-[15px] italic text-[#334155]">
                      {project.subtitle}
                    </p>
                  )}
                  <div className="mt-4 space-y-1 text-[13px] text-[#334155]">
                    {project.author.trim() && (
                      <p className="font-semibold text-[#0F172A]">{project.author}</p>
                    )}
                    {(project.department.trim() || project.institution.trim()) && (
                      <p>
                        {[project.department.trim(), project.institution.trim()]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    )}
                    {project.dateLabel.trim() && (
                      <p className="text-[#64748B]">{project.dateLabel}</p>
                    )}
                  </div>
                </div>

                {page.content.trim() && (
                  <div className="mt-7">
                    <AcademicBodyRenderer content={page.content} isThesis={false} />
                  </div>
                )}

                {project.keywords.trim() && (
                  <p className="mt-6 border-t border-[#E2E8F0] pt-3 text-[12px] text-[#475569]">
                    <span className="font-semibold text-[#0F172A]">Keywords: </span>
                    {project.keywords}
                  </p>
                )}
              </div>
            )
          ) : (
            /* Standard Chapter / Abstract / Section / Appendix Page */
            <>
              {(page.chapterLabel.trim() || page.title.trim()) && (
                <div
                  className={
                    page.kind === 'abstract'
                      ? 'mb-6 text-center'
                      : isThesis && (page.kind === 'chapter' || page.kind === 'appendix')
                        ? 'mb-7 border-b border-[#0F172A] pb-3.5'
                        : 'mb-5 border-b border-[#E2E8F0] pb-2.5'
                  }
                >
                  {page.chapterLabel.trim() && page.kind !== 'abstract' && (
                    <p className="text-[11px] uppercase tracking-[0.14em] text-[#475569]">
                      {page.chapterLabel}
                    </p>
                  )}
                  {page.title.trim() && (
                    <h1
                      className={
                        page.kind === 'abstract'
                          ? 'text-[18px] font-bold uppercase tracking-[0.08em] text-[#0F172A]'
                          : isThesis &&
                              (page.kind === 'chapter' || page.kind === 'appendix')
                            ? 'mt-1 text-[23px] font-bold leading-tight text-[#0F172A]'
                            : 'mt-0.5 text-[19px] font-bold leading-snug text-[#0F172A]'
                      }
                    >
                      {page.title}
                    </h1>
                  )}
                </div>
              )}

              <AcademicBodyRenderer content={page.content} isThesis={isThesis} />

              {page.kind === 'abstract' && project.keywords.trim() && (
                <p className="mt-6 border-t border-[#E2E8F0] pt-3 text-[12px] text-[#334155]">
                  <span className="font-semibold text-[#0F172A]">Keywords: </span>
                  {project.keywords}
                </p>
              )}
            </>
          )}

          {/* Attached Local Figures (Bounded cleanly inside page area) */}
          {page.figures.length > 0 && (
            <div className="mt-6 space-y-5">
              {page.figures.map((fig, idx) => {
                const media = mediaMap[fig.mediaId];
                const safeWidth = Math.min(100, Math.max(30, fig.widthPercent || 85));
                return (
                  <figure
                    key={fig.id}
                    className="mx-auto flex flex-col items-center break-inside-avoid"
                    style={{ width: `${safeWidth}%` }}
                  >
                    {media?.dataUrl ? (
                      <img
                        src={media.dataUrl}
                        alt={fig.caption || fig.fileName || `Figure ${idx + 1}`}
                        className="max-h-[420px] w-full object-contain rounded border border-[#E2E8F0] bg-[#FFFFFF]"
                      />
                    ) : (
                      <div className="flex h-36 w-full items-center justify-center rounded border border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-4 text-center text-xs text-[#64748B]">
                        Session figure unavailable (re-insert from device)
                      </div>
                    )}
                    {fig.caption.trim() && (
                      <figcaption className="mt-2 text-center text-[12px] leading-snug text-[#334155]">
                        <span className="font-semibold text-[#0F172A]">
                          Figure {pageNumber}.{idx + 1}:
                        </span>{' '}
                        {fig.caption}
                      </figcaption>
                    )}
                  </figure>
                );
              })}
            </div>
          )}
        </div>

        {/* Clean Page Number Footer (Zero site credits or watermarks) */}
        {project.showPageNumbers && !isTitlePage && (
          <div className="mt-6 pt-3 flex items-center justify-center border-t border-[#E2E8F0]/70 text-[11px] text-[#475569] tabular-nums">
            <span>
              {pageNumber} / {totalPages}
            </span>
          </div>
        )}
      </div>
    );
  }
);
