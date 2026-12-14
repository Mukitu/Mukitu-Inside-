import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Edit3,
  Eye,
  ImagePlus,
  Info,
  Link2,
  Loader2,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {
  estimateReadingTime,
  formatPostDate,
  postsService,
} from '../../services/postsService';
import { storageService } from '../../services/storageService';
import type { Post, PostCategory } from '../../types/content';
import { sanitizeImageUrl } from '../../utils/url';
import { MarkdownContent } from '../MarkdownContent';
import { MediaUploadField } from './MediaUploadField';

const CATEGORIES: PostCategory[] = ['Research', 'AI & Systems', 'Projects', 'Articles'];

const CATEGORY_HINTS: Record<PostCategory, string> = {
  Research:
    'Academic papers, preprints, and systematic reviews with venue archive, PDF link, repository, and BibTeX citation.',
  'AI & Systems':
    'Custom AI models, ML architectures, and intelligent systems with stack details, live app link, and GitHub repo.',
  Projects:
    'Software engineering portfolio, NASA Space Apps, and hackathon builds with tech stack tags, demo URL, and repo.',
  Articles:
    'Personal tech blog, AI guides, and long-form editorial articles optimized for readability with tags and reading time.',
};

interface PostFormState {
  title: string;
  subtitle: string;
  slug: string;
  category: PostCategory;
  excerpt: string;
  content: string;
  cover_image_url: string;
  external_url: string;
  repo_url: string;
  bibtex: string;
  reading_time: number;
  published: boolean;
  featured: boolean;
}

const EMPTY_FORM: PostFormState = {
  title: '',
  subtitle: '',
  slug: '',
  category: 'Research',
  excerpt: '',
  content: '',
  cover_image_url: '',
  external_url: '',
  repo_url: '',
  bibtex: '',
  reading_time: 5,
  published: false,
  featured: false,
};

function makeSlug(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 90);
}

function parseTags(raw: string): string[] {
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

interface AdminPostsTabProps {
  onPostsMutated: () => void;
}

export function AdminPostsTab({ onPostsMutated }: AdminPostsTabProps) {
  const [allPosts, setAllPosts] = useState<Post[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Filters
  const [categoryFilter, setCategoryFilter] = useState<PostCategory | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Editor state
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [slugTouched, setSlugTouched] = useState(false);
  const [previewMode, setPreviewMode] = useState<'write' | 'preview' | 'split'>('write');
  const [form, setForm] = useState<PostFormState>(EMPTY_FORM);
  const [tagDraft, setTagDraft] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Inline article image uploader state
  const contentTextareaRef = useRef<HTMLTextAreaElement>(null);
  const inlineFileInputRef = useRef<HTMLInputElement>(null);
  const [inlineUploading, setInlineUploading] = useState(false);
  const [inlineUploadError, setInlineUploadError] = useState<string | null>(null);
  const [showInlineUrlBar, setShowInlineUrlBar] = useState(false);
  const [inlineImageUrl, setInlineImageUrl] = useState('');
  const [inlineImageAlt, setInlineImageAlt] = useState('');

  const loadAdminPosts = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    const result = await postsService.fetchPosts({ includeUnpublished: true });
    setAllPosts(result.posts);
    setError(result.error);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    loadAdminPosts();
  }, [loadAdminPosts]);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allPosts.filter((p) => {
      if (categoryFilter !== 'All' && p.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        (p.subtitle ?? '').toLowerCase().includes(q)
      );
    });
  }, [allPosts, categoryFilter, searchQuery]);

  const flashStatus = (msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(null), 3000);
  };

  const openCreateEditor = () => {
    setEditingId(null);
    setSlugTouched(false);
    setForm(EMPTY_FORM);
    setTagDraft('');
    setPreviewMode('write');
    setShowInlineUrlBar(false);
    setInlineUploadError(null);
    setEditorOpen(true);
    setError(null);
  };

  const openEditEditor = (post: Post) => {
    setEditingId(post.id);
    setSlugTouched(true);
    setForm({
      title: post.title,
      subtitle: post.subtitle ?? '',
      slug: post.slug,
      category: post.category,
      excerpt: post.excerpt ?? '',
      content: post.content,
      cover_image_url: post.cover_image_url ?? '',
      external_url: post.external_url ?? '',
      repo_url: post.repo_url ?? '',
      bibtex: post.bibtex ?? '',
      reading_time: post.reading_time,
      published: post.published,
      featured: post.featured,
    });
    setTagDraft('');
    setPreviewMode('write');
    setShowInlineUrlBar(false);
    setInlineUploadError(null);
    setEditorOpen(true);
    setError(null);
  };

  const handleTitleChange = (title: string) => {
    setForm((prev) => ({
      ...prev,
      title,
      slug: slugTouched ? prev.slug : makeSlug(title),
    }));
  };

  const handleContentChange = (content: string) => {
    setForm((prev) => ({
      ...prev,
      content,
      reading_time: estimateReadingTime(content),
    }));
  };

  const insertMarkdownAtCursor = (snippet: string) => {
    const textarea = contentTextareaRef.current;
    if (!textarea) {
      handleContentChange(`${form.content}\n\n${snippet}\n`);
      return;
    }
    const start = textarea.selectionStart ?? form.content.length;
    const end = textarea.selectionEnd ?? form.content.length;
    const before = form.content.slice(0, start);
    const after = form.content.slice(end);
    const prefix = before.length > 0 && !before.endsWith('\n') ? '\n\n' : '';
    const suffix = after.length > 0 && !after.startsWith('\n') ? '\n\n' : '\n';
    const nextContent = `${before}${prefix}${snippet}${suffix}${after}`;
    handleContentChange(nextContent);
  };

  const handleInlineImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setInlineUploading(true);
    setInlineUploadError(null);
    const result = await storageService.uploadFile(file, 'articles', 'image');
    setInlineUploading(false);

    if (result.error || !result.publicUrl) {
      setInlineUploadError(result.error ?? 'Failed to upload inline image.');
      return;
    }

    const alt = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ');
    insertMarkdownAtCursor(`![${alt}](${result.publicUrl})`);
  };

  const handleInsertInlineImageUrl = () => {
    const safeUrl = sanitizeImageUrl(inlineImageUrl);
    if (!safeUrl) {
      setInlineUploadError('Please paste a valid https:// image URL.');
      return;
    }
    setInlineUploadError(null);
    insertMarkdownAtCursor(`![${inlineImageAlt.trim() || 'Figure'}](${safeUrl})`);
    setInlineImageUrl('');
    setInlineImageAlt('');
    setShowInlineUrlBar(false);
  };

  const addTag = () => {
    const trimmed = tagDraft.trim();
    if (!trimmed) return;
    const current = parseTags(form.subtitle);
    if (!current.includes(trimmed)) {
      setForm((p) => ({ ...p, subtitle: [...current, trimmed].join(', ') }));
    }
    setTagDraft('');
  };

  const removeTag = (tagToRemove: string) => {
    const next = parseTags(form.subtitle).filter((t) => t !== tagToRemove);
    setForm((p) => ({ ...p, subtitle: next.join(', ') }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.slug.trim()) {
      setError('Title and slug are required.');
      return;
    }

    setIsSaving(true);
    setError(null);

    // Strip category-irrelevant fields cleanly so Articles stay crisp and uncluttered
    const payload = {
      ...form,
      slug: makeSlug(form.slug),
      repo_url: form.category === 'Articles' ? '' : form.repo_url,
      bibtex: form.category === 'Research' ? form.bibtex : '',
    };

    try {
      if (editingId) {
        await postsService.updatePost(editingId, payload);
        flashStatus('Entry updated in real time.');
      } else {
        await postsService.createPost(payload);
        flashStatus('New entry published.');
      }
      setEditorOpen(false);
      await loadAdminPosts();
      onPostsMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save entry.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleQuickToggle = async (
    post: Post,
    field: 'published' | 'featured'
  ) => {
    setError(null);
    try {
      await postsService.updatePost(post.id, { [field]: !post[field] });
      await loadAdminPosts();
      onPostsMutated();
      flashStatus(
        field === 'published'
          ? !post.published
            ? 'Entry published live.'
            : 'Entry moved to Draft.'
          : !post.featured
          ? 'Marked as Featured.'
          : 'Removed from Featured.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed.');
    }
  };

  const handleDelete = async (id: string) => {
    setError(null);
    try {
      await postsService.deletePost(id);
      setConfirmDeleteId(null);
      await loadAdminPosts();
      onPostsMutated();
      flashStatus('Entry permanently deleted.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  if (editorOpen) {
    const isResearch = form.category === 'Research';
    const isAiSystems = form.category === 'AI & Systems';
    const isProjects = form.category === 'Projects';
    const isArticles = form.category === 'Articles';
    const usesTagEditor = isProjects || isArticles;
    const currentTags = usesTagEditor ? parseTags(form.subtitle) : [];

    const externalUrlLabel = isResearch
      ? 'PDF / Paper Link (SSRN, arXiv, DOI)'
      : isAiSystems
      ? 'Live Model / App URL'
      : isProjects
      ? 'Live Demo URL'
      : 'External Reference / Canonical URL (optional)';

    const externalUrlPlaceholder = isResearch
      ? 'https://ssrn.com/abstract=7405518'
      : isAiSystems
      ? 'https://stock.mukisoft.tech'
      : isProjects
      ? 'https://demo.mukisoft.tech'
      : 'https://...';

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E7EB] dark:border-[#262D38] pb-4">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-[#111827] dark:text-[#F9FAFB]">
              {editingId ? `Edit ${form.category} Entry` : `New ${form.category} Entry`}
            </h2>
            <p className="mt-0.5 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
              {CATEGORY_HINTS[form.category]}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setEditorOpen(false)}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[#E5E7EB] dark:border-[#262D38] px-3.5 py-1.5 text-xs font-medium text-[#374151] dark:text-[#D1D5DB] hover:border-[#0D9488]"
          >
            <X className="h-3.5 w-3.5" />
            <span>Cancel</span>
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-md border border-red-300 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-3.5 text-xs text-red-800 dark:text-red-200"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-6">
          {/* Smart Category Selector */}
          <div>
            <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB] mb-2">
              Content Category *
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {CATEGORIES.map((cat) => {
                const selected = form.category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, category: cat }))}
                    className={`rounded-md border px-3.5 py-2.5 text-left text-xs font-medium transition-colors ${
                      selected
                        ? 'border-[#0D9488] bg-[#0D9488]/10 text-[#0D9488] dark:text-[#2DD4BF]'
                        : 'border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] text-[#374151] dark:text-[#D1D5DB] hover:border-[#0D9488]/50'
                    }`}
                  >
                    <span className="block font-semibold">{cat}</span>
                    <span className="mt-0.5 block text-[10px] opacity-80">
                      {cat === 'Research'
                        ? 'Papers & Preprints'
                        : cat === 'AI & Systems'
                        ? 'Models & Architectures'
                        : cat === 'Projects'
                        ? 'Software & Builds'
                        : 'Blog & Tech Guides'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Core Identity Fields: Title + Slug + Reading Time */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-6">
              <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
                Title *
              </label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder={
                  isResearch
                    ? 'Mitigating Transaction-Cost Degradation in Financial AI...'
                    : isArticles
                    ? 'A Practical Guide to Building Deterministic AI Pipelines'
                    : isAiSystems
                    ? 'MukiSoft Stock AI: Technical Analytics Engine'
                    : 'ASTEROID AVENGERS — NASA Space Apps 2026'
                }
                className="mt-1.5 h-10 w-full rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-sm text-[#111827] dark:text-[#F3F4F6] focus:border-[#0D9488] focus:outline-none"
              />
            </div>

            <div className="md:col-span-4">
              <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
                Slug (URL path) *
              </label>
              <input
                type="text"
                required
                value={form.slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setForm((p) => ({ ...p, slug: e.target.value }));
                }}
                placeholder="article-url-slug"
                className="mt-1.5 h-10 w-full rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 font-mono text-xs text-[#111827] dark:text-[#F3F4F6] focus:border-[#0D9488] focus:outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
                Reading Time (min)
              </label>
              <input
                type="number"
                min={1}
                max={120}
                value={form.reading_time}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    reading_time: Math.max(1, Number(e.target.value) || 1),
                  }))
                }
                className="mt-1.5 h-10 w-full rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 font-mono text-sm tabular-nums text-[#111827] dark:text-[#F3F4F6] focus:border-[#0D9488] focus:outline-none"
              />
            </div>
          </div>

          {/* Category-Specific Metadata Block */}
          <div className="rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6]/70 dark:bg-[#0D1014]/60 p-4 sm:p-5 space-y-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0D9488] dark:text-[#2DD4BF]">
              {form.category} Details
            </p>

            {/* Venue / Stack / Tags Field */}
            {usesTagEditor ? (
              <div className="space-y-2.5">
                <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
                  {isProjects ? 'Tech Stack Tags' : 'Article Tags'}
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={tagDraft}
                    onChange={(e) => setTagDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ',') {
                        e.preventDefault();
                        addTag();
                      }
                    }}
                    placeholder={
                      isProjects
                        ? 'Type a technology (e.g., React, Python, FastAPI) and press Enter...'
                        : 'Type a blog tag (e.g., AI Engineering, Tutorials, LLMs) and press Enter...'
                    }
                    className="h-9 flex-1 rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] px-3 text-xs text-[#111827] dark:text-[#F3F4F6] focus:border-[#0D9488] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={addTag}
                    className="inline-flex h-9 items-center gap-1 rounded-md bg-[#0D9488] px-3 text-xs font-medium text-white hover:bg-[#0F766E]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add</span>
                  </button>
                </div>

                {currentTags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {currentTags.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1 rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] px-2.5 py-1 text-xs font-medium text-[#111827] dark:text-[#F3F4F6]"
                      >
                        <span>{tag}</span>
                        <button
                          type="button"
                          onClick={() => removeTag(tag)}
                          aria-label={`Remove ${tag}`}
                          className="text-[#9CA3AF] hover:text-red-600"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div>
                <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
                  {isResearch
                    ? 'Paper Venue / Archive (e.g., SSRN Electronic Journal · Abstract #7405518)'
                    : 'Model / Architecture Stack (e.g., Python, PyTorch, LightGBM, FastAPI)'}
                </label>
                <input
                  type="text"
                  value={form.subtitle}
                  onChange={(e) => setForm((p) => ({ ...p, subtitle: e.target.value }))}
                  placeholder={
                    isResearch
                      ? 'SSRN Preprint · Abstract #7405518'
                      : 'PyTorch · FastAPI · PostgreSQL · React'
                  }
                  className="mt-1.5 h-10 w-full rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] px-3 text-xs text-[#111827] dark:text-[#F3F4F6] focus:border-[#0D9488] focus:outline-none"
                />
              </div>
            )}

            {/* Dynamic External & Repo Links */}
            <div
              className={`grid grid-cols-1 gap-4 ${
                isArticles ? 'md:grid-cols-1' : 'md:grid-cols-2'
              }`}
            >
              <div>
                <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
                  {externalUrlLabel}
                </label>
                <input
                  type="url"
                  value={form.external_url}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, external_url: e.target.value }))
                  }
                  placeholder={externalUrlPlaceholder}
                  className="mt-1.5 h-10 w-full rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] px-3 font-mono text-xs text-[#111827] dark:text-[#F3F4F6] focus:border-[#0D9488] focus:outline-none"
                />
              </div>

              {!isArticles && (
                <div>
                  <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
                    GitHub Repo URL
                  </label>
                  <input
                    type="url"
                    value={form.repo_url}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, repo_url: e.target.value }))
                    }
                    placeholder="https://github.com/mukituislamnishat/..."
                    className="mt-1.5 h-10 w-full rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] px-3 font-mono text-xs text-[#111827] dark:text-[#F3F4F6] focus:border-[#0D9488] focus:outline-none"
                  />
                </div>
              )}
            </div>

            {/* BibTeX Citation (Shown strictly for Research) */}
            {isResearch && (
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
                    BibTeX Citation
                  </label>
                  <span className="inline-flex items-center gap-1 text-[11px] text-[#0D9488] dark:text-[#2DD4BF]">
                    <Info className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      Used for academic referencing (LaTeX, Overleaf, Zotero &amp; Google Scholar).
                    </span>
                  </span>
                </div>
                <textarea
                  rows={5}
                  value={form.bibtex}
                  onChange={(e) => setForm((p) => ({ ...p, bibtex: e.target.value }))}
                  placeholder={`@article{nishat2026paper,\n  author  = {Nishat, Mukitu Islam},\n  title   = {...},\n  journal = {SSRN Electronic Journal},\n  year    = {2026}\n}`}
                  className="w-full rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] p-3 font-mono text-xs text-[#111827] dark:text-[#F3F4F6] focus:border-[#0D9488] focus:outline-none"
                />
              </div>
            )}
          </div>

          {/* Cover Image: Direct Upload + URL Paste + Live Preview */}
          <MediaUploadField
            label="Cover Image (Upload from Device or Paste Image URL)"
            value={form.cover_image_url}
            onChange={(url) => setForm((p) => ({ ...p, cover_image_url: url }))}
            folder="covers"
            kind="image"
            placeholder="https://... (leave empty for archival fallback plate)"
            helperText="Uploads directly to Supabase Storage (media/covers) and fills the public URL automatically."
          />

          {/* Summary / Excerpt */}
          <div>
            <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
              {isResearch ? 'Abstract / Summary' : 'Summary / Excerpt'}
            </label>
            <textarea
              rows={3}
              value={form.excerpt}
              onChange={(e) => setForm((p) => ({ ...p, excerpt: e.target.value }))}
              placeholder={
                isResearch
                  ? 'Concise research abstract shown on cards and at the top of the paper...'
                  : 'Short hook or editorial summary shown on the front page and search results...'
              }
              className="mt-1.5 w-full rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] p-3 text-sm text-[#111827] dark:text-[#F3F4F6] focus:border-[#0D9488] focus:outline-none"
            />
          </div>

          {/* Full Content Markdown Editor + Inline Image Uploader */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <label className="text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
                Full Content Editor (Markdown)
              </label>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={inlineFileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                  onChange={handleInlineImageUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={inlineUploading}
                  onClick={() => inlineFileInputRef.current?.click()}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[#0D9488]/40 bg-[#0D9488]/10 px-3 text-xs font-medium text-[#0D9488] dark:text-[#2DD4BF] hover:bg-[#0D9488]/15 transition-colors disabled:opacity-60"
                >
                  {inlineUploading ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Uploading…</span>
                    </>
                  ) : (
                    <>
                      <ImagePlus className="h-3.5 w-3.5" />
                      <span>Upload Inline Image</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setShowInlineUrlBar((v) => !v)}
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-xs font-medium text-[#374151] dark:text-[#D1D5DB] hover:border-[#0D9488]"
                >
                  <Link2 className="h-3.5 w-3.5" />
                  <span>Image URL</span>
                </button>

                <div className="flex items-center gap-1 rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] p-0.5 text-xs">
                  {(['write', 'split', 'preview'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setPreviewMode(mode)}
                      className={`min-h-[34px] rounded px-2.5 py-1 capitalize transition-colors ${
                        previewMode === mode
                          ? 'bg-[#FFFFFF] dark:bg-[#1E2633] font-medium text-[#111827] dark:text-[#F9FAFB]'
                          : 'text-[#6B7280] hover:text-[#111827] dark:hover:text-[#F3F4F6]'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {showInlineUrlBar && (
              <div className="mb-2.5 flex flex-col sm:flex-row gap-2 rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] p-2.5">
                <input
                  type="url"
                  value={inlineImageUrl}
                  onChange={(e) => setInlineImageUrl(e.target.value)}
                  placeholder="Paste https:// image URL..."
                  className="h-8 flex-1 rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] px-2.5 font-mono text-xs"
                />
                <input
                  type="text"
                  value={inlineImageAlt}
                  onChange={(e) => setInlineImageAlt(e.target.value)}
                  placeholder="Figure caption (optional)"
                  className="h-8 sm:w-48 rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] px-2.5 text-xs"
                />
                <button
                  type="button"
                  onClick={handleInsertInlineImageUrl}
                  className="inline-flex h-8 items-center justify-center rounded bg-[#0D9488] px-3 text-xs font-medium text-white hover:bg-[#0F766E]"
                >
                  Insert
                </button>
              </div>
            )}

            {inlineUploadError && (
              <div
                role="alert"
                className="mb-2.5 flex items-center gap-2 rounded-md border border-red-300 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-2.5 text-xs text-red-800 dark:text-red-200"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{inlineUploadError}</span>
              </div>
            )}

            <div
              className={`grid gap-4 ${
                previewMode === 'split' ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1'
              }`}
            >
              {(previewMode === 'write' || previewMode === 'split') && (
                <textarea
                  ref={contentTextareaRef}
                  rows={15}
                  value={form.content}
                  onChange={(e) => handleContentChange(e.target.value)}
                  placeholder={`## 1. Introduction\n\nWrite your ${form.category.toLowerCase()} content in Markdown...\n\n![Figure caption](https://...)\n\n> Editorial pull quotes render with hairline dividers.\n\n\`\`\`python\nprint("Mukitu Inside")\n\`\`\``}
                  className="w-full rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] p-3.5 font-mono text-xs sm:text-[13px] leading-relaxed text-[#111827] dark:text-[#F3F4F6] focus:border-[#0D9488] focus:outline-none"
                />
              )}

              {(previewMode === 'preview' || previewMode === 'split') && (
                <div className="min-h-[340px] max-h-[500px] overflow-y-auto rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] p-5">
                  <MarkdownContent content={form.content} />
                </div>
              )}
            </div>
          </div>

          {/* Publish & Featured Switches */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#E5E7EB] dark:border-[#262D38] pt-5">
            <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-[#111827] dark:text-[#F3F4F6]">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.published}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, published: e.target.checked }))
                  }
                  className="h-4 w-4 accent-[#0D9488]"
                />
                <span>Published (visible to public)</span>
              </label>

              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, featured: e.target.checked }))
                  }
                  className="h-4 w-4 accent-[#D97706]"
                />
                <span>Featured on Front Page</span>
              </label>
            </div>

            <div className="flex w-full sm:w-auto items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="inline-flex min-h-[44px] flex-1 sm:flex-initial items-center justify-center rounded-full border border-[#E5E7EB] dark:border-[#262D38] px-4 py-2 text-xs font-medium text-[#374151] dark:text-[#D1D5DB]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="inline-flex min-h-[44px] flex-1 sm:flex-initial items-center justify-center gap-2 rounded-full bg-[#111827] dark:bg-[#0D9488] px-6 py-2 text-xs font-medium text-white hover:bg-[#0D9488] dark:hover:bg-[#14B8A6] transition-colors disabled:opacity-60"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Saving…</span>
                  </>
                ) : (
                  <span>{editingId ? 'Save Changes' : 'Publish Entry'}</span>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-[#111827] dark:text-[#F9FAFB]">
            Posts &amp; Publications Manager
          </h2>
          <p className="mt-0.5 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
            Manage Research papers, AI &amp; Systems architectures, Projects, and Articles.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateEditor}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-[#111827] dark:bg-[#0D9488] px-5 py-2 text-xs font-medium text-white hover:bg-[#0D9488] dark:hover:bg-[#14B8A6] transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>New Entry</span>
        </button>
      </div>

      {statusMessage && (
        <div className="flex items-center gap-2 rounded-md border border-[#0D9488]/40 bg-[#0D9488]/10 px-4 py-2.5 text-xs font-medium text-[#0D9488] dark:text-[#2DD4BF]">
          <Check className="h-4 w-4" />
          <span>{statusMessage}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-md border border-red-300 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-3.5 text-xs text-red-800 dark:text-red-200"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="max-w-full overflow-x-auto no-scrollbar">
          <div className="inline-flex flex-nowrap items-center gap-1 rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] p-1">
            {(['All', ...CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`min-h-[36px] rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  categoryFilter === cat
                    ? 'bg-[#FFFFFF] dark:bg-[#1E2633] text-[#111827] dark:text-[#F9FAFB] shadow-xs'
                    : 'text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F3F4F6]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="relative w-full sm:w-64 shrink-0">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6B7280]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search title or slug..."
            className="h-10 w-full rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] pl-8 pr-3 text-xs text-[#111827] dark:text-[#F3F4F6] focus:border-[#0D9488] focus:outline-none"
          />
        </div>
      </div>

      {/* Posts List: Skeleton, Empty, Mobile Cards (< 768px), Desktop Table (>= 768px) */}
      {isLoading ? (
        <div className="space-y-3" aria-busy="true" aria-label="Loading entries">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] p-4 animate-pulse"
            >
              <div className="h-4 w-2/3 rounded bg-[#E5E7EB] dark:bg-[#262D38]" />
              <div className="mt-2 h-3 w-1/3 rounded bg-[#EAE6DC] dark:bg-[#1D2430]" />
            </div>
          ))}
        </div>
      ) : filteredPosts.length === 0 ? (
        <div className="rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] p-8 sm:p-10 text-center">
          <p className="font-serif text-lg font-semibold text-[#111827] dark:text-[#F9FAFB]">
            {allPosts.length === 0 ? 'No entries in database yet' : 'No matching entries'}
          </p>
          <p className="mt-1 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
            Click “New Entry” above to publish your first research paper, AI system, project, or
            article.
          </p>
        </div>
      ) : (
        <>
          {/* Mobile Card Layout (< 768px) */}
          <div className="md:hidden space-y-3">
            {filteredPosts.map((post) => (
              <article
                key={post.id}
                className="rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6]/60 dark:bg-[#0D1014]/70 p-4 space-y-3"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
                    <span className="font-semibold text-[#0D9488] dark:text-[#2DD4BF]">
                      {post.category}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{formatPostDate(post.created_at)}</span>
                  </div>
                  <h3 className="mt-1 font-serif text-base font-semibold leading-snug text-[#111827] dark:text-[#F9FAFB] break-words">
                    {post.title}
                  </h3>
                  <p className="mt-0.5 font-mono text-[11px] text-[#6B7280] dark:text-[#9CA3AF] break-all">
                    /post/{post.slug}
                  </p>
                </div>

                {/* Status Toggles */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleQuickToggle(post, 'published')}
                    className={`inline-flex min-h-[36px] items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                      post.published
                        ? 'bg-[#0D9488]/15 text-[#0D9488] dark:text-[#2DD4BF]'
                        : 'bg-[#E5E7EB] dark:bg-[#262D38] text-[#4B5563] dark:text-[#9CA3AF]'
                    }`}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>{post.published ? 'Published' : 'Draft'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleQuickToggle(post, 'featured')}
                    aria-label={post.featured ? 'Unfeature entry' : 'Feature entry'}
                    className={`inline-flex min-h-[36px] items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                      post.featured
                        ? 'bg-[#D97706]/15 text-[#D97706] dark:text-[#F59E0B]'
                        : 'border border-[#E5E7EB] dark:border-[#262D38] text-[#6B7280] dark:text-[#9CA3AF]'
                    }`}
                  >
                    <Star
                      className={`h-3.5 w-3.5 ${post.featured ? 'fill-current' : ''}`}
                    />
                    <span>{post.featured ? 'Featured' : 'Standard'}</span>
                  </button>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#E5E7EB] dark:border-[#262D38] pt-3">
                  {confirmDeleteId === post.id ? (
                    <>
                      <button
                        type="button"
                        onClick={() => handleDelete(post.id)}
                        className="min-h-[38px] rounded bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700"
                      >
                        Confirm Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-[38px] rounded border border-[#E5E7EB] dark:border-[#262D38] px-3 py-1.5 text-xs text-[#4B5563] dark:text-[#9CA3AF]"
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => openEditEditor(post)}
                        className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] px-3 py-1.5 text-xs font-medium text-[#111827] dark:text-[#F3F4F6] hover:border-[#0D9488]"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        <span>Edit Entry</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(post.id)}
                        aria-label={`Delete ${post.title}`}
                        className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] px-2.5 text-[#6B7280] hover:border-red-500 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </>
                  )}
                </div>
              </article>
            ))}
          </div>

          {/* Desktop Table Layout (>= 768px) */}
          <div className="hidden md:block overflow-x-auto rounded-md border border-[#E5E7EB] dark:border-[#262D38]">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] text-[#4B5563] dark:text-[#9CA3AF]">
                  <th className="px-4 py-3 font-semibold">Title &amp; Slug</th>
                  <th className="px-4 py-3 font-semibold">Category</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Featured</th>
                  <th className="px-4 py-3 font-semibold">Date</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB] dark:divide-[#262D38] bg-[#FFFFFF] dark:bg-[#141920]">
                {filteredPosts.map((post) => (
                  <tr key={post.id} className="hover:bg-[#FAF9F6]/60 dark:hover:bg-white/[0.02]">
                    <td className="px-4 py-3.5 max-w-[320px]">
                      <p className="font-medium text-[#111827] dark:text-[#F9FAFB] truncate">
                        {post.title}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-[#6B7280] dark:text-[#9CA3AF] truncate">
                        /post/{post.slug}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-[#374151] dark:text-[#D1D5DB]">
                      {post.category}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleQuickToggle(post, 'published')}
                        className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium transition-colors ${
                          post.published
                            ? 'bg-[#0D9488]/15 text-[#0D9488] dark:text-[#2DD4BF]'
                            : 'bg-[#E5E7EB] dark:bg-[#262D38] text-[#4B5563] dark:text-[#9CA3AF]'
                        }`}
                      >
                        <Eye className="h-3 w-3" />
                        <span>{post.published ? 'Published' : 'Draft'}</span>
                      </button>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleQuickToggle(post, 'featured')}
                        aria-label={post.featured ? 'Unfeature entry' : 'Feature entry'}
                        className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium transition-colors ${
                          post.featured
                            ? 'bg-[#D97706]/15 text-[#D97706] dark:text-[#F59E0B]'
                            : 'text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F3F4F6]'
                        }`}
                      >
                        <Star
                          className={`h-3.5 w-3.5 ${post.featured ? 'fill-current' : ''}`}
                        />
                        <span>{post.featured ? 'Featured' : 'Standard'}</span>
                      </button>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-[#6B7280] dark:text-[#9CA3AF] tabular-nums">
                      {formatPostDate(post.created_at)}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-right">
                      {confirmDeleteId === post.id ? (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleDelete(post.id)}
                            className="rounded bg-red-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-red-700"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded border border-[#E5E7EB] dark:border-[#262D38] px-2 py-1 text-[11px] text-[#4B5563] dark:text-[#9CA3AF]"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditEditor(post)}
                            className="inline-flex items-center gap-1 rounded border border-[#E5E7EB] dark:border-[#262D38] px-2.5 py-1 text-[11px] font-medium text-[#111827] dark:text-[#F3F4F6] hover:border-[#0D9488]"
                          >
                            <Edit3 className="h-3 w-3" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(post.id)}
                            aria-label={`Delete ${post.title}`}
                            className="inline-flex items-center justify-center rounded border border-[#E5E7EB] dark:border-[#262D38] p-1.5 text-[#6B7280] hover:border-red-500 hover:text-red-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
