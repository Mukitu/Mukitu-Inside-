export type DocumentFormat = 'thesis' | 'research_two_col' | 'academic';

export type ColumnMode = 'single' | 'double';

export type StudioInputMode = 'standard' | 'latex';

export type PageSize = 'A4' | 'Letter' | 'Legal';

export type StudioPageKind =
  | 'title'
  | 'abstract'
  | 'chapter'
  | 'section'
  | 'appendix';

export type LineSpacingMode = 'single' | 'onehalf' | 'double';

export const FORMAT_LABELS: Record<DocumentFormat, string> = {
  thesis: 'Thesis / Monograph (Single-Column)',
  research_two_col: 'Two-Column Research Paper',
  academic: 'Academic Report (Single-Column)',
};

export interface PageSizeSpec {
  id: PageSize;
  label: string;
  dimensionsLabel: string;
  cssPageSize: string;
  widthMm: number;
  heightMm: number;
  /** Preview reference width at 96dpi */
  previewWidthPx: number;
  /** Preview reference height at 96dpi */
  previewHeightPx: number;
}

export const PAGE_SIZE_SPECS: Record<PageSize, PageSizeSpec> = {
  A4: {
    id: 'A4',
    label: 'A4',
    dimensionsLabel: '210 × 297 mm',
    cssPageSize: 'A4 portrait',
    widthMm: 210,
    heightMm: 297,
    previewWidthPx: 794,
    previewHeightPx: 1123,
  },
  Letter: {
    id: 'Letter',
    label: 'US Letter',
    dimensionsLabel: '8.5 × 11 in',
    cssPageSize: 'letter portrait',
    widthMm: 215.9,
    heightMm: 279.4,
    previewWidthPx: 816,
    previewHeightPx: 1056,
  },
  Legal: {
    id: 'Legal',
    label: 'US Legal',
    dimensionsLabel: '8.5 × 14 in',
    cssPageSize: 'legal portrait',
    widthMm: 215.9,
    heightMm: 355.6,
    previewWidthPx: 816,
    previewHeightPx: 1344,
  },
};

export interface StudioFigureRef {
  id: string;
  mediaId: string;
  caption: string;
  widthPercent: number;
  sessionOnly: boolean;
  fileName: string;
  createdAt: string;
}

export interface StudioMediaRecord {
  id: string;
  projectId: string;
  dataUrl: string;
  mimeType: string;
  fileName: string;
  sizeBytes: number;
  createdAt: string;
}

export interface StudioPage {
  id: string;
  projectId: string;
  kind: StudioPageKind;
  inputMode?: StudioInputMode;
  chapterLabel: string;
  title: string;
  content: string;
  figures: StudioFigureRef[];
  updatedAt: string;
}

export interface StudioStorageStats {
  projectCount: number;
  pageCount: number;
  mediaCount: number;
  sessionMediaCount: number;
  estimatedBytes: number;
}

export interface StudioPageSummary {
  id: string;
  kind: StudioPageKind;
  chapterLabel: string;
  title: string;
  wordCount: number;
  figureCount: number;
  updatedAt: string;
}

export interface StudioProject {
  id: string;
  title: string;
  subtitle: string;
  author: string;
  institution: string;
  department: string;
  advisor: string;
  dateLabel: string;
  keywords: string;
  format: DocumentFormat;
  columnMode?: ColumnMode;
  pageSize: PageSize;
  fontSizePt: 10 | 11 | 12;
  lineSpacing: LineSpacingMode;
  showRunningHeader: boolean;
  showPageNumbers: boolean;
  pageOrder: string[];
  createdAt: string;
  updatedAt: string;
}

export function getEffectiveColumnMode(
  project: Pick<StudioProject, 'format' | 'columnMode'>
): ColumnMode {
  if (project.columnMode === 'single' || project.columnMode === 'double') {
    return project.columnMode;
  }
  return project.format === 'research_two_col' ? 'double' : 'single';
}

export interface StudioProjectBackup {
  schemaVersion: 1;
  exportedAt: string;
  project: StudioProject;
  pages: StudioPage[];
  media: StudioMediaRecord[];
}

export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}

export function countWords(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}

export function summarizePage(page: StudioPage): StudioPageSummary {
  return {
    id: page.id,
    kind: page.kind,
    chapterLabel: page.chapterLabel,
    title: page.title,
    wordCount: countWords(`${page.title} ${page.content}`),
    figureCount: page.figures.length,
    updatedAt: page.updatedAt,
  };
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
