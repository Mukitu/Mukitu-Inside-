import { getSupabaseConfigStatus, isSupabaseConfigured, supabase } from '../lib/supabase';

export type MediaFolder = 'covers' | 'articles' | 'avatars' | 'documents';

export interface MediaUploadResult {
  publicUrl: string | null;
  path: string | null;
  error: string | null;
}

const IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
]);

const DOCUMENT_MIME_TYPES = new Set(['application/pdf']);

const MAX_IMAGE_BYTES = 8 * 1024 * 1024; // 8 MB
const MAX_PDF_BYTES = 15 * 1024 * 1024; // 15 MB

function sanitizeFilename(name: string): string {
  const parts = name.split('.');
  const ext = parts.length > 1 ? parts.pop()!.toLowerCase().replace(/[^a-z0-9]/g, '') : '';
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

export const storageService = {
  async uploadFile(
    file: File,
    folder: MediaFolder,
    kind: 'image' | 'pdf' = 'image'
  ): Promise<MediaUploadResult> {
    if (!supabase || !isSupabaseConfigured) {
      const status = getSupabaseConfigStatus();
      return {
        publicUrl: null,
        path: null,
        error: `Supabase is not configured (${status.missingVars.join(', ')} missing).`,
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
          error: 'Image exceeds the 8 MB upload limit. Please compress it and try again.',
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

    const safeName = sanitizeFilename(file.name);
    const uniquePrefix = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const storagePath = `${folder}/${uniquePrefix}-${safeName}`;

    try {
      const { error: uploadError } = await supabase.storage
        .from('media')
        .upload(storagePath, file, {
          cacheControl: '3600',
          upsert: false,
          contentType: file.type,
        });

      if (uploadError) {
        return {
          publicUrl: null,
          path: null,
          error:
            uploadError.message ||
            'Upload failed. Ensure the public "media" storage bucket and policies are created in Supabase.',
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
