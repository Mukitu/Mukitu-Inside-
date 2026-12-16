import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Bold,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Code2,
  Columns2,
  Copy,
  Download,
  Eye,
  FileCode2,
  FileImage,
  FilePlus2,
  FileText,
  FolderOpen,
  HardDrive,
  Heading1,
  Heading2,
  ImagePlus,
  Italic,
  Layers,
  List,
  Loader2,
  Moon,
  Plus,
  Printer,
  Quote,
  RectangleVertical,
  Search,
  Settings2,
  Sigma,
  Sun,
  Table2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  createStarterManuscript,
  optimizeLocalImageFile,
  studioStorage,
} from './indexedDb';
import { generateLatexSource } from './latexExport';
import { StudioPageCanvas } from './StudioPageCanvas';
import {
  FORMAT_LABELS,
  PAGE_SIZE_SPECS,
  countWords,
  createId,
  formatBytes,
  getEffectiveColumnMode,
  summarizePage,
  type ColumnMode,
  type DocumentFormat,
  type LineSpacingMode,
  type PageSize,
  type StudioFigureRef,
  type StudioInputMode,
  type StudioMediaRecord,
  type StudioPage,
  type StudioPageKind,
  type StudioPageSummary,
  type StudioProject,
  type StudioStorageStats,
} from './types';

interface DocumentStudioViewProps {
  isDark: boolean;
  onToggleTheme: () => void;
  onExit: () => void;
}

const OUTLINE_WINDOW_SIZE = 40;

const PAGE_KIND_OPTIONS: Array<{ value: StudioPageKind; label: string }> = [
  { value: 'title', label: 'Title Page' },
  { value: 'abstract', label: 'Abstract' },
  { value: 'chapter', label: 'Chapter' },
  { value: 'section', label: 'Section' },
  { value: 'appendix', label: 'Appendix' },
];

function sanitizeDownloadBase(title: string): string {
  const cleaned = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return cleaned || 'manuscript';
}

function triggerFileDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function DocumentStudioView({
  isDark,
  onToggleTheme,
  onExit,
}: DocumentStudioViewProps) {
  const [booting, setBooting] = useState(true);
  const [projects, setProjects] = useState<StudioProject[]>([]);
  const [activeProject, setActiveProject] = useState<StudioProject | null>(null);
  const [pageSummaries, setPageSummaries] = useState<StudioPageSummary[]>([]);
  const [activePageId, setActivePageId] = useState<string | null>(null);
  const [activePage, setActivePage] = useState<StudioPage | null>(null);
  const [mediaMap, setMediaMap] = useState<Record<string, StudioMediaRecord>>({});

  // UI & navigation states
  const [mobilePane, setMobilePane] = useState<'pages' | 'editor' | 'preview'>('editor');
  const [outlineQuery, setOutlineQuery] = useState('');
  const [outlineWindow, setOutlineWindow] = useState(0);
  const [jumpPageInput, setJumpPageInput] = useState('');
  const [zoomMode, setZoomMode] = useState<'fit' | '75' | '100'>('fit');
  const [previewScale, setPreviewScale] = useState(0.66);

  // Panels & dialogs
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [projectsOpen, setProjectsOpen] = useState(false);
  const [newDocFormat, setNewDocFormat] = useState<DocumentFormat>('thesis');
  const [newDocPageSize, setNewDocPageSize] = useState<PageSize>('A4');
  const [newDocTitle, setNewDocTitle] = useState('');
  const [insertSessionOnly, setInsertSessionOnly] = useState(false);
  const [confirmAction, setConfirmAction] = useState<
    null | 'delete_page' | 'clear_media' | 'reset_all' | 'delete_project'
  >(null);

  // Status & export states
  const [saveLabel, setSaveLabel] = useState('Saved locally');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [exportingPng, setExportingPng] = useState(false);
  const [exportingPdf, setExportingPdf] = useState<'single' | 'full' | null>(null);
  const [printPages, setPrintPages] = useState<StudioPage[] | null>(null);
  const [storageEngineLabel, setStorageEngineLabel] = useState('IndexedDB');
  const [storageStats, setStorageStats] = useState<StudioStorageStats | null>(null);

  // Refs
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const backupInputRef = useRef<HTMLInputElement>(null);
  const previewWrapRef = useRef<HTMLDivElement>(null);
  const previewSheetRef = useRef<HTMLDivElement>(null);
  const saveTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const refreshStorageStats = useCallback(async () => {
    const stats = await studioStorage.getLocalStorageStats();
    setStorageStats(stats);
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 3200);
  }, []);

  const loadProjectWorkspace = useCallback(async (project: StudioProject) => {
    const [summaries, media] = await Promise.all([
      studioStorage.listProjectPageSummaries(project.id, project.pageOrder),
      studioStorage.getProjectMediaMap(project.id),
    ]);

    let finalSummaries = summaries;
    let firstPage: StudioPage | null = null;

    if (summaries.length === 0) {
      const now = new Date().toISOString();
      const blankPage: StudioPage = {
        id: createId('page'),
        projectId: project.id,
        kind: 'section',
        inputMode: 'standard',
        chapterLabel: 'Section 1',
        title: 'Untitled Page',
        content: '',
        figures: [],
        updatedAt: now,
      };
      const updatedProject: StudioProject = {
        ...project,
        pageOrder: [blankPage.id],
        updatedAt: now,
      };
      await Promise.all([
        studioStorage.saveProject(updatedProject),
        studioStorage.savePage(blankPage),
      ]);
      firstPage = blankPage;
      finalSummaries = [summarizePage(blankPage)];
      setActiveProject(updatedProject);
    } else {
      setActiveProject(project);
      firstPage = await studioStorage.getPage(summaries[0].id);
    }

    setPageSummaries(finalSummaries);
    setMediaMap(media);
    setActivePageId(firstPage?.id ?? null);
    setActivePage(firstPage);
    setOutlineWindow(0);
    setOutlineQuery('');
    const stats = await studioStorage.getLocalStorageStats();
    setStorageStats(stats);
  }, []);

  // Bootstrap from browser-local IndexedDB on mount
  useEffect(() => {
    let mounted = true;

    (async () => {
      const hasIdb = await studioStorage.isIndexedDbAvailable();
      if (mounted) setStorageEngineLabel(hasIdb ? 'IndexedDB' : 'Local Storage');

      let existing = await studioStorage.listProjects();
      if (existing.length === 0) {
        const starter = createStarterManuscript('thesis', 'A4');
        await studioStorage.saveProject(starter.project);
        await studioStorage.savePagesBulk(starter.pages);
        existing = [starter.project];
      }

      if (!mounted) return;
      setProjects(existing);
      await loadProjectWorkspace(existing[0]);
      if (mounted) setBooting(false);
    })();

    return () => {
      mounted = false;
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, [loadProjectWorkspace]);

  // Responsive Fit-Width scaling for live preview paper sheet
  useEffect(() => {
    if (!activeProject) return;
    const spec = PAGE_SIZE_SPECS[activeProject.pageSize];

    const recalcScale = () => {
      if (zoomMode === '100') {
        setPreviewScale(1);
        return;
      }
      if (zoomMode === '75') {
        setPreviewScale(0.75);
        return;
      }
      const wrap = previewWrapRef.current;
      if (!wrap) return;
      const available = Math.max(260, wrap.clientWidth - 36);
      const next = Math.min(0.95, Math.max(0.32, available / spec.previewWidthPx));
      setPreviewScale(next);
    };

    recalcScale();
    const observer = new ResizeObserver(recalcScale);
    if (previewWrapRef.current) observer.observe(previewWrapRef.current);
    window.addEventListener('resize', recalcScale);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', recalcScale);
    };
  }, [activeProject, zoomMode, mobilePane]);

  const activePageIndex = useMemo(() => {
    if (!activePageId) return 0;
    const idx = pageSummaries.findIndex((p) => p.id === activePageId);
    return idx >= 0 ? idx : 0;
  }, [pageSummaries, activePageId]);

  const totalWordCount = useMemo(
    () => pageSummaries.reduce((acc, p) => acc + p.wordCount, 0),
    [pageSummaries]
  );

  // Persist current page edits cleanly before switching pages
  const flushActivePageSave = useCallback(
    async (pageToFlush: StudioPage | null) => {
      if (!pageToFlush) return;
      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      await studioStorage.savePage(pageToFlush);
    },
    []
  );

  const selectPageById = useCallback(
    async (pageId: string) => {
      if (pageId === activePageId) return;
      await flushActivePageSave(activePage);
      const loaded = await studioStorage.getPage(pageId);
      if (loaded) {
        setActivePageId(loaded.id);
        setActivePage(loaded);
        const idx = pageSummaries.findIndex((p) => p.id === loaded.id);
        if (idx >= 0) {
          setOutlineWindow(Math.floor(idx / OUTLINE_WINDOW_SIZE));
        }
      }
    },
    [activePageId, activePage, flushActivePageSave, pageSummaries]
  );

  const schedulePageSave = useCallback(
    (nextPage: StudioPage) => {
      setActivePage(nextPage);
      const nextSummary = summarizePage(nextPage);
      setPageSummaries((prev) =>
        prev.map((item) => (item.id === nextPage.id ? nextSummary : item))
      );
      setSaveLabel('Saving...');

      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = window.setTimeout(async () => {
        await studioStorage.savePage(nextPage);
        if (activeProject) {
          const stamped: StudioProject = {
            ...activeProject,
            updatedAt: new Date().toISOString(),
          };
          await studioStorage.saveProject(stamped);
        }
        setSaveLabel('Saved locally');
      }, 360);
    },
    [activeProject]
  );

  const updateProjectMeta = useCallback(
    async (patch: Partial<StudioProject>) => {
      if (!activeProject) return;
      const updated: StudioProject = {
        ...activeProject,
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      setActiveProject(updated);
      setProjects((prev) =>
        prev.map((p) => (p.id === updated.id ? updated : p))
      );
      await studioStorage.saveProject(updated);
      setSaveLabel('Saved locally');
    },
    [activeProject]
  );

  const handleChangeFormat = useCallback(
    async (nextFormat: DocumentFormat) => {
      const nextColumnMode: ColumnMode =
        nextFormat === 'research_two_col' ? 'double' : 'single';
      await updateProjectMeta({
        format: nextFormat,
        columnMode: nextColumnMode,
      });
      showToast(`Switched to ${FORMAT_LABELS[nextFormat]}`);
    },
    [updateProjectMeta, showToast]
  );

  const handleChangeColumnMode = useCallback(
    async (nextColumnMode: ColumnMode) => {
      await updateProjectMeta({ columnMode: nextColumnMode });
      showToast(
        nextColumnMode === 'double'
          ? 'Two-column layout enabled'
          : 'Single-column layout enabled'
      );
    },
    [updateProjectMeta, showToast]
  );

  const handleAddPages = useCallback(
    async (count: number) => {
      if (!activeProject) return;
      await flushActivePageSave(activePage);

      const now = new Date().toISOString();
      const startNum = pageSummaries.length + 1;
      const isThesis = activeProject.format === 'thesis';
      const isResearchPaper = activeProject.format === 'research_two_col';
      const newPages: StudioPage[] = [];

      for (let i = 0; i < count; i++) {
        const num = startNum + i;
        newPages.push({
          id: createId('page'),
          projectId: activeProject.id,
          kind: isThesis ? 'chapter' : 'section',
          chapterLabel: isThesis
            ? `Chapter ${num}`
            : isResearchPaper
              ? `Paper Page ${num}`
              : `Section ${num}`,
          title: isResearchPaper ? `Section ${num}` : `Page ${num}`,
          content: '',
          figures: [],
          updatedAt: now,
        });
      }

      const nextOrder = [...activeProject.pageOrder, ...newPages.map((p) => p.id)];
      const updatedProject: StudioProject = {
        ...activeProject,
        pageOrder: nextOrder,
        updatedAt: now,
      };

      await Promise.all([
        studioStorage.savePagesBulk(newPages),
        studioStorage.saveProject(updatedProject),
      ]);

      const nextSummaries = [...pageSummaries, ...newPages.map(summarizePage)];
      setActiveProject(updatedProject);
      setProjects((prev) =>
        prev.map((p) => (p.id === updatedProject.id ? updatedProject : p))
      );
      setPageSummaries(nextSummaries);

      const focusPage = newPages[0];
      setActivePageId(focusPage.id);
      setActivePage(focusPage);
      const newIdx = nextSummaries.findIndex((p) => p.id === focusPage.id);
      if (newIdx >= 0) {
        setOutlineWindow(Math.floor(newIdx / OUTLINE_WINDOW_SIZE));
      }

      showToast(
        count === 1
          ? `Added page ${startNum}`
          : `Added ${count} pages (${nextSummaries.length} total)`
      );
    },
    [activeProject, activePage, flushActivePageSave, pageSummaries, showToast]
  );

  const handleDuplicateActivePage = useCallback(async () => {
    if (!activeProject || !activePage) return;
    await flushActivePageSave(activePage);

    const now = new Date().toISOString();
    const clone: StudioPage = {
      ...activePage,
      id: createId('page'),
      title: `${activePage.title} (Copy)`,
      figures: activePage.figures.map((f) => ({ ...f, id: createId('fig') })),
      updatedAt: now,
    };

    const insertAt = activePageIndex + 1;
    const nextOrder = [...activeProject.pageOrder];
    nextOrder.splice(insertAt, 0, clone.id);

    const updatedProject: StudioProject = {
      ...activeProject,
      pageOrder: nextOrder,
      updatedAt: now,
    };

    await Promise.all([
      studioStorage.savePage(clone),
      studioStorage.saveProject(updatedProject),
    ]);

    const nextSummaries = [...pageSummaries];
    nextSummaries.splice(insertAt, 0, summarizePage(clone));

    setActiveProject(updatedProject);
    setPageSummaries(nextSummaries);
    setActivePageId(clone.id);
    setActivePage(clone);
    showToast('Page duplicated');
  }, [
    activeProject,
    activePage,
    activePageIndex,
    flushActivePageSave,
    pageSummaries,
    showToast,
  ]);

  const handleMovePage = useCallback(
    async (direction: -1 | 1) => {
      if (!activeProject || !activePageId) return;
      const targetIdx = activePageIndex + direction;
      if (targetIdx < 0 || targetIdx >= pageSummaries.length) return;

      const nextOrder = [...activeProject.pageOrder];
      const [movedId] = nextOrder.splice(activePageIndex, 1);
      nextOrder.splice(targetIdx, 0, movedId);

      const nextSummaries = [...pageSummaries];
      const [movedSummary] = nextSummaries.splice(activePageIndex, 1);
      nextSummaries.splice(targetIdx, 0, movedSummary);

      const updatedProject: StudioProject = {
        ...activeProject,
        pageOrder: nextOrder,
        updatedAt: new Date().toISOString(),
      };

      setActiveProject(updatedProject);
      setPageSummaries(nextSummaries);
      setOutlineWindow(Math.floor(targetIdx / OUTLINE_WINDOW_SIZE));
      await studioStorage.saveProject(updatedProject);
    },
    [activeProject, activePageId, activePageIndex, pageSummaries]
  );

  const handleDeleteActivePage = useCallback(async () => {
    if (!activeProject || !activePageId || pageSummaries.length <= 1) {
      setConfirmAction(null);
      showToast('A document must have at least one page.');
      return;
    }

    // Cancel any pending debounced write for the page being deleted
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }

    const deletingId = activePageId;
    const nextOrder = activeProject.pageOrder.filter((id) => id !== deletingId);
    const nextSummaries = pageSummaries.filter((p) => p.id !== deletingId);
    const nextIdx = Math.min(activePageIndex, nextSummaries.length - 1);
    const nextPageId = nextSummaries[nextIdx]?.id ?? null;

    const updatedProject: StudioProject = {
      ...activeProject,
      pageOrder: nextOrder,
      updatedAt: new Date().toISOString(),
    };

    await Promise.all([
      studioStorage.deletePage(deletingId),
      studioStorage.saveProject(updatedProject),
    ]);

    // Purge any orphaned local/session images that belonged only to the deleted page
    const purgedCount = await studioStorage.purgeOrphanedMedia(activeProject.id);
    const refreshedMedia = await studioStorage.getProjectMediaMap(activeProject.id);

    setActiveProject(updatedProject);
    setProjects((prev) =>
      prev.map((p) => (p.id === updatedProject.id ? updatedProject : p))
    );
    setPageSummaries(nextSummaries);
    setMediaMap(refreshedMedia);

    if (nextPageId) {
      const loaded = await studioStorage.getPage(nextPageId);
      setActivePageId(nextPageId);
      setActivePage(loaded);
    }

    setConfirmAction(null);
    await refreshStorageStats();
    showToast(
      purgedCount > 0
        ? `Page deleted & freed ${purgedCount} unused cached ${purgedCount === 1 ? 'image' : 'images'}`
        : 'Page deleted from local storage'
    );
  }, [
    activeProject,
    activePageId,
    activePageIndex,
    pageSummaries,
    refreshStorageStats,
    showToast,
  ]);

  const handleClearLocalCache = useCallback(async () => {
    await flushActivePageSave(activePage);
    const purged = await studioStorage.purgeOrphanedMedia();
    if (activeProject) {
      const refreshedMedia = await studioStorage.getProjectMediaMap(activeProject.id);
      setMediaMap(refreshedMedia);
    }
    const stats = await studioStorage.getLocalStorageStats();
    setStorageStats(stats);
    showToast(
      purged > 0
        ? `Cleared ${purged} unused cached ${purged === 1 ? 'image' : 'images'} (${formatBytes(stats.estimatedBytes)} used)`
        : `Browser cache is clean (${formatBytes(stats.estimatedBytes)} used)`
    );
  }, [activePage, activeProject, flushActivePageSave, showToast]);

  const insertSnippet = useCallback(
    (snippet: string) => {
      if (!activePage) return;
      const ta = textareaRef.current;
      const current = activePage.content;
      if (!ta) {
        schedulePageSave({
          ...activePage,
          content: `${current}${current ? '\n\n' : ''}${snippet}`,
          updatedAt: new Date().toISOString(),
        });
        return;
      }

      const start = ta.selectionStart ?? current.length;
      const end = ta.selectionEnd ?? current.length;
      const nextContent =
        current.slice(0, start) + snippet + current.slice(end);
      schedulePageSave({
        ...activePage,
        content: nextContent,
        updatedAt: new Date().toISOString(),
      });

      window.requestAnimationFrame(() => {
        ta.focus();
        const cursor = start + snippet.length;
        ta.setSelectionRange(cursor, cursor);
      });
    },
    [activePage, schedulePageSave]
  );

  const buildFigureMarker = useCallback(
    (mediaId: string, caption: string, mode: StudioInputMode): string => {
      const safeCaption = caption.trim() || 'Figure caption';
      if (mode === 'latex') {
        return `\n\\begin{figure}[htbp]\n  \\centering\n  \\includegraphics[width=0.80\\textwidth]{studio-img:${mediaId}}\n  \\caption{${safeCaption}}\n\\end{figure}\n`;
      }
      return `\n![${safeCaption}](studio-img:${mediaId})\n`;
    },
    []
  );

  const handleInsertLocalImage = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file || !activeProject || !activePage) return;

      try {
        const optimized = await optimizeLocalImageFile(file);
        const now = new Date().toISOString();
        const mediaId = createId('img');
        const mediaRec: StudioMediaRecord = {
          id: mediaId,
          projectId: activeProject.id,
          dataUrl: optimized.dataUrl,
          mimeType: optimized.mimeType,
          fileName: file.name,
          sizeBytes: optimized.sizeBytes,
          createdAt: now,
        };

        await studioStorage.saveMedia(mediaRec, insertSessionOnly);
        setMediaMap((prev) => ({ ...prev, [mediaId]: mediaRec }));

        const defaultCaption =
          file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim() ||
          'Uploaded figure';
        const isTwoCol = getEffectiveColumnMode(activeProject) === 'double';
        const figRef: StudioFigureRef = {
          id: createId('fig'),
          mediaId,
          caption: defaultCaption,
          widthPercent: isTwoCol ? 65 : 85,
          sessionOnly: insertSessionOnly,
          fileName: file.name,
          createdAt: now,
        };

        const mode = activePage.inputMode ?? 'standard';
        const marker = buildFigureMarker(mediaId, defaultCaption, mode);
        const ta = textareaRef.current;
        const current = activePage.content;
        const start = ta?.selectionStart ?? current.length;
        const end = ta?.selectionEnd ?? current.length;
        const nextContent =
          current.slice(0, start) + marker + current.slice(end);

        schedulePageSave({
          ...activePage,
          content: nextContent,
          figures: [...activePage.figures, figRef],
          updatedAt: now,
        });

        await refreshStorageStats();
        showToast(
          insertSessionOnly
            ? `Uploaded "${file.name}" (session-only, ${formatBytes(optimized.sizeBytes)})`
            : `Uploaded "${file.name}" locally (${formatBytes(optimized.sizeBytes)})`
        );
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : 'Unable to upload selected image.'
        );
      }
    },
    [
      activeProject,
      activePage,
      insertSessionOnly,
      buildFigureMarker,
      schedulePageSave,
      refreshStorageStats,
      showToast,
    ]
  );

  const handleUpdateFigure = useCallback(
    (figureId: string, patch: Partial<StudioFigureRef>) => {
      if (!activePage) return;
      schedulePageSave({
        ...activePage,
        figures: activePage.figures.map((f) =>
          f.id === figureId ? { ...f, ...patch } : f
        ),
        updatedAt: new Date().toISOString(),
      });
    },
    [activePage, schedulePageSave]
  );

  const handleRemoveFigure = useCallback(
    async (figure: StudioFigureRef) => {
      if (!activePage) return;
      const escapedId = figure.mediaId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const cleanedContent = activePage.content
        .replace(
          new RegExp(
            `\\n?\\\\begin\\{figure\\*?\\}[\\s\\S]*?studio-img:${escapedId}[\\s\\S]*?\\\\end\\{figure\\*?\\}\\n?`,
            'g'
          ),
          '\n'
        )
        .replace(
          new RegExp(`\\n?!\\[[^\\]]*\\]\\(studio-img:${escapedId}\\)\\n?`, 'g'),
          '\n'
        )
        .replace(
          new RegExp(`\\n?\\\\includegraphics(?:\\[[^\\]]*\\])?\\{studio-img:${escapedId}\\}\\n?`, 'g'),
          '\n'
        )
        .replace(/\n{3,}/g, '\n\n');

      schedulePageSave({
        ...activePage,
        content: cleanedContent,
        figures: activePage.figures.filter((f) => f.id !== figure.id),
        updatedAt: new Date().toISOString(),
      });
      await studioStorage.deleteMedia(figure.mediaId);
      setMediaMap((prev) => {
        const next = { ...prev };
        delete next[figure.mediaId];
        return next;
      });
      await refreshStorageStats();
      showToast('Image removed & browser memory freed');
    },
    [activePage, schedulePageSave, refreshStorageStats, showToast]
  );

  const handleClearProjectMedia = useCallback(async () => {
    if (!activeProject) return;
    await flushActivePageSave(activePage);
    await studioStorage.clearProjectMedia(activeProject.id);

    const allPages = await studioStorage.listProjectPages(
      activeProject.id,
      activeProject.pageOrder
    );
    const cleanedPages = allPages.map((p) => {
      const strippedContent = p.content
        .replace(/\n?!\[[^\]]*\]\(studio-img:[a-zA-Z0-9_-]+\)\n?/g, '\n')
        .replace(
          /\n?\\begin\{figure\*?\}[\s\S]*?studio-img:[a-zA-Z0-9_-]+[\s\S]*?\\end\{figure\*?\}\n?/g,
          '\n'
        )
        .replace(/\n{3,}/g, '\n\n');
      return p.figures.length > 0 || strippedContent !== p.content
        ? {
            ...p,
            content: strippedContent,
            figures: [],
            updatedAt: new Date().toISOString(),
          }
        : p;
    });
    await studioStorage.savePagesBulk(cleanedPages);

    setMediaMap({});
    setPageSummaries(cleanedPages.map(summarizePage));
    if (activePageId) {
      const updatedCurrent = cleanedPages.find((p) => p.id === activePageId) ?? null;
      setActivePage(updatedCurrent);
    }
    setConfirmAction(null);
    await refreshStorageStats();
    showToast('All local & session images cleared');
  }, [
    activeProject,
    activePage,
    activePageId,
    flushActivePageSave,
    refreshStorageStats,
    showToast,
  ]);

  const handleCreateNewProject = useCallback(async () => {
    await flushActivePageSave(activePage);
    const starter = createStarterManuscript(newDocFormat, newDocPageSize);
    if (newDocTitle.trim()) {
      starter.project.title = newDocTitle.trim();
    }
    await studioStorage.saveProject(starter.project);
    await studioStorage.savePagesBulk(starter.pages);

    const updatedList = await studioStorage.listProjects();
    setProjects(updatedList);
    await loadProjectWorkspace(starter.project);
    setNewDocTitle('');
    setProjectsOpen(false);
    showToast('New manuscript created locally');
  }, [
    activePage,
    flushActivePageSave,
    loadProjectWorkspace,
    newDocFormat,
    newDocPageSize,
    newDocTitle,
    showToast,
  ]);

  const handleDeleteCurrentProject = useCallback(async () => {
    if (!activeProject) return;
    await studioStorage.deleteProject(activeProject.id);
    let remaining = await studioStorage.listProjects();
    if (remaining.length === 0) {
      const starter = createStarterManuscript('thesis', 'A4');
      await studioStorage.saveProject(starter.project);
      await studioStorage.savePagesBulk(starter.pages);
      remaining = [starter.project];
    }
    setProjects(remaining);
    await loadProjectWorkspace(remaining[0]);
    setConfirmAction(null);
    setProjectsOpen(false);
    showToast('Manuscript deleted from this browser');
  }, [activeProject, loadProjectWorkspace, showToast]);

  const handleResetAllLocalData = useCallback(async () => {
    await studioStorage.clearAllLocalData();
    const starter = createStarterManuscript('thesis', 'A4');
    await studioStorage.saveProject(starter.project);
    await studioStorage.savePagesBulk(starter.pages);
    setProjects([starter.project]);
    await loadProjectWorkspace(starter.project);
    setConfirmAction(null);
    setSettingsOpen(false);
    showToast('Local workspace reset');
  }, [loadProjectWorkspace, showToast]);

  const handleExportJsonBackup = useCallback(async () => {
    if (!activeProject) return;
    await flushActivePageSave(activePage);
    const backup = await studioStorage.exportProjectBackup(activeProject.id);
    if (!backup) return;
    const blob = new Blob([JSON.stringify(backup, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    triggerFileDownload(
      blob,
      `${sanitizeDownloadBase(activeProject.title)}-backup.json`
    );
    showToast('Local JSON backup downloaded');
  }, [activeProject, activePage, flushActivePageSave, showToast]);

  const handleImportJsonBackup = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;
      try {
        const text = await file.text();
        const imported = await studioStorage.importProjectBackup(text);
        const list = await studioStorage.listProjects();
        setProjects(list);
        await loadProjectWorkspace(imported);
        setSettingsOpen(false);
        showToast(`Imported "${imported.title}" (${imported.pageOrder.length} pages)`);
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : 'Failed to import backup file.'
        );
      }
    },
    [loadProjectWorkspace, showToast]
  );

  // Export active page as high-resolution 2x PNG
  const handleExportPagePng = useCallback(async () => {
    if (!activeProject || !activePage) return;
    setExportingPng(true);
    try {
      // On narrow viewports, ensure the preview pane is visible before capture
      if (!previewSheetRef.current || previewSheetRef.current.offsetWidth === 0) {
        setMobilePane('preview');
        await new Promise<void>((resolve) => {
          window.requestAnimationFrame(() => {
            window.setTimeout(resolve, 180);
          });
        });
      }

      const node = previewSheetRef.current;
      if (!node || node.offsetWidth === 0) {
        throw new Error('Preview surface unavailable');
      }

      let dataUrl: string;
      try {
        dataUrl = await toPng(node, {
          pixelRatio: 2,
          backgroundColor: '#FFFFFF',
          cacheBust: true,
        });
      } catch {
        // Safe fallback if browser blocks external font stylesheet inlining
        dataUrl = await toPng(node, {
          pixelRatio: 2,
          backgroundColor: '#FFFFFF',
          skipFonts: true,
          cacheBust: true,
        });
      }

      const anchor = document.createElement('a');
      anchor.href = dataUrl;
      anchor.download = `${sanitizeDownloadBase(activeProject.title)}-page-${
        activePageIndex + 1
      }.png`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      showToast(`Exported Page ${activePageIndex + 1} as PNG`);
    } catch {
      showToast('Could not render PNG. Try switching to Preview first.');
    } finally {
      setExportingPng(false);
    }
  }, [activeProject, activePage, activePageIndex, showToast]);

  // Export single page or full merged book (up to 500+ pages) as clean vector PDF via print
  const handleExportPdf = useCallback(
    async (scope: 'single' | 'full') => {
      if (!activeProject || !activePage) return;
      await flushActivePageSave(activePage);
      setExportingPdf(scope);

      const pagesToPrint =
        scope === 'single'
          ? [activePage]
          : await studioStorage.listProjectPages(
              activeProject.id,
              activeProject.pageOrder
            );

      const spec = PAGE_SIZE_SPECS[activeProject.pageSize];
      const styleId = 'studio-dynamic-page-style';
      let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
      if (!styleEl) {
        styleEl = document.createElement('style');
        styleEl.id = styleId;
        document.head.appendChild(styleEl);
      }
      styleEl.textContent = `@media print { @page { size: ${spec.cssPageSize}; margin: 0mm; } }`;

      const prevTitle = document.title;
      document.title =
        scope === 'single'
          ? `${activeProject.title || 'Document'} - Page ${activePageIndex + 1}`
          : activeProject.title || 'Document';
      document.body.classList.add('studio-printing');
      setPrintPages(pagesToPrint);

      const cleanup = () => {
        document.body.classList.remove('studio-printing');
        document.title = prevTitle;
        setPrintPages(null);
        setExportingPdf(null);
        window.removeEventListener('afterprint', cleanup);
      };

      window.addEventListener('afterprint', cleanup);

      // Give KaTeX and DOM enough frames to settle cleanly even for large books
      const settleDelay = pagesToPrint.length > 80 ? 450 : 180;
      window.setTimeout(() => {
        window.print();
        // Safety cleanup in case afterprint does not fire in embedded preview
        window.setTimeout(cleanup, 1200);
      }, settleDelay);
    },
    [activeProject, activePage, activePageIndex, flushActivePageSave]
  );

  // Export clean white-label LaTeX (.tex)
  const handleExportLatex = useCallback(async () => {
    if (!activeProject) return;
    await flushActivePageSave(activePage);
    const allPages = await studioStorage.listProjectPages(
      activeProject.id,
      activeProject.pageOrder
    );
    const tex = generateLatexSource(activeProject, allPages);
    const blob = new Blob([tex], { type: 'application/x-tex;charset=utf-8' });
    triggerFileDownload(blob, `${sanitizeDownloadBase(activeProject.title)}.tex`);
    showToast(`Exported ${allPages.length}-page LaTeX (.tex) source`);
  }, [activeProject, activePage, flushActivePageSave, showToast]);

  const handleJumpToPage = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      const targetNum = parseInt(jumpPageInput.trim(), 10);
      if (
        !Number.isFinite(targetNum) ||
        targetNum < 1 ||
        targetNum > pageSummaries.length
      ) {
        showToast(`Enter a page number between 1 and ${pageSummaries.length}`);
        return;
      }
      const target = pageSummaries[targetNum - 1];
      if (target) {
        await selectPageById(target.id);
        setJumpPageInput('');
      }
    },
    [jumpPageInput, pageSummaries, selectPageById, showToast]
  );

  // Filtered & windowed outline items for snappy 500+ page navigation
  const filteredOutline = useMemo(() => {
    const q = outlineQuery.trim().toLowerCase();
    const indexed = pageSummaries.map((summary, idx) => ({
      summary,
      pageNumber: idx + 1,
    }));
    if (!q) return indexed;
    return indexed.filter(
      ({ summary, pageNumber }) =>
        summary.title.toLowerCase().includes(q) ||
        summary.chapterLabel.toLowerCase().includes(q) ||
        String(pageNumber) === q
    );
  }, [pageSummaries, outlineQuery]);

  const totalOutlineWindows = Math.max(
    1,
    Math.ceil(filteredOutline.length / OUTLINE_WINDOW_SIZE)
  );
  const clampedOutlineWindow = Math.min(outlineWindow, totalOutlineWindows - 1);
  const visibleOutlineItems = useMemo(() => {
    const start = clampedOutlineWindow * OUTLINE_WINDOW_SIZE;
    return filteredOutline.slice(start, start + OUTLINE_WINDOW_SIZE);
  }, [filteredOutline, clampedOutlineWindow]);

  const activeSpec = activeProject
    ? PAGE_SIZE_SPECS[activeProject.pageSize]
    : PAGE_SIZE_SPECS.A4;

  const totalMediaCount = Object.keys(mediaMap).length;

  if (booting || !activeProject) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#F8FAFC] dark:bg-[#0B0F15] text-[#111827] dark:text-[#F3F4F6]">
        <div className="flex items-center gap-3 text-sm text-[#475569] dark:text-[#94A3B8]">
          <Loader2 className="h-4 w-4 animate-spin text-[#0D9488]" />
          <span>Loading local workspace...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh flex flex-col bg-[#F5F6F8] dark:bg-[#0B0F15] text-[#111827] dark:text-[#F1F5F9]">
      {/* Hidden File Inputs */}
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        onChange={handleInsertLocalImage}
        className="hidden"
      />
      <input
        ref={backupInputRef}
        type="file"
        accept="application/json,.json"
        onChange={handleImportJsonBackup}
        className="hidden"
      />

      {/* 100% White-Label Studio Top Bar (Hidden in Print) */}
      <div className="no-print sticky top-0 z-30 border-b border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF]/95 dark:bg-[#0F141D]/95 backdrop-blur-md">
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-5 py-2.5">
          {/* Left: Subtle Back, White-Label Studio Label & Project Switcher */}
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <button
              type="button"
              onClick={onExit}
              title="Leave Studio"
              aria-label="Leave Studio"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#141B26] text-[#475569] dark:text-[#94A3B8] hover:border-[#0D9488] hover:text-[#0D9488] transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setProjectsOpen(true)}
              className="inline-flex min-w-0 max-w-[240px] sm:max-w-[320px] items-center gap-2 rounded-md border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#141B26] px-3 h-9 text-left hover:border-[#0D9488] transition-colors"
            >
              <FolderOpen className="h-4 w-4 shrink-0 text-[#0D9488] dark:text-[#2DD4BF]" />
              <span className="truncate text-xs sm:text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                {activeProject.title || 'Untitled Manuscript'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              title="View local browser storage & clear cache"
              className="hidden xl:inline-flex items-center gap-1.5 text-xs text-[#64748B] dark:text-[#94A3B8] hover:text-[#0D9488] dark:hover:text-[#2DD4BF] whitespace-nowrap tabular-nums transition-colors"
            >
              <HardDrive className="h-3.5 w-3.5 text-[#0D9488] dark:text-[#2DD4BF]" />
              <span>{saveLabel}</span>
              <span aria-hidden="true">·</span>
              <span>{pageSummaries.length} {pageSummaries.length === 1 ? 'page' : 'pages'}</span>
              <span aria-hidden="true">·</span>
              <span>{totalWordCount.toLocaleString()} words</span>
              {storageStats && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{formatBytes(storageStats.estimatedBytes)}</span>
                </>
              )}
            </button>
          </div>

          {/* Right: Format, Column Mode, Paper Size, Settings & Export Actions */}
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 shrink-0">
            <select
              aria-label="Document Format"
              value={activeProject.format}
              onChange={(e) =>
                handleChangeFormat(e.target.value as DocumentFormat)
              }
              className="hidden md:block h-9 rounded-md border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#141B26] px-2.5 text-xs font-medium text-[#1E293B] dark:text-[#E2E8F0] focus:border-[#0D9488] focus:outline-none"
            >
              <option value="thesis">Thesis / Monograph</option>
              <option value="research_two_col">Two-Column Research Paper</option>
              <option value="academic">Academic / Report</option>
            </select>

            <div
              role="group"
              aria-label="Column layout mode"
              className="hidden lg:inline-flex h-9 items-center rounded-md border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#141B26] p-0.5"
            >
              {(
                [
                  { id: 'single', label: '1-Col', icon: RectangleVertical },
                  { id: 'double', label: '2-Col', icon: Columns2 },
                ] as const
              ).map((opt) => {
                const Icon = opt.icon;
                const active = getEffectiveColumnMode(activeProject) === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleChangeColumnMode(opt.id)}
                    aria-pressed={active}
                    title={
                      opt.id === 'double'
                        ? 'Two-column layout'
                        : 'Single-column layout'
                    }
                    className={`inline-flex h-7 items-center gap-1 rounded px-2 text-[11px] font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#0F172A] dark:bg-[#0D9488] text-white'
                        : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>

            <select
              aria-label="Page Size"
              value={activeProject.pageSize}
              onChange={(e) =>
                updateProjectMeta({ pageSize: e.target.value as PageSize })
              }
              className="hidden sm:block h-9 rounded-md border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#141B26] px-2.5 text-xs font-medium text-[#1E293B] dark:text-[#E2E8F0] focus:border-[#0D9488] focus:outline-none"
            >
              <option value="A4">A4</option>
              <option value="Letter">US Letter</option>
              <option value="Legal">US Legal</option>
            </select>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#141B26] px-2.5 sm:px-3 text-xs font-medium text-[#334155] dark:text-[#CBD5E1] hover:border-[#0D9488] transition-colors whitespace-nowrap"
            >
              <Settings2 className="h-3.5 w-3.5 text-[#0D9488] dark:text-[#2DD4BF]" />
              <span className="hidden sm:inline">Setup</span>
            </button>

            <button
              type="button"
              onClick={handleExportPagePng}
              disabled={exportingPng}
              title="Download current page as PNG"
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#141B26] px-2.5 sm:px-3 text-xs font-medium text-[#334155] dark:text-[#CBD5E1] hover:border-[#0D9488] transition-colors whitespace-nowrap disabled:opacity-60"
            >
              {exportingPng ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <FileImage className="h-3.5 w-3.5 text-[#0D9488] dark:text-[#2DD4BF]" />
              )}
              <span className="hidden md:inline">PNG</span>
            </button>

            <button
              type="button"
              onClick={handleExportLatex}
              title="Download complete LaTeX (.tex) source"
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#141B26] px-2.5 sm:px-3 text-xs font-medium text-[#334155] dark:text-[#CBD5E1] hover:border-[#0D9488] transition-colors whitespace-nowrap"
            >
              <FileCode2 className="h-3.5 w-3.5 text-[#0D9488] dark:text-[#2DD4BF]" />
              <span className="hidden md:inline">.tex</span>
            </button>

            <button
              type="button"
              onClick={() => handleExportPdf('full')}
              disabled={exportingPdf !== null}
              title="Merge all pages and export PDF"
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#0F172A] dark:bg-[#0D9488] px-3 sm:px-3.5 text-xs font-medium text-white hover:bg-[#0D9488] dark:hover:bg-[#14B8A6] transition-colors whitespace-nowrap disabled:opacity-60"
            >
              {exportingPdf === 'full' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Printer className="h-3.5 w-3.5" />
              )}
              <span>Export PDF</span>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#141B26] text-[#475569] dark:text-[#94A3B8] hover:border-[#0D9488] transition-colors"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Pane Switcher (< 1024px) */}
        <div className="flex lg:hidden items-center justify-between gap-2 border-t border-[#E2E8F0] dark:border-[#1E293B] px-3 py-1.5 bg-[#F8FAFC] dark:bg-[#0B0F15]">
          <div className="grid grid-cols-3 gap-1 flex-1 rounded-md bg-[#E2E8F0]/70 dark:bg-[#141B26] p-0.5">
            {(
              [
                { id: 'pages', label: `Pages (${pageSummaries.length})` },
                { id: 'editor', label: 'Editor' },
                { id: 'preview', label: 'Preview' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMobilePane(tab.id)}
                className={`min-h-[34px] rounded text-xs font-medium transition-colors ${
                  mobilePane === tab.id
                    ? 'bg-[#FFFFFF] dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F8FAFC] shadow-xs'
                    : 'text-[#64748B] dark:text-[#94A3B8]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Inline Toast Feedback */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-md border border-[#0D9488]/40 bg-[#0F172A] dark:bg-[#141B26] px-4 py-2.5 text-xs font-medium text-white shadow-lg"
        >
          <Check className="h-3.5 w-3.5 text-[#2DD4BF]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Main 3-Pane High-Capacity Workbench (Hidden in Print) */}
      <div className="no-print flex-1 grid grid-cols-1 lg:grid-cols-[270px_minmax(0,1fr)_minmax(0,1.08fr)] min-h-0">
        {/* PANE 1: Pages & Chapters Outline (Supports 200-500+ Pages via Windowing) */}
        <aside
          className={`${
            mobilePane === 'pages' ? 'flex' : 'hidden lg:flex'
          } flex-col border-r border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#0F141D] lg:h-[calc(100dvh-58px)] lg:sticky lg:top-[58px]`}
        >
          <div className="p-3 border-b border-[#E2E8F0] dark:border-[#1E293B] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                <Layers className="h-3.5 w-3.5 text-[#0D9488] dark:text-[#2DD4BF]" />
                <span>Manuscript Pages</span>
              </div>
              <span className="text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                {pageSummaries.length} total
              </span>
            </div>

            {/* Add Page + Quick Bulk Add for 200-500 Page Theses */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleAddPages(1)}
                className="flex-1 inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-[#0F172A] dark:bg-[#0D9488] px-2.5 text-xs font-medium text-white hover:bg-[#0D9488] dark:hover:bg-[#14B8A6] transition-colors whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Page</span>
              </button>
              <button
                type="button"
                onClick={() => handleAddPages(10)}
                title="Add 10 blank pages"
                className="inline-flex h-9 items-center justify-center rounded-md border border-[#E2E8F0] dark:border-[#1E293B] px-2 text-xs font-medium text-[#334155] dark:text-[#CBD5E1] hover:border-[#0D9488] tabular-nums"
              >
                +10
              </button>
              <button
                type="button"
                onClick={() => handleAddPages(50)}
                title="Add 50 blank pages for large thesis drafting"
                className="inline-flex h-9 items-center justify-center rounded-md border border-[#E2E8F0] dark:border-[#1E293B] px-2 text-xs font-medium text-[#334155] dark:text-[#CBD5E1] hover:border-[#0D9488] tabular-nums"
              >
                +50
              </button>
            </div>

            {/* Filter & Jump to Page # */}
            <div className="flex items-center gap-1.5">
              <div className="relative flex-1 min-w-0">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#94A3B8]" />
                <input
                  type="search"
                  value={outlineQuery}
                  onChange={(e) => {
                    setOutlineQuery(e.target.value);
                    setOutlineWindow(0);
                  }}
                  placeholder="Find chapter or page..."
                  className="h-8 w-full rounded-md border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F15] pl-8 pr-2 text-xs text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#94A3B8] focus:border-[#0D9488] focus:outline-none"
                />
              </div>

              <form onSubmit={handleJumpToPage} className="flex items-center shrink-0">
                <input
                  type="number"
                  min={1}
                  max={pageSummaries.length}
                  value={jumpPageInput}
                  onChange={(e) => setJumpPageInput(e.target.value)}
                  placeholder="#"
                  aria-label="Jump to page number"
                  className="h-8 w-12 rounded-md border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F15] px-1.5 text-center font-mono text-xs tabular-nums text-[#0F172A] dark:text-[#F1F5F9] focus:border-[#0D9488] focus:outline-none"
                />
              </form>
            </div>
          </div>

          {/* Windowed Page List (40 items per slice for effortless 500+ page speed) */}
          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {visibleOutlineItems.map(({ summary, pageNumber }) => {
              const isActive = summary.id === activePageId;
              return (
                <button
                  key={summary.id}
                  type="button"
                  onClick={() => {
                    selectPageById(summary.id);
                    setMobilePane('editor');
                  }}
                  className={`w-full rounded-md border px-2.5 py-2 text-left transition-colors ${
                    isActive
                      ? 'border-[#0D9488] bg-[#0D9488]/10 dark:bg-[#0D9488]/15'
                      : 'border-transparent hover:bg-[#F8FAFC] dark:hover:bg-[#141B26]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] tabular-nums">
                    <span
                      className={`font-mono font-semibold ${
                        isActive
                          ? 'text-[#0D9488] dark:text-[#2DD4BF]'
                          : 'text-[#64748B] dark:text-[#94A3B8]'
                      }`}
                    >
                      P.{pageNumber}
                    </span>
                    <span className="truncate text-[#64748B] dark:text-[#94A3B8]">
                      {summary.chapterLabel || summary.kind}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                    {summary.title || `Untitled Page ${pageNumber}`}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                    {summary.wordCount} words
                    {summary.figureCount > 0 ? ` · ${summary.figureCount} fig` : ''}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Outline Window Stepper (Appears automatically for > 40 pages) */}
          {totalOutlineWindows > 1 && (
            <div className="flex items-center justify-between gap-2 border-t border-[#E2E8F0] dark:border-[#1E293B] px-3 py-2 text-xs tabular-nums">
              <button
                type="button"
                disabled={clampedOutlineWindow === 0}
                onClick={() => setOutlineWindow((w) => Math.max(0, w - 1))}
                className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#E2E8F0] dark:border-[#1E293B] disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                Pages {clampedOutlineWindow * OUTLINE_WINDOW_SIZE + 1}–
                {Math.min(
                  filteredOutline.length,
                  (clampedOutlineWindow + 1) * OUTLINE_WINDOW_SIZE
                )}
              </span>
              <button
                type="button"
                disabled={clampedOutlineWindow >= totalOutlineWindows - 1}
                onClick={() =>
                  setOutlineWindow((w) => Math.min(totalOutlineWindows - 1, w + 1))
                }
                className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#E2E8F0] dark:border-[#1E293B] disabled:opacity-40"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Active Page Reorder & Action Strip */}
          <div className="flex items-center justify-between gap-1 border-t border-[#E2E8F0] dark:border-[#1E293B] px-2.5 py-2 bg-[#F8FAFC] dark:bg-[#0B0F15]">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => handleMovePage(-1)}
                disabled={activePageIndex === 0}
                title="Move page up"
                aria-label="Move page up"
                className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#141B26] text-[#475569] dark:text-[#CBD5E1] disabled:opacity-40"
              >
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleMovePage(1)}
                disabled={activePageIndex >= pageSummaries.length - 1}
                title="Move page down"
                aria-label="Move page down"
                className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#141B26] text-[#475569] dark:text-[#CBD5E1] disabled:opacity-40"
              >
                <ArrowDown className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={handleDuplicateActivePage}
                title="Duplicate current page"
                aria-label="Duplicate current page"
                className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#141B26] text-[#475569] dark:text-[#CBD5E1]"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setConfirmAction('delete_page')}
              disabled={pageSummaries.length <= 1}
              title="Delete current page"
              aria-label="Delete current page"
              className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#141B26] text-[#64748B] hover:border-red-400 hover:text-red-600 disabled:opacity-40"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </aside>

        {/* PANE 2: Focused Standard/English + Raw LaTeX + Local Image Editor */}
        <section
          className={`${
            mobilePane === 'editor' ? 'flex' : 'hidden lg:flex'
          } flex-col border-r border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#0D1117] min-w-0`}
        >
          {activePage && (
            <>
              {/* Page Structure & Input Mode Controls */}
              <div className="p-4 border-b border-[#E2E8F0] dark:border-[#1E293B] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono font-semibold text-[#0D9488] dark:text-[#2DD4BF]">
                      Page {activePageIndex + 1} of {pageSummaries.length}
                    </span>
                    <button
                      type="button"
                      onClick={() => setConfirmAction('delete_page')}
                      disabled={pageSummaries.length <= 1}
                      className="inline-flex items-center gap-1 rounded border border-[#E2E8F0] dark:border-[#1E293B] px-2 py-0.5 text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8] hover:border-red-400 hover:text-red-600 dark:hover:text-red-400 transition-colors disabled:opacity-40"
                    >
                      <Trash2 className="h-3 w-3" />
                      <span>Delete Page</span>
                    </button>
                  </div>

                  {/* Input / Authoring Mode Selector: Standard / English vs. LaTeX Code */}
                  <div
                    role="group"
                    aria-label="Writing input mode"
                    className="inline-flex items-center rounded-md border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#141B26] p-0.5"
                  >
                    {(
                      [
                        { id: 'standard', label: 'Standard / English' },
                        { id: 'latex', label: 'LaTeX Code' },
                      ] as const
                    ).map((modeOpt) => {
                      const active = (activePage.inputMode ?? 'standard') === modeOpt.id;
                      return (
                        <button
                          key={modeOpt.id}
                          type="button"
                          onClick={() => {
                            schedulePageSave({
                              ...activePage,
                              inputMode: modeOpt.id,
                              updatedAt: new Date().toISOString(),
                            });
                            showToast(
                              modeOpt.id === 'latex'
                                ? 'Switched page to Raw LaTeX Code mode'
                                : 'Switched page to Standard / English mode'
                            );
                          }}
                          aria-pressed={active}
                          className={`rounded px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                            active
                              ? 'bg-[#0F172A] dark:bg-[#0D9488] text-white'
                              : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
                          }`}
                        >
                          {modeOpt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                  <div className="sm:col-span-4">
                    <label className="block text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8] mb-1">
                      Page Type
                    </label>
                    <select
                      value={activePage.kind}
                      onChange={(e) =>
                        schedulePageSave({
                          ...activePage,
                          kind: e.target.value as StudioPageKind,
                          updatedAt: new Date().toISOString(),
                        })
                      }
                      className="h-9 w-full rounded-md border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#141B26] px-2.5 text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] focus:border-[#0D9488] focus:outline-none"
                    >
                      {PAGE_KIND_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-4">
                    <label className="block text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8] mb-1">
                      Chapter / Section Label
                    </label>
                    <input
                      type="text"
                      value={activePage.chapterLabel}
                      onChange={(e) =>
                        schedulePageSave({
                          ...activePage,
                          chapterLabel: e.target.value,
                          updatedAt: new Date().toISOString(),
                        })
                      }
                      placeholder="Chapter 1"
                      className="h-9 w-full rounded-md border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#141B26] px-2.5 text-xs text-[#0F172A] dark:text-[#F1F5F9] focus:border-[#0D9488] focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-4">
                    <label className="block text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8] mb-1">
                      Page Heading
                    </label>
                    <input
                      type="text"
                      value={activePage.title}
                      onChange={(e) =>
                        schedulePageSave({
                          ...activePage,
                          title: e.target.value,
                          updatedAt: new Date().toISOString(),
                        })
                      }
                      placeholder="Section Title"
                      className="h-9 w-full rounded-md border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#141B26] px-2.5 text-xs text-[#0F172A] dark:text-[#F1F5F9] focus:border-[#0D9488] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Formatting, LaTeX Math & Device Image Upload Toolbar */}
              <div className="flex flex-wrap items-center gap-1 border-b border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0F141D] px-3 py-2">
                {(activePage.inputMode === 'latex'
                  ? ([
                      { icon: Heading1, label: '\\section', snippet: '\n\\section{Introduction}\n' },
                      { icon: Heading2, label: '\\subsec', snippet: '\n\\subsection{Background}\n' },
                      { icon: Bold, label: '\\textbf', snippet: '\\textbf{bold text}' },
                      { icon: Italic, label: '\\textit', snippet: '\\textit{italic text}' },
                      {
                        icon: List,
                        label: 'itemize',
                        snippet: '\n\\begin{itemize}\n  \\item First point\n  \\item Second point\n\\end{itemize}\n',
                      },
                      {
                        icon: Table2,
                        label: 'table',
                        snippet:
                          '\n\\begin{table}[htbp]\n  \\centering\n  \\caption{Comparative Results}\n  \\begin{tabular}{l c c}\n    \\toprule\n    Method & Accuracy & Loss \\\\\n    \\midrule\n    Baseline & 84.2\\% & 0.412 \\\\\n    Proposed & 92.4\\% & 0.198 \\\\\n    \\bottomrule\n  \\end{tabular}\n\\end{table}\n',
                      },
                      { icon: Sigma, label: '$Math$', snippet: '$\\alpha + \\beta = \\gamma$' },
                      {
                        icon: Code2,
                        label: 'equation',
                        snippet:
                          '\n\\begin{equation}\n  \\mathcal{L}(\\theta) = \\frac{1}{N} \\sum_{i=1}^{N} \\ell(f_\\theta(x_i), y_i)\n\\end{equation}\n',
                      },
                    ] as const)
                  : ([
                      { icon: Heading1, label: 'H1', snippet: '\n# Section Heading\n' },
                      { icon: Heading2, label: 'H2', snippet: '\n## Subsection Heading\n' },
                      { icon: Bold, label: 'Bold', snippet: '**bold text**' },
                      { icon: Italic, label: 'Italic', snippet: '*italic text*' },
                      { icon: List, label: 'List', snippet: '\n- Item one\n- Item two\n' },
                      { icon: Quote, label: 'Quote', snippet: '\n> Quoted academic note or definition.\n' },
                      {
                        icon: Table2,
                        label: 'Table',
                        snippet:
                          '\n| Metric | Baseline | Proposed |\n| --- | --- | --- |\n| Accuracy | 84.2% | 91.6% |\n| Loss | 0.412 | 0.198 |\n',
                      },
                      { icon: Sigma, label: '$Math$', snippet: '$\\alpha + \\beta = \\gamma$' },
                      {
                        icon: Code2,
                        label: '$$Eq$$',
                        snippet:
                          '\n$$\\int_{-\\infty}^{\\infty} e^{-x^2}\\,dx = \\sqrt{\\pi}$$\n',
                      },
                    ] as const)
                ).map((tool) => {
                  const Icon = tool.icon;
                  return (
                    <button
                      key={tool.label}
                      type="button"
                      onClick={() => insertSnippet(tool.snippet)}
                      title={`Insert ${tool.label}`}
                      className="inline-flex h-8 items-center gap-1 rounded border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#141B26] px-2 text-[11px] font-medium text-[#334155] dark:text-[#CBD5E1] hover:border-[#0D9488] hover:text-[#0D9488] transition-colors whitespace-nowrap"
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{tool.label}</span>
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => imageInputRef.current?.click()}
                  className="inline-flex h-8 items-center gap-1.5 rounded border border-[#0D9488] bg-[#0D9488] px-2.5 text-[11px] font-medium text-white hover:bg-[#0F766E] transition-colors whitespace-nowrap"
                >
                  <ImagePlus className="h-3.5 w-3.5" />
                  <span>Upload Image</span>
                </button>
              </div>

              {/* Writing Canvas */}
              <div className="flex-1 flex flex-col p-4 space-y-4">
                <textarea
                  ref={textareaRef}
                  value={activePage.content}
                  onChange={(e) =>
                    schedulePageSave({
                      ...activePage,
                      content: e.target.value,
                      updatedAt: new Date().toISOString(),
                    })
                  }
                  placeholder={
                    activePage.inputMode === 'latex'
                      ? 'Write LaTeX directly: \\section{Introduction}, \\textbf{bold}, \\textit{italic}, \\begin{itemize} ... \\end{itemize}, \\begin{equation} ... \\end{equation}, \\begin{table} ... \\end{table}...'
                      : 'Write plain English, Markdown headings/tables/lists, inline math ($E = mc^2$), display equations ($$\\sum_{i=1}^n x_i$$), or click Upload Image to insert a figure...'
                  }
                  className="min-h-[340px] lg:min-h-[420px] flex-1 w-full resize-y rounded-md border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FAFBFD] dark:bg-[#0B0F15] p-4 font-mono text-[13px] leading-relaxed text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#94A3B8] focus:border-[#0D9488] focus:outline-none"
                />

                {/* Local Device Images & Figure Fit Controls */}
                <div className="rounded-md border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0F141D] p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                        Page Images ({activePage.figures.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => imageInputRef.current?.click()}
                        className="inline-flex h-7 items-center gap-1 rounded border border-[#0D9488]/40 bg-[#0D9488]/10 px-2 text-[11px] font-medium text-[#0D9488] dark:text-[#2DD4BF] hover:bg-[#0D9488]/20 transition-colors"
                      >
                        <ImagePlus className="h-3 w-3" />
                        <span>Upload Image</span>
                      </button>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5 text-[11px]">
                      <label className="inline-flex items-center gap-1.5 text-[#475569] dark:text-[#94A3B8] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={insertSessionOnly}
                          onChange={(e) => setInsertSessionOnly(e.target.checked)}
                          className="accent-[#0D9488]"
                        />
                        <span>Session-only (clear on tab close)</span>
                      </label>
                      {totalMediaCount > 0 && (
                        <button
                          type="button"
                          onClick={() => setConfirmAction('clear_media')}
                          className="text-red-600 dark:text-red-400 hover:underline font-medium"
                        >
                          Clear All Images
                        </button>
                      )}
                    </div>
                  </div>

                  {activePage.figures.length === 0 ? (
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      Uploaded images stay strictly in your browser (never sent to any server) and insert right at your cursor. Click{' '}
                      <span className="font-medium text-[#0D9488] dark:text-[#2DD4BF]">
                        Upload Image
                      </span>{' '}
                      to pick an image from your computer or phone.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {activePage.figures.map((fig) => {
                        const rec = mediaMap[fig.mediaId];
                        return (
                          <div
                            key={fig.id}
                            className="flex flex-col sm:flex-row items-start sm:items-center gap-3 rounded border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#141B26] p-2.5"
                          >
                            <div className="h-14 w-20 shrink-0 overflow-hidden rounded border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F15] flex items-center justify-center">
                              {rec?.dataUrl ? (
                                <img
                                  src={rec.dataUrl}
                                  alt={fig.caption || fig.fileName}
                                  className="h-full w-full object-contain"
                                />
                              ) : (
                                <FileImage className="h-4 w-4 text-[#94A3B8]" />
                              )}
                            </div>

                            <div className="flex-1 min-w-0 w-full space-y-2">
                              <input
                                type="text"
                                value={fig.caption}
                                onChange={(e) =>
                                  handleUpdateFigure(fig.id, { caption: e.target.value })
                                }
                                placeholder="Figure caption..."
                                className="h-8 w-full rounded border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F15] px-2 text-xs text-[#0F172A] dark:text-[#F1F5F9] focus:border-[#0D9488] focus:outline-none"
                              />
                              <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                                <div className="inline-flex items-center rounded border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0B0F15] p-0.5">
                                  {(
                                    [
                                      { label: 'Compact', width: 45 },
                                      { label: 'Half Width', width: 65 },
                                      { label: 'Full Width', width: 100 },
                                    ] as const
                                  ).map((preset) => {
                                    const active = fig.widthPercent === preset.width;
                                    return (
                                      <button
                                        key={preset.label}
                                        type="button"
                                        onClick={() =>
                                          handleUpdateFigure(fig.id, {
                                            widthPercent: preset.width,
                                          })
                                        }
                                        className={`rounded px-2 py-0.5 text-[10px] font-medium transition-colors ${
                                          active
                                            ? 'bg-[#0F172A] dark:bg-[#0D9488] text-white'
                                            : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F8FAFC]'
                                        }`}
                                      >
                                        {preset.label}
                                      </button>
                                    );
                                  })}
                                </div>
                                <span className="tabular-nums">
                                  {fig.widthPercent}%
                                  {rec ? ` · ${formatBytes(rec.sizeBytes)}` : ''}
                                  {getEffectiveColumnMode(activeProject) === 'double'
                                    ? fig.widthPercent >= 80
                                      ? ' · 2-col span'
                                      : ' · 1-col'
                                    : ''}
                                </span>
                                {!activePage.content.includes(`studio-img:${fig.mediaId}`) && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      insertSnippet(
                                        buildFigureMarker(
                                          fig.mediaId,
                                          fig.caption,
                                          activePage.inputMode ?? 'standard'
                                        )
                                      )
                                    }
                                    className="text-[#0D9488] dark:text-[#2DD4BF] hover:underline font-medium"
                                  >
                                    Place at cursor
                                  </button>
                                )}
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleRemoveFigure(fig)}
                              title="Remove image and free local memory"
                              className="inline-flex h-8 shrink-0 items-center gap-1 rounded border border-[#E2E8F0] dark:border-[#1E293B] px-2 text-[11px] font-medium text-[#64748B] hover:border-red-400 hover:text-red-600 dark:hover:text-red-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span className="hidden sm:inline">Remove Image</span>
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </section>

        {/* PANE 3: Live Scaled Paper Sheet Preview & Page-Level Exports */}
        <section
          className={`${
            mobilePane === 'preview' ? 'flex' : 'hidden lg:flex'
          } flex-col bg-[#E8ECF1] dark:bg-[#080B10] min-w-0`}
        >
          {/* Preview Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#CBD5E1] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0F141D] px-3 py-2 text-xs">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={activePageIndex === 0}
                onClick={() => {
                  const prev = pageSummaries[activePageIndex - 1];
                  if (prev) selectPageById(prev.id);
                }}
                aria-label="Previous page"
                className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#141B26] disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span className="px-1.5 font-mono text-[11px] text-[#334155] dark:text-[#CBD5E1] tabular-nums">
                {activePageIndex + 1} / {pageSummaries.length}
              </span>
              <button
                type="button"
                disabled={activePageIndex >= pageSummaries.length - 1}
                onClick={() => {
                  const next = pageSummaries[activePageIndex + 1];
                  if (next) selectPageById(next.id);
                }}
                aria-label="Next page"
                className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#141B26] disabled:opacity-40"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>

              <div className="ml-1 inline-flex rounded border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#141B26] p-0.5">
                {(['fit', '75', '100'] as const).map((z) => (
                  <button
                    key={z}
                    type="button"
                    onClick={() => setZoomMode(z)}
                    className={`px-2 py-1 text-[11px] font-medium rounded-xs ${
                      zoomMode === z
                        ? 'bg-[#0F172A] dark:bg-[#0D9488] text-white'
                        : 'text-[#64748B] dark:text-[#94A3B8]'
                    }`}
                  >
                    {z === 'fit' ? 'Fit' : `${z}%`}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleExportPagePng}
                disabled={exportingPng}
                className="inline-flex h-8 items-center gap-1 rounded border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#141B26] px-2.5 text-[11px] font-medium text-[#334155] dark:text-[#CBD5E1] hover:border-[#0D9488] whitespace-nowrap"
              >
                <FileImage className="h-3.5 w-3.5 text-[#0D9488] dark:text-[#2DD4BF]" />
                <span>Page PNG</span>
              </button>
              <button
                type="button"
                onClick={() => handleExportPdf('single')}
                disabled={exportingPdf !== null}
                className="inline-flex h-8 items-center gap-1 rounded border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#141B26] px-2.5 text-[11px] font-medium text-[#334155] dark:text-[#CBD5E1] hover:border-[#0D9488] whitespace-nowrap"
              >
                <FileText className="h-3.5 w-3.5 text-[#0D9488] dark:text-[#2DD4BF]" />
                <span>Page PDF</span>
              </button>
            </div>
          </div>

          {/* Scaled Paper Viewport */}
          <div
            ref={previewWrapRef}
            className="flex-1 overflow-auto p-4 sm:p-6 flex justify-center items-start"
          >
            {activePage && (
              <div
                style={{
                  width: `${Math.round(activeSpec.previewWidthPx * previewScale)}px`,
                  minHeight: `${Math.round(activeSpec.previewHeightPx * previewScale)}px`,
                }}
                className="relative shrink-0"
              >
                <div
                  style={{
                    transform: `scale(${previewScale})`,
                    transformOrigin: 'top left',
                    width: `${activeSpec.previewWidthPx}px`,
                  }}
                >
                  <StudioPageCanvas
                    ref={previewSheetRef}
                    project={activeProject}
                    page={activePage}
                    pageNumber={activePageIndex + 1}
                    totalPages={pageSummaries.length}
                    mediaMap={mediaMap}
                    mode="preview"
                  />
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Document Setup, Metadata & Local Storage Modal */}
      {settingsOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Document Setup and Local Storage"
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 backdrop-blur-xs p-4"
        >
          <div className="w-full max-w-2xl max-h-[90dvh] flex flex-col rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#0F141D] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#1E293B] px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Settings2 className="h-4 w-4 text-[#0D9488] dark:text-[#2DD4BF]" />
                <h2 className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                  Document Setup, Metadata &amp; Local Storage
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                aria-label="Close setup"
                className="inline-flex h-8 w-8 items-center justify-center rounded hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-6 text-xs">
              {/* Format & Typography */}
              <div className="space-y-3">
                <h3 className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                  Format &amp; Page Layout
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[#64748B] dark:text-[#94A3B8] mb-1">
                      Document Format
                    </label>
                    <select
                      value={activeProject.format}
                      onChange={(e) =>
                        handleChangeFormat(e.target.value as DocumentFormat)
                      }
                      className="h-9 w-full rounded-md border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#141B26] px-2.5 text-xs"
                    >
                      <option value="thesis">Thesis / Monograph (Single-Column)</option>
                      <option value="research_two_col">
                        Two-Column Research Paper (Journal / Conference)
                      </option>
                      <option value="academic">Academic Report (Single-Column)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[#64748B] dark:text-[#94A3B8] mb-1">
                      Column Layout
                    </label>
                    <select
                      value={getEffectiveColumnMode(activeProject)}
                      onChange={(e) =>
                        handleChangeColumnMode(e.target.value as ColumnMode)
                      }
                      className="h-9 w-full rounded-md border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#141B26] px-2.5 text-xs"
                    >
                      <option value="single">Single-Column (Thesis / Book / Report)</option>
                      <option value="double">Two-Column (Journal / Conference Paper)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[#64748B] dark:text-[#94A3B8] mb-1">
                      Page Size
                    </label>
                    <select
                      value={activeProject.pageSize}
                      onChange={(e) =>
                        updateProjectMeta({ pageSize: e.target.value as PageSize })
                      }
                      className="h-9 w-full rounded-md border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#141B26] px-2.5 text-xs"
                    >
                      <option value="A4">A4 (210 × 297 mm)</option>
                      <option value="Letter">US Letter (8.5 × 11 in)</option>
                      <option value="Legal">US Legal (8.5 × 14 in)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[#64748B] dark:text-[#94A3B8] mb-1">
                      Base Font Size
                    </label>
                    <select
                      value={activeProject.fontSizePt}
                      onChange={(e) =>
                        updateProjectMeta({
                          fontSizePt: Number(e.target.value) as 10 | 11 | 12,
                        })
                      }
                      className="h-9 w-full rounded-md border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#141B26] px-2.5 text-xs"
                    >
                      <option value={10}>10 pt (Journal / Compact)</option>
                      <option value={11}>11 pt (Standard Academic)</option>
                      <option value={12}>12 pt (Formal Thesis)</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[#64748B] dark:text-[#94A3B8] mb-1">
                      Line Spacing
                    </label>
                    <select
                      value={activeProject.lineSpacing}
                      onChange={(e) =>
                        updateProjectMeta({
                          lineSpacing: e.target.value as LineSpacingMode,
                        })
                      }
                      className="h-9 w-full rounded-md border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#141B26] px-2.5 text-xs"
                    >
                      <option value="single">Single Spacing</option>
                      <option value="onehalf">1.5× Spacing</option>
                      <option value="double">Double Spacing</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-5 pt-1">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={activeProject.showRunningHeader}
                      onChange={(e) =>
                        updateProjectMeta({ showRunningHeader: e.target.checked })
                      }
                      className="accent-[#0D9488]"
                    />
                    <span>Show running page header</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={activeProject.showPageNumbers}
                      onChange={(e) =>
                        updateProjectMeta({ showPageNumbers: e.target.checked })
                      }
                      className="accent-[#0D9488]"
                    />
                    <span>Show page numbers</span>
                  </label>
                </div>
              </div>

              {/* Front Matter / Cover Metadata */}
              <div className="border-t border-[#E2E8F0] dark:border-[#1E293B] pt-5 space-y-3">
                <h3 className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                  Front Matter &amp; Title Page Metadata
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-[#64748B] dark:text-[#94A3B8] mb-1">
                      Manuscript Title
                    </label>
                    <input
                      type="text"
                      value={activeProject.title}
                      onChange={(e) => updateProjectMeta({ title: e.target.value })}
                      className="h-9 w-full rounded-md border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#141B26] px-3 text-xs"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[#64748B] dark:text-[#94A3B8] mb-1">
                      Subtitle
                    </label>
                    <input
                      type="text"
                      value={activeProject.subtitle}
                      onChange={(e) => updateProjectMeta({ subtitle: e.target.value })}
                      className="h-9 w-full rounded-md border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#141B26] px-3 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[#64748B] dark:text-[#94A3B8] mb-1">
                      Author
                    </label>
                    <input
                      type="text"
                      value={activeProject.author}
                      onChange={(e) => updateProjectMeta({ author: e.target.value })}
                      className="h-9 w-full rounded-md border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#141B26] px-3 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[#64748B] dark:text-[#94A3B8] mb-1">
                      Date
                    </label>
                    <input
                      type="text"
                      value={activeProject.dateLabel}
                      onChange={(e) => updateProjectMeta({ dateLabel: e.target.value })}
                      className="h-9 w-full rounded-md border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#141B26] px-3 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[#64748B] dark:text-[#94A3B8] mb-1">
                      Institution / University
                    </label>
                    <input
                      type="text"
                      value={activeProject.institution}
                      onChange={(e) =>
                        updateProjectMeta({ institution: e.target.value })
                      }
                      className="h-9 w-full rounded-md border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#141B26] px-3 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[#64748B] dark:text-[#94A3B8] mb-1">
                      Department
                    </label>
                    <input
                      type="text"
                      value={activeProject.department}
                      onChange={(e) =>
                        updateProjectMeta({ department: e.target.value })
                      }
                      className="h-9 w-full rounded-md border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#141B26] px-3 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[#64748B] dark:text-[#94A3B8] mb-1">
                      Advisor / Supervisor
                    </label>
                    <input
                      type="text"
                      value={activeProject.advisor}
                      onChange={(e) => updateProjectMeta({ advisor: e.target.value })}
                      className="h-9 w-full rounded-md border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#141B26] px-3 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[#64748B] dark:text-[#94A3B8] mb-1">
                      Keywords (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={activeProject.keywords}
                      onChange={(e) => updateProjectMeta({ keywords: e.target.value })}
                      className="h-9 w-full rounded-md border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#141B26] px-3 text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Browser-Local Storage Stats, Cache Cleanup & Backup Controls */}
              <div className="border-t border-[#E2E8F0] dark:border-[#1E293B] pt-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-1.5">
                    <HardDrive className="h-3.5 w-3.5 text-[#0D9488]" />
                    <span>Local Browser Storage ({storageEngineLabel})</span>
                  </h3>
                  {storageStats && (
                    <span className="font-mono text-[11px] text-[#0D9488] dark:text-[#2DD4BF] tabular-nums">
                      {formatBytes(storageStats.estimatedBytes)} used
                    </span>
                  )}
                </div>

                {storageStats && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                    <div className="rounded border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#141B26] px-2.5 py-2">
                      <p className="font-mono text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                        {storageStats.projectCount}
                      </p>
                      <p className="text-[10px] text-[#64748B] dark:text-[#94A3B8]">
                        Manuscripts
                      </p>
                    </div>
                    <div className="rounded border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#141B26] px-2.5 py-2">
                      <p className="font-mono text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                        {storageStats.pageCount}
                      </p>
                      <p className="text-[10px] text-[#64748B] dark:text-[#94A3B8]">
                        Total Pages
                      </p>
                    </div>
                    <div className="rounded border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#141B26] px-2.5 py-2">
                      <p className="font-mono text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                        {storageStats.mediaCount}
                      </p>
                      <p className="text-[10px] text-[#64748B] dark:text-[#94A3B8]">
                        Local Images
                      </p>
                    </div>
                    <div className="rounded border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#141B26] px-2.5 py-2">
                      <p className="font-mono text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                        {formatBytes(storageStats.estimatedBytes)}
                      </p>
                      <p className="text-[10px] text-[#64748B] dark:text-[#94A3B8]">
                        Browser Cache
                      </p>
                    </div>
                  </div>
                )}

                <p className="text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                  All drafts, chapters, and uploaded images stay privately inside your
                  browser and are never sent to any server. Delete pages or clear unused
                  local cache anytime to keep your browser fast.
                </p>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleExportJsonBackup}
                    className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#141B26] px-3 text-xs font-medium hover:border-[#0D9488]"
                  >
                    <Download className="h-3.5 w-3.5 text-[#0D9488]" />
                    <span>Export Backup (.json)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => backupInputRef.current?.click()}
                    className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#141B26] px-3 text-xs font-medium hover:border-[#0D9488]"
                  >
                    <Upload className="h-3.5 w-3.5 text-[#0D9488]" />
                    <span>Restore Backup (.json)</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleClearLocalCache}
                    className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#141B26] px-3 text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] hover:border-[#0D9488]"
                  >
                    <HardDrive className="h-3.5 w-3.5 text-[#0D9488]" />
                    <span>Clear Local Cache</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmAction('clear_media')}
                    className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#141B26] px-3 text-xs font-medium text-[#475569] dark:text-[#CBD5E1] hover:border-amber-500"
                  >
                    <span>Clear Project Images</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmAction('reset_all')}
                    className="inline-flex h-9 items-center gap-1.5 rounded-md border border-red-300 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 px-3 text-xs font-medium text-red-700 dark:text-red-300 hover:bg-red-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Clear Cache &amp; Reset Studio</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Local Manuscripts Switcher & New Document Modal */}
      {projectsOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Local Manuscripts"
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 backdrop-blur-xs p-4"
        >
          <div className="w-full max-w-xl max-h-[88dvh] flex flex-col rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#0F141D] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#1E293B] px-5 py-3.5">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-[#0D9488] dark:text-[#2DD4BF]" />
                <h2 className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                  Local Manuscripts ({projects.length})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setProjectsOpen(false)}
                aria-label="Close manuscripts"
                className="inline-flex h-8 w-8 items-center justify-center rounded hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
              {/* Saved Manuscripts List */}
              <div className="space-y-2">
                {projects.map((proj) => {
                  const isCurrent = proj.id === activeProject.id;
                  return (
                    <div
                      key={proj.id}
                      className={`flex items-center justify-between gap-3 rounded-md border p-3 ${
                        isCurrent
                          ? 'border-[#0D9488] bg-[#0D9488]/10'
                          : 'border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#141B26]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={async () => {
                          await flushActivePageSave(activePage);
                          await loadProjectWorkspace(proj);
                          setProjectsOpen(false);
                        }}
                        className="flex-1 min-w-0 text-left"
                      >
                        <p className="truncate font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                          {proj.title || 'Untitled Manuscript'}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                          {FORMAT_LABELS[proj.format] ?? 'Thesis / Monograph'} ·{' '}
                          {getEffectiveColumnMode(proj) === 'double' ? '2-Col' : '1-Col'} ·{' '}
                          {proj.pageSize} · {proj.pageOrder.length}{' '}
                          {proj.pageOrder.length === 1 ? 'page' : 'pages'}
                        </p>
                      </button>

                      {isCurrent && (
                        <button
                          type="button"
                          onClick={() => setConfirmAction('delete_project')}
                          title="Delete current manuscript"
                          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#0F141D] text-[#64748B] hover:border-red-400 hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Create New Manuscript */}
              <div className="border-t border-[#E2E8F0] dark:border-[#1E293B] pt-4 space-y-3">
                <h3 className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] flex items-center gap-1.5">
                  <FilePlus2 className="h-3.5 w-3.5 text-[#0D9488]" />
                  <span>Create New Manuscript</span>
                </h3>
                <input
                  type="text"
                  value={newDocTitle}
                  onChange={(e) => setNewDocTitle(e.target.value)}
                  placeholder="Enter document title..."
                  className="h-9 w-full rounded-md border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#141B26] px-3 text-xs"
                />
                <div className="grid grid-cols-2 gap-2.5">
                  <select
                    value={newDocFormat}
                    onChange={(e) =>
                      setNewDocFormat(e.target.value as DocumentFormat)
                    }
                    className="h-9 rounded-md border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#141B26] px-2.5 text-xs"
                  >
                    <option value="thesis">Thesis / Monograph (1-Col)</option>
                    <option value="research_two_col">Two-Column Research Paper</option>
                    <option value="academic">Academic Report (1-Col)</option>
                  </select>
                  <select
                    value={newDocPageSize}
                    onChange={(e) => setNewDocPageSize(e.target.value as PageSize)}
                    className="h-9 rounded-md border border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#141B26] px-2.5 text-xs"
                  >
                    <option value="A4">A4</option>
                    <option value="Letter">US Letter</option>
                    <option value="Legal">US Legal</option>
                  </select>
                </div>
                <button
                  type="button"
                  onClick={handleCreateNewProject}
                  className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#0F172A] dark:bg-[#0D9488] px-4 text-xs font-medium text-white hover:bg-[#0D9488] transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Create Locally</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Inline Confirmation Modal (Zero window.confirm) */}
      {confirmAction && (
        <div
          role="dialog"
          aria-modal="true"
          className="no-print fixed inset-0 z-[60] flex items-center justify-center bg-[#0F172A]/65 p-4"
        >
          <div className="w-full max-w-sm rounded-lg border border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#0F141D] p-5 shadow-2xl space-y-4">
            <h3 className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
              {confirmAction === 'delete_page'
                ? `Delete Page ${activePageIndex + 1} (${activePage?.title || 'Untitled'})?`
                : confirmAction === 'clear_media'
                  ? 'Clear all local images for this document?'
                  : confirmAction === 'delete_project'
                    ? 'Delete this manuscript from your browser?'
                    : 'Clear local cache & reset Studio?'}
            </h3>
            <p className="text-xs leading-relaxed text-[#475569] dark:text-[#94A3B8]">
              {confirmAction === 'delete_page'
                ? 'This permanently deletes this page and automatically purges any unused cached images attached only to it.'
                : confirmAction === 'clear_media'
                  ? 'This removes all session and browser-stored images attached to this manuscript and frees browser memory. Your text pages remain intact.'
                  : confirmAction === 'delete_project'
                    ? 'This permanently deletes the selected manuscript and its local images from your browser. Export a JSON backup first if you want a copy.'
                    : 'This permanently erases all locally saved manuscripts, pages, cached images, and IndexedDB data from this browser.'}
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="h-9 rounded-md border border-[#E2E8F0] dark:border-[#1E293B] px-3.5 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (confirmAction === 'delete_page') handleDeleteActivePage();
                  else if (confirmAction === 'clear_media') handleClearProjectMedia();
                  else if (confirmAction === 'delete_project') handleDeleteCurrentProject();
                  else handleResetAllLocalData();
                }}
                className="h-9 rounded-md bg-red-600 px-3.5 text-xs font-medium text-white hover:bg-red-700"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {/* On-Demand Print / Full-Book Merge Portal (Only mounted during PDF export) */}
      {printPages && printPages.length > 0 && (
        <div className="studio-print-root hidden print:block">
          {printPages.map((pg, idx) => (
            <StudioPageCanvas
              key={pg.id}
              project={activeProject}
              page={pg}
              pageNumber={printPages.length === 1 ? activePageIndex + 1 : idx + 1}
              totalPages={pageSummaries.length}
              mediaMap={mediaMap}
              mode="print"
            />
          ))}
        </div>
      )}

      {/* Mobile Floating Quick-Preview Button */}
      {mobilePane === 'editor' && (
        <button
          type="button"
          onClick={() => setMobilePane('preview')}
          className="no-print lg:hidden fixed bottom-5 left-5 z-20 inline-flex h-10 items-center gap-1.5 rounded-full bg-[#0F172A] dark:bg-[#0D9488] px-4 text-xs font-medium text-white shadow-lg"
        >
          <Eye className="h-3.5 w-3.5" />
          <span>Preview Page</span>
        </button>
      )}
    </div>
  );
}
