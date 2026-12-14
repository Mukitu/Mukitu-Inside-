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
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
    >
      <div
        onClick={onClose}
        className="fixed inset-0 bg-[#111827]/55 backdrop-blur-xs"
      />
      <div className="relative z-10 w-full max-w-xl max-h-[85vh] overflow-y-auto rounded-lg border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] p-6 sm:p-8 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-[#E5E7EB] dark:border-[#262D38] pb-4">
          <div>
            <p className="text-xs font-medium text-[#0D9488] dark:text-[#2DD4BF]">
              {globalSettings.siteTitle} · {globalSettings.domain}
            </p>
            <h2
              id="legal-modal-title"
              className="mt-1 font-serif text-2xl font-semibold text-[#111827] dark:text-[#F9FAFB]"
            >
              {titleMap[type]}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close legal notice"
            className="inline-flex h-9 w-9 items-center justify-center rounded-md text-[#6B7280] hover:bg-[#FAF9F6] dark:hover:bg-white/10 hover:text-[#111827] dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          {paragraphs.map((text, idx) => (
            <p
              key={idx}
              className="text-sm leading-relaxed text-[#4B5563] dark:text-[#9CA3AF] whitespace-pre-line"
            >
              {text}
            </p>
          ))}
        </div>

        <div className="mt-7 flex justify-end border-t border-[#E5E7EB] dark:border-[#262D38] pt-4">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[38px] items-center rounded-md bg-[#111827] dark:bg-[#0D9488] px-4 py-2 text-xs font-medium text-white hover:bg-[#0D9488] dark:hover:bg-[#14B8A6] transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
