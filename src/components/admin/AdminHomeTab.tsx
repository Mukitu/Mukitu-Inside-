import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Check,
  Loader2,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { settingsService } from '../../services/settingsService';
import type { HomeMetricCard, HomeQuickAction, HomeSettings } from '../../types/content';

interface AdminHomeTabProps {
  initialSettings: HomeSettings;
  onSaved: (next: HomeSettings) => void;
}

export function AdminHomeTab({ initialSettings, onSaved }: AdminHomeTabProps) {
  const [form, setForm] = useState<HomeSettings>(initialSettings);
  const [newInterest, setNewInterest] = useState('');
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
    const res = await settingsService.saveSettingSection('home', form);
    setIsSaving(false);
    if (!res.ok) {
      setError(res.error ?? 'Failed to save Home settings.');
      return;
    }
    onSaved(form);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2600);
  };

  const addInterest = () => {
    const trimmed = newInterest.trim();
    if (!trimmed) return;
    setForm((p) => ({
      ...p,
      researchInterests: [...p.researchInterests, trimmed],
    }));
    setNewInterest('');
  };

  const moveInterest = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= form.researchInterests.length) return;
    const copy = [...form.researchInterests];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    setForm((p) => ({ ...p, researchInterests: copy }));
  };

  const removeInterest = (index: number) => {
    setForm((p) => ({
      ...p,
      researchInterests: p.researchInterests.filter((_, i) => i !== index),
    }));
  };

  const updateAction = (index: number, patch: Partial<HomeQuickAction>) => {
    setForm((p) => ({
      ...p,
      quickActions: p.quickActions.map((item, i) =>
        i === index ? { ...item, ...patch } : item
      ),
    }));
  };

  const updateMetric = (index: number, patch: Partial<HomeMetricCard>) => {
    setForm((p) => ({
      ...p,
      metrics: p.metrics.map((item, i) =>
        i === index ? { ...item, ...patch } : item
      ),
    }));
  };

  return (
    <form onSubmit={handleSave} className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E7EB] dark:border-[#262D38] pb-4">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-[#111827] dark:text-[#F9FAFB]">
            Home Page Customizer
          </h2>
          <p className="mt-0.5 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
            Controls the Hero banner, Profile Summary Card, Research Interests, CTAs, and 4
            Highlight Metrics cards live.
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
              <span>Save Home Settings</span>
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

      {/* Hero Copy */}
      <section className="space-y-4">
        <h3 className="font-serif text-lg font-semibold text-[#111827] dark:text-[#F9FAFB]">
          Hero Headline &amp; Academic Bio
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
              Hero Eyebrow
            </label>
            <input
              type="text"
              value={form.heroEyebrow}
              onChange={(e) => setForm((p) => ({ ...p, heroEyebrow: e.target.value }))}
              className="mt-1.5 h-10 w-full rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
              Ph.D. Target Badge
            </label>
            <input
              type="text"
              value={form.phdBadge}
              onChange={(e) => setForm((p) => ({ ...p, phdBadge: e.target.value }))}
              className="mt-1.5 h-10 w-full rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
              Hero Title (Full Name)
            </label>
            <input
              type="text"
              value={form.heroTitle}
              onChange={(e) => setForm((p) => ({ ...p, heroTitle: e.target.value }))}
              className="mt-1.5 h-10 w-full rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
              Alternate Name (Bengali)
            </label>
            <input
              type="text"
              value={form.heroAlternateName}
              onChange={(e) =>
                setForm((p) => ({ ...p, heroAlternateName: e.target.value }))
              }
              className="mt-1.5 h-10 w-full rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
            Academic Subtitle / Bio
          </label>
          <textarea
            rows={3}
            value={form.heroBio}
            onChange={(e) => setForm((p) => ({ ...p, heroBio: e.target.value }))}
            className="mt-1.5 w-full rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] p-3 text-sm"
          />
        </div>
      </section>

      {/* Profile Summary Card Fields */}
      <section className="space-y-4 border-t border-[#E5E7EB] dark:border-[#262D38] pt-6">
        <h3 className="font-serif text-lg font-semibold text-[#111827] dark:text-[#F9FAFB]">
          Profile Summary Card
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
              Short Affiliation
            </label>
            <input
              type="text"
              value={form.profileShortAffiliation}
              onChange={(e) =>
                setForm((p) => ({ ...p, profileShortAffiliation: e.target.value }))
              }
              className="mt-1.5 h-10 w-full rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
              Academic Status
            </label>
            <input
              type="text"
              value={form.academicStatus}
              onChange={(e) =>
                setForm((p) => ({ ...p, academicStatus: e.target.value }))
              }
              className="mt-1.5 h-10 w-full rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
              Milestone Title (e.g., NASA Space Apps)
            </label>
            <input
              type="text"
              value={form.nasaMilestoneTitle}
              onChange={(e) =>
                setForm((p) => ({ ...p, nasaMilestoneTitle: e.target.value }))
              }
              className="mt-1.5 h-10 w-full rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
              Milestone Detail
            </label>
            <input
              type="text"
              value={form.nasaMilestoneDetail}
              onChange={(e) =>
                setForm((p) => ({ ...p, nasaMilestoneDetail: e.target.value }))
              }
              className="mt-1.5 h-10 w-full rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
              Founder Badge Title
            </label>
            <input
              type="text"
              value={form.founderBadgeTitle}
              onChange={(e) =>
                setForm((p) => ({ ...p, founderBadgeTitle: e.target.value }))
              }
              className="mt-1.5 h-10 w-full rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
              Founder Badge Detail
            </label>
            <input
              type="text"
              value={form.founderBadgeDetail}
              onChange={(e) =>
                setForm((p) => ({ ...p, founderBadgeDetail: e.target.value }))
              }
              className="mt-1.5 h-10 w-full rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
              SSRN Highlight URL
            </label>
            <input
              type="url"
              value={form.ssrnUrl}
              onChange={(e) => setForm((p) => ({ ...p, ssrnUrl: e.target.value }))}
              className="mt-1.5 h-10 w-full rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 font-mono text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
              SSRN Display Label
            </label>
            <input
              type="text"
              value={form.ssrnLabel}
              onChange={(e) => setForm((p) => ({ ...p, ssrnLabel: e.target.value }))}
              className="mt-1.5 h-10 w-full rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 font-mono text-xs"
            />
          </div>
        </div>
      </section>

      {/* Research Interests (Add / Remove / Reorder) */}
      <section className="space-y-3 border-t border-[#E5E7EB] dark:border-[#262D38] pt-6">
        <h3 className="font-serif text-lg font-semibold text-[#111827] dark:text-[#F9FAFB]">
          Research Interests (Add / Remove / Reorder)
        </h3>
        <div className="flex gap-2">
          <input
            type="text"
            value={newInterest}
            onChange={(e) => setNewInterest(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addInterest();
              }
            }}
            placeholder="Add a research interest (e.g., Causal Inference)..."
            className="h-9 flex-1 rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-xs"
          />
          <button
            type="button"
            onClick={addInterest}
            className="inline-flex h-9 items-center gap-1 rounded-md bg-[#0D9488] px-3.5 text-xs font-medium text-white hover:bg-[#0F766E]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add</span>
          </button>
        </div>

        <ul className="divide-y divide-[#E5E7EB] dark:divide-[#262D38] rounded-md border border-[#E5E7EB] dark:border-[#262D38]">
          {form.researchInterests.map((interest, idx) => (
            <li
              key={`${interest}-${idx}`}
              className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
            >
              <span className="font-medium text-[#111827] dark:text-[#F3F4F6]">
                {interest}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => moveInterest(idx, -1)}
                  disabled={idx === 0}
                  aria-label="Move up"
                  className="rounded p-1 text-[#6B7280] hover:bg-[#FAF9F6] dark:hover:bg-white/10 disabled:opacity-30"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => moveInterest(idx, 1)}
                  disabled={idx === form.researchInterests.length - 1}
                  aria-label="Move down"
                  className="rounded p-1 text-[#6B7280] hover:bg-[#FAF9F6] dark:hover:bg-white/10 disabled:opacity-30"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => removeInterest(idx)}
                  aria-label="Remove interest"
                  className="rounded p-1 text-[#6B7280] hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Quick Action CTA Buttons */}
      <section className="space-y-3 border-t border-[#E5E7EB] dark:border-[#262D38] pt-6">
        <div className="flex items-center justify-between">
          <h3 className="font-serif text-lg font-semibold text-[#111827] dark:text-[#F9FAFB]">
            Quick Action CTA Buttons
          </h3>
          <button
            type="button"
            onClick={() =>
              setForm((p) => ({
                ...p,
                quickActions: [
                  ...p.quickActions,
                  { label: 'New Action', url: '#/about', variant: 'outline' },
                ],
              }))
            }
            className="inline-flex items-center gap-1 text-xs font-medium text-[#0D9488] dark:text-[#2DD4BF] hover:underline"
          >
            <Plus className="h-3.5 w-3.5" /> Add CTA
          </button>
        </div>

        <div className="space-y-3">
          {form.quickActions.map((cta, idx) => (
            <div
              key={idx}
              className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 rounded-md border border-[#E5E7EB] dark:border-[#262D38] p-3"
            >
              <input
                type="text"
                value={cta.label}
                onChange={(e) => updateAction(idx, { label: e.target.value })}
                placeholder="Label"
                className="sm:col-span-4 h-9 rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-2.5 text-xs"
              />
              <input
                type="text"
                value={cta.url}
                onChange={(e) => updateAction(idx, { url: e.target.value })}
                placeholder="#/cv or https://..."
                className="sm:col-span-5 h-9 rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-2.5 font-mono text-xs"
              />
              <select
                value={cta.variant}
                onChange={(e) =>
                  updateAction(idx, {
                    variant: e.target.value as HomeQuickAction['variant'],
                  })
                }
                className="sm:col-span-2 h-9 rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-2 text-xs"
              >
                <option value="primary">Primary</option>
                <option value="secondary">Secondary</option>
                <option value="outline">Outline</option>
              </select>
              <button
                type="button"
                onClick={() =>
                  setForm((p) => ({
                    ...p,
                    quickActions: p.quickActions.filter((_, i) => i !== idx),
                  }))
                }
                aria-label="Delete CTA"
                className="sm:col-span-1 inline-flex h-9 items-center justify-center rounded border border-[#E5E7EB] dark:border-[#262D38] text-[#6B7280] hover:text-red-600"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* 4 Highlight Metrics Strip */}
      <section className="space-y-3 border-t border-[#E5E7EB] dark:border-[#262D38] pt-6">
        <h3 className="font-serif text-lg font-semibold text-[#111827] dark:text-[#F9FAFB]">
          4 Highlight Metrics Strip
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {form.metrics.map((card, idx) => (
            <div
              key={idx}
              className="rounded-md border border-[#E5E7EB] dark:border-[#262D38] p-4 space-y-2.5"
            >
              <div className="flex items-center justify-between text-[11px] font-mono text-[#6B7280]">
                <span>Card #{idx + 1}</span>
                <select
                  value={card.accent}
                  onChange={(e) =>
                    updateMetric(idx, {
                      accent: e.target.value as HomeMetricCard['accent'],
                    })
                  }
                  className="rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-2 py-0.5 text-[11px]"
                >
                  <option value="teal">Emerald Teal</option>
                  <option value="amber">Amber Gold</option>
                  <option value="ink">Ink Charcoal</option>
                </select>
              </div>
              <input
                type="text"
                value={card.metric}
                onChange={(e) => updateMetric(idx, { metric: e.target.value })}
                placeholder="Metric headline"
                className="h-9 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-2.5 text-xs font-medium"
              />
              <input
                type="text"
                value={card.detail}
                onChange={(e) => updateMetric(idx, { detail: e.target.value })}
                placeholder="Supporting detail"
                className="h-9 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-2.5 text-xs"
              />
              <input
                type="text"
                value={card.url}
                onChange={(e) => updateMetric(idx, { url: e.target.value })}
                placeholder="#/cv or https://..."
                className="h-9 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-2.5 font-mono text-xs"
              />
            </div>
          ))}
        </div>
      </section>
    </form>
  );
}
