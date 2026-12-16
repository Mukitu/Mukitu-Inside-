import {
  createId,
  summarizePage,
  type DocumentFormat,
  type PageSize,
  type StudioMediaRecord,
  type StudioPage,
  type StudioPageSummary,
  type StudioProject,
  type StudioProjectBackup,
  type StudioStorageStats,
} from './types';

const DB_NAME = 'DocumentStudioLocalDB';
const DB_VERSION = 1;
const STORE_PROJECTS = 'projects';
const STORE_PAGES = 'pages';
const STORE_MEDIA = 'media';

const FALLBACK_KEY = 'document_studio_fallback_v1';

interface FallbackBlob {
  projects: Record<string, StudioProject>;
  pages: Record<string, StudioPage>;
  media: Record<string, StudioMediaRecord>;
}

/**
 * Pure session-only RAM store for temporary images that are never written
 * to disk or IndexedDB and vanish automatically when cleared or on tab close.
 */
const sessionMediaStore = new Map<string, StudioMediaRecord>();

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openStudioDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_PROJECTS)) {
          db.createObjectStore(STORE_PROJECTS, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORE_PAGES)) {
          const pagesStore = db.createObjectStore(STORE_PAGES, { keyPath: 'id' });
          pagesStore.createIndex('by_project', 'projectId', { unique: false });
        }
        if (!db.objectStoreNames.contains(STORE_MEDIA)) {
          const mediaStore = db.createObjectStore(STORE_MEDIA, { keyPath: 'id' });
          mediaStore.createIndex('by_project', 'projectId', { unique: false });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
      request.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });

  return dbPromise;
}

function readFallback(): FallbackBlob {
  try {
    const raw = window.localStorage.getItem(FALLBACK_KEY);
    if (!raw) return { projects: {}, pages: {}, media: {} };
    const parsed = JSON.parse(raw) as Partial<FallbackBlob>;
    return {
      projects: parsed.projects ?? {},
      pages: parsed.pages ?? {},
      media: parsed.media ?? {},
    };
  } catch {
    return { projects: {}, pages: {}, media: {} };
  }
}

function writeFallback(data: FallbackBlob): void {
  try {
    window.localStorage.setItem(FALLBACK_KEY, JSON.stringify(data));
  } catch {
    // Ignore quota errors in fallback mode
  }
}

function reqToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export function createStarterManuscript(
  format: DocumentFormat = 'thesis',
  pageSize: PageSize = 'A4'
): { project: StudioProject; pages: StudioPage[] } {
  const now = new Date().toISOString();
  const projectId = createId('proj');

  if (format === 'research_two_col') {
    const page1Id = createId('page');
    const page2Id = createId('page');

    const pages: StudioPage[] = [
      {
        id: page1Id,
        projectId,
        kind: 'title',
        chapterLabel: 'Paper Front & Sections I–II',
        title: 'Title, Abstract & Introduction',
        content:
          '> **Abstract—**This research paper presents a two-column journal and conference manuscript template engineered for structured technical writing, mathematical notation, comparative tables, and publication-ready PDF or LaTeX export. All drafts remain stored locally in your browser.\n\n# I. INTRODUCTION\n\nModern computational systems increasingly require formal evaluation protocols that pair theoretical rigor with reproducible empirical benchmarks. Two-column academic manuscripts compress high-density exposition into balanced visual columns that improve scan speed for peer reviewers and archival readers.\n\nIn this formulation, let $\\mathcal{D} = \\{(x_i, y_i)\\}_{i=1}^{N}$ denote an observed dataset drawn i.i.d. from an unknown joint distribution $P(X, Y)$. Our objective is to identify a parameter vector $\\theta \\in \\mathbb{R}^d$ that minimizes expected empirical risk while preserving calibration under distribution shift.\n\n# II. LITERATURE REVIEW\n\nPrior literature explores three primary paradigms for structured estimation:\n\n1. **Spectral Regularization:** Constrains operator norms across hierarchical representations.\n2. **Variational Inference:** Approximates intractable posteriors via tractable surrogate families $q_\\phi(z \\mid x)$.\n3. **Adaptive Optimization:** Dynamically scales gradient updates using curvature estimates.\n\n## A. Open Analytical Gaps\n\nDespite strong asymptotic guarantees, existing formulations often degrade under small-sample regimes or non-stationary covariates. Section III introduces a unified regularized objective that addresses these limitations.',
        figures: [],
        updatedAt: now,
      },
      {
        id: page2Id,
        projectId,
        kind: 'section',
        chapterLabel: 'Sections III–V & References',
        title: 'Methodology, Results & References',
        content:
          '# III. METHODOLOGY\n\nWe formulate the joint regularized optimization objective over parameters $\\theta$ and auxiliary multipliers $\\lambda > 0$ as follows:\n\n$$\\mathcal{J}(\\theta) = \\frac{1}{N}\\sum_{i=1}^{N} \\ell\\big(f_\\theta(x_i), y_i\\big) + \\lambda \\|\\theta\\|_2^2$$\n\nFor iterative updates at step $t$, the preconditioned gradient descent trajectory satisfies:\n\n$$\\theta_{t+1} = \\theta_t - \\eta_t H_t^{-1} \\nabla_\\theta \\mathcal{J}(\\theta_t)$$\n\nwhere $\\eta_t > 0$ is the cosine-annealed learning rate and $H_t$ denotes a damped diagonal curvature approximation.\n\n# IV. RESULTS AND ANALYSIS\n\nTable I summarizes comparative validation performance across three standardized benchmarks.\n\n| Method | Acc. (%) | ECE | Latency (ms) |\n| --- | --- | --- | --- |\n| Baseline SGD | 84.2 | 0.089 | 12.4 |\n| Spectral Reg. | 88.7 | 0.054 | 13.1 |\n| Proposed | **92.4** | **0.028** | **11.8** |\n\nAs shown in Table I, the proposed formulation improves classification accuracy by $+3.7\\%$ while reducing Expected Calibration Error (ECE) by nearly half.\n\n# V. CONCLUSION\n\nWe demonstrated a principled two-column analytical framework combining curvature-aware regularization with calibrated inference. Future work will extend these bounds to streaming multi-modal domains.\n\n# REFERENCES\n\n1. A. Author and B. Coauthor, "Structured Regularization in High-Dimensional Spaces," *Proc. Int. Conf. Machine Learning*, pp. 112–124, 2024.\n2. C. Researcher, "Calibrated Uncertainty Estimation for Neural Systems," *IEEE Trans. Pattern Analysis*, vol. 47, no. 2, pp. 410–425, 2025.',
        figures: [],
        updatedAt: now,
      },
    ];

    const project: StudioProject = {
      id: projectId,
      title: 'Curvature-Aware Regularization for Calibrated High-Dimensional Inference',
      subtitle: '',
      author: 'First Author, Second Author',
      institution: 'University Name, City, Country',
      department: 'Department of Computer Science & Engineering',
      advisor: '',
      dateLabel: new Date().toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric',
      }),
      keywords: 'Machine Learning, Statistical Inference, Calibration, Regularization, Optimization',
      format: 'research_two_col',
      columnMode: 'double',
      pageSize,
      fontSizePt: 10,
      lineSpacing: 'single',
      showRunningHeader: true,
      showPageNumbers: true,
      pageOrder: pages.map((p) => p.id),
      createdAt: now,
      updatedAt: now,
    };

    return { project, pages };
  }

  const titlePageId = createId('page');
  const abstractPageId = createId('page');
  const chapter1Id = createId('page');

  const isThesis = format === 'thesis';

  const pages: StudioPage[] = [
    {
      id: titlePageId,
      projectId,
      kind: 'title',
      chapterLabel: 'Front Matter',
      title: isThesis ? 'Title Page' : 'Document Cover',
      content: isThesis
        ? 'A thesis submitted in partial fulfillment of the requirements for the degree.\n\nEdit document metadata in Settings to update the cover title, author, institution, department, and advisor.'
        : 'Prepared for academic submission and archival distribution.\n\nEdit document metadata in Settings to customize the header block.',
      figures: [],
      updatedAt: now,
    },
    {
      id: abstractPageId,
      projectId,
      kind: 'abstract',
      chapterLabel: 'Front Matter',
      title: 'Abstract',
      content:
        'This manuscript demonstrates a structured, multi-chapter academic document workflow built for long-form writing up to 500+ pages. All drafts are saved automatically in your browser storage so you can write incrementally across multiple days.\n\n### Key Capabilities\n\n- **Mathematical Notation:** Inline equations such as $E = mc^2$ and $\\nabla \\cdot \\mathbf{E} = \\frac{\\rho}{\\varepsilon_0}$, as well as display formulas.\n- **Multi-Page Architecture:** Organize front matter, chapters, sections, and appendices while keeping navigation fast.\n- **Clean Exports:** Export individual pages as high-resolution PNG or PDF, merge the full manuscript into a unified PDF, or download structured LaTeX (`.tex`) source.',
      figures: [],
      updatedAt: now,
    },
    {
      id: chapter1Id,
      projectId,
      kind: isThesis ? 'chapter' : 'section',
      chapterLabel: isThesis ? 'Chapter 1' : 'Section 1',
      title: 'Introduction & Mathematical Formulation',
      content:
        'Long-form academic writing benefits from separating manuscript structure from typesetting details. Each page in this workspace is stored independently in local browser storage so edits save in milliseconds.\n\n## 1.1 Problem Statement\n\nConsider a stochastic process $\\{X_t\\}_{t \\ge 0}$ observed over discrete intervals $t = 1, 2, \\dots, T$. We estimate the regularized objective:\n\n$$\\mathcal{L}(\\theta) = \\frac{1}{N} \\sum_{i=1}^{N} \\ell\\big(f_\\theta(x_i), y_i\\big) + \\lambda \\|\\theta\\|_2^2$$\n\nwhere $\\lambda > 0$ controls weight decay and $f_\\theta: \\mathbb{R}^d \\to \\mathbb{R}^k$ denotes the parametric predictor.\n\n## 1.2 Analytical Notes\n\n> Tip: Use the toolbar above the editor to insert headings, equations, lists, or temporary local figures from your device.\n\n1. Draft one or several pages at your own pace.\n2. Close the browser safely—your work remains stored locally on this device.\n3. Export single pages or merge your complete document whenever ready.',
      figures: [],
      updatedAt: now,
    },
  ];

  const project: StudioProject = {
    id: projectId,
    title: isThesis
      ? 'Adaptive Statistical Methods for Structured High-Dimensional Systems'
      : 'Technical Research Report & Analytical Monograph',
    subtitle: isThesis
      ? 'A Monograph & Empirical Study'
      : 'Structured Academic Paper',
    author: 'Author Name',
    institution: 'Department & University Name',
    department: 'Department of Computer Science',
    advisor: 'Advisor Name, Ph.D.',
    dateLabel: new Date().toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    }),
    keywords: 'Machine Learning, Statistical Inference, Optimization',
    format,
    columnMode: 'single',
    pageSize,
    fontSizePt: 11,
    lineSpacing: isThesis ? 'onehalf' : 'single',
    showRunningHeader: true,
    showPageNumbers: true,
    pageOrder: pages.map((p) => p.id),
    createdAt: now,
    updatedAt: now,
  };

  return { project, pages };
}

export const studioStorage = {
  async isIndexedDbAvailable(): Promise<boolean> {
    const db = await openStudioDb();
    return db !== null;
  },

  async listProjects(): Promise<StudioProject[]> {
    const db = await openStudioDb();
    if (!db) {
      const fb = readFallback();
      return Object.values(fb.projects).sort((a, b) =>
        b.updatedAt.localeCompare(a.updatedAt)
      );
    }

    const tx = db.transaction(STORE_PROJECTS, 'readonly');
    const all = (await reqToPromise(
      tx.objectStore(STORE_PROJECTS).getAll()
    )) as StudioProject[];
    return all.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  },

  async getProject(projectId: string): Promise<StudioProject | null> {
    const db = await openStudioDb();
    if (!db) {
      return readFallback().projects[projectId] ?? null;
    }

    const tx = db.transaction(STORE_PROJECTS, 'readonly');
    const result = (await reqToPromise(
      tx.objectStore(STORE_PROJECTS).get(projectId)
    )) as StudioProject | undefined;
    return result ?? null;
  },

  async saveProject(project: StudioProject): Promise<void> {
    const db = await openStudioDb();
    if (!db) {
      const fb = readFallback();
      fb.projects[project.id] = project;
      writeFallback(fb);
      return;
    }

    const tx = db.transaction(STORE_PROJECTS, 'readwrite');
    tx.objectStore(STORE_PROJECTS).put(project);
    await txDone(tx);
  },

  async savePage(page: StudioPage): Promise<void> {
    const db = await openStudioDb();
    if (!db) {
      const fb = readFallback();
      fb.pages[page.id] = page;
      writeFallback(fb);
      return;
    }

    const tx = db.transaction(STORE_PAGES, 'readwrite');
    tx.objectStore(STORE_PAGES).put(page);
    await txDone(tx);
  },

  async savePagesBulk(pages: StudioPage[]): Promise<void> {
    if (pages.length === 0) return;
    const db = await openStudioDb();
    if (!db) {
      const fb = readFallback();
      for (const p of pages) {
        fb.pages[p.id] = p;
      }
      writeFallback(fb);
      return;
    }

    const tx = db.transaction(STORE_PAGES, 'readwrite');
    const store = tx.objectStore(STORE_PAGES);
    for (const p of pages) {
      store.put(p);
    }
    await txDone(tx);
  },

  async getPage(pageId: string): Promise<StudioPage | null> {
    const db = await openStudioDb();
    if (!db) {
      return readFallback().pages[pageId] ?? null;
    }

    const tx = db.transaction(STORE_PAGES, 'readonly');
    const result = (await reqToPromise(
      tx.objectStore(STORE_PAGES).get(pageId)
    )) as StudioPage | undefined;
    return result ?? null;
  },

  async listProjectPages(
    projectId: string,
    pageOrder: string[]
  ): Promise<StudioPage[]> {
    const db = await openStudioDb();
    let rawPages: StudioPage[] = [];

    if (!db) {
      rawPages = Object.values(readFallback().pages).filter(
        (p) => p.projectId === projectId
      );
    } else {
      const tx = db.transaction(STORE_PAGES, 'readonly');
      const index = tx.objectStore(STORE_PAGES).index('by_project');
      rawPages = (await reqToPromise(index.getAll(projectId))) as StudioPage[];
    }

    const byId = new Map(rawPages.map((p) => [p.id, p]));
    const ordered: StudioPage[] = [];
    for (const id of pageOrder) {
      const found = byId.get(id);
      if (found) {
        ordered.push(found);
        byId.delete(id);
      }
    }
    for (const extra of byId.values()) {
      ordered.push(extra);
    }
    return ordered;
  },

  async listProjectPageSummaries(
    projectId: string,
    pageOrder: string[]
  ): Promise<StudioPageSummary[]> {
    const pages = await this.listProjectPages(projectId, pageOrder);
    return pages.map(summarizePage);
  },

  async deletePage(pageId: string): Promise<void> {
    const db = await openStudioDb();
    if (!db) {
      const fb = readFallback();
      delete fb.pages[pageId];
      writeFallback(fb);
      return;
    }

    const tx = db.transaction(STORE_PAGES, 'readwrite');
    tx.objectStore(STORE_PAGES).delete(pageId);
    await txDone(tx);
  },

  async deleteProject(projectId: string): Promise<void> {
    for (const [id, rec] of sessionMediaStore.entries()) {
      if (rec.projectId === projectId) sessionMediaStore.delete(id);
    }

    const db = await openStudioDb();
    if (!db) {
      const fb = readFallback();
      delete fb.projects[projectId];
      for (const [id, p] of Object.entries(fb.pages)) {
        if (p.projectId === projectId) delete fb.pages[id];
      }
      for (const [id, m] of Object.entries(fb.media)) {
        if (m.projectId === projectId) delete fb.media[id];
      }
      writeFallback(fb);
      return;
    }

    const tx = db.transaction(
      [STORE_PROJECTS, STORE_PAGES, STORE_MEDIA],
      'readwrite'
    );
    tx.objectStore(STORE_PROJECTS).delete(projectId);

    const pageKeys = (await reqToPromise(
      tx.objectStore(STORE_PAGES).index('by_project').getAllKeys(projectId)
    )) as IDBValidKey[];
    for (const key of pageKeys) {
      tx.objectStore(STORE_PAGES).delete(key);
    }

    const mediaKeys = (await reqToPromise(
      tx.objectStore(STORE_MEDIA).index('by_project').getAllKeys(projectId)
    )) as IDBValidKey[];
    for (const key of mediaKeys) {
      tx.objectStore(STORE_MEDIA).delete(key);
    }

    await txDone(tx);
  },

  async saveMedia(record: StudioMediaRecord, sessionOnly: boolean): Promise<void> {
    sessionMediaStore.set(record.id, record);
    if (sessionOnly) return;

    const db = await openStudioDb();
    if (!db) {
      const fb = readFallback();
      fb.media[record.id] = record;
      writeFallback(fb);
      return;
    }

    const tx = db.transaction(STORE_MEDIA, 'readwrite');
    tx.objectStore(STORE_MEDIA).put(record);
    await txDone(tx);
  },

  async getProjectMediaMap(
    projectId: string
  ): Promise<Record<string, StudioMediaRecord>> {
    const result: Record<string, StudioMediaRecord> = {};

    const db = await openStudioDb();
    if (!db) {
      for (const m of Object.values(readFallback().media)) {
        if (m.projectId === projectId) result[m.id] = m;
      }
    } else {
      const tx = db.transaction(STORE_MEDIA, 'readonly');
      const items = (await reqToPromise(
        tx.objectStore(STORE_MEDIA).index('by_project').getAll(projectId)
      )) as StudioMediaRecord[];
      for (const item of items) {
        result[item.id] = item;
      }
    }

    for (const rec of sessionMediaStore.values()) {
      if (rec.projectId === projectId) {
        result[rec.id] = rec;
      }
    }

    return result;
  },

  async deleteMedia(mediaId: string): Promise<void> {
    sessionMediaStore.delete(mediaId);
    const db = await openStudioDb();
    if (!db) {
      const fb = readFallback();
      delete fb.media[mediaId];
      writeFallback(fb);
      return;
    }

    const tx = db.transaction(STORE_MEDIA, 'readwrite');
    tx.objectStore(STORE_MEDIA).delete(mediaId);
    await txDone(tx);
  },

  async clearProjectMedia(projectId: string): Promise<void> {
    for (const [id, rec] of sessionMediaStore.entries()) {
      if (rec.projectId === projectId) {
        sessionMediaStore.delete(id);
      }
    }

    const db = await openStudioDb();
    if (!db) {
      const fb = readFallback();
      for (const [id, m] of Object.entries(fb.media)) {
        if (m.projectId === projectId) delete fb.media[id];
      }
      writeFallback(fb);
      return;
    }

    const tx = db.transaction(STORE_MEDIA, 'readwrite');
    const keys = (await reqToPromise(
      tx.objectStore(STORE_MEDIA).index('by_project').getAllKeys(projectId)
    )) as IDBValidKey[];
    for (const key of keys) {
      tx.objectStore(STORE_MEDIA).delete(key);
    }
    await txDone(tx);
  },

  async exportProjectBackup(projectId: string): Promise<StudioProjectBackup | null> {
    const project = await this.getProject(projectId);
    if (!project) return null;
    const pages = await this.listProjectPages(projectId, project.pageOrder);
    const mediaMap = await this.getProjectMediaMap(projectId);
    return {
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      project,
      pages,
      media: Object.values(mediaMap),
    };
  },

  async importProjectBackup(rawJson: string): Promise<StudioProject> {
    const parsed = JSON.parse(rawJson) as Partial<StudioProjectBackup>;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      !parsed.project ||
      !Array.isArray(parsed.pages)
    ) {
      throw new Error('Invalid backup file structure.');
    }

    const now = new Date().toISOString();
    const newProjectId = createId('proj');
    const idMap = new Map<string, string>();
    const mediaIdMap = new Map<string, string>();

    const importedMedia: StudioMediaRecord[] = [];
    if (Array.isArray(parsed.media)) {
      for (const m of parsed.media) {
        if (
          m &&
          typeof m.dataUrl === 'string' &&
          m.dataUrl.startsWith('data:image/')
        ) {
          const newMediaId = createId('img');
          mediaIdMap.set(m.id, newMediaId);
          importedMedia.push({
            id: newMediaId,
            projectId: newProjectId,
            dataUrl: m.dataUrl,
            mimeType: typeof m.mimeType === 'string' ? m.mimeType : 'image/jpeg',
            fileName: typeof m.fileName === 'string' ? m.fileName : 'figure.jpg',
            sizeBytes: typeof m.sizeBytes === 'number' ? m.sizeBytes : m.dataUrl.length,
            createdAt: now,
          });
        }
      }
    }

    const importedPages: StudioPage[] = parsed.pages.map((p, idx) => {
      const newPageId = createId('page');
      if (typeof p.id === 'string') idMap.set(p.id, newPageId);
      const validKind =
        p.kind === 'title' ||
        p.kind === 'abstract' ||
        p.kind === 'chapter' ||
        p.kind === 'section' ||
        p.kind === 'appendix'
          ? p.kind
          : 'section';

      const remappedFigures = Array.isArray(p.figures)
        ? p.figures
            .filter((f) => f && mediaIdMap.has(f.mediaId))
            .map((f) => ({
              id: createId('fig'),
              mediaId: mediaIdMap.get(f.mediaId)!,
              caption: typeof f.caption === 'string' ? f.caption : '',
              widthPercent:
                typeof f.widthPercent === 'number'
                  ? Math.min(100, Math.max(30, f.widthPercent))
                  : 85,
              sessionOnly: false,
              fileName: typeof f.fileName === 'string' ? f.fileName : 'figure.jpg',
              createdAt: now,
            }))
        : [];

      return {
        id: newPageId,
        projectId: newProjectId,
        kind: validKind,
        inputMode: p.inputMode === 'latex' ? 'latex' : 'standard',
        chapterLabel:
          typeof p.chapterLabel === 'string' ? p.chapterLabel : `Section ${idx + 1}`,
        title: typeof p.title === 'string' ? p.title : `Page ${idx + 1}`,
        content: typeof p.content === 'string' ? p.content : '',
        figures: remappedFigures,
        updatedAt: now,
      };
    });

    const orderedPageIds: string[] = [];
    if (Array.isArray(parsed.project.pageOrder)) {
      for (const oldId of parsed.project.pageOrder) {
        const mapped = idMap.get(oldId);
        if (mapped) orderedPageIds.push(mapped);
      }
    }
    for (const p of importedPages) {
      if (!orderedPageIds.includes(p.id)) orderedPageIds.push(p.id);
    }

    const src = parsed.project;
    const restoredFormat: DocumentFormat =
      src.format === 'research_two_col'
        ? 'research_two_col'
        : src.format === 'academic'
          ? 'academic'
          : 'thesis';
    const restoredColumnMode =
      src.columnMode === 'single' || src.columnMode === 'double'
        ? src.columnMode
        : restoredFormat === 'research_two_col'
          ? 'double'
          : 'single';

    const importedProject: StudioProject = {
      id: newProjectId,
      title: typeof src.title === 'string' && src.title.trim() ? src.title : 'Imported Manuscript',
      subtitle: typeof src.subtitle === 'string' ? src.subtitle : '',
      author: typeof src.author === 'string' ? src.author : 'Author Name',
      institution: typeof src.institution === 'string' ? src.institution : '',
      department: typeof src.department === 'string' ? src.department : '',
      advisor: typeof src.advisor === 'string' ? src.advisor : '',
      dateLabel: typeof src.dateLabel === 'string' ? src.dateLabel : '',
      keywords: typeof src.keywords === 'string' ? src.keywords : '',
      format: restoredFormat,
      columnMode: restoredColumnMode,
      pageSize:
        src.pageSize === 'Letter' || src.pageSize === 'Legal' ? src.pageSize : 'A4',
      fontSizePt:
        src.fontSizePt === 10 || src.fontSizePt === 12 ? src.fontSizePt : 11,
      lineSpacing:
        src.lineSpacing === 'single' || src.lineSpacing === 'double'
          ? src.lineSpacing
          : 'onehalf',
      showRunningHeader: src.showRunningHeader !== false,
      showPageNumbers: src.showPageNumbers !== false,
      pageOrder: orderedPageIds,
      createdAt: now,
      updatedAt: now,
    };

    await this.saveProject(importedProject);
    await this.savePagesBulk(importedPages);
    for (const m of importedMedia) {
      await this.saveMedia(m, false);
    }
    return importedProject;
  },

  async purgeOrphanedMedia(projectId?: string): Promise<number> {
    const db = await openStudioDb();
    let pages: StudioPage[] = [];
    let storedMedia: StudioMediaRecord[] = [];

    if (!db) {
      const fb = readFallback();
      pages = Object.values(fb.pages);
      storedMedia = Object.values(fb.media);
    } else {
      const tx = db.transaction([STORE_PAGES, STORE_MEDIA], 'readonly');
      pages = (await reqToPromise(tx.objectStore(STORE_PAGES).getAll())) as StudioPage[];
      storedMedia = (await reqToPromise(
        tx.objectStore(STORE_MEDIA).getAll()
      )) as StudioMediaRecord[];
    }

    const referencedIds = new Set<string>();
    const inlineTokenRegex = /studio-img:([a-zA-Z0-9_-]+)/g;
    for (const p of pages) {
      for (const fig of p.figures || []) {
        referencedIds.add(fig.mediaId);
      }
      if (p.content) {
        let m: RegExpExecArray | null;
        while ((m = inlineTokenRegex.exec(p.content)) !== null) {
          referencedIds.add(m[1]);
        }
        inlineTokenRegex.lastIndex = 0;
      }
    }

    let removedCount = 0;

    // Purge unreferenced session-RAM media
    for (const [id, rec] of sessionMediaStore.entries()) {
      if (projectId && rec.projectId !== projectId) continue;
      if (!referencedIds.has(id)) {
        sessionMediaStore.delete(id);
        removedCount++;
      }
    }

    // Purge unreferenced persisted IndexedDB / fallback media
    const orphanIds = storedMedia
      .filter((m) => (!projectId || m.projectId === projectId) && !referencedIds.has(m.id))
      .map((m) => m.id);

    if (orphanIds.length > 0) {
      if (!db) {
        const fb = readFallback();
        for (const id of orphanIds) {
          delete fb.media[id];
        }
        writeFallback(fb);
      } else {
        const tx = db.transaction(STORE_MEDIA, 'readwrite');
        const store = tx.objectStore(STORE_MEDIA);
        for (const id of orphanIds) {
          store.delete(id);
        }
        await txDone(tx);
      }
      removedCount += orphanIds.length;
    }

    return removedCount;
  },

  async getLocalStorageStats(): Promise<StudioStorageStats> {
    const db = await openStudioDb();
    let projects: StudioProject[] = [];
    let pages: StudioPage[] = [];
    let media: StudioMediaRecord[] = [];

    if (!db) {
      const fb = readFallback();
      projects = Object.values(fb.projects);
      pages = Object.values(fb.pages);
      media = Object.values(fb.media);
    } else {
      const tx = db.transaction([STORE_PROJECTS, STORE_PAGES, STORE_MEDIA], 'readonly');
      [projects, pages, media] = (await Promise.all([
        reqToPromise(tx.objectStore(STORE_PROJECTS).getAll()),
        reqToPromise(tx.objectStore(STORE_PAGES).getAll()),
        reqToPromise(tx.objectStore(STORE_MEDIA).getAll()),
      ])) as [StudioProject[], StudioPage[], StudioMediaRecord[]];
    }

    const mediaById = new Map<string, StudioMediaRecord>();
    for (const m of media) mediaById.set(m.id, m);
    let sessionOnlyCount = 0;
    for (const [id, rec] of sessionMediaStore.entries()) {
      if (!mediaById.has(id)) sessionOnlyCount++;
      mediaById.set(id, rec);
    }

    let textBytes = 0;
    for (const p of projects) {
      textBytes += (p.title.length + p.subtitle.length + p.author.length + p.keywords.length + 220) * 2;
    }
    for (const pg of pages) {
      textBytes += (pg.title.length + pg.chapterLabel.length + pg.content.length + 140) * 2;
    }
    let mediaBytes = 0;
    for (const m of mediaById.values()) {
      mediaBytes += m.sizeBytes || Math.round((m.dataUrl.length * 3) / 4);
    }

    return {
      projectCount: projects.length,
      pageCount: pages.length,
      mediaCount: mediaById.size,
      sessionMediaCount: sessionOnlyCount,
      estimatedBytes: textBytes + mediaBytes,
    };
  },

  async clearAllLocalData(): Promise<void> {
    sessionMediaStore.clear();
    try {
      window.localStorage.removeItem(FALLBACK_KEY);
    } catch {
      // Ignore
    }

    const db = await openStudioDb();
    if (!db) return;

    const tx = db.transaction(
      [STORE_PROJECTS, STORE_PAGES, STORE_MEDIA],
      'readwrite'
    );
    tx.objectStore(STORE_PROJECTS).clear();
    tx.objectStore(STORE_PAGES).clear();
    tx.objectStore(STORE_MEDIA).clear();
    await txDone(tx);
  },
};

/**
 * Client-side local image optimization via Canvas so any uploaded device image
 * (PNG, JPG, WebP, GIF, BMP, AVIF, SVG) renders crisply on A4/Letter/Legal pages
 * while keeping browser IndexedDB/memory fast and lightweight.
 */
export async function optimizeLocalImageFile(
  file: File,
  maxDimension = 1600
): Promise<{ dataUrl: string; mimeType: string; sizeBytes: number }> {
  const looksLikeImage =
    file.type.startsWith('image/') ||
    /\.(png|jpe?g|webp|gif|bmp|avif|svg)$/i.test(file.name);

  if (!looksLikeImage) {
    throw new Error('Please choose a valid image file from your device.');
  }
  if (file.size > 20 * 1024 * 1024) {
    throw new Error('Image is larger than 20 MB. Please choose a smaller file.');
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.onload = () => {
      const originalUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!originalUrl) {
        reject(new Error('Could not read the selected image.'));
        return;
      }

      // Preserve SVG cleanly without rasterizing loss
      if (file.type === 'image/svg+xml' || /\.svg$/i.test(file.name)) {
        resolve({
          dataUrl: originalUrl,
          mimeType: 'image/svg+xml',
          sizeBytes: file.size || Math.round((originalUrl.length * 3) / 4),
        });
        return;
      }

      const img = new Image();
      img.onerror = () => {
        // Fallback if browser cannot decode exotic image format into canvas
        reject(
          new Error(
            'Could not decode this image format in your browser. Please use PNG, JPG, or WebP.'
          )
        );
      };
      img.onload = () => {
        try {
          const w = img.naturalWidth || img.width;
          const h = img.naturalHeight || img.height;
          const scale = Math.min(1, maxDimension / Math.max(w, h, 1));
          const targetW = Math.max(1, Math.round(w * scale));
          const targetH = Math.max(1, Math.round(h * scale));

          const canvas = document.createElement('canvas');
          canvas.width = targetW;
          canvas.height = targetH;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve({
              dataUrl: originalUrl,
              mimeType: file.type || 'image/png',
              sizeBytes: file.size,
            });
            return;
          }

          const usePng =
            (file.type === 'image/png' || file.type === 'image/webp') &&
            file.size < 950 * 1024;
          if (!usePng) {
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, targetW, targetH);
          }
          ctx.drawImage(img, 0, 0, targetW, targetH);

          const mimeType = usePng ? 'image/png' : 'image/jpeg';
          const dataUrl = canvas.toDataURL(mimeType, usePng ? undefined : 0.86);
          const estimatedBytes = Math.round((dataUrl.length * 3) / 4);
          resolve({ dataUrl, mimeType, sizeBytes: estimatedBytes });
        } catch {
          resolve({
            dataUrl: originalUrl,
            mimeType: file.type || 'image/jpeg',
            sizeBytes: file.size,
          });
        }
      };
      img.src = originalUrl;
    };
    reader.readAsDataURL(file);
  });
}
