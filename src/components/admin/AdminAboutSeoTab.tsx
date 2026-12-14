import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  Code2,
  Copy,
  Globe,
  Loader2,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { settingsService } from '../../services/settingsService';
import type {
  AboutPlatformItem,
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

    const [aboutRes, seoRes] = await Promise.all([
      settingsService.saveSettingSection('about', about),
      settingsService.saveSettingSection('seo_person', seo),
    ]);

    setIsSaving(false);

    if (!aboutRes.ok || !seoRes.ok) {
      setError(
        aboutRes.error || seoRes.error || 'Failed to save About & SEO settings.'
      );
      return;
    }

    onSaved(about, seo);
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

  return (
    <form onSubmit={handleSave} className="space-y-9">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E7EB] dark:border-[#262D38] pb-4">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-[#111827] dark:text-[#F9FAFB]">
            About Page &amp; Google Knowledge Panel SEO
          </h2>
          <p className="mt-0.5 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
            Edit the About monograph, NASA ASTEROID AVENGERS team credits, MukiSoft
            platforms, and live Schema.org Person / ProfilePage JSON-LD.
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
              <span>Save About &amp; SEO</span>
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

      {/* PART 1: Google Knowledge Panel / Schema.org Person Entity */}
      <section className="rounded-md border border-[#0D9488]/30 bg-[#0D9488]/[0.03] dark:bg-[#0D9488]/[0.06] p-5 sm:p-6 space-y-5">
        <div className="flex items-center gap-2.5">
          <Globe className="h-4 w-4 text-[#0D9488] dark:text-[#2DD4BF]" />
          <div>
            <h3 className="font-serif text-lg font-semibold text-[#111827] dark:text-[#F9FAFB]">
              Google Knowledge Panel / Schema.org Person Entity
            </h3>
            <p className="text-xs text-[#4B5563] dark:text-[#9CA3AF]">
              Automatically injected as valid{' '}
              <code className="font-mono text-[11px]">application/ld+json</code> (
              <code>Person</code> + <code>ProfilePage</code>) into <code>&lt;head&gt;</code>.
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
              Alternate Name (Bengali / Native Script)
            </label>
            <input
              type="text"
              value={seo.alternateName}
              onChange={(e) => setSeo((p) => ({ ...p, alternateName: e.target.value }))}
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
              placeholder="https://mukituinside.dev"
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
              placeholder="https://mukituinside.dev/portrait.jpg"
              helperText="Upload directly to Supabase Storage or paste an HTTPS portrait URL."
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

      {/* PART 2: About Page Content */}
      <section className="space-y-4 border-t border-[#E5E7EB] dark:border-[#262D38] pt-6">
        <h3 className="font-serif text-lg font-semibold text-[#111827] dark:text-[#F9FAFB]">
          About Page Header &amp; Affiliation Card
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium">Page Eyebrow</label>
            <input
              type="text"
              value={about.eyebrow}
              onChange={(e) => setAbout((p) => ({ ...p, eyebrow: e.target.value }))}
              className="mt-1 h-9 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium">Page Heading</label>
            <input
              type="text"
              value={about.heading}
              onChange={(e) => setAbout((p) => ({ ...p, heading: e.target.value }))}
              className="mt-1 h-9 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium">Subtitle</label>
            <input
              type="text"
              value={about.subtitle}
              onChange={(e) => setAbout((p) => ({ ...p, subtitle: e.target.value }))}
              className="mt-1 h-9 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium">Fallback Monogram</label>
            <input
              type="text"
              maxLength={4}
              value={about.monogram}
              onChange={(e) => setAbout((p) => ({ ...p, monogram: e.target.value }))}
              className="mt-1 h-9 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 font-serif text-xs"
            />
          </div>
          <div className="md:col-span-2 space-y-2">
            <MediaUploadField
              label="About Page Profile Photo (Direct Upload or Image URL)"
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
              placeholder="https://... (leave blank to display serif monogram)"
              helperText="Displayed on the About page sidebar card."
            />
            {about.avatarUrl && about.avatarUrl !== seo.imageUrl && (
              <button
                type="button"
                onClick={() =>
                  setSeo((prev) => ({ ...prev, imageUrl: about.avatarUrl }))
                }
                className="text-[11px] font-medium text-[#0D9488] dark:text-[#2DD4BF] hover:underline"
              >
                Also use this photo as Google Knowledge Panel portrait
              </button>
            )}
          </div>
          <div>
            <label className="block text-xs font-medium">Short Affiliation</label>
            <input
              type="text"
              value={about.affiliationShort}
              onChange={(e) =>
                setAbout((p) => ({ ...p, affiliationShort: e.target.value }))
              }
              className="mt-1 h-9 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium">Location</label>
            <input
              type="text"
              value={about.location}
              onChange={(e) => setAbout((p) => ({ ...p, location: e.target.value }))}
              className="mt-1 h-9 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium">University Affiliation Line</label>
            <input
              type="text"
              value={about.affiliationDetail}
              onChange={(e) =>
                setAbout((p) => ({ ...p, affiliationDetail: e.target.value }))
              }
              className="mt-1 h-9 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium">Organization Detail</label>
            <input
              type="text"
              value={about.organizationDetail}
              onChange={(e) =>
                setAbout((p) => ({ ...p, organizationDetail: e.target.value }))
              }
              className="mt-1 h-9 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium">Ph.D. Goal Title</label>
            <input
              type="text"
              value={about.phdTargetTitle}
              onChange={(e) =>
                setAbout((p) => ({ ...p, phdTargetTitle: e.target.value }))
              }
              className="mt-1 h-9 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium">Ph.D. Goal Detail</label>
            <input
              type="text"
              value={about.phdTargetDetail}
              onChange={(e) =>
                setAbout((p) => ({ ...p, phdTargetDetail: e.target.value }))
              }
              className="mt-1 h-9 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-xs"
            />
          </div>
        </div>
      </section>

      {/* Narrative Paragraphs */}
      <section className="space-y-3 border-t border-[#E5E7EB] dark:border-[#262D38] pt-6">
        <div className="flex items-center justify-between">
          <h3 className="font-serif text-lg font-semibold">Research Statement Narrative</h3>
          <button
            type="button"
            onClick={() =>
              setAbout((p) => ({
                ...p,
                narrativeParagraphs: [...p.narrativeParagraphs, ''],
              }))
            }
            className="inline-flex items-center gap-1 text-xs font-medium text-[#0D9488] dark:text-[#2DD4BF] hover:underline"
          >
            <Plus className="h-3.5 w-3.5" /> Add Paragraph
          </button>
        </div>

        <div>
          <label className="block text-xs font-medium">Narrative Section Heading</label>
          <input
            type="text"
            value={about.narrativeHeading}
            onChange={(e) =>
              setAbout((p) => ({ ...p, narrativeHeading: e.target.value }))
            }
            className="mt-1 h-9 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-xs"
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
              <button
                type="button"
                onClick={() =>
                  setAbout((p) => ({
                    ...p,
                    narrativeParagraphs: p.narrativeParagraphs.filter((_, i) => i !== idx),
                  }))
                }
                aria-label="Delete paragraph"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded border border-[#E5E7EB] dark:border-[#262D38] text-[#6B7280] hover:text-red-600"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* NASA Team Credits */}
      <section className="space-y-3 border-t border-[#E5E7EB] dark:border-[#262D38] pt-6">
        <h3 className="font-serif text-lg font-semibold">
          NASA Space Apps 2026 Team Credits
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium">Team Eyebrow</label>
            <input
              type="text"
              value={about.teamEyebrow}
              onChange={(e) => setAbout((p) => ({ ...p, teamEyebrow: e.target.value }))}
              className="mt-1 h-9 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium">Team Heading</label>
            <input
              type="text"
              value={about.teamHeading}
              onChange={(e) => setAbout((p) => ({ ...p, teamHeading: e.target.value }))}
              className="mt-1 h-9 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-xs"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium">Team Description</label>
          <textarea
            rows={2}
            value={about.teamDescription}
            onChange={(e) =>
              setAbout((p) => ({ ...p, teamDescription: e.target.value }))
            }
            className="mt-1 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] p-2.5 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-medium">
            Team Members (one per line)
          </label>
          <textarea
            rows={5}
            value={about.teamMembers.join('\n')}
            onChange={(e) =>
              setAbout((p) => ({
                ...p,
                teamMembers: e.target.value
                  .split('\n')
                  .map((s) => s.trim())
                  .filter(Boolean),
              }))
            }
            className="mt-1 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] p-2.5 text-xs"
          />
        </div>
      </section>

      {/* Platforms */}
      <section className="space-y-3 border-t border-[#E5E7EB] dark:border-[#262D38] pt-6">
        <div className="flex items-center justify-between">
          <h3 className="font-serif text-lg font-semibold">
            MukiSoft &amp; Research Platforms
          </h3>
          <button
            type="button"
            onClick={() =>
              setAbout((p) => ({
                ...p,
                platforms: [
                  ...p.platforms,
                  { name: 'Platform', domain: 'example.com', summary: '', url: 'https://' },
                ],
              }))
            }
            className="inline-flex items-center gap-1 text-xs font-medium text-[#0D9488] dark:text-[#2DD4BF] hover:underline"
          >
            <Plus className="h-3.5 w-3.5" /> Add Platform
          </button>
        </div>

        <div className="space-y-3">
          {about.platforms.map((plat, idx) => (
            <div
              key={idx}
              className="rounded-md border border-[#E5E7EB] dark:border-[#262D38] p-3.5 space-y-2.5"
            >
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <input
                  type="text"
                  value={plat.name}
                  onChange={(e) => updatePlatform(idx, { name: e.target.value })}
                  placeholder="Platform Name"
                  className="sm:col-span-3 h-9 rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-2.5 text-xs font-medium"
                />
                <input
                  type="text"
                  value={plat.domain}
                  onChange={(e) => updatePlatform(idx, { domain: e.target.value })}
                  placeholder="domain.tech"
                  className="sm:col-span-3 h-9 rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-2.5 font-mono text-xs"
                />
                <input
                  type="url"
                  value={plat.url}
                  onChange={(e) => updatePlatform(idx, { url: e.target.value })}
                  placeholder="https://..."
                  className="sm:col-span-5 h-9 rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-2.5 font-mono text-xs"
                />
                <button
                  type="button"
                  onClick={() =>
                    setAbout((p) => ({
                      ...p,
                      platforms: p.platforms.filter((_, i) => i !== idx),
                    }))
                  }
                  aria-label="Delete platform"
                  className="sm:col-span-1 inline-flex h-9 items-center justify-center rounded border border-[#E5E7EB] dark:border-[#262D38] text-[#6B7280] hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <input
                type="text"
                value={plat.summary}
                onChange={(e) => updatePlatform(idx, { summary: e.target.value })}
                placeholder="One-line engineering description"
                className="h-9 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-2.5 text-xs"
              />
            </div>
          ))}
        </div>
      </section>
    </form>
  );
}
