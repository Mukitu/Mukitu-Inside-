import { useEffect } from 'react';
import { X } from 'lucide-react';
import type { GlobalSettings, LegalModalType } from '../types/content';

interface LegalModalProps {
  type: LegalModalType;
  globalSettings: GlobalSettings;
  onClose: () => void;
}

export function LegalModal({ type, globalSettings, onClose }: LegalModalProps) {
  useEffect(() => {
    if (!type) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [type, onClose]);

  if (!type) return null;

  const titleMap: Record<Exclude<LegalModalType, null>, string> = {
    privacy: 'Privacy Policy',
    terms: 'Terms of Use & Attribution',
    disclaimer: 'Academic & Financial Research Disclaimer',
  };

  const bodyMap: Record<Exclude<LegalModalType, null>, string> = {
    privacy: globalSettings.privacyPolicy,
    terms: globalSettings.termsOfUse,
    disclaimer: globalSettings.disclaimer,
  };

  const paragraphs = bodyMap[type]
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
    >
      <div
        onClick={onClose}
        className="fixed inset-0 bg-[#111827]/55 backdrop-blur-sm"
      />
      <div className="animate-modal-in relative z-10 flex max-h-[88dvh] w-full sm:max-w-xl flex-col overflow-hidden rounded-t-xl sm:rounded-lg border-t sm:border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] shadow-2xl">
        <div className="flex justify-center pt-2.5 pb-0.5 sm:hidden">
          <span
            aria-hidden="true"
            className="h-1 w-10 rounded-full bg-[#D1D5DB] dark:bg-[#374151]"
          />
        </div>

        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-[#E5E7EB] dark:border-[#262D38] px-6 py-4 sm:px-8 sm:pt-6">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#0D9488] dark:text-[#2DD4BF] break-words">
              {globalSettings.siteTitle} · {globalSettings.domain}
            </p>
            <h2
              id="legal-modal-title"
              className="mt-1 font-serif text-xl sm:text-2xl font-semibold text-[#111827] dark:text-[#F9FAFB]"
            >
              {titleMap[type]}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close legal notice"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-[#6B7280] hover:bg-[#FAF9F6] dark:hover:bg-white/10 hover:text-[#111827] dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 sm:px-8 space-y-4">
          {paragraphs.map((text, idx) => (
            <p
              key={idx}
              className="text-sm leading-relaxed text-[#4B5563] dark:text-[#9CA3AF] whitespace-pre-line break-words"
            >
              {text}
            </p>
          ))}
        </div>

        <div className="flex shrink-0 justify-end border-t border-[#E5E7EB] dark:border-[#262D38] px-6 pt-3.5 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:px-8">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center rounded-md bg-[#111827] dark:bg-[#0D9488] px-5 py-2 text-xs font-medium text-white hover:bg-[#0D9488] dark:hover:bg-[#14B8A6] transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
