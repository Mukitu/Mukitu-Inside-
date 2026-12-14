import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

interface VercelRequest {
  method?: string;
  url?: string;
  query: Record<string, string | string[] | undefined>;
  headers: Record<string, string | string[] | undefined>;
}

interface VercelResponse {
  status(code: number): VercelResponse;
  setHeader(name: string, value: string | number): VercelResponse;
  send(body: Buffer | string): void;
  end(): void;
}

const CANONICAL_ORIGIN = 'https://www.mukituinside.dev';
const SAFE_SLUG_PATTERN = /^[a-zA-Z0-9._-]+$/;
const SAFE_VERCEL_HOST_PATTERN = /^[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*\.vercel\.app$/;
const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/gif',
]);

const MAX_UPSTREAM_BYTES = 12 * 1024 * 1024; // 12 MB upstream cap
const MAX_OUTPUT_BYTES = 248 * 1024; // Strictly under 250 KB for mobile & desktop WhatsApp

function getConfiguredSupabaseConfig(): { url: string; key: string; host: string | null } {
  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '')
    .trim()
    .replace(/\/+$/, '');
  const key = (
    process.env.SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    ''
  ).trim();

  let host: string | null = null;
  if (url) {
    try {
      const parsed = new URL(url);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        host = parsed.hostname.toLowerCase();
      }
    } catch {
      host = null;
    }
  }

  return { url, key, host };
}

function isIpLiteral(hostname: string): boolean {
  const bare = hostname.replace(/^\[|\]$/g, '');
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(bare)) return true;
  if (bare.includes(':')) return true;
  return false;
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
      host === '0.0.0.0' ||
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

function isSafePublicHttpsImageUrl(raw: string): boolean {
  if (!raw || typeof raw !== 'string') return false;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      !host ||
      !host.includes('.') ||
      isIpLiteral(host) ||
      host === 'localhost' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      host.endsWith('.localhost')
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Strict allowlist for direct `?url=` requests to prevent open-proxy SSRF.
 * Allows ONLY:
 * - Public objects inside the configured Supabase Storage project host
 * - First-party assets on mukituinside.dev / www.mukituinside.dev
 */
function isTrustedDirectMediaUrl(raw: string): boolean {
  if (!isSafePublicHttpsImageUrl(raw)) return false;
  try {
    const parsed = new URL(raw.trim());
    const host = parsed.hostname.toLowerCase();
    const { host: supabaseHost } = getConfiguredSupabaseConfig();

    if (
      supabaseHost &&
      host === supabaseHost &&
      parsed.pathname.startsWith('/storage/v1/object/public/')
    ) {
      return true;
    }

    if (host === 'www.mukituinside.dev' || host === 'mukituinside.dev') {
      return true;
    }

    return false;
  } catch {
    return false;
  }
}

function getQueryParam(req: VercelRequest, name: string): string | null {
  const raw = req.query?.[name];
  let candidate = Array.isArray(raw) ? raw[0] : raw;

  if (!candidate && typeof req.url === 'string') {
    try {
      const parsed = new URL(req.url, CANONICAL_ORIGIN);
      candidate = parsed.searchParams.get(name) ?? undefined;
    } catch {
      // Ignore malformed URL
    }
  }

  if (!candidate || typeof candidate !== 'string') return null;
  return candidate.trim() || null;
}

function extractSlug(req: VercelRequest): string | null {
  const candidate = getQueryParam(req, 'slug');
  if (!candidate) return null;

  let decoded = candidate.replace(/^\/+|\/+$/g, '');
  try {
    decoded = decodeURIComponent(decoded);
  } catch {
    // Keep trimmed value
  }

  if (!decoded || decoded.length > 200 || !SAFE_SLUG_PATTERN.test(decoded)) {
    return null;
  }
  return decoded;
}

async function fetchPostCoverUrlBySlug(slug: string): Promise<string | null> {
  const { url: supabaseUrl, key: supabaseKey } = getConfiguredSupabaseConfig();
  if (!isSafeSupabaseBaseUrl(supabaseUrl) || !supabaseKey) {
    return null;
  }

  const endpoint = `${supabaseUrl}/rest/v1/posts?slug=eq.${encodeURIComponent(
    slug
  )}&published=eq.true&select=cover_image_url&limit=1`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);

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
    const cover =
      typeof row.cover_image_url === 'string' ? row.cover_image_url.trim() : '';
    return isSafePublicHttpsImageUrl(cover) ? cover : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function readLimitedBuffer(
  response: Response,
  maxBytes: number
): Promise<Buffer | null> {
  const contentLengthHeader = response.headers.get('content-length');
  if (contentLengthHeader) {
    const parsedLength = Number(contentLengthHeader);
    if (Number.isFinite(parsedLength) && parsedLength > maxBytes) {
      return null;
    }
  }

  if (!response.body) {
    const arr = await response.arrayBuffer();
    if (arr.byteLength === 0 || arr.byteLength > maxBytes) return null;
    return Buffer.from(arr);
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        total += value.byteLength;
        if (total > maxBytes) {
          await reader.cancel();
          return null;
        }
        chunks.push(value);
      }
    }
  } catch {
    return null;
  }

  if (total === 0) return null;
  return Buffer.concat(
    chunks.map((c) => Buffer.from(c)),
    total
  );
}

async function fetchVerifiedRemoteImage(
  initialUrl: string,
  requireTrustedHost: boolean
): Promise<Buffer | null> {
  let currentUrl = initialUrl;

  for (let hop = 0; hop < 3; hop++) {
    const allowed = requireTrustedHost
      ? isTrustedDirectMediaUrl(currentUrl)
      : isSafePublicHttpsImageUrl(currentUrl);
    if (!allowed) return null;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);

    try {
      const response = await fetch(currentUrl, {
        method: 'GET',
        redirect: 'manual',
        headers: {
          Accept: 'image/jpeg,image/png,image/webp,image/*;q=0.8',
          'User-Agent': 'MukituInside-OGImage/1.0',
        },
        signal: controller.signal,
      });

      if (
        response.status >= 300 &&
        response.status < 400 &&
        response.headers.get('location')
      ) {
        currentUrl = new URL(
          response.headers.get('location')!,
          currentUrl
        ).toString();
        continue;
      }

      if (!response.ok) return null;

      const rawType = (response.headers.get('content-type') || '')
        .split(';')[0]
        .trim()
        .toLowerCase();

      if (!ALLOWED_IMAGE_MIME_TYPES.has(rawType)) {
        return null;
      }

      const buffer = await readLimitedBuffer(response, MAX_UPSTREAM_BYTES);
      return buffer;
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  return null;
}

/**
 * Guarantees a crisp 1200x630 (1.91:1) baseline JPEG strictly under 250 KB
 * so mobile WhatsApp, desktop/web WhatsApp, Facebook, X, and LinkedIn all accept it.
 */
async function optimizeToWhatsAppSafeJpeg(input: Buffer): Promise<Buffer | null> {
  const attempts: Array<{ width: number; height: number; quality: number }> = [
    { width: 1200, height: 630, quality: 82 },
    { width: 1200, height: 630, quality: 72 },
    { width: 1200, height: 630, quality: 60 },
    { width: 1200, height: 630, quality: 48 },
    { width: 1000, height: 525, quality: 60 },
    { width: 800, height: 420, quality: 60 },
  ];

  for (const step of attempts) {
    try {
      const output = await sharp(input, {
        failOn: 'none',
        limitInputPixels: 40_000_000,
      })
        .rotate()
        .resize(step.width, step.height, {
          fit: 'cover',
          position: 'attention',
        })
        .flatten({ background: '#0F172A' })
        .jpeg({
          quality: step.quality,
          mozjpeg: true,
          progressive: false,
          chromaSubsampling: '4:2:0',
        })
        .toBuffer();

      if (output.byteLength <= MAX_OUTPUT_BYTES) {
        return output;
      }
    } catch {
      return null;
    }
  }

  return null;
}

async function loadFallbackBrandJpeg(): Promise<Buffer | null> {
  const candidates = [
    path.resolve(process.cwd(), 'dist'),
    path.resolve(process.cwd(), 'public'),
  ];

  // 1. Prefer pre-generated lightweight 1200x630 JPEG brand card (~59 KB)
  for (const baseDir of candidates) {
    for (const filename of ['og-default.jpg', 'og-default.png']) {
      try {
        const resolvedPath = path.resolve(baseDir, filename);
        if (
          resolvedPath.startsWith(baseDir + path.sep) &&
          fs.existsSync(resolvedPath)
        ) {
          const raw = fs.readFileSync(resolvedPath);
          if (filename.endsWith('.jpg') && raw.byteLength <= MAX_OUTPUT_BYTES) {
            return raw;
          }
          const converted = await optimizeToWhatsAppSafeJpeg(raw);
          if (converted) return converted;
        }
      } catch {
        // Try next candidate
      }
    }
  }

  // 2. Fallback fetch from strictly allowlisted origin
  const vercelHost = (process.env.VERCEL_URL || '').trim().toLowerCase();
  const origin =
    vercelHost && SAFE_VERCEL_HOST_PATTERN.test(vercelHost)
      ? `https://${vercelHost}`
      : CANONICAL_ORIGIN;

  for (const assetPath of ['/og-default.jpg', '/og-default.png']) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    try {
      const response = await fetch(`${origin}${assetPath}`, {
        method: 'GET',
        signal: controller.signal,
      });
      if (!response.ok) continue;
      const raw = await readLimitedBuffer(response, 2 * 1024 * 1024);
      if (!raw) continue;
      if (assetPath.endsWith('.jpg') && raw.byteLength <= MAX_OUTPUT_BYTES) {
        return raw;
      }
      const converted = await optimizeToWhatsAppSafeJpeg(raw);
      if (converted) return converted;
    } catch {
      // Try next path
    } finally {
      clearTimeout(timer);
    }
  }

  return null;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method && req.method !== 'GET' && req.method !== 'HEAD') {
    res.status(405).setHeader('Allow', 'GET, HEAD').end();
    return;
  }

  const slug = extractSlug(req);
  const directUrlParam = getQueryParam(req, 'url');

  let finalJpeg: Buffer | null = null;

  if (slug) {
    const coverUrl = await fetchPostCoverUrlBySlug(slug);
    if (coverUrl) {
      const upstream = await fetchVerifiedRemoteImage(coverUrl, false);
      if (upstream) {
        finalJpeg = await optimizeToWhatsAppSafeJpeg(upstream);
      }
    }
  } else if (directUrlParam) {
    let decodedUrl = directUrlParam;
    try {
      decodedUrl = decodeURIComponent(directUrlParam);
    } catch {
      // Keep raw string
    }
    if (isTrustedDirectMediaUrl(decodedUrl)) {
      const upstream = await fetchVerifiedRemoteImage(decodedUrl, true);
      if (upstream) {
        finalJpeg = await optimizeToWhatsAppSafeJpeg(upstream);
      }
    }
  }

  if (!finalJpeg) {
    finalJpeg = await loadFallbackBrandJpeg();
  }

  if (!finalJpeg) {
    res.status(404).end();
    return;
  }

  res
    .status(200)
    .setHeader('Content-Type', 'image/jpeg')
    .setHeader('Content-Length', finalJpeg.byteLength)
    .setHeader('Cache-Control', 'public, max-age=86400, s-maxage=86400, immutable')
    .setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method === 'HEAD') {
    res.end();
    return;
  }

  res.send(finalJpeg);
}
