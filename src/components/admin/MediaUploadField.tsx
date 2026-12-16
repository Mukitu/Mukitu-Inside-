import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  FileText,
  Link2,
  Loader2,
  Trash2,
  Upload,
} from 'lucide-react';
import { storageService, type MediaFolder } from '../../services/storageService';
import { isSafeHttpUrl, sanitizeImageUrl } from '../../utils/url';

interface MediaUploadFieldProps {
  label: string;
  value: string;
  onChange: (url: string) => void;
  folder: MediaFolder;
  kind?: 'image' | 'pdf';
  placeholder?: string;
  helperText?: string;
  previewShape?: 'landscape' | 'avatar';
}

export function MediaUploadField({
  label,
  value,
  onChange,
  folder,
  kind = 'image',
  placeholder = 'https://...',
  helperText,
  previewShape = 'landscape',
}: MediaUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
  const [previewLoaded, setPreviewLoaded] = useState(false);

  const safePreviewImage = kind === 'image' ? sanitizeImageUrl(value) : undefined;
  const safePdfUrl = kind === 'pdf' && isSafeHttpUrl(value) ? value.trim() : null;

  useEffect(() => {
    setPreviewLoaded(false);
  }, [safePreviewImage]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setIsUploading(true);
    setUploadError(null);
    setUploadSuccess(null);

    const result = await storageService.uploadFile(file, folder, kind);
    setIsUploading(false);

    if (result.error || !result.publicUrl) {
      setUploadError(result.error ?? 'Upload failed.');
      return;
    }

    onChange(result.publicUrl);
    const kb =
      typeof result.uploadedBytes === 'number'
        ? Math.max(1, Math.round(result.uploadedBytes / 1024))
        : null;
    setUploadSuccess(
      kind === 'image'
        ? kb
          ? `Optimized & uploaded (${kb} KB)`
          : 'Image uploaded'
        : 'File uploaded'
    );
    setTimeout(() => setUploadSuccess(null), 3200);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
          {label}
        </label>
        {uploadSuccess && (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0D9488] dark:text-[#2DD4BF]">
            <Check className="h-3 w-3" />
            {uploadSuccess}
          </span>
        )}
      </div>

      {/* Dual Option Controls: Upload from Device + Paste URL */}
      <div className="flex flex-col sm:flex-row gap-2">
        <input
          ref={inputRef}
          type="file"
          accept={
            kind === 'image'
              ? 'image/jpeg,image/png,image/webp,image/gif,image/avif'
              : 'application/pdf'
          }
          onChange={handleFileChange}
          className="hidden"
        />
        <button
          type="button"
          disabled={isUploading}
          onClick={() => inputRef.current?.click()}
          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-md border border-[#0D9488]/50 bg-[#0D9488]/10 px-3.5 text-xs font-medium text-[#0D9488] dark:text-[#2DD4BF] hover:bg-[#0D9488]/15 transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
        >
          {isUploading ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>Uploading…</span>
            </>
          ) : (
            <>
              <Upload className="h-3.5 w-3.5" />
              <span>
                {kind === 'image' ? 'Upload Image from Device' : 'Upload PDF CV'}
              </span>
            </>
          )}
        </button>

        <div className="relative flex-1 min-w-0">
          <Link2 className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9CA3AF]" />
          <input
            type="url"
            value={value}
            onChange={(e) => {
              setUploadError(null);
              onChange(e.target.value);
            }}
            placeholder={placeholder}
            className="h-11 w-full rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] pl-8 pr-10 font-mono text-xs text-[#111827] dark:text-[#F3F4F6] focus:border-[#0D9488] focus:outline-none"
          />
          {value && (
            <button
              type="button"
              onClick={() => onChange('')}
              aria-label={`Clear ${label}`}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded text-[#9CA3AF] hover:text-red-600"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {helperText && (
        <p className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">{helperText}</p>
      )}

      {uploadError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md border border-red-300 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-2.5 text-xs text-red-800 dark:text-red-200"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
          <span>{uploadError}</span>
        </div>
      )}

      {/* Live Preview (Full Uncropped Framing) */}
      {kind === 'image' && safePreviewImage && (
        <div className="rounded-lg border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] p-3 space-y-2.5">
          <div className="flex w-full items-center justify-center overflow-hidden rounded-lg border border-[#E5E7EB] dark:border-[#262D38] bg-slate-50 dark:bg-[#141920] p-2">
            <img
              src={safePreviewImage}
              alt={`${label} preview`}
              referrerPolicy="no-referrer"
              loading="lazy"
              decoding="async"
              onLoad={() => setPreviewLoaded(true)}
              className={`${
                previewShape === 'avatar' ? 'max-h-[220px]' : 'max-h-[300px]'
              } w-auto max-w-full object-contain rounded-lg bg-slate-50 dark:bg-[#141920] transition-opacity duration-300 ${
                previewLoaded ? 'opacity-100' : 'opacity-0'
              }`}
            />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#111827] dark:text-[#F9FAFB]">
              Live Preview Ready
            </p>
            <p className="mt-0.5 truncate font-mono text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
              {safePreviewImage}
            </p>
          </div>
        </div>
      )}

      {kind === 'pdf' && safePdfUrl && (
        <div className="flex items-center justify-between gap-3 rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 py-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <FileText className="h-4 w-4 text-[#0D9488] dark:text-[#2DD4BF] shrink-0" />
            <span className="truncate font-mono text-[11px] text-[#374151] dark:text-[#D1D5DB]">
              {safePdfUrl}
            </span>
          </div>
          <a
            href={safePdfUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[11px] font-medium text-[#0D9488] dark:text-[#2DD4BF] hover:underline whitespace-nowrap shrink-0"
          >
            Open PDF
          </a>
        </div>
      )}
    </div>
  );
}
