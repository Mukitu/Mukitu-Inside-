import { isSupabaseConfigured, supabase } from '../lib/supabase';

export type MediaFolder = 'covers' | 'articles' | 'avatars' | 'documents';

export interface MediaUploadResult {
  publicUrl: string | null;
  path: string | null;
  error: string | null;
  uploadedBytes?: number;
}

const IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
]);

const DOCUMENT_MIME_TYPES = new Set(['application/pdf']);

const MAX_IMAGE_BYTES = 12 * 1024 * 1024; // 12 MB pre-compression input cap
const MAX_PDF_BYTES = 15 * 1024 * 1024; // 15 MB

function sanitizeFilename(name: string, forcedExt?: string): string {
  const parts = name.split('.');
  const rawExt =
    parts.length > 1 ? parts.pop()!.toLowerCase().replace(/[^a-z0-9]/g, '') : '';
  const ext = forcedExt || rawExt;
  const base = parts
    .join('-')
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);

  const safeBase = base || 'file';
  return ext ? `${safeBase}.${ext}` : safeBase;
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Unable to decode image'));
    };
    img.src = objectUrl;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

/**
 * Automatically resizes and compresses uploaded images on the client before
 * sending to storage so cover images stay fast, crisp, and social-preview ready.
 */
async function compressImageForUpload(
  file: File,
  folder: MediaFolder
): Promise<{ blob: Blob; contentType: string; forcedExt?: string }> {
  // Preserve GIFs untouched so animations are not flattened
  if (file.type === 'image/gif' || typeof document === 'undefined') {
    return { blob: file, contentType: file.type };
  }

  const profile =
    folder === 'covers'
      ? { maxWidth: 1400, maxHeight: 900, targetBytes: 235 * 1024, qualities: [0.84, 0.74, 0.64] }
      : folder === 'avatars'
      ? { maxWidth: 960, maxHeight: 960, targetBytes: 250 * 1024, qualities: [0.86, 0.76, 0.66] }
      : { maxWidth: 1600, maxHeight: 1200, targetBytes: 420 * 1024, qualities: [0.85, 0.75, 0.65] };

  try {
    const img = await loadImageElement(file);
    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;
    if (!srcW || !srcH) {
      return { blob: file, contentType: file.type };
    }

    const scale = Math.min(1, profile.maxWidth / srcW, profile.maxHeight / srcH);
    const targetW = Math.max(1, Math.round(srcW * scale));
    const targetH = Math.max(1, Math.round(srcH * scale));

    // If image is already compact JPEG within target bounds, keep original directly
    if (
      scale === 1 &&
      file.type === 'image/jpeg' &&
      file.size <= profile.targetBytes
    ) {
      return { blob: file, contentType: file.type };
    }

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return { blob: file, contentType: file.type };
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    // Fill dark-neutral editorial backing before drawing in case source PNG has transparency
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(img, 0, 0, targetW, targetH);

    let bestBlob: Blob | null = null;
    for (const q of profile.qualities) {
      const candidate = await canvasToBlob(canvas, 'image/jpeg', q);
      if (!candidate) continue;
      bestBlob = candidate;
      if (candidate.size <= profile.targetBytes) {
        break;
      }
    }

    if (bestBlob && (bestBlob.size < file.size || scale < 1 || file.type !== 'image/jpeg')) {
      return {
        blob: bestBlob,
        contentType: 'image/jpeg',
        forcedExt: 'jpg',
      };
    }

    return { blob: file, contentType: file.type };
  } catch {
    return { blob: file, contentType: file.type };
  }
}

export const storageService = {
  async uploadFile(
    file: File,
    folder: MediaFolder,
    kind: 'image' | 'pdf' = 'image'
  ): Promise<MediaUploadResult> {
    if (!supabase || !isSupabaseConfigured) {
      return {
        publicUrl: null,
        path: null,
        error: 'Media upload service is currently unavailable.',
      };
    }

    if (kind === 'image') {
      if (!IMAGE_MIME_TYPES.has(file.type)) {
        return {
          publicUrl: null,
          path: null,
          error: 'Unsupported image format. Please upload JPG, PNG, WebP, GIF, or AVIF.',
        };
      }
      if (file.size > MAX_IMAGE_BYTES) {
        return {
          publicUrl: null,
          path: null,
          error: 'Image exceeds the 12 MB upload limit. Please select a smaller file.',
        };
      }
    } else {
      if (!DOCUMENT_MIME_TYPES.has(file.type)) {
        return {
          publicUrl: null,
          path: null,
          error: 'Please select a valid PDF file (.pdf).',
        };
      }
      if (file.size > MAX_PDF_BYTES) {
        return {
          publicUrl: null,
          path: null,
          error: 'PDF exceeds the 15 MB upload limit.',
        };
      }
    }

    let uploadBody: Blob = file;
    let contentType = file.type;
    let forcedExt: string | undefined;

    if (kind === 'image') {
      const optimized = await compressImageForUpload(file, folder);
      uploadBody = optimized.blob;
      contentType = optimized.contentType;
      forcedExt = optimized.forcedExt;
    }

    const safeName = sanitizeFilename(file.name, forcedExt);
    const uniquePrefix = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const storagePath = `${folder}/${uniquePrefix}-${safeName}`;

    try {
      const { error: uploadError } = await supabase.storage
        .from('media')
        .upload(storagePath, uploadBody, {
          cacheControl: '86400',
          upsert: false,
          contentType,
        });

      if (uploadError) {
        return {
          publicUrl: null,
          path: null,
          error:
            uploadError.message ||
            'Upload failed. Please verify media storage permissions and try again.',
        };
      }

      const { data } = supabase.storage.from('media').getPublicUrl(storagePath);
      if (!data?.publicUrl) {
        return {
          publicUrl: null,
          path: storagePath,
          error: 'File uploaded, but public URL could not be resolved.',
        };
      }

      return {
        publicUrl: data.publicUrl,
        path: storagePath,
        error: null,
        uploadedBytes: uploadBody.size,
      };
    } catch (err) {
      return {
        publicUrl: null,
        path: null,
        error: err instanceof Error ? err.message : 'Unexpected storage upload error.',
      };
    }
  },
};
