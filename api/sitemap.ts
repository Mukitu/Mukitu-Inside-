interface VercelRequest {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
}

interface VercelResponse {
  status(code: number): VercelResponse;
  setHeader(name: string, value: string): VercelResponse;
  send(body: string): void;
  end(): void;
}

interface SitemapPostRow {
  slug: string;
  category: string | null;
  created_at: string | null;
  updated_at: string | null;
}

const CANONICAL_ORIGIN = 'https://www.mukituinside.dev';
const SAFE_SLUG_PATTERN = /^[a-zA-Z0-9._-]+$/;

const CORE_ROUTES: Array<{
  path: string;
  changefreq: 'daily' | 'weekly' | 'monthly';
  priority: string;
}> = [
  { path: '/', changefreq: 'weekly', priority: '1.0' },
  { path: '/research', changefreq: 'weekly', priority: '0.9' },
  { path: '/ai-systems', changefreq: 'weekly', priority: '0.85' },
  { path: '/projects', changefreq: 'weekly', priority: '0.85' },
  { path: '/articles', changefreq: 'weekly', priority: '0.85' },
  { path: '/cv', changefreq: 'monthly', priority: '0.9' },
  { path: '/about', changefreq: 'monthly', priority: '0.8' },
  { path: '/contact', changefreq: 'monthly', priority: '0.7' },
];

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function toIsoDate(raw: string | null | undefined, fallback: string): string {
  if (!raw) return fallback;
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return fallback;
  return parsed.toISOString().slice(0, 10);
}

function isSafeSupabaseBaseUrl(raw: string): boolean {
  if (!raw) return false;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host === '169.254.169.254' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

async function fetchPublishedPostsForSitemap(): Promise<SitemapPostRow[]> {
  const supabaseUrl = (
    process.env.SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL ||
    ''
  )
    .trim()
    .replace(/\/+$/, '');
  const supabaseKey = (
    process.env.SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    ''
  ).trim();

  if (!isSafeSupabaseBaseUrl(supabaseUrl) || !supabaseKey) {
    return [];
  }

  const endpoint = `${supabaseUrl}/rest/v1/posts?published=eq.true&select=slug,category,created_at,updated_at&order=updated_at.desc&limit=1000`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);

  try {
    const response = await fetch(endpoint, {
      method: 'GET',
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
        Accept: 'application/json',
      },
      signal: controller.signal,
    });

    if (!response.ok) return [];
    const data = (await response.json()) as unknown;
    if (!Array.isArray(data)) return [];

    return data
      .filter((item): item is Record<string, unknown> => {
        if (!item || typeof item !== 'object') return false;
        const slug = (item as Record<string, unknown>).slug;
        return (
          typeof slug === 'string' &&
          slug.trim().length > 0 &&
          slug.length <= 200 &&
          SAFE_SLUG_PATTERN.test(slug.trim())
        );
      })
      .map((row) => ({
        slug: String(row.slug).trim(),
        category: typeof row.category === 'string' ? row.category : null,
        created_at: typeof row.created_at === 'string' ? row.created_at : null,
        updated_at: typeof row.updated_at === 'string' ? row.updated_at : null,
      }));
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method && req.method !== 'GET' && req.method !== 'HEAD') {
    res.status(405).setHeader('Allow', 'GET, HEAD').end();
    return;
  }

  const today = new Date().toISOString().slice(0, 10);
  const posts = await fetchPublishedPostsForSitemap();

  const latestPostDate =
    posts.length > 0
      ? toIsoDate(posts[0].updated_at || posts[0].created_at, today)
      : today;

  const urlNodes: string[] = [];

  for (const route of CORE_ROUTES) {
    const loc = `${CANONICAL_ORIGIN}${route.path}`;
    const lastmod =
      route.path === '/' ||
      route.path === '/research' ||
      route.path === '/ai-systems' ||
      route.path === '/projects' ||
      route.path === '/articles'
        ? latestPostDate
        : today;

    urlNodes.push(
      `  <url>\n    <loc>${escapeXml(loc)}</loc>\n    <lastmod>${escapeXml(
        lastmod
      )}</lastmod>\n    <changefreq>${route.changefreq}</changefreq>\n    <priority>${
        route.priority
      }</priority>\n  </url>`
    );
  }

  for (const post of posts) {
    const loc = `${CANONICAL_ORIGIN}/post/${encodeURIComponent(post.slug)}`;
    const lastmod = toIsoDate(post.updated_at || post.created_at, today);
    const priority = post.category === 'Research' ? '0.9' : '0.8';

    urlNodes.push(
      `  <url>\n    <loc>${escapeXml(loc)}</loc>\n    <lastmod>${escapeXml(
        lastmod
      )}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>${priority}</priority>\n  </url>`
    );
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlNodes.join(
    '\n'
  )}\n</urlset>\n`;

  res
    .status(200)
    .setHeader('Content-Type', 'application/xml; charset=utf-8')
    .setHeader(
      'Cache-Control',
      'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400'
    )
    .setHeader('X-Content-Type-Options', 'nosniff')
    .send(xml);
}
