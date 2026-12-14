import { useEffect, useState } from 'react';
import { AlertCircle, Check, Loader2, Save } from 'lucide-react';
import { settingsService } from '../../services/settingsService';
import type { GlobalSettings } from '../../types/content';

interface AdminGlobalTabProps {
  initialSettings: GlobalSettings;
  onSaved: (next: GlobalSettings) => void;
}

export function AdminGlobalTab({ initialSettings, onSaved }: AdminGlobalTabProps) {
  const [form, setForm] = useState<GlobalSettings>(initialSettings);
  const [isSaving, setIsSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setForm(initialSettings);
  }, [initialSettings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setError(null);
    const res = await settingsService.saveSettingSection('global', form);
    setIsSaving(false);
    if (!res.ok) {
      setError(res.error ?? 'Failed to save Global site settings.');
      return;
    }
    onSaved(form);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2600);
  };

  return (
    <form onSubmit={handleSave} className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E7EB] dark:border-[#262D38] pb-4">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-[#111827] dark:text-[#F9FAFB]">
            Global Site, Header &amp; Footer Settings
          </h2>
          <p className="mt-0.5 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
            Customize masthead branding, Header CTA button, Footer bio, copyright, and
            legal notices.
          </p>
        </div>

        <button
          type="submit"
          disabled={isSaving}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-[#111827] dark:bg-[#0D9488] px-5 py-2 text-xs font-medium text-white hover:bg-[#0D9488] dark:hover:bg-[#14B8A6] transition-colors disabled:opacity-60"
        >
          {isSaving ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>Saving…</span>
            </>
          ) : savedNotice ? (
            <>
              <Check className="h-3.5 w-3.5" />
              <span>Saved Live!</span>
            </>
          ) : (
            <>
              <Save className="h-3.5 w-3.5" />
              <span>Save Global Settings</span>
            </>
          )}
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-md border border-red-300 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-3.5 text-xs text-red-800 dark:text-red-200"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Masthead & Header CTA */}
      <section className="space-y-4">
        <h3 className="font-serif text-lg font-semibold text-[#111827] dark:text-[#F9FAFB]">
          Brand Masthead &amp; Header CTA
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium">Site Title</label>
            <input
              type="text"
              value={form.siteTitle}
              onChange={(e) => setForm((p) => ({ ...p, siteTitle: e.target.value }))}
              className="mt-1 h-9 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium">Domain Label</label>
            <input
              type="text"
              value={form.domain}
              onChange={(e) => setForm((p) => ({ ...p, domain: e.target.value }))}
              className="mt-1 h-9 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 font-mono text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium">Tagline</label>
            <input
              type="text"
              value={form.tagline}
              onChange={(e) => setForm((p) => ({ ...p, tagline: e.target.value }))}
              className="mt-1 h-9 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium">Header CTA Label</label>
            <input
              type="text"
              value={form.headerCtaLabel}
              onChange={(e) =>
                setForm((p) => ({ ...p, headerCtaLabel: e.target.value }))
              }
              className="mt-1 h-9 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium">Header CTA Sub-Label</label>
            <input
              type="text"
              value={form.headerCtaSubLabel}
              onChange={(e) =>
                setForm((p) => ({ ...p, headerCtaSubLabel: e.target.value }))
              }
              className="mt-1 h-9 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 font-mono text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium">Header CTA URL</label>
            <input
              type="url"
              value={form.headerCtaUrl}
              onChange={(e) => setForm((p) => ({ ...p, headerCtaUrl: e.target.value }))}
              placeholder="https://mukisoft.tech"
              className="mt-1 h-9 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 font-mono text-xs"
            />
          </div>
        </div>
      </section>

      {/* Footer Bio & Copyright */}
      <section className="space-y-4 border-t border-[#E5E7EB] dark:border-[#262D38] pt-6">
        <h3 className="font-serif text-lg font-semibold text-[#111827] dark:text-[#F9FAFB]">
          Footer Biography &amp; Copyright
        </h3>
        <div>
          <label className="block text-xs font-medium">Footer Bio</label>
          <textarea
            rows={3}
            value={form.footerBio}
            onChange={(e) => setForm((p) => ({ ...p, footerBio: e.target.value }))}
            className="mt-1 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] p-2.5 text-xs"
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium">Footer Subline</label>
            <input
              type="text"
              value={form.footerSubline}
              onChange={(e) => setForm((p) => ({ ...p, footerSubline: e.target.value }))}
              className="mt-1 h-9 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium">Copyright Text</label>
            <input
              type="text"
              value={form.copyrightText}
              onChange={(e) => setForm((p) => ({ ...p, copyrightText: e.target.value }))}
              className="mt-1 h-9 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-xs"
            />
          </div>
        </div>
      </section>

      {/* Legal Modals Content */}
      <section className="space-y-4 border-t border-[#E5E7EB] dark:border-[#262D38] pt-6">
        <h3 className="font-serif text-lg font-semibold text-[#111827] dark:text-[#F9FAFB]">
          Legal Modal Notices
        </h3>
        <div>
          <label className="block text-xs font-medium">Privacy Policy</label>
          <textarea
            rows={3}
            value={form.privacyPolicy}
            onChange={(e) => setForm((p) => ({ ...p, privacyPolicy: e.target.value }))}
            className="mt-1 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] p-2.5 text-xs leading-relaxed"
          />
        </div>
        <div>
          <label className="block text-xs font-medium">Terms &amp; Conditions</label>
          <textarea
            rows={3}
            value={form.termsOfUse}
            onChange={(e) => setForm((p) => ({ ...p, termsOfUse: e.target.value }))}
            className="mt-1 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] p-2.5 text-xs leading-relaxed"
          />
        </div>
        <div>
          <label className="block text-xs font-medium">Academic &amp; Financial Disclaimer</label>
          <textarea
            rows={3}
            value={form.disclaimer}
            onChange={(e) => setForm((p) => ({ ...p, disclaimer: e.target.value }))}
            className="mt-1 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] p-2.5 text-xs leading-relaxed"
          />
        </div>
      </section>
    </form>
  );
}
