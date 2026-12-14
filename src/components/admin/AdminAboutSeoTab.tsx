import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Check,
  Code2,
  Copy,
  Globe,
  ImageOff,
  Loader2,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { settingsService } from '../../services/settingsService';
import type {
  AboutHighlightBlock,
  AboutNarrativeSection,
  AboutPlatformItem,
  AboutProfileLink,
  AboutSettings,
  GlobalSettings,
  SameAsLink,
  SeoPersonSettings,
} from '../../types/content';
import { buildPersonJsonLd } from '../PersonSchemaInjector';
import { MediaUploadField } from './MediaUploadField';

interface AdminAboutSeoTabProps {
  initialAbout: AboutSettings;
  initialSeo: SeoPersonSettings;
  globalSettings: GlobalSettings;
  onSaved: (about: AboutSettings, seo: SeoPersonSettings) => void;
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

function moveItem<T>(list: T[], index: number, direction: -1 | 1): T[] {
  const target = index + direction;
  if (target < 0 || target >= list.length) return list;
  const copy = [...list];
  const [removed] = copy.splice(index, 1);
  copy.splice(target, 0, removed);
  return copy;
}

export function AdminAboutSeoTab({
  initialAbout,
  initialSeo,
  globalSettings,
  onSaved,
}: AdminAboutSeoTabProps) {
  const [about, setAbout] = useState<AboutSettings>(initialAbout);
  const [seo, setSeo] = useState<SeoPersonSettings>(initialSeo);
  const [isSaving, setIsSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [copiedSchema, setCopiedSchema] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setAbout(initialAbout);
  }, [initialAbout]);

  useEffect(() => {
    setSeo(initialSeo);
  }, [initialSeo]);

  const jsonLdPreview = useMemo(
    () => JSON.stringify(buildPersonJsonLd(seo, globalSettings), null, 2),
    [seo, globalSettings]
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setError(null);

    const trimmedBengali = about.bengaliName.trim();
    const computedSubtitle = [trimmedBengali, about.siteTag.trim()]
      .filter(Boolean)
      .join(' · ');

    const normalizedAbout: AboutSettings = {
      ...about,
      bengaliName: trimmedBengali,
      subtitle: computedSubtitle,
      // Sync legacy team* fields with the first highlight block if present
      teamEyebrow: about.highlights[0]?.eyebrow ?? '',
      teamHeading: about.highlights[0]?.heading ?? '',
      teamDescription: about.highlights[0]?.description ?? '',
      teamMembers: about.highlights[0]?.items ?? [],
    };

    const normalizedSeo: SeoPersonSettings = {
      ...seo,
      alternateName: seo.alternateName.trim(),
    };

    const [aboutRes, seoRes] = await Promise.all([
      settingsService.saveSettingSection('about', normalizedAbout),
      settingsService.saveSettingSection('seo_person', normalizedSeo),
    ]);

    setIsSaving(false);

    if (!aboutRes.ok || !seoRes.ok) {
      setError(
        aboutRes.error || seoRes.error || 'Failed to save About & SEO settings.'
      );
      return;
    }

    setAbout(normalizedAbout);
    setSeo(normalizedSeo);
    onSaved(normalizedAbout, normalizedSeo);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2600);
  };

  const handleCopyJsonLd = async () => {
    try {
      await navigator.clipboard.writeText(jsonLdPreview);
      setCopiedSchema(true);
      setTimeout(() => setCopiedSchema(false), 2000);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  const updateProfileLink = (idx: number, patch: Partial<AboutProfileLink>) => {
    setAbout((p) => ({
      ...p,
      profileLinks: p.profileLinks.map((item, i) =>
        i === idx ? { ...item, ...patch } : item
      ),
    }));
  };

  const updateCustomSection = (
    idx: number,
    patch: Partial<AboutNarrativeSection>
  ) => {
    setAbout((p) => ({
      ...p,
      customSections: p.customSections.map((item, i) =>
        i === idx ? { ...item, ...patch } : item
      ),
    }));
  };

  const updateHighlight = (idx: number, patch: Partial<AboutHighlightBlock>) => {
    setAbout((p) => ({
      ...p,
      highlights: p.highlights.map((item, i) =>
        i === idx ? { ...item, ...patch } : item
      ),
    }));
  };

  const updatePlatform = (idx: number, patch: Partial<AboutPlatformItem>) => {
    setAbout((p) => ({
      ...p,
      platforms: p.platforms.map((item, i) =>
        i === idx ? { ...item, ...patch } : item
      ),
    }));
  };

  const updateSameAs = (idx: number, patch: Partial<SameAsLink>) => {
    setSeo((p) => ({
      ...p,
      sameAs: p.sameAs.map((item, i) => (i === idx ? { ...item, ...patch } : item)),
    }));
  };

  const saveButton = (
    <button
      type="submit"
      disabled={isSaving}
      className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#111827] dark:bg-[#0D9488] px-5 py-2 text-xs font-medium text-white hover:bg-[#0D9488] dark:hover:bg-[#14B8A6] transition-colors disabled:opacity-60"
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
          <span>Save About &amp; SEO</span>
        </>
      )}
    </button>
  );

  return (
    <form onSubmit={handleSave} className="space-y-9">
      {/* Header Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E7EB] dark:border-[#262D38] pb-4">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-[#111827] dark:text-[#F9FAFB]">
            About Page &amp; Knowledge Panel SEO
          </h2>
          <p className="mt-0.5 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
            Manage your About profile photo, header, sidebar card, links, essay sections,
            highlights, platforms, and Schema.org Person JSON-LD live.
          </p>
        </div>

        {saveButton}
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

      {/* SECTION 1: Profile Photo & Monograph Header */}
      <section className="space-y-5">
        <div>
          <h3 className="font-serif text-lg font-semibold text-[#111827] dark:text-[#F9FAFB]">
            1. Profile Photo &amp; Monograph Header
          </h3>
          <p className="mt-0.5 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
            Upload a portrait or paste an image URL for the left profile card. Clear or
            remove the photo to display the serif monogram fallback.
          </p>
        </div>

        <div className="rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6]/60 dark:bg-[#0D1014]/60 p-4 sm:p-5 space-y-3">
          <MediaUploadField
            label="Profile Photo (Upload from Device or Image URL)"
            value={about.avatarUrl}
            onChange={(url) => {
              setAbout((p) => ({ ...p, avatarUrl: url }));
              if (url && !seo.imageUrl) {
                setSeo((prev) => ({ ...prev, imageUrl: url }));
              }
            }}
            folder="avatars"
            kind="image"
            previewShape="avatar"
            placeholder="https://... (leave empty for MN monogram)"
            helperText="Displayed cleanly in the About page profile card with portrait framing."
          />

          <div className="flex flex-wrap items-center gap-3 pt-1">
            {about.avatarUrl && (
              <button
                type="button"
                onClick={() => setAbout((p) => ({ ...p, avatarUrl: '' }))}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-red-300 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 px-3 py-1.5 text-xs font-medium text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-950/60 transition-colors"
              >
                <ImageOff className="h-3.5 w-3.5" />
                <span>Remove Photo (Use Monogram)</span>
              </button>
            )}
            {about.avatarUrl && about.avatarUrl !== seo.imageUrl && (
              <button
                type="button"
                onClick={() =>
                  setSeo((prev) => ({ ...prev, imageUrl: about.avatarUrl }))
                }
                className="text-xs font-medium text-[#0D9488] dark:text-[#2DD4BF] hover:underline"
              >
                Also sync to Google Knowledge Panel portrait
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
              Eyebrow Label
            </label>
            <input
              type="text"
              value={about.eyebrow}
              onChange={(e) => setAbout((p) => ({ ...p, eyebrow: e.target.value }))}
              placeholder="Author Monograph & Research Statement"
              className="mt-1 h-10 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
              Page Heading (H1)
            </label>
            <input
              type="text"
              value={about.heading}
              onChange={(e) => setAbout((p) => ({ ...p, heading: e.target.value }))}
              placeholder="About Mukitu Islam Nishat"
              className="mt-1 h-10 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
              Bengali Name (Optional)
            </label>
            <input
              type="text"
              value={about.bengaliName}
              onChange={(e) => {
                const nextVal = e.target.value;
                setAbout((p) => ({ ...p, bengaliName: nextVal }));
                setSeo((prev) => ({ ...prev, alternateName: nextVal }));
              }}
              placeholder="Leave blank to omit from About & Schema"
              className="mt-1 h-10 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-xs"
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
                Site Tag
              </label>
              <input
                type="text"
                value={about.siteTag}
                onChange={(e) => setAbout((p) => ({ ...p, siteTag: e.target.value }))}
                placeholder="mukituinside.dev"
                className="mt-1 h-10 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 font-mono text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
                Monogram
              </label>
              <input
                type="text"
                maxLength={4}
                value={about.monogram}
                onChange={(e) =>
                  setAbout((p) => ({ ...p, monogram: e.target.value }))
                }
                placeholder="MN"
                className="mt-1 h-10 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 font-serif text-xs"
              />
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: Left Profile Card Fields & Profile Links */}
      <section className="space-y-5 border-t border-[#E5E7EB] dark:border-[#262D38] pt-6">
        <div>
          <h3 className="font-serif text-lg font-semibold text-[#111827] dark:text-[#F9FAFB]">
            2. Left Profile Card &amp; Links
          </h3>
          <p className="mt-0.5 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
            Control every credential row and external profile link rendered on the left
            sidebar card.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
              Short Affiliation Badge
            </label>
            <input
              type="text"
              value={about.affiliationShort}
              onChange={(e) =>
                setAbout((p) => ({ ...p, affiliationShort: e.target.value }))
              }
              placeholder="NBIU CSE '27"
              className="mt-1 h-10 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
              Academic Status / Graduation Line
            </label>
            <input
              type="text"
              value={about.affiliationDetail}
              onChange={(e) =>
                setAbout((p) => ({ ...p, affiliationDetail: e.target.value }))
              }
              placeholder="North Bengal International University · 27th Batch (Expected Dec 31, 2027)"
              className="mt-1 h-10 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
              Organization Name
            </label>
            <input
              type="text"
              value={about.organizationName}
              onChange={(e) =>
                setAbout((p) => ({ ...p, organizationName: e.target.value }))
              }
              placeholder="MukiSoft Technology"
              className="mt-1 h-10 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
              Organization Role / Detail
            </label>
            <input
              type="text"
              value={about.organizationDetail}
              onChange={(e) =>
                setAbout((p) => ({ ...p, organizationDetail: e.target.value }))
              }
              placeholder="Founder & Software Developer (mukisoft.tech)"
              className="mt-1 h-10 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
              Graduate Research Target Badge
            </label>
            <input
              type="text"
              value={about.phdTargetTitle}
              onChange={(e) =>
                setAbout((p) => ({ ...p, phdTargetTitle: e.target.value }))
              }
              placeholder="Fall 2028 U.S. Ph.D. Applicant"
              className="mt-1 h-10 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
              Graduate Research Target Note
            </label>
            <input
              type="text"
              value={about.phdTargetDetail}
              onChange={(e) =>
                setAbout((p) => ({ ...p, phdTargetDetail: e.target.value }))
              }
              placeholder="Computer Science, AI & Data-Driven Systems"
              className="mt-1 h-10 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-xs"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
              Location
            </label>
            <input
              type="text"
              value={about.location}
              onChange={(e) => setAbout((p) => ({ ...p, location: e.target.value }))}
              placeholder="Bangladesh"
              className="mt-1 h-10 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-xs"
            />
          </div>
        </div>

        {/* Dynamic Profile Links */}
        <div className="space-y-3 pt-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
              Profile Card Links (SSRN, Google Scholar, GitHub, LinkedIn, ORCID, etc.)
            </label>
            <button
              type="button"
              onClick={() =>
                setAbout((p) => ({
                  ...p,
                  profileLinks: [
                    ...p.profileLinks,
                    { id: makeId('lnk'), label: '', url: 'https://' },
                  ],
                }))
              }
              className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-[#0D9488]/40 bg-[#0D9488]/10 px-3 text-xs font-medium text-[#0D9488] dark:text-[#2DD4BF] hover:bg-[#0D9488]/15"
            >
              <Plus className="h-3.5 w-3.5" /> Add Profile Link
            </button>
          </div>

          {about.profileLinks.length === 0 ? (
            <p className="rounded border border-dashed border-[#E5E7EB] dark:border-[#262D38] p-4 text-center text-xs text-[#6B7280] dark:text-[#9CA3AF]">
              No profile links added yet. Click &ldquo;Add Profile Link&rdquo; above.
            </p>
          ) : (
            <div className="space-y-2">
              {about.profileLinks.map((link, idx) => (
                <div
                  key={link.id || idx}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
                >
                  <input
                    type="text"
                    value={link.label}
                    onChange={(e) => updateProfileLink(idx, { label: e.target.value })}
                    placeholder="Label (e.g., Google Scholar)"
                    className="sm:col-span-3 h-9 rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-2.5 text-xs font-medium"
                  />
                  <input
                    type="url"
                    value={link.url}
                    onChange={(e) => updateProfileLink(idx, { url: e.target.value })}
                    placeholder="https://..."
                    className="sm:col-span-6 h-9 rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-2.5 font-mono text-xs"
                  />
                  <div className="sm:col-span-3 flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() =>
                        setAbout((p) => ({
                          ...p,
                          profileLinks: moveItem(p.profileLinks, idx, -1),
                        }))
                      }
                      aria-label="Move link up"
                      className="inline-flex h-9 w-9 items-center justify-center rounded border border-[#E5E7EB] dark:border-[#262D38] text-[#6B7280] hover:text-[#0D9488] disabled:opacity-35"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === about.profileLinks.length - 1}
                      onClick={() =>
                        setAbout((p) => ({
                          ...p,
                          profileLinks: moveItem(p.profileLinks, idx, 1),
                        }))
                      }
                      aria-label="Move link down"
                      className="inline-flex h-9 w-9 items-center justify-center rounded border border-[#E5E7EB] dark:border-[#262D38] text-[#6B7280] hover:text-[#0D9488] disabled:opacity-35"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setAbout((p) => ({
                          ...p,
                          profileLinks: p.profileLinks.filter((_, i) => i !== idx),
                        }))
                      }
                      aria-label="Remove profile link"
                      className="inline-flex h-9 w-9 items-center justify-center rounded border border-[#E5E7EB] dark:border-[#262D38] text-[#6B7280] hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* SECTION 3: Main Narrative & Custom Essay Sections */}
      <section className="space-y-5 border-t border-[#E5E7EB] dark:border-[#262D38] pt-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-serif text-lg font-semibold text-[#111827] dark:text-[#F9FAFB]">
              3. Opening Narrative &amp; Custom Essay Sections
            </h3>
            <p className="mt-0.5 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
              Edit your primary narrative statement paragraphs and add unlimited custom
              Markdown essay sections.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              setAbout((p) => ({
                ...p,
                narrativeParagraphs: [...p.narrativeParagraphs, ''],
              }))
            }
            className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-[#0D9488]/40 bg-[#0D9488]/10 px-3 text-xs font-medium text-[#0D9488] dark:text-[#2DD4BF] hover:bg-[#0D9488]/15"
          >
            <Plus className="h-3.5 w-3.5" /> Add Paragraph
          </button>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
            Opening Narrative Heading
          </label>
          <input
            type="text"
            value={about.narrativeHeading}
            onChange={(e) =>
              setAbout((p) => ({ ...p, narrativeHeading: e.target.value }))
            }
            placeholder="Research statement heading (leave blank to hide opening narrative)"
            className="mt-1 h-10 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-xs"
          />
        </div>

        <div className="space-y-3">
          {about.narrativeParagraphs.map((para, idx) => (
            <div key={idx} className="flex gap-2 items-start">
              <textarea
                rows={3}
                value={para}
                onChange={(e) =>
                  setAbout((p) => ({
                    ...p,
                    narrativeParagraphs: p.narrativeParagraphs.map((item, i) =>
                      i === idx ? e.target.value : item
                    ),
                  }))
                }
                placeholder={`Paragraph ${idx + 1}...`}
                className="flex-1 rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] p-2.5 text-xs leading-relaxed"
              />
              <div className="flex flex-col gap-1 shrink-0">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() =>
                    setAbout((p) => ({
                      ...p,
                      narrativeParagraphs: moveItem(p.narrativeParagraphs, idx, -1),
                    }))
                  }
                  aria-label="Move paragraph up"
                  className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#E5E7EB] dark:border-[#262D38] text-[#6B7280] hover:text-[#0D9488] disabled:opacity-35"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === about.narrativeParagraphs.length - 1}
                  onClick={() =>
                    setAbout((p) => ({
                      ...p,
                      narrativeParagraphs: moveItem(p.narrativeParagraphs, idx, 1),
                    }))
                  }
                  aria-label="Move paragraph down"
                  className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#E5E7EB] dark:border-[#262D38] text-[#6B7280] hover:text-[#0D9488] disabled:opacity-35"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setAbout((p) => ({
                      ...p,
                      narrativeParagraphs: p.narrativeParagraphs.filter(
                        (_, i) => i !== idx
                      ),
                    }))
                  }
                  aria-label="Delete paragraph"
                  className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#E5E7EB] dark:border-[#262D38] text-[#6B7280] hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Custom Rich Markdown Narrative / Essay Sections */}
        <div className="pt-3 border-t border-dashed border-[#E5E7EB] dark:border-[#262D38] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-[#111827] dark:text-[#F9FAFB]">
                Custom Narrative / Essay Sections (Markdown Supported)
              </p>
              <p className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
                Add sections like Research Philosophy, Teaching &amp; Mentorship, or
                Current Focus. Supports Markdown lists, links, quotes, and bold/italic.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setAbout((p) => ({
                  ...p,
                  customSections: [
                    ...p.customSections,
                    { id: makeId('sec'), heading: '', content: '' },
                  ],
                }))
              }
              className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-[#0D9488]/40 bg-[#0D9488]/10 px-3 text-xs font-medium text-[#0D9488] dark:text-[#2DD4BF] hover:bg-[#0D9488]/15"
            >
              <Plus className="h-3.5 w-3.5" /> Add Custom Section
            </button>
          </div>

          {about.customSections.length === 0 ? (
            <p className="rounded border border-dashed border-[#E5E7EB] dark:border-[#262D38] p-4 text-center text-xs text-[#6B7280] dark:text-[#9CA3AF]">
              No custom essay sections yet. Click &ldquo;Add Custom Section&rdquo; to
              create one.
            </p>
          ) : (
            <div className="space-y-4">
              {about.customSections.map((sec, idx) => (
                <div
                  key={sec.id}
                  className="rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6]/60 dark:bg-[#0D1014]/60 p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={sec.heading}
                      onChange={(e) =>
                        updateCustomSection(idx, { heading: e.target.value })
                      }
                      placeholder="Section Heading (e.g., Research Philosophy)"
                      className="flex-1 min-w-[200px] h-9 rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] px-3 text-xs font-medium"
                    />
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() =>
                          setAbout((p) => ({
                            ...p,
                            customSections: moveItem(p.customSections, idx, -1),
                          }))
                        }
                        aria-label="Move section up"
                        className="inline-flex h-9 w-9 items-center justify-center rounded border border-[#E5E7EB] dark:border-[#262D38] text-[#6B7280] hover:text-[#0D9488] disabled:opacity-35"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === about.customSections.length - 1}
                        onClick={() =>
                          setAbout((p) => ({
                            ...p,
                            customSections: moveItem(p.customSections, idx, 1),
                          }))
                        }
                        aria-label="Move section down"
                        className="inline-flex h-9 w-9 items-center justify-center rounded border border-[#E5E7EB] dark:border-[#262D38] text-[#6B7280] hover:text-[#0D9488] disabled:opacity-35"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setAbout((p) => ({
                            ...p,
                            customSections: p.customSections.filter(
                              (_, i) => i !== idx
                            ),
                          }))
                        }
                        aria-label="Delete custom section"
                        className="inline-flex h-9 w-9 items-center justify-center rounded border border-[#E5E7EB] dark:border-[#262D38] text-[#6B7280] hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <textarea
                    rows={5}
                    value={sec.content}
                    onChange={(e) =>
                      updateCustomSection(idx, { content: e.target.value })
                    }
                    placeholder="Write Markdown paragraphs, bullet lists, or quotes..."
                    className="w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] p-3 font-mono text-xs leading-relaxed"
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* SECTION 4: Additional Highlights / Research & Team Blocks */}
      <section className="space-y-4 border-t border-[#E5E7EB] dark:border-[#262D38] pt-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-serif text-lg font-semibold text-[#111827] dark:text-[#F9FAFB]">
              4. Highlights, Research &amp; Team Blocks
            </h3>
            <p className="mt-0.5 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
              Add, edit, reorder, or remove spotlight cards (such as NASA Space Apps
              2026 Team ASTEROID AVENGERS, awards, or research milestones).
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              setAbout((p) => ({
                ...p,
                highlights: [
                  ...p.highlights,
                  {
                    id: makeId('hl'),
                    eyebrow: 'Milestone',
                    heading: '',
                    description: '',
                    imageUrl: '',
                    items: [],
                    ctaLabel: '',
                    ctaUrl: '',
                  },
                ],
              }))
            }
            className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-[#0D9488]/40 bg-[#0D9488]/10 px-3 text-xs font-medium text-[#0D9488] dark:text-[#2DD4BF] hover:bg-[#0D9488]/15"
          >
            <Plus className="h-3.5 w-3.5" /> Add Highlight Block
          </button>
        </div>

        {about.highlights.length === 0 ? (
          <p className="rounded border border-dashed border-[#E5E7EB] dark:border-[#262D38] p-4 text-center text-xs text-[#6B7280] dark:text-[#9CA3AF]">
            No highlight blocks configured. Click &ldquo;Add Highlight Block&rdquo; to
            add a research or team card.
          </p>
        ) : (
          <div className="space-y-4">
            {about.highlights.map((hl, idx) => (
              <div
                key={hl.id}
                className="rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6]/60 dark:bg-[#0D1014]/60 p-4 sm:p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E7EB] dark:border-[#262D38] pb-3">
                  <span className="text-xs font-semibold text-[#111827] dark:text-[#F9FAFB]">
                    Highlight Block #{idx + 1}
                    {hl.heading ? ` — ${hl.heading}` : ''}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() =>
                        setAbout((p) => ({
                          ...p,
                          highlights: moveItem(p.highlights, idx, -1),
                        }))
                      }
                      aria-label="Move highlight up"
                      className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#E5E7EB] dark:border-[#262D38] text-[#6B7280] hover:text-[#0D9488] disabled:opacity-35"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === about.highlights.length - 1}
                      onClick={() =>
                        setAbout((p) => ({
                          ...p,
                          highlights: moveItem(p.highlights, idx, 1),
                        }))
                      }
                      aria-label="Move highlight down"
                      className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#E5E7EB] dark:border-[#262D38] text-[#6B7280] hover:text-[#0D9488] disabled:opacity-35"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setAbout((p) => ({
                          ...p,
                          highlights: p.highlights.filter((_, i) => i !== idx),
                        }))
                      }
                      aria-label="Delete highlight block"
                      className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#E5E7EB] dark:border-[#262D38] text-[#6B7280] hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
                      Eyebrow Label
                    </label>
                    <input
                      type="text"
                      value={hl.eyebrow}
                      onChange={(e) =>
                        updateHighlight(idx, { eyebrow: e.target.value })
                      }
                      placeholder="Global Milestone · NASA Space Apps Challenge 2026"
                      className="mt-1 h-9 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] px-3 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
                      Heading
                    </label>
                    <input
                      type="text"
                      value={hl.heading}
                      onChange={(e) =>
                        updateHighlight(idx, { heading: e.target.value })
                      }
                      placeholder="Team ASTEROID AVENGERS — Global Nominee"
                      className="mt-1 h-9 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] px-3 text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    value={hl.description}
                    onChange={(e) =>
                      updateHighlight(idx, { description: e.target.value })
                    }
                    className="mt-1 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] p-2.5 text-xs leading-relaxed"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
                    Bullet Items / Team Members (one per line, optional)
                  </label>
                  <textarea
                    rows={4}
                    value={hl.items.join('\n')}
                    onChange={(e) =>
                      updateHighlight(idx, {
                        items: e.target.value.split('\n'),
                      })
                    }
                    placeholder="One item or member per line..."
                    className="mt-1 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] p-2.5 text-xs leading-relaxed"
                  />
                </div>

                <MediaUploadField
                  label="Optional Spotlight Image (Upload or Image URL)"
                  value={hl.imageUrl ?? ''}
                  onChange={(url) => updateHighlight(idx, { imageUrl: url })}
                  folder="covers"
                  kind="image"
                  placeholder="https://... (leave empty for clean full-width text card)"
                />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
                      Optional Link Label
                    </label>
                    <input
                      type="text"
                      value={hl.ctaLabel ?? ''}
                      onChange={(e) =>
                        updateHighlight(idx, { ctaLabel: e.target.value })
                      }
                      placeholder="Explore Projects Archive"
                      className="mt-1 h-9 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] px-3 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
                      Optional Link URL (e.g. /projects or https://...)
                    </label>
                    <input
                      type="text"
                      value={hl.ctaUrl ?? ''}
                      onChange={(e) =>
                        updateHighlight(idx, { ctaUrl: e.target.value })
                      }
                      placeholder="/projects"
                      className="mt-1 h-9 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] px-3 font-mono text-xs"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* SECTION 5: MukiSoft Technology Platforms Grid */}
      <section className="space-y-4 border-t border-[#E5E7EB] dark:border-[#262D38] pt-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-serif text-lg font-semibold text-[#111827] dark:text-[#F9FAFB]">
              5. Platforms Grid
            </h3>
            <p className="mt-0.5 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
              Add, edit, reorder, or remove platform cards displayed at the bottom of
              the About page.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              setAbout((p) => ({
                ...p,
                platforms: [
                  ...p.platforms,
                  {
                    id: makeId('plat'),
                    name: '',
                    domain: '',
                    summary: '',
                    url: 'https://',
                  },
                ],
              }))
            }
            className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-[#0D9488]/40 bg-[#0D9488]/10 px-3 text-xs font-medium text-[#0D9488] dark:text-[#2DD4BF] hover:bg-[#0D9488]/15"
          >
            <Plus className="h-3.5 w-3.5" /> Add Platform
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
              Platforms Section Heading
            </label>
            <input
              type="text"
              value={about.platformsHeading}
              onChange={(e) =>
                setAbout((p) => ({ ...p, platformsHeading: e.target.value }))
              }
              placeholder="MukiSoft Technology Platforms"
              className="mt-1 h-9 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
              Platforms Section Subtitle
            </label>
            <input
              type="text"
              value={about.platformsSubtitle}
              onChange={(e) =>
                setAbout((p) => ({ ...p, platformsSubtitle: e.target.value }))
              }
              placeholder="Production systems translating research insights into practical tools."
              className="mt-1 h-9 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-xs"
            />
          </div>
        </div>

        {about.platforms.length === 0 ? (
          <p className="rounded border border-dashed border-[#E5E7EB] dark:border-[#262D38] p-4 text-center text-xs text-[#6B7280] dark:text-[#9CA3AF]">
            No platforms listed. Click &ldquo;Add Platform&rdquo; above.
          </p>
        ) : (
          <div className="space-y-3">
            {about.platforms.map((plat, idx) => (
              <div
                key={plat.id || idx}
                className="rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6]/60 dark:bg-[#0D1014]/60 p-3.5 space-y-2.5"
              >
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                  <input
                    type="text"
                    value={plat.name}
                    onChange={(e) => updatePlatform(idx, { name: e.target.value })}
                    placeholder="Title (e.g., MukiSoft Stock AI)"
                    className="sm:col-span-3 h-9 rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] px-2.5 text-xs font-medium"
                  />
                  <input
                    type="text"
                    value={plat.domain}
                    onChange={(e) => updatePlatform(idx, { domain: e.target.value })}
                    placeholder="Domain (optional)"
                    className="sm:col-span-3 h-9 rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] px-2.5 font-mono text-xs"
                  />
                  <input
                    type="url"
                    value={plat.url}
                    onChange={(e) => updatePlatform(idx, { url: e.target.value })}
                    placeholder="https://..."
                    className="sm:col-span-4 h-9 rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] px-2.5 font-mono text-xs"
                  />
                  <div className="sm:col-span-2 flex items-center justify-end gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() =>
                        setAbout((p) => ({
                          ...p,
                          platforms: moveItem(p.platforms, idx, -1),
                        }))
                      }
                      aria-label="Move platform up"
                      className="inline-flex h-9 w-8 items-center justify-center rounded border border-[#E5E7EB] dark:border-[#262D38] text-[#6B7280] hover:text-[#0D9488] disabled:opacity-35"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === about.platforms.length - 1}
                      onClick={() =>
                        setAbout((p) => ({
                          ...p,
                          platforms: moveItem(p.platforms, idx, 1),
                        }))
                      }
                      aria-label="Move platform down"
                      className="inline-flex h-9 w-8 items-center justify-center rounded border border-[#E5E7EB] dark:border-[#262D38] text-[#6B7280] hover:text-[#0D9488] disabled:opacity-35"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setAbout((p) => ({
                          ...p,
                          platforms: p.platforms.filter((_, i) => i !== idx),
                        }))
                      }
                      aria-label="Delete platform"
                      className="inline-flex h-9 w-8 items-center justify-center rounded border border-[#E5E7EB] dark:border-[#262D38] text-[#6B7280] hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <input
                  type="text"
                  value={plat.summary}
                  onChange={(e) => updatePlatform(idx, { summary: e.target.value })}
                  placeholder="One-line engineering description"
                  className="h-9 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] px-2.5 text-xs"
                />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* SECTION 6: Google Knowledge Panel / Schema.org Person Entity */}
      <section className="rounded-md border border-[#0D9488]/30 bg-[#0D9488]/[0.03] dark:bg-[#0D9488]/[0.06] p-5 sm:p-6 space-y-5">
        <div className="flex items-center gap-2.5">
          <Globe className="h-4 w-4 text-[#0D9488] dark:text-[#2DD4BF]" />
          <div>
            <h3 className="font-serif text-lg font-semibold text-[#111827] dark:text-[#F9FAFB]">
              6. Google Knowledge Panel / Schema.org Person Entity
            </h3>
            <p className="text-xs text-[#4B5563] dark:text-[#9CA3AF]">
              Automatically injected as valid{' '}
              <code className="font-mono text-[11px]">application/ld+json</code> (
              <code>Person</code> + <code>WebSite</code> + <code>ProfilePage</code>)
              into <code>&lt;head&gt;</code>.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
              Full Name
            </label>
            <input
              type="text"
              value={seo.fullName}
              onChange={(e) => setSeo((p) => ({ ...p, fullName: e.target.value }))}
              className="mt-1 h-9 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#0D1014] px-3 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
              Alternate Name (Optional — omitted from JSON-LD when blank)
            </label>
            <input
              type="text"
              value={seo.alternateName}
              onChange={(e) => {
                const nextVal = e.target.value;
                setSeo((p) => ({ ...p, alternateName: nextVal }));
                setAbout((prev) => ({ ...prev, bengaliName: nextVal }));
              }}
              placeholder="Leave blank to omit"
              className="mt-1 h-9 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#0D1014] px-3 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
              Job Title / Scholarly Role
            </label>
            <input
              type="text"
              value={seo.jobTitle}
              onChange={(e) => setSeo((p) => ({ ...p, jobTitle: e.target.value }))}
              className="mt-1 h-9 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#0D1014] px-3 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
              Official Canonical URL
            </label>
            <input
              type="url"
              value={seo.officialUrl}
              onChange={(e) => setSeo((p) => ({ ...p, officialUrl: e.target.value }))}
              placeholder="https://www.mukituinside.dev"
              className="mt-1 h-9 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#0D1014] px-3 font-mono text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
              University Affiliation
            </label>
            <input
              type="text"
              value={seo.universityAffiliation}
              onChange={(e) =>
                setSeo((p) => ({ ...p, universityAffiliation: e.target.value }))
              }
              className="mt-1 h-9 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#0D1014] px-3 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
              Organization Affiliation
            </label>
            <input
              type="text"
              value={seo.organizationAffiliation}
              onChange={(e) =>
                setSeo((p) => ({ ...p, organizationAffiliation: e.target.value }))
              }
              className="mt-1 h-9 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#0D1014] px-3 text-xs"
            />
          </div>
          <div className="md:col-span-2">
            <MediaUploadField
              label="Author Portrait Image (Google Knowledge Panel & Person Schema)"
              value={seo.imageUrl}
              onChange={(url) => setSeo((p) => ({ ...p, imageUrl: url }))}
              folder="avatars"
              kind="image"
              previewShape="avatar"
              placeholder="https://www.mukituinside.dev/portrait.jpg"
              helperText="Upload an image from your device or paste an HTTPS portrait URL."
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
              Entity Description (Meta &amp; Knowledge Panel Summary)
            </label>
            <textarea
              rows={3}
              value={seo.description}
              onChange={(e) => setSeo((p) => ({ ...p, description: e.target.value }))}
              className="mt-1 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#0D1014] p-2.5 text-xs"
            />
          </div>
        </div>

        {/* sameAs Links */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-medium text-[#374151] dark:text-[#D1D5DB]">
              Verified Identity Links (<code>sameAs</code>: Google Scholar, SSRN, ORCID,
              GitHub, LinkedIn, X/Twitter, MukiSoft)
            </label>
            <button
              type="button"
              onClick={() =>
                setSeo((p) => ({
                  ...p,
                  sameAs: [...p.sameAs, { label: 'Profile', url: '' }],
                }))
              }
              className="inline-flex items-center gap-1 text-xs font-medium text-[#0D9488] dark:text-[#2DD4BF] hover:underline"
            >
              <Plus className="h-3.5 w-3.5" /> Add Link
            </button>
          </div>
          <div className="space-y-2">
            {seo.sameAs.map((link, idx) => (
              <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <input
                  type="text"
                  value={link.label}
                  onChange={(e) => updateSameAs(idx, { label: e.target.value })}
                  placeholder="Platform (e.g., ORCID)"
                  className="sm:col-span-3 h-9 rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#0D1014] px-2.5 text-xs font-medium"
                />
                <input
                  type="url"
                  value={link.url}
                  onChange={(e) => updateSameAs(idx, { url: e.target.value })}
                  placeholder="https://..."
                  className="sm:col-span-8 h-9 rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#0D1014] px-2.5 font-mono text-xs"
                />
                <button
                  type="button"
                  onClick={() =>
                    setSeo((p) => ({
                      ...p,
                      sameAs: p.sameAs.filter((_, i) => i !== idx),
                    }))
                  }
                  aria-label="Remove sameAs link"
                  className="sm:col-span-1 inline-flex h-9 items-center justify-center rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#0D1014] text-[#6B7280] hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Live JSON-LD Preview */}
        <div className="rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#0D1014] p-4">
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#E5E7EB] dark:border-[#262D38]">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#111827] dark:text-[#F9FAFB]">
              <Code2 className="h-3.5 w-3.5 text-[#0D9488] dark:text-[#2DD4BF]" />
              <span>Live JSON-LD Preview (Injected in &lt;head&gt;)</span>
            </div>
            <button
              type="button"
              onClick={handleCopyJsonLd}
              className="inline-flex items-center gap-1 rounded border border-[#E5E7EB] dark:border-[#262D38] px-2.5 py-1 text-[11px] font-medium text-[#374151] dark:text-[#D1D5DB] hover:border-[#0D9488]"
            >
              {copiedSchema ? (
                <>
                  <Check className="h-3 w-3 text-[#0D9488]" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  <span>Copy JSON-LD</span>
                </>
              )}
            </button>
          </div>
          <pre className="mt-3 max-h-56 overflow-auto font-mono text-[11px] leading-relaxed text-[#374151] dark:text-[#D1D5DB]">
            {jsonLdPreview}
          </pre>
        </div>
      </section>

      {/* Bottom Save Action */}
      <div className="flex justify-end border-t border-[#E5E7EB] dark:border-[#262D38] pt-5">
        {saveButton}
      </div>
    </form>
  );
}
