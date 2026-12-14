import fs from 'node:fs';
import path from 'node:path';

interface VercelRequest {
  method?: string;
  url?: string;
  query: Record<string, string | string[] | undefined>;
  headers: Record<string, string | string[] | undefined>;
}

interface VercelResponse {
  status(code: number): VercelResponse;
  setHeader(name: string, value: string): VercelResponse;
  send(body: string): void;
  end(): void;
}

interface PostMetaRow {
  slug: string;
  title: string;
  subtitle: string | null;
  excerpt: string | null;
  category: string;
  cover_image_url: string | null;
  created_at: string;
  updated_at: string;
}

const CANONICAL_ORIGIN = 'https://www.mukituinside.dev';
const DEFAULT_OG_IMAGE = `${CANONICAL_ORIGIN}/og-default.png`;
const SITE_NAME = 'Mukitu Inside';
const AUTHOR_NAME = 'Mukitu Islam Nishat';
const DEFAULT_TITLE = `${SITE_NAME} — Research & Systems by ${AUTHOR_NAME}`;
const DEFAULT_DESCRIPTION =
  'Academic portfolio and research publication of Mukitu Islam Nishat — Applied Machine Learning, Financial AI, AI Systems, and Space/Earth Data Analytics.';

const SAFE_SLUG_PATTERN = /^[a-zA-Z0-9._-]+$/;
const SAFE_VERCEL_HOST_PATTERN = /^[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*\.vercel\.app$/;

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeJsonLd(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function sanitizeAbsoluteHttpUrl(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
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

function extractSlug(req: VercelRequest): string | null {
  const rawQuerySlug = req.query?.slug;
  let candidate = Array.isArray(rawQuerySlug) ? rawQuerySlug[0] : rawQuerySlug;

  if (!candidate && typeof req.url === 'string') {
    try {
      const parsed = new URL(req.url, CANONICAL_ORIGIN);
      const qSlug = parsed.searchParams.get('slug');
      if (qSlug) {
        candidate = qSlug;
      } else if (parsed.pathname.startsWith('/post/')) {
        candidate = parsed.pathname.slice('/post/'.length);
      }
    } catch {
      // Ignore malformed URL
    }
  }

  if (!candidate || typeof candidate !== 'string') return null;
  let decoded = candidate.trim().replace(/^\/+|\/+$/g, '');
  try {
    decoded = decodeURIComponent(decoded);
  } catch {
    // Keep trimmed value if percent-encoding is malformed
  }

  if (!decoded || decoded.length > 200 || !SAFE_SLUG_PATTERN.test(decoded)) {
    return null;
  }
  return decoded;
}

async function fetchPublishedPostBySlug(slug: string): Promise<PostMetaRow | null> {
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
    return null;
  }

  const endpoint = `${supabaseUrl}/rest/v1/posts?slug=eq.${encodeURIComponent(
    slug
  )}&published=eq.true&select=slug,title,subtitle,excerpt,category,cover_image_url,created_at,updated_at&limit=1`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);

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

    if (!response.ok) return null;
    const rows = (await response.json()) as unknown;
    if (!Array.isArray(rows) || rows.length === 0) return null;

    const row = rows[0] as Record<string, unknown>;
    if (typeof row.title !== 'string' || typeof row.slug !== 'string') {
      return null;
    }

    return {
      slug: row.slug,
      title: row.title,
      subtitle: typeof row.subtitle === 'string' ? row.subtitle : null,
      excerpt: typeof row.excerpt === 'string' ? row.excerpt : null,
      category: typeof row.category === 'string' ? row.category : 'Articles',
      cover_image_url:
        typeof row.cover_image_url === 'string' ? row.cover_image_url : null,
      created_at:
        typeof row.created_at === 'string'
          ? row.created_at
          : new Date().toISOString(),
      updated_at:
        typeof row.updated_at === 'string'
          ? row.updated_at
          : new Date().toISOString(),
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function loadSpaIndexHtml(): Promise<string | null> {
  // 1. Try reading built dist/index.html locally if bundled with the function
  try {
    const baseDir = path.resolve(process.cwd(), 'dist');
    const resolvedPath = path.resolve(baseDir, 'index.html');
    if (
      resolvedPath.startsWith(baseDir + path.sep) &&
      fs.existsSync(resolvedPath)
    ) {
      const content = fs.readFileSync(resolvedPath, 'utf-8');
      if (content.includes('<div id="root">')) {
        return content;
      }
    }
  } catch {
    // Fall through to trusted origin fetch
  }

  // 2. Fetch static index.html from strictly allowlisted origin (zero SSRF)
  const vercelHost = (process.env.VERCEL_URL || '').trim().toLowerCase();
  const origin =
    vercelHost && SAFE_VERCEL_HOST_PATTERN.test(vercelHost)
      ? `https://${vercelHost}`
      : CANONICAL_ORIGIN;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);
  try {
    const response = await fetch(`${origin}/index.html`, {
      method: 'GET',
      headers: { Accept: 'text/html' },
      signal: controller.signal,
    });
    if (!response.ok) return null;
    const html = await response.text();
    return html.includes('<div id="root">') ? html : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function buildDynamicHeadTags(post: PostMetaRow | null, slug: string | null): string {
  const safeSlug = post?.slug ?? slug ?? '';
  const encodedSlug = encodeURIComponent(safeSlug);
  const canonicalUrl = safeSlug
    ? `${CANONICAL_ORIGIN}/post/${encodedSlug}`
    : `${CANONICAL_ORIGIN}/`;

  const rawTitle = post ? post.title.trim() : DEFAULT_TITLE;
  const pageTitle = post ? `${rawTitle} — ${SITE_NAME}` : DEFAULT_TITLE;
  const rawSummary =
    post?.excerpt?.trim() ||
    post?.subtitle?.trim() ||
    (post
      ? `Read "${rawTitle}" in ${post.category} on ${SITE_NAME} by ${AUTHOR_NAME}.`
      : DEFAULT_DESCRIPTION);
  const summary =
    rawSummary.length > 260 ? `${rawSummary.slice(0, 257).trimEnd()}...` : rawSummary;

  const imageUrl =
    sanitizeAbsoluteHttpUrl(post?.cover_image_url) || DEFAULT_OG_IMAGE;
  const ogType = post ? 'article' : 'website';
  const category = post?.category === 'Notes' ? 'Articles' : post?.category || 'Articles';

  const jsonLd = post
    ? {
        '@context': 'https://schema.org',
        '@type': category === 'Research' ? 'ScholarlyArticle' : 'BlogPosting',
        mainEntityOfPage: {
          '@type': 'WebPage',
          '@id': canonicalUrl,
        },
        headline: rawTitle,
        description: summary,
        image: [imageUrl],
        datePublished: post.created_at,
        dateModified: post.updated_at,
        articleSection: category,
        author: {
          '@type': 'Person',
          name: AUTHOR_NAME,
          url: CANONICAL_ORIGIN,
        },
        publisher: {
          '@type': 'Organization',
          name: SITE_NAME,
          url: CANONICAL_ORIGIN,
          logo: {
            '@type': 'ImageObject',
            url: `${CANONICAL_ORIGIN}/favicon-192x192.png`,
          },
        },
      }
    : {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: SITE_NAME,
        url: CANONICAL_ORIGIN,
        description: DEFAULT_DESCRIPTION,
      };

  const lines = [
    `<title>${escapeHtml(pageTitle)}</title>`,
    `<meta name="description" content="${escapeHtml(summary)}" />`,
    `<meta name="author" content="${escapeHtml(AUTHOR_NAME)}" />`,
    `<meta name="robots" content="index, follow" />`,
    `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`,
    `<meta property="og:type" content="${escapeHtml(ogType)}" />`,
    `<meta property="og:site_name" content="${escapeHtml(SITE_NAME)}" />`,
    `<meta property="og:title" content="${escapeHtml(rawTitle)}" />`,
    `<meta property="og:description" content="${escapeHtml(summary)}" />`,
    `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`,
    `<meta property="og:image" content="${escapeHtml(imageUrl)}" />`,
    `<meta property="og:image:secure_url" content="${escapeHtml(imageUrl)}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="${escapeHtml(rawTitle)}" />`,
  ];

  if (post) {
    lines.push(
      `<meta property="article:published_time" content="${escapeHtml(post.created_at)}" />`,
      `<meta property="article:modified_time" content="${escapeHtml(post.updated_at)}" />`,
      `<meta property="article:section" content="${escapeHtml(category)}" />`,
      `<meta property="article:author" content="${escapeHtml(AUTHOR_NAME)}" />`
    );
  }

  lines.push(
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeHtml(rawTitle)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(summary)}" />`,
    `<meta name="twitter:image" content="${escapeHtml(imageUrl)}" />`,
    `<script id="mukitu-person-jsonld" type="application/ld+json">${escapeJsonLd(
      jsonLd
    )}</script>`
  );

  return lines.join('\n    ');
}

function injectMetaIntoSpaHtml(spaHtml: string, dynamicHeadTags: string): string {
  const cleaned = spaHtml
    .replace(/<title>[\s\S]*?<\/title>/gi, '')
    .replace(/<meta\s+[^>]*name=["'](?:description|robots|author|twitter:[^"']+)["'][^>]*\/?>/gi, '')
    .replace(/<meta\s+[^>]*property=["'](?:og:[^"']+|article:[^"']+)["'][^>]*\/?>/gi, '')
    .replace(/<link\s+[^>]*rel=["']canonical["'][^>]*\/?>/gi, '')
    .replace(
      /<script\s+[^>]*id=["']mukitu-person-jsonld["'][^>]*>[\s\S]*?<\/script>/gi,
      ''
    );

  if (cleaned.includes('</head>')) {
    return cleaned.replace('</head>', `    ${dynamicHeadTags}\n  </head>`);
  }
  return cleaned;
}

function buildStandaloneFallbackHtml(
  post: PostMetaRow | null,
  slug: string | null,
  dynamicHeadTags: string
): string {
  const safeSlug = post?.slug ?? slug ?? '';
  const encodedSlug = encodeURIComponent(safeSlug);
  const title = post ? post.title.trim() : DEFAULT_TITLE;
  const summary =
    post?.excerpt?.trim() || post?.subtitle?.trim() || DEFAULT_DESCRIPTION;
  const spaFallbackHref = safeSlug ? `/#/post/${encodedSlug}` : '/';

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg?v=2" />
    <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=2" />
    <meta name="theme-color" content="#FAF9F6" />
    ${dynamicHeadTags}
    <script>
      (function () {
        var ua = (navigator.userAgent || '').toLowerCase();
        var isBot = /bot|crawl|spider|facebookexternalhit|facebot|whatsapp|twitterbot|linkedinbot|discordbot|slackbot|telegrambot|embedly|preview/i.test(ua);
        if (!isBot) {
          window.location.replace(${JSON.stringify(spaFallbackHref)});
        }
      })();
    </script>
  </head>
  <body style="font-family: Georgia, serif; max-width: 720px; margin: 48px auto; padding: 0 20px; background: #FAF9F6; color: #111827;">
    <main>
      <p style="font-family: system-ui, sans-serif; font-size: 13px; color: #0D9488; letter-spacing: 0.04em; text-transform: uppercase;">${escapeHtml(
        SITE_NAME
      )}</p>
      <h1 style="font-size: 32px; line-height: 1.2; margin: 12px 0;">${escapeHtml(
        title
      )}</h1>
      <p style="font-family: system-ui, sans-serif; font-size: 16px; line-height: 1.6; color: #4B5563;">${escapeHtml(
        summary
      )}</p>
      <p style="margin-top: 24px; font-family: system-ui, sans-serif; font-size: 14px;">
        <a href="${escapeHtml(
          spaFallbackHref
        )}" style="color: #0D9488; text-decoration: underline;">Continue to article on ${escapeHtml(
    SITE_NAME
  )}</a>
      </p>
    </main>
  </body>
</html>`;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method && req.method !== 'GET' && req.method !== 'HEAD') {
    res.status(405).setHeader('Allow', 'GET, HEAD').end();
    return;
  }

  const slug = extractSlug(req);

  const [post, spaHtml] = await Promise.all([
    slug ? fetchPublishedPostBySlug(slug) : Promise.resolve(null),
    loadSpaIndexHtml(),
  ]);

  const dynamicHeadTags = buildDynamicHeadTags(post, slug);
  const html = spaHtml
    ? injectMetaIntoSpaHtml(spaHtml, dynamicHeadTags)
    : buildStandaloneFallbackHtml(post, slug, dynamicHeadTags);

  res
    .status(200)
    .setHeader('Content-Type', 'text/html; charset=utf-8')
    .setHeader(
      'Cache-Control',
      'public, max-age=60, s-maxage=300, stale-while-revalidate=86400'
    )
    .setHeader('X-Content-Type-Options', 'nosniff')
    .send(html);
}
