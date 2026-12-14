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

const MAX_UPSTREAM_BYTES = 10 * 1024 * 1024; // 10 MB upstream cap
const WHATSAPP_TARGET_MAX_BYTES = 260 * 1024; // Keep comfortably under WhatsApp's ~300 KB limit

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

function isIpLiteral(hostname: string): boolean {
  const bare = hostname.replace(/^\[|\]$/g, '');
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(bare)) return true;
  if (bare.includes(':')) return true; // IPv6 literal
  return false;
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

function extractSlug(req: VercelRequest): string | null {
  const rawQuerySlug = req.query?.slug;
  let candidate = Array.isArray(rawQuerySlug) ? rawQuerySlug[0] : rawQuerySlug;

  if (!candidate && typeof req.url === 'string') {
    try {
      const parsed = new URL(req.url, CANONICAL_ORIGIN);
      candidate = parsed.searchParams.get('slug') ?? undefined;
    } catch {
      // Ignore malformed URL
    }
  }

  if (!candidate || typeof candidate !== 'string') return null;
  let decoded = candidate.trim().replace(/^\/+|\/+$/g, '');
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
  return Buffer.concat(chunks.map((c) => Buffer.from(c)), total);
}

async function fetchVerifiedRemoteImage(
  initialUrl: string
): Promise<{ buffer: Buffer; mimeType: string } | null> {
  let currentUrl = initialUrl;

  for (let hop = 0; hop < 3; hop++) {
    if (!isSafePublicHttpsImageUrl(currentUrl)) return null;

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
        const nextUrl = new URL(
          response.headers.get('location')!,
          currentUrl
        ).toString();
        currentUrl = nextUrl;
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
      if (!buffer) return null;

      return { buffer, mimeType: rawType === 'image/jpg' ? 'image/jpeg' : rawType };
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  return null;
}

async function optimizeToSocialJpeg(input: Buffer): Promise<Buffer | null> {
  try {
    let output = await sharp(input, {
      failOn: 'none',
      limitInputPixels: 40_000_000,
    })
      .rotate()
      .resize(1200, 630, {
        fit: 'cover',
        position: 'attention',
      })
      .flatten({ background: '#0F172A' })
      .jpeg({
        quality: 80,
        mozjpeg: true,
        progressive: false,
      })
      .toBuffer();

    if (output.byteLength > WHATSAPP_TARGET_MAX_BYTES) {
      output = await sharp(input, {
        failOn: 'none',
        limitInputPixels: 40_000_000,
      })
        .rotate()
        .resize(1200, 630, {
          fit: 'cover',
          position: 'attention',
        })
        .flatten({ background: '#0F172A' })
        .jpeg({
          quality: 66,
          mozjpeg: true,
          progressive: false,
        })
        .toBuffer();
    }

    return output;
  } catch {
    return null;
  }
}

async function loadFallbackBrandCard(): Promise<{
  buffer: Buffer;
  mimeType: string;
} | null> {
  const candidates = [
    path.resolve(process.cwd(), 'dist'),
    path.resolve(process.cwd(), 'public'),
  ];

  for (const baseDir of candidates) {
    try {
      const resolvedPath = path.resolve(baseDir, 'og-default.png');
      if (
        resolvedPath.startsWith(baseDir + path.sep) &&
        fs.existsSync(resolvedPath)
      ) {
        const pngBuffer = fs.readFileSync(resolvedPath);
        const jpegBuffer = await optimizeToSocialJpeg(pngBuffer);
        if (jpegBuffer) {
          return { buffer: jpegBuffer, mimeType: 'image/jpeg' };
        }
        return { buffer: pngBuffer, mimeType: 'image/png' };
      }
    } catch {
      // Try next location
    }
  }

  // Fallback fetch from strictly allowlisted origin
  const vercelHost = (process.env.VERCEL_URL || '').trim().toLowerCase();
  const origin =
    vercelHost && SAFE_VERCEL_HOST_PATTERN.test(vercelHost)
      ? `https://${vercelHost}`
      : CANONICAL_ORIGIN;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);
  try {
    const response = await fetch(`${origin}/og-default.png`, {
      method: 'GET',
      signal: controller.signal,
    });
    if (!response.ok) return null;
    const pngBuffer = await readLimitedBuffer(response, 2 * 1024 * 1024);
    if (!pngBuffer) return null;
    const jpegBuffer = await optimizeToSocialJpeg(pngBuffer);
    if (jpegBuffer) {
      return { buffer: jpegBuffer, mimeType: 'image/jpeg' };
    }
    return { buffer: pngBuffer, mimeType: 'image/png' };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method && req.method !== 'GET' && req.method !== 'HEAD') {
    res.status(405).setHeader('Allow', 'GET, HEAD').end();
    return;
  }

  const slug = extractSlug(req);
  let resolved: { buffer: Buffer; mimeType: string } | null = null;

  if (slug) {
    const coverUrl = await fetchPostCoverUrlBySlug(slug);
    if (coverUrl) {
      const fetched = await fetchVerifiedRemoteImage(coverUrl);
      if (fetched) {
        const optimized = await optimizeToSocialJpeg(fetched.buffer);
        if (optimized) {
          resolved = { buffer: optimized, mimeType: 'image/jpeg' };
        } else if (
          (fetched.mimeType === 'image/jpeg' || fetched.mimeType === 'image/png') &&
          fetched.buffer.byteLength <= WHATSAPP_TARGET_MAX_BYTES
        ) {
          resolved = fetched;
        }
      }
    }
  }

  if (!resolved) {
    resolved = await loadFallbackBrandCard();
  }

  if (!resolved) {
    res.status(404).end();
    return;
  }

  res
    .status(200)
    .setHeader('Content-Type', resolved.mimeType)
    .setHeader('Content-Length', resolved.buffer.byteLength)
    .setHeader(
      'Cache-Control',
      'public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800'
    )
    .setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method === 'HEAD') {
    res.end();
    return;
  }

  res.send(resolved.buffer);
}
