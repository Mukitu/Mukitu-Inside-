import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Check, Copy, Search } from 'lucide-react';
import type { AppRoute, Post, PostCategory } from '../types/content';
import { formatPostDate } from '../services/postsService';
import { EditorialMedia } from './EditorialMedia';

interface CategoryViewProps {
  category: PostCategory;
  posts: Post[];
  isLoading: boolean;
  isAdminLoggedIn: boolean;
  onNavigate: (route: AppRoute) => void;
}

const DEPARTMENT_DESCRIPTIONS: Record<PostCategory, string> = {
  Research:
    'Peer-oriented preprints, systematic reviews, and empirical studies on volatility-aware financial inference and AI-augmented decision systems.',
  'AI & Systems':
    'Production architectures, quantitative pipelines, and web-scale engineering breakdowns built through MukiSoft Technology.',
  Projects:
    'Flagship collaborative builds, global hackathon nominations, and applied computational prototypes led at North Bengal International University.',
  Notes:
    'Concise technical field notes on deterministic ML pipelines, experimental reproducibility, and systems craft under resource constraints.',
};

export function CategoryView({
  category,
  posts,
  isLoading,
  isAdminLoggedIn,
  onNavigate,
}: CategoryViewProps) {
  const [query, setQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const categoryPosts = useMemo(
    () => posts.filter((p) => p.category === category),
    [posts, category]
  );

  const visiblePosts = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return categoryPosts;
    return categoryPosts.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        (p.subtitle ?? '').toLowerCase().includes(q) ||
        (p.excerpt ?? '').toLowerCase().includes(q) ||
        p.content.toLowerCase().includes(q)
    );
  }, [categoryPosts, query]);

  const copyBib = async (e: React.MouseEvent, post: Post) => {
    e.stopPropagation();
    if (!post.bibtex) return;
    try {
      await navigator.clipboard.writeText(post.bibtex);
    } catch {
      const el = document.createElement('textarea');
      el.value = post.bibtex;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    setCopiedId(post.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <header className="border-b border-[#E5E7EB] dark:border-[#262D38] pb-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#0D9488] dark:text-[#2DD4BF]">
              Department Archive · {visiblePosts.length}{' '}
              {visiblePosts.length === 1 ? 'Entry' : 'Entries'}
            </p>
            <h1 className="mt-2 font-serif text-3xl sm:text-4xl font-semibold text-[#111827] dark:text-[#F9FAFB]">
              {category}
            </h1>
            <p className="mt-3 text-base leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">
              {DEPARTMENT_DESCRIPTIONS[category]}
            </p>
          </div>

          <div className="relative w-full md:w-72 shrink-0">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search within ${category}...`}
              className="h-10 w-full rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] pl-9 pr-3 text-sm text-[#111827] dark:text-[#F3F4F6] placeholder:text-[#9CA3AF] focus:border-[#0D9488] focus:outline-none"
            />
          </div>
        </div>
      </header>

      {isLoading ? (
        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-10">
          {[0, 1].map((idx) => (
            <div
              key={idx}
              className="rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] p-6 animate-pulse"
            >
              <div className="h-44 rounded bg-[#F1EFE9] dark:bg-[#1D2430]" />
              <div className="mt-4 h-6 w-3/4 rounded bg-[#E5E7EB] dark:bg-[#262D38]" />
              <div className="mt-2 h-4 w-full rounded bg-[#F1EFE9] dark:bg-[#1D2430]" />
            </div>
          ))}
        </div>
      ) : visiblePosts.length === 0 ? (
        <div className="mt-12 rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] p-10 sm:p-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] text-[#0D9488] dark:text-[#2DD4BF]">
            <BookOpen className="h-5 w-5" />
          </div>
          <h2 className="mt-4 font-serif text-2xl font-semibold text-[#111827] dark:text-[#F9FAFB]">
            {categoryPosts.length === 0
              ? `No published ${category} entries yet`
              : `No matching ${category} entries`}
          </h2>
          <p className="mt-2 mx-auto max-w-lg text-sm leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">
            {categoryPosts.length === 0
              ? 'New entries published to this section in Supabase will appear here automatically in real time.'
              : 'Try adjusting or clearing your search query.'}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="inline-flex min-h-[40px] items-center rounded-full border border-[#E5E7EB] dark:border-[#262D38] px-5 py-2 text-xs font-medium text-[#111827] dark:text-[#F3F4F6] hover:border-[#0D9488]"
              >
                Clear Search
              </button>
            )}
            {isAdminLoggedIn && categoryPosts.length === 0 && (
              <button
                type="button"
                onClick={() => onNavigate({ view: 'admin' })}
                className="inline-flex min-h-[40px] items-center rounded-full border border-[#0D9488] px-5 py-2 text-xs font-medium text-[#0D9488] dark:text-[#2DD4BF] hover:bg-[#0D9488]/10 transition-colors"
              >
                Open Admin CMS
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate({ view: 'home' })}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#111827] dark:bg-[#0D9488] px-5 py-2 text-xs font-medium text-white hover:bg-[#0D9488] transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Front Page</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-10">
          {visiblePosts.map((post) => (
            <article
              key={post.id}
              onClick={() => onNavigate({ view: 'post', slug: post.slug })}
              className="group cursor-pointer flex flex-col rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] overflow-hidden transition-colors hover:border-[#0D9488]/60 dark:hover:border-[#2DD4BF]/50"
            >
              <EditorialMedia
                src={post.cover_image_url ?? undefined}
                alt={post.title}
                category={post.category}
                aspectClass="aspect-[16/9]"
                className="border-0 border-b"
              />
              <div className="flex flex-1 flex-col p-6">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                  <span className="font-medium text-[#0D9488] dark:text-[#2DD4BF]">
                    {post.category}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{formatPostDate(post.created_at)}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{post.reading_time} min read</span>
                </div>

                <h2 className="mt-2.5 font-serif text-xl sm:text-2xl font-semibold leading-snug text-[#111827] dark:text-[#F9FAFB] group-hover:text-[#0D9488] dark:group-hover:text-[#2DD4BF] transition-colors">
                  {post.title}
                </h2>

                {(post.excerpt || post.subtitle) && (
                  <p className="mt-3 text-sm leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">
                    {post.excerpt ?? post.subtitle}
                  </p>
                )}

                <div className="mt-auto pt-5 flex items-center justify-between border-t border-[#E5E7EB] dark:border-[#262D38] mt-6 text-xs font-medium">
                  {post.bibtex ? (
                    <button
                      type="button"
                      onClick={(e) => copyBib(e, post)}
                      className="inline-flex items-center gap-1.5 text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#0D9488] dark:hover:text-[#2DD4BF]"
                    >
                      {copiedId === post.id ? (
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
                  ) : (
                    <span className="text-[#6B7280] dark:text-[#9CA3AF]">
                      {post.category}
                    </span>
                  )}

                  <span className="inline-flex items-center gap-1 text-[#0D9488] dark:text-[#2DD4BF] group-hover:translate-x-0.5 transition-transform">
                    Read Full Entry <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
