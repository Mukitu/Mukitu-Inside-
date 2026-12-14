import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import type { AppRoute, Post } from '../types/content';
import { formatPostDate } from '../services/postsService';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  posts: Post[];
  onNavigate: (route: AppRoute) => void;
}

export function SearchModal({
  isOpen,
  onClose,
  posts,
  onNavigate,
}: SearchModalProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      return;
    }
    const timer = window.setTimeout(() => inputRef.current?.focus(), 40);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return posts;
    return posts.filter((post) => {
      const haystack = [
        post.title,
        post.subtitle ?? '',
        post.excerpt ?? '',
        post.category,
        post.content,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [posts, query]);

  if (!isOpen) return null;

  const handleSelect = (slug: string) => {
    onClose();
    onNavigate({ view: 'post', slug });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-start justify-center sm:px-4 sm:pt-20"
      role="dialog"
      aria-modal="true"
      aria-label="Search Mukitu Inside Archive"
    >
      <div
        onClick={onClose}
        className="fixed inset-0 bg-[#111827]/55 backdrop-blur-sm"
      />

      <div className="animate-modal-in relative z-10 flex h-[92dvh] sm:h-auto sm:max-h-[80dvh] w-full sm:max-w-2xl flex-col overflow-hidden rounded-t-xl sm:rounded-lg border-t sm:border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] shadow-2xl">
        {/* Subtle Mobile Drag Handle */}
        <div className="flex justify-center pt-2.5 pb-1 sm:hidden">
          <span
            aria-hidden="true"
            className="h-1 w-10 rounded-full bg-[#D1D5DB] dark:bg-[#374151]"
          />
        </div>

        {/* Search Input Row */}
        <div className="flex shrink-0 items-center gap-3 border-b border-[#E5E7EB] dark:border-[#262D38] px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-[#0D9488] dark:text-[#2DD4BF]" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search research papers, AI systems, projects, and articles..."
            className="min-w-0 flex-1 bg-transparent text-base sm:text-sm text-[#111827] dark:text-[#F9FAFB] placeholder:text-[#9CA3AF] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-[#6B7280] hover:bg-[#FAF9F6] dark:hover:bg-white/10 hover:text-[#111827] dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Results List */}
        <div className="flex-1 overflow-y-auto divide-y divide-[#E5E7EB] dark:divide-[#262D38]">
          {posts.length === 0 ? (
            <div className="px-6 py-12 text-center text-sm text-[#6B7280] dark:text-[#9CA3AF]">
              No published entries yet. New publications will be searchable here automatically
              once published.
            </div>
          ) : matches.length === 0 ? (
            <div className="px-6 py-12 text-center text-sm text-[#6B7280] dark:text-[#9CA3AF]">
              No published entries match “{query}”.
            </div>
          ) : (
            matches.map((post) => (
              <button
                key={post.id}
                type="button"
                onClick={() => handleSelect(post.slug)}
                className="group flex min-h-[60px] w-full items-start justify-between gap-4 px-5 py-4 text-left hover:bg-[#FAF9F6] dark:hover:bg-white/[0.03] transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                    <span
                      className={`font-medium ${
                        post.category === 'Projects'
                          ? 'text-[#D97706] dark:text-[#F59E0B]'
                          : 'text-[#0D9488] dark:text-[#2DD4BF]'
                      }`}
                    >
                      {post.category}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{formatPostDate(post.created_at)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{post.reading_time} min</span>
                  </div>
                  <p className="mt-1 font-serif text-base font-semibold text-[#111827] dark:text-[#F9FAFB] group-hover:text-[#0D9488] dark:group-hover:text-[#2DD4BF] transition-colors break-words">
                    {post.title}
                  </p>
                  {(post.excerpt || post.subtitle) && (
                    <p className="mt-1 text-xs text-[#4B5563] dark:text-[#9CA3AF] line-clamp-1">
                      {post.excerpt ?? post.subtitle}
                    </p>
                  )}
                </div>
                <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-[#9CA3AF] group-hover:text-[#0D9488] dark:group-hover:text-[#2DD4BF] transition-colors" />
              </button>
            ))
          )}
        </div>

        {/* Quiet Footer Hint with Mobile Safe-Area Padding */}
        <div className="flex shrink-0 items-center justify-between border-t border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0F131A] px-5 pt-2.5 pb-[calc(0.65rem+env(safe-area-inset-bottom))] text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
          <span className="tabular-nums">{matches.length} entries indexed</span>
          <span>Press ESC to close</span>
        </div>
      </div>
    </div>
  );
}
