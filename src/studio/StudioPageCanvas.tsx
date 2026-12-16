import { forwardRef } from 'react';
import { AcademicBodyRenderer, extractInlineMediaIds } from './mathAndMarkdown';
import {
  PAGE_SIZE_SPECS,
  getEffectiveColumnMode,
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
  single: 'leading-[1.46]',
  onehalf: 'leading-[1.72]',
  double: 'leading-[2.0]',
};

const TWO_COL_LINE_HEIGHT_CLASS: Record<StudioProject['lineSpacing'], string> = {
  single: 'leading-[1.38]',
  onehalf: 'leading-[1.54]',
  double: 'leading-[1.76]',
};

const FONT_SIZE_PX: Record<StudioProject['fontSizePt'], number> = {
  10: 13.33,
  11: 14.66,
  12: 16,
};

/**
 * 100% white-label academic paper sheet renderer.
 * Supports Single-Column Thesis/Monograph, Single-Column Academic Report,
 * and Two-Column Research Paper layouts in both Standard/English and Raw LaTeX
 * input modes across A4, US Letter, and US Legal with zero watermarks.
 */
export const StudioPageCanvas = forwardRef<HTMLDivElement, StudioPageCanvasProps>(
  function StudioPageCanvas(
    { project, page, pageNumber, totalPages, mediaMap, mode = 'preview' },
    ref
  ) {
    const spec = PAGE_SIZE_SPECS[project.pageSize];
    const isThesis = project.format === 'thesis';
    const isResearchPaper = project.format === 'research_two_col';
    const isTwoColumn = getEffectiveColumnMode(project) === 'double';
    const inputMode = page.inputMode ?? 'standard';
    const fontSizePx = FONT_SIZE_PX[project.fontSizePt];
    const lineHeightClass = isTwoColumn
      ? TWO_COL_LINE_HEIGHT_CLASS[project.lineSpacing]
      : LINE_HEIGHT_CLASS[project.lineSpacing];
    const isTitlePage = page.kind === 'title';

    const inlineMediaIds = extractInlineMediaIds(page.content);
    const trailingFigures = page.figures.filter(
      (fig) => !inlineMediaIds.has(fig.mediaId)
    );
    const inlineCount = page.figures.length - trailingFigures.length;

    const marginPaddingClass = isTwoColumn
      ? 'px-[48px] py-[48px]'
      : isThesis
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

    const renderTrailingFigures = (insideTwoCol: boolean) => {
      if (trailingFigures.length === 0) return null;

      return (
        <div className={insideTwoCol ? 'mt-4 space-y-4' : 'mt-6 space-y-5'}>
          {trailingFigures.map((fig, idx) => {
            const media = mediaMap[fig.mediaId];
            const safeWidth = Math.min(100, Math.max(30, fig.widthPercent || 85));
            const spanAllColumns = insideTwoCol && safeWidth >= 80;
            const figureWidthStyle = insideTwoCol
              ? spanAllColumns
                ? { width: `${safeWidth}%` }
                : { width: '100%' }
              : { width: `${safeWidth}%` };
            const figOrdinal = inlineCount + idx + 1;

            return (
              <figure
                key={fig.id}
                className={`mx-auto flex flex-col items-center break-inside-avoid ${
                  spanAllColumns ? 'studio-col-span-all my-3' : ''
                }`}
                style={figureWidthStyle}
              >
                {media?.dataUrl ? (
                  <img
                    src={media.dataUrl}
                    alt={fig.caption || fig.fileName || `Figure ${figOrdinal}`}
                    className={`${
                      insideTwoCol && !spanAllColumns ? 'max-h-[260px]' : 'max-h-[400px]'
                    } w-full object-contain rounded border border-[#E2E8F0] bg-[#FFFFFF]`}
                  />
                ) : (
                  <div className="flex h-32 w-full items-center justify-center rounded border border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-4 text-center text-xs text-[#64748B]">
                    Local image unavailable (upload again from device)
                  </div>
                )}
                {fig.caption.trim() && (
                  <figcaption
                    className={`mt-1.5 text-center leading-snug text-[#334155] ${
                      insideTwoCol ? 'text-[11px]' : 'text-[12px]'
                    }`}
                  >
                    <span className="font-semibold text-[#0F172A]">
                      {isResearchPaper
                        ? `Fig. ${pageNumber}.${figOrdinal}.`
                        : `Figure ${pageNumber}.${figOrdinal}:`}
                    </span>{' '}
                    {fig.caption}
                  </figcaption>
                )}
              </figure>
            );
          })}
        </div>
      );
    };

    const showRunningHeader =
      project.showRunningHeader && !(isTitlePage && (isThesis || isResearchPaper));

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
        {/* Running Header */}
        {showRunningHeader && (
          <div
            className={`${
              isTwoColumn ? 'mb-4 pb-1.5 text-[10px]' : 'mb-6 pb-2 text-[11px]'
            } flex items-center justify-between gap-4 border-b border-[#CBD5E1] text-[#475569]`}
          >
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
            isResearchPaper ? (
              /* Two-Column Journal / Conference Paper Front Page */
              <div className="flex flex-col flex-1">
                <div className="mb-4 border-b border-[#0F172A] pb-4 text-center">
                  <h1 className="mx-auto max-w-[650px] text-[22px] font-bold leading-[1.2] tracking-tight text-[#0F172A]">
                    {project.title || 'Untitled Research Paper'}
                  </h1>
                  {project.subtitle.trim() && (
                    <p className="mt-1.5 text-[13.5px] italic text-[#334155]">
                      {project.subtitle}
                    </p>
                  )}
                  <div className="mt-3 space-y-0.5 text-[12px] text-[#334155]">
                    {project.author.trim() && (
                      <p className="font-semibold text-[#0F172A] text-[13px]">
                        {project.author}
                      </p>
                    )}
                    {(project.department.trim() || project.institution.trim()) && (
                      <p className="italic text-[#475569]">
                        {[project.department.trim(), project.institution.trim()]
                          .filter(Boolean)
                          .join(', ')}
                      </p>
                    )}
                    {project.dateLabel.trim() && (
                      <p className="text-[11px] text-[#64748B]">{project.dateLabel}</p>
                    )}
                  </div>
                  {project.keywords.trim() && (
                    <p className="mt-3 pt-2.5 border-t border-[#E2E8F0] text-left text-[11px] leading-snug text-[#334155]">
                      <span className="font-semibold italic text-[#0F172A]">
                        Index Terms—
                      </span>
                      {project.keywords}
                    </p>
                  )}
                </div>

                {(page.content.trim() || trailingFigures.length > 0) && (
                  <div className={isTwoColumn ? 'studio-two-column flex-1' : 'flex-1'}>
                    {page.content.trim() && (
                      <AcademicBodyRenderer
                        content={page.content}
                        isThesis={false}
                        twoColumn={isTwoColumn}
                        isResearchTwoCol
                        inputMode={inputMode}
                        mediaMap={mediaMap}
                        figures={page.figures}
                        pageNumber={pageNumber}
                      />
                    )}
                    {renderTrailingFigures(isTwoColumn)}
                  </div>
                )}
              </div>
            ) : isThesis ? (
              /* Formal Single-Column Thesis / Monograph Cover Page */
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
                    Supervisor / Advisor:{' '}
                    <span className="text-[#0F172A]">{project.advisor}</span>
                  </p>
                )}

                {page.content.trim() && (
                  <div className="mt-10 max-w-[520px] text-[13px] text-[#334155] text-center">
                    <AcademicBodyRenderer
                      content={page.content}
                      isThesis={false}
                      inputMode={inputMode}
                      mediaMap={mediaMap}
                      figures={page.figures}
                      pageNumber={pageNumber}
                    />
                  </div>
                )}

                {project.dateLabel.trim() && (
                  <p className="mt-14 text-[13px] font-medium text-[#334155]">
                    {project.dateLabel}
                  </p>
                )}
                {renderTrailingFigures(false)}
              </div>
            ) : (
              /* Clean English Academic / Report Cover Header (Respects Column Mode) */
              <div className="flex flex-col flex-1">
                <div className="border-b-2 border-[#0F172A] pb-5 text-center">
                  <h1 className="text-[23px] font-bold leading-[1.24] text-[#0F172A]">
                    {project.title || 'Untitled Academic Document'}
                  </h1>
                  {project.subtitle.trim() && (
                    <p className="mt-2 text-[14.5px] italic text-[#334155]">
                      {project.subtitle}
                    </p>
                  )}
                  <div className="mt-3.5 space-y-1 text-[12.5px] text-[#334155]">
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

                {(page.content.trim() || trailingFigures.length > 0) && (
                  <div className={`mt-6 ${isTwoColumn ? 'studio-two-column flex-1' : ''}`}>
                    {page.content.trim() && (
                      <AcademicBodyRenderer
                        content={page.content}
                        isThesis={false}
                        twoColumn={isTwoColumn}
                        inputMode={inputMode}
                        mediaMap={mediaMap}
                        figures={page.figures}
                        pageNumber={pageNumber}
                      />
                    )}
                    {renderTrailingFigures(isTwoColumn)}
                  </div>
                )}

                {project.keywords.trim() && (
                  <p className="mt-5 border-t border-[#E2E8F0] pt-2.5 text-[11.5px] text-[#475569]">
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
                      ? 'mb-5 text-center'
                      : isResearchPaper
                        ? 'mb-4 border-b border-[#E2E8F0] pb-2 text-center'
                        : isThesis &&
                            (page.kind === 'chapter' || page.kind === 'appendix')
                          ? 'mb-7 border-b border-[#0F172A] pb-3.5'
                          : 'mb-5 border-b border-[#E2E8F0] pb-2.5'
                  }
                >
                  {page.chapterLabel.trim() &&
                    page.kind !== 'abstract' &&
                    !isResearchPaper && (
                      <p className="text-[11px] uppercase tracking-[0.14em] text-[#475569]">
                        {page.chapterLabel}
                      </p>
                    )}
                  {page.title.trim() && (
                    <h1
                      className={
                        page.kind === 'abstract'
                          ? 'text-[17px] font-bold uppercase tracking-[0.08em] text-[#0F172A]'
                          : isResearchPaper
                            ? 'text-[14px] font-bold uppercase tracking-[0.08em] text-[#0F172A]'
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

              {page.kind === 'abstract' ? (
                <>
                  <AcademicBodyRenderer
                    content={page.content}
                    isThesis={isThesis}
                    twoColumn={false}
                    isResearchTwoCol={isResearchPaper}
                    inputMode={inputMode}
                    mediaMap={mediaMap}
                    figures={page.figures}
                    pageNumber={pageNumber}
                  />
                  {project.keywords.trim() && (
                    <p className="mt-5 border-t border-[#E2E8F0] pt-3 text-[12px] text-[#334155]">
                      <span className="font-semibold italic text-[#0F172A]">
                        {isResearchPaper ? 'Index Terms—' : 'Keywords: '}
                      </span>
                      {project.keywords}
                    </p>
                  )}
                  {renderTrailingFigures(false)}
                </>
              ) : (
                <div className={isTwoColumn ? 'studio-two-column flex-1' : 'flex-1'}>
                  <AcademicBodyRenderer
                    content={page.content}
                    isThesis={isThesis}
                    twoColumn={isTwoColumn}
                    isResearchTwoCol={isResearchPaper}
                    inputMode={inputMode}
                    mediaMap={mediaMap}
                    figures={page.figures}
                    pageNumber={pageNumber}
                  />
                  {renderTrailingFigures(isTwoColumn)}
                </div>
              )}
            </>
          )}
        </div>

        {/* Clean Page Number Footer (Zero site credits or watermarks) */}
        {project.showPageNumbers && !(isTitlePage && isThesis) && (
          <div
            className={`${
              isTwoColumn ? 'mt-4 pt-2 text-[10.5px]' : 'mt-6 pt-3 text-[11px]'
            } flex items-center justify-center border-t border-[#E2E8F0]/70 text-[#475569] tabular-nums`}
          >
            <span>
              {pageNumber} / {totalPages}
            </span>
          </div>
        )}
      </div>
    );
  }
);
