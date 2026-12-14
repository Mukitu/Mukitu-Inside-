import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  Edit3,
  Eye,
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
import type { Post, PostCategory } from '../../types/content';
import { MarkdownContent } from '../MarkdownContent';

const CATEGORIES: PostCategory[] = ['Research', 'AI & Systems', 'Projects', 'Notes'];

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
  const [isSaving, setIsSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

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
    setPreviewMode('write');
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
    setPreviewMode('write');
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

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.slug.trim()) {
      setError('Title and slug are required.');
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      if (editingId) {
        await postsService.updatePost(editingId, {
          ...form,
          slug: makeSlug(form.slug),
        });
        flashStatus('Publication updated in real time.');
      } else {
        await postsService.createPost({
          ...form,
          slug: makeSlug(form.slug),
        });
        flashStatus('New publication created.');
      }
      setEditorOpen(false);
      await loadAdminPosts();
      onPostsMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save post.');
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
            ? 'Post published live.'
            : 'Post moved to Draft.'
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
      flashStatus('Post permanently deleted.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  if (editorOpen) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E7EB] dark:border-[#262D38] pb-4">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-[#111827] dark:text-[#F9FAFB]">
              {editingId ? 'Edit Publication' : 'Create New Publication'}
            </h2>
            <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
              Supports Markdown headings, tables, blockquotes, code fences, and BibTeX.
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

        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-8">
              <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
                Title *
              </label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="Mitigating Transaction-Cost Degradation in Financial AI..."
                className="mt-1.5 h-10 w-full rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-sm text-[#111827] dark:text-[#F3F4F6] focus:border-[#0D9488] focus:outline-none"
              />
            </div>

            <div className="md:col-span-4">
              <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
                Category *
              </label>
              <select
                value={form.category}
                onChange={(e) =>
                  setForm((p) => ({ ...p, category: e.target.value as PostCategory }))
                }
                className="mt-1.5 h-10 w-full rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-sm text-[#111827] dark:text-[#F3F4F6] focus:border-[#0D9488] focus:outline-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-6">
              <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
                Subtitle
              </label>
              <input
                type="text"
                value={form.subtitle}
                onChange={(e) => setForm((p) => ({ ...p, subtitle: e.target.value }))}
                placeholder="Concise deck or venue subtitle"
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
                placeholder="volatility-gated-financial-ai"
                className="mt-1.5 h-10 w-full rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 font-mono text-xs text-[#111827] dark:text-[#F3F4F6] focus:border-[#0D9488] focus:outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
                Read Time (min)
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

          <div>
            <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
              Abstract / Excerpt
            </label>
            <textarea
              rows={3}
              value={form.excerpt}
              onChange={(e) => setForm((p) => ({ ...p, excerpt: e.target.value }))}
              placeholder="Concise summary or research abstract shown on cards and at the top of the article..."
              className="mt-1.5 w-full rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] p-3 text-sm text-[#111827] dark:text-[#F3F4F6] focus:border-[#0D9488] focus:outline-none"
            />
          </div>

          {/* Markdown Editor with Live Preview */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <label className="text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
                Full Content (Markdown)
              </label>
              <div className="flex items-center gap-1 rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] p-0.5 text-xs">
                {(['write', 'split', 'preview'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setPreviewMode(mode)}
                    className={`rounded px-2.5 py-1 capitalize transition-colors ${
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

            <div
              className={`grid gap-4 ${
                previewMode === 'split' ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1'
              }`}
            >
              {(previewMode === 'write' || previewMode === 'split') && (
                <textarea
                  rows={14}
                  value={form.content}
                  onChange={(e) => handleContentChange(e.target.value)}
                  placeholder={`## 1. Introduction\n\nWrite your research paper or engineering essay in Markdown...\n\n> Pull quotes render with editorial hairline dividers.\n\n\`\`\`python\nprint("Reproducible ML")\n\`\`\``}
                  className="w-full rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] p-3.5 font-mono text-xs sm:text-[13px] leading-relaxed text-[#111827] dark:text-[#F3F4F6] focus:border-[#0D9488] focus:outline-none"
                />
              )}

              {(previewMode === 'preview' || previewMode === 'split') && (
                <div className="min-h-[320px] max-h-[460px] overflow-y-auto rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] p-5">
                  <MarkdownContent content={form.content} />
                </div>
              )}
            </div>
          </div>

          {/* Resource URLs */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
                Cover Image URL
              </label>
              <input
                type="url"
                value={form.cover_image_url}
                onChange={(e) =>
                  setForm((p) => ({ ...p, cover_image_url: e.target.value }))
                }
                placeholder="https://..."
                className="mt-1.5 h-10 w-full rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-xs font-mono text-[#111827] dark:text-[#F3F4F6] focus:border-[#0D9488] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
                External URL (SSRN / Demo)
              </label>
              <input
                type="url"
                value={form.external_url}
                onChange={(e) =>
                  setForm((p) => ({ ...p, external_url: e.target.value }))
                }
                placeholder="https://ssrn.com/abstract=7405518"
                className="mt-1.5 h-10 w-full rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-xs font-mono text-[#111827] dark:text-[#F3F4F6] focus:border-[#0D9488] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
                GitHub Repo URL
              </label>
              <input
                type="url"
                value={form.repo_url}
                onChange={(e) => setForm((p) => ({ ...p, repo_url: e.target.value }))}
                placeholder="https://github.com/mukituislamnishat/..."
                className="mt-1.5 h-10 w-full rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-xs font-mono text-[#111827] dark:text-[#F3F4F6] focus:border-[#0D9488] focus:outline-none"
              />
            </div>
          </div>

          {/* BibTeX Citation */}
          <div>
            <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
              BibTeX Citation (optional — recommended for Research papers)
            </label>
            <textarea
              rows={5}
              value={form.bibtex}
              onChange={(e) => setForm((p) => ({ ...p, bibtex: e.target.value }))}
              placeholder={`@article{nishat2026paper,\n  author  = {Nishat, Mukitu Islam},\n  title   = {...},\n  year    = {2026}\n}`}
              className="mt-1.5 w-full rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] p-3 font-mono text-xs text-[#111827] dark:text-[#F3F4F6] focus:border-[#0D9488] focus:outline-none"
            />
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

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="inline-flex min-h-[40px] items-center rounded-full border border-[#E5E7EB] dark:border-[#262D38] px-4 py-2 text-xs font-medium text-[#374151] dark:text-[#D1D5DB]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-[#111827] dark:bg-[#0D9488] px-6 py-2 text-xs font-medium text-white hover:bg-[#0D9488] dark:hover:bg-[#14B8A6] transition-colors disabled:opacity-60"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Saving…</span>
                  </>
                ) : (
                  <span>{editingId ? 'Save Changes' : 'Create Publication'}</span>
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
            Manage Research papers, AI &amp; Systems case studies, Projects, and Technical Notes.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateEditor}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-[#111827] dark:bg-[#0D9488] px-5 py-2 text-xs font-medium text-white hover:bg-[#0D9488] dark:hover:bg-[#14B8A6] transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>New Publication</span>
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
        <div className="flex flex-wrap items-center gap-1 rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] p-1">
          {(['All', ...CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                categoryFilter === cat
                  ? 'bg-[#FFFFFF] dark:bg-[#1E2633] text-[#111827] dark:text-[#F9FAFB] shadow-xs'
                  : 'text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F3F4F6]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6B7280]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search title or slug..."
            className="h-9 w-full rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] pl-8 pr-3 text-xs text-[#111827] dark:text-[#F3F4F6] focus:border-[#0D9488] focus:outline-none"
          />
        </div>
      </div>

      {/* Posts Table */}
      {isLoading ? (
        <div className="py-12 text-center text-xs text-[#6B7280]">
          Loading publications from Supabase…
        </div>
      ) : filteredPosts.length === 0 ? (
        <div className="rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] p-10 text-center">
          <p className="font-serif text-lg font-semibold text-[#111827] dark:text-[#F9FAFB]">
            {allPosts.length === 0 ? 'No publications in database yet' : 'No matching posts'}
          </p>
          <p className="mt-1 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
            Click “New Publication” above to publish your first research paper, project, or note.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-md border border-[#E5E7EB] dark:border-[#262D38]">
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
                      /{post.slug}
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
                      aria-label={post.featured ? 'Unfeature post' : 'Feature post'}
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
      )}
    </div>
  );
}
