import type { RealtimePostgresChangesPayload } from '@supabase/supabase-js';
import { getSupabaseConfigStatus, isSupabaseConfigured, supabase } from '../lib/supabase';
import type {
  CreatePostInput,
  Post,
  PostCategory,
  UpdatePostInput,
} from '../types/content';

export interface FetchPostsOptions {
  category?: PostCategory | 'All';
  searchQuery?: string;
  includeUnpublished?: boolean;
}

export interface FetchPostsResult {
  posts: Post[];
  configured: boolean;
  error: string | null;
}

export type PostsRealtimeEvent = {
  eventType: 'INSERT' | 'UPDATE' | 'DELETE';
  newRecord: Post | null;
  oldRecord: Partial<Post> | null;
};

const POST_COLUMNS =
  'id, slug, title, subtitle, category, excerpt, content, cover_image_url, external_url, repo_url, bibtex, reading_time, published, featured, created_at, updated_at';

const VALID_CATEGORIES = new Set<PostCategory>([
  'Research',
  'AI & Systems',
  'Projects',
  'Articles',
]);

function normalizeCategory(value: unknown): PostCategory {
  if (value === 'Notes') return 'Articles';
  if (typeof value === 'string' && VALID_CATEGORIES.has(value as PostCategory)) {
    return value as PostCategory;
  }
  return 'Articles';
}

export function estimateReadingTime(content: string): number {
  const words = content.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 220));
}

function normalizePost(row: Record<string, unknown>): Post {
  const content = typeof row.content === 'string' ? row.content : '';
  const readingTimeRaw = Number(row.reading_time);
  const reading_time =
    Number.isFinite(readingTimeRaw) && readingTimeRaw > 0
      ? Math.round(readingTimeRaw)
      : estimateReadingTime(content);

  return {
    id: String(row.id ?? ''),
    slug: String(row.slug ?? ''),
    title: String(row.title ?? 'Untitled Entry'),
    subtitle: typeof row.subtitle === 'string' ? row.subtitle : null,
    category: normalizeCategory(row.category),
    excerpt: typeof row.excerpt === 'string' ? row.excerpt : null,
    content,
    cover_image_url:
      typeof row.cover_image_url === 'string' && row.cover_image_url.trim().length > 0
        ? row.cover_image_url.trim()
        : null,
    external_url:
      typeof row.external_url === 'string' && row.external_url.trim().length > 0
        ? row.external_url.trim()
        : null,
    repo_url:
      typeof row.repo_url === 'string' && row.repo_url.trim().length > 0
        ? row.repo_url.trim()
        : null,
    bibtex:
      typeof row.bibtex === 'string' && row.bibtex.trim().length > 0
        ? row.bibtex.trim()
        : null,
    reading_time,
    published: Boolean(row.published),
    featured: Boolean(row.featured),
    created_at:
      typeof row.created_at === 'string'
        ? row.created_at
        : new Date().toISOString(),
    updated_at:
      typeof row.updated_at === 'string'
        ? row.updated_at
        : typeof row.created_at === 'string'
        ? row.created_at
        : new Date().toISOString(),
  };
}

export function formatPostDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return 'Recently published';
  return parsed.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

function requireClient() {
  if (!supabase || !isSupabaseConfigured) {
    const status = getSupabaseConfigStatus();
    throw new Error(
      `Supabase is not configured. Missing: ${status.missingVars.join(', ')}.`
    );
  }
  return supabase;
}

export const postsService = {
  async fetchPosts(options: FetchPostsOptions = {}): Promise<FetchPostsResult> {
    if (!supabase || !isSupabaseConfigured) {
      return {
        posts: [],
        configured: false,
        error: null,
      };
    }

    const { category = 'All', searchQuery = '', includeUnpublished = false } = options;

    try {
      let query = supabase
        .from('posts')
        .select(POST_COLUMNS)
        .order('created_at', { ascending: false });

      if (!includeUnpublished) {
        query = query.eq('published', true);
      }

      if (category && category !== 'All') {
        query = query.eq('category', category);
      }

      const { data, error } = await query;

      if (error) {
        return {
          posts: [],
          configured: true,
          error: error.message || 'Unable to fetch entries from Supabase.',
        };
      }

      let normalized = (data ?? []).map((row) =>
        normalizePost(row as Record<string, unknown>)
      );

      const q = searchQuery.trim().toLowerCase();
      if (q.length > 0) {
        normalized = normalized.filter((post) => {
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
      }

      return {
        posts: normalized,
        configured: true,
        error: null,
      };
    } catch (err) {
      return {
        posts: [],
        configured: true,
        error:
          err instanceof Error
            ? err.message
            : 'Unexpected network error while querying Supabase.',
      };
    }
  },

  async createPost(input: CreatePostInput): Promise<Post> {
    const client = requireClient();
    const reading_time =
      input.reading_time && input.reading_time > 0
        ? Math.round(input.reading_time)
        : estimateReadingTime(input.content);

    const payload = {
      slug: input.slug.trim(),
      title: input.title.trim(),
      subtitle: input.subtitle?.trim() || null,
      category: normalizeCategory(input.category),
      excerpt: input.excerpt?.trim() || null,
      content: input.content,
      cover_image_url: input.cover_image_url?.trim() || null,
      external_url: input.external_url?.trim() || null,
      repo_url: input.repo_url?.trim() || null,
      bibtex: input.bibtex?.trim() || null,
      reading_time,
      published: input.published ?? false,
      featured: input.featured ?? false,
    };

    const { data, error } = await client
      .from('posts')
      .insert(payload)
      .select(POST_COLUMNS)
      .single();

    if (error || !data) {
      throw new Error(error?.message || 'Failed to create post in Supabase.');
    }

    return normalizePost(data as Record<string, unknown>);
  },

  async updatePost(id: string, updates: UpdatePostInput): Promise<Post> {
    const client = requireClient();
    const payload: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };

    if (updates.slug !== undefined) payload.slug = updates.slug.trim();
    if (updates.title !== undefined) payload.title = updates.title.trim();
    if (updates.subtitle !== undefined) {
      payload.subtitle = updates.subtitle?.trim() || null;
    }
    if (updates.category !== undefined) {
      payload.category = normalizeCategory(updates.category);
    }
    if (updates.excerpt !== undefined) {
      payload.excerpt = updates.excerpt?.trim() || null;
    }
    if (updates.content !== undefined) {
      payload.content = updates.content;
      if (updates.reading_time === undefined) {
        payload.reading_time = estimateReadingTime(updates.content);
      }
    }
    if (updates.cover_image_url !== undefined) {
      payload.cover_image_url = updates.cover_image_url?.trim() || null;
    }
    if (updates.external_url !== undefined) {
      payload.external_url = updates.external_url?.trim() || null;
    }
    if (updates.repo_url !== undefined) {
      payload.repo_url = updates.repo_url?.trim() || null;
    }
    if (updates.bibtex !== undefined) {
      payload.bibtex = updates.bibtex?.trim() || null;
    }
    if (updates.reading_time !== undefined) {
      payload.reading_time = Math.max(1, Math.round(updates.reading_time));
    }
    if (updates.published !== undefined) {
      payload.published = Boolean(updates.published);
    }
    if (updates.featured !== undefined) {
      payload.featured = Boolean(updates.featured);
    }

    const { data, error } = await client
      .from('posts')
      .update(payload)
      .eq('id', id)
      .select(POST_COLUMNS)
      .single();

    if (error || !data) {
      throw new Error(error?.message || 'Failed to update post in Supabase.');
    }

    return normalizePost(data as Record<string, unknown>);
  },

  async deletePost(id: string): Promise<void> {
    const client = requireClient();
    const { error } = await client.from('posts').delete().eq('id', id);
    if (error) {
      throw new Error(error.message || 'Failed to delete post in Supabase.');
    }
  },

  subscribeToPosts(onChange: (event: PostsRealtimeEvent) => void): () => void {
    const client = supabase;
    if (!client || !isSupabaseConfigured) {
      return () => {};
    }

    const channelName = `mukitu-inside-posts-realtime-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 8)}`;

    const channel = client
      .channel(channelName)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'posts',
        },
        (payload: RealtimePostgresChangesPayload<Record<string, unknown>>) => {
          const eventType = payload.eventType;
          const newData = payload.new as Record<string, unknown> | null;
          const oldData = payload.old as Record<string, unknown> | null;

          const newRow =
            newData && Object.keys(newData).length > 0
              ? normalizePost(newData)
              : null;
          const oldRow =
            oldData && Object.keys(oldData).length > 0
              ? {
                  id: oldData.id !== undefined ? String(oldData.id) : undefined,
                  slug: oldData.slug !== undefined ? String(oldData.slug) : undefined,
                }
              : null;

          onChange({
            eventType,
            newRecord: newRow,
            oldRecord: oldRow,
          });
        }
      )
      .subscribe();

    return () => {
      void client.removeChannel(channel);
    };
  },
};
