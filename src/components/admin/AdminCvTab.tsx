import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  Code2,
  Columns2,
  Download,
  Eye,
  LayoutList,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Trash2,
} from 'lucide-react';
import { settingsService } from '../../services/settingsService';
import type { CvSettings } from '../../types/content';
import { downloadTexFile, generateLatexFromStructuredCv } from '../../utils/latexCv';
import { LatexCvRenderer } from '../LatexCvRenderer';
import { MediaUploadField } from './MediaUploadField';

interface AdminCvTabProps {
  initialSettings: CvSettings;
  onSaved: (next: CvSettings) => void;
}

const makeId = (prefix: string) =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

export function AdminCvTab({ initialSettings, onSaved }: AdminCvTabProps) {
  const [form, setForm] = useState<CvSettings>(initialSettings);
  const [latexPane, setLatexPane] = useState<'write' | 'split' | 'preview'>('split');
  const [isSaving, setIsSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [syncNotice, setSyncNotice] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setForm(initialSettings);
  }, [initialSettings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setError(null);
    const res = await settingsService.saveSettingSection('cv', form);
    setIsSaving(false);
    if (!res.ok) {
      setError(res.error ?? 'Failed to save CV settings.');
      return;
    }
    onSaved(form);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2600);
  };

  const handleGenerateLatexFromStructured = () => {
    const generated = generateLatexFromStructuredCv(form);
    setForm((prev) => ({ ...prev, latexSource: generated }));
    setSyncNotice(true);
    setTimeout(() => setSyncNotice(false), 2400);
  };

  const handleDownloadTex = () => {
    const tex =
      form.renderMode === 'latex' && form.latexSource.trim()
        ? form.latexSource
        : generateLatexFromStructuredCv(form);
    downloadTexFile(`${form.fullName.replace(/\s+/g, '_')}_CV`, tex);
  };

  return (
    <form onSubmit={handleSave} className="space-y-8">
      {/* Header & Save */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E7EB] dark:border-[#262D38] pb-4">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-[#111827] dark:text-[#F9FAFB]">
            Academic CV Builder (LaTeX &amp; Structured)
          </h2>
          <p className="mt-0.5 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
            Render your public <code className="font-mono">/cv</code> page as an authentic
            LaTeX / Overleaf CV from either Structured Fields or raw LaTeX Source.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadTex}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3.5 py-1.5 text-xs font-medium text-[#111827] dark:text-[#F3F4F6] hover:border-[#0D9488] transition-colors"
          >
            <Download className="h-3.5 w-3.5 text-[#0D9488] dark:text-[#2DD4BF]" />
            <span>Download .tex Source</span>
          </button>

          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex min-h-[38px] items-center gap-2 rounded-full bg-[#111827] dark:bg-[#0D9488] px-5 py-1.5 text-xs font-medium text-white hover:bg-[#0D9488] dark:hover:bg-[#14B8A6] transition-colors disabled:opacity-60"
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
                <span>Save CV Settings</span>
              </>
            )}
          </button>
        </div>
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

      {/* CV Render Mode Selector */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="text-xs font-semibold text-[#111827] dark:text-[#F9FAFB]">
            Public <code className="font-mono">/cv</code> Rendering Mode
          </label>
          <span className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
            Both modes render with classic Overleaf serif typography &amp; print-ready PDF
            margins.
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setForm((p) => ({ ...p, renderMode: 'structured' }))}
            className={`rounded-md border p-4 text-left transition-colors ${
              form.renderMode === 'structured'
                ? 'border-[#0D9488] bg-[#0D9488]/10'
                : 'border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] hover:border-[#0D9488]/50'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#111827] dark:text-[#F9FAFB]">
                <LayoutList className="h-4 w-4 text-[#0D9488] dark:text-[#2DD4BF]" />
                <span>Structured Section Editor</span>
              </span>
              {form.renderMode === 'structured' && (
                <span className="rounded bg-[#0D9488] px-1.5 py-0.5 text-[10px] font-medium text-white">
                  Active
                </span>
              )}
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">
              Edit Education, Publications, Honors, Experience &amp; Skills via guided form
              cards — rendered automatically in classic LaTeX CV layout.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setForm((p) => ({ ...p, renderMode: 'latex' }))}
            className={`rounded-md border p-4 text-left transition-colors ${
              form.renderMode === 'latex'
                ? 'border-[#0D9488] bg-[#0D9488]/10'
                : 'border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] hover:border-[#0D9488]/50'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#111827] dark:text-[#F9FAFB]">
                <Code2 className="h-4 w-4 text-[#0D9488] dark:text-[#2DD4BF]" />
                <span>LaTeX Source Mode (.tex)</span>
              </span>
              {form.renderMode === 'latex' && (
                <span className="rounded bg-[#0D9488] px-1.5 py-0.5 text-[10px] font-medium text-white">
                  Active
                </span>
              )}
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">
              Write or paste raw LaTeX (<code>\section&#123;&#125;</code>,{' '}
              <code>\textbf&#123;&#125;</code>, <code>\hfill</code>,{' '}
              <code>\begin&#123;itemize&#125;</code>) with instant Overleaf-style preview.
            </p>
          </button>
        </div>
      </section>

      {/* PDF CV Upload + Metadata Bar (Shared across both modes) */}
      <section className="rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6]/60 dark:bg-[#0D1014]/50 p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium">Full Name (for exports)</label>
            <input
              type="text"
              value={form.fullName}
              onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
              className="mt-1 h-9 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] px-3 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium">Bengali Name</label>
            <input
              type="text"
              value={form.bengaliName}
              onChange={(e) => setForm((p) => ({ ...p, bengaliName: e.target.value }))}
              className="mt-1 h-9 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] px-3 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium">Last Updated Badge</label>
            <input
              type="text"
              value={form.lastUpdated}
              onChange={(e) => setForm((p) => ({ ...p, lastUpdated: e.target.value }))}
              className="mt-1 h-9 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] px-3 text-xs"
            />
          </div>
        </div>

        <MediaUploadField
          label="Compiled PDF CV (Upload PDF or Paste Direct URL)"
          value={form.pdfUrl}
          onChange={(url) => setForm((p) => ({ ...p, pdfUrl: url }))}
          folder="documents"
          kind="pdf"
          placeholder="https://.../Mukitu_Islam_Nishat_CV.pdf"
          helperText="Optional. When set, a 'Download PDF' button appears alongside 'Print / Save as PDF' and 'Download .tex' on the public /cv page."
        />
      </section>

      {/* =====================================================================
          MODE A: LATEX SOURCE EDITOR WITH LIVE OVERLEAF PREVIEW
          ===================================================================== */}
      {form.renderMode === 'latex' ? (
        <section className="space-y-4 border-t border-[#E5E7EB] dark:border-[#262D38] pt-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-serif text-lg font-semibold text-[#111827] dark:text-[#F9FAFB]">
                LaTeX CV Source Editor
              </h3>
              <p className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
                Supports <code>\begin&#123;center&#125;</code>,{' '}
                <code>\section*&#123;&#125;</code>, <code>\textbf&#123;&#125;</code>,{' '}
                <code>\textit&#123;&#125;</code>, <code>\href&#123;url&#125;&#123;label&#125;</code>,{' '}
                <code>\hfill</code>, and <code>\begin&#123;itemize&#125;</code> /{' '}
                <code>\item</code>.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleGenerateLatexFromStructured}
                className="inline-flex h-8 items-center gap-1.5 rounded border border-[#0D9488]/40 bg-[#0D9488]/10 px-3 text-xs font-medium text-[#0D9488] dark:text-[#2DD4BF] hover:bg-[#0D9488]/15 transition-colors"
              >
                {syncNotice ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    <span>Generated from Structured Fields!</span>
                  </>
                ) : (
                  <>
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Generate LaTeX from Structured Fields</span>
                  </>
                )}
              </button>

              <div className="inline-flex items-center rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setLatexPane('write')}
                  className={`inline-flex items-center gap-1 rounded px-2 py-1 ${
                    latexPane === 'write'
                      ? 'bg-[#FFFFFF] dark:bg-[#1E2633] font-medium text-[#111827] dark:text-[#F9FAFB]'
                      : 'text-[#6B7280]'
                  }`}
                >
                  <Code2 className="h-3 w-3" />
                  <span>Source</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLatexPane('split')}
                  className={`inline-flex items-center gap-1 rounded px-2 py-1 ${
                    latexPane === 'split'
                      ? 'bg-[#FFFFFF] dark:bg-[#1E2633] font-medium text-[#111827] dark:text-[#F9FAFB]'
                      : 'text-[#6B7280]'
                  }`}
                >
                  <Columns2 className="h-3 w-3" />
                  <span>Split</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLatexPane('preview')}
                  className={`inline-flex items-center gap-1 rounded px-2 py-1 ${
                    latexPane === 'preview'
                      ? 'bg-[#FFFFFF] dark:bg-[#1E2633] font-medium text-[#111827] dark:text-[#F9FAFB]'
                      : 'text-[#6B7280]'
                  }`}
                >
                  <Eye className="h-3 w-3" />
                  <span>Preview</span>
                </button>
              </div>
            </div>
          </div>

          <div
            className={
              latexPane === 'split'
                ? 'grid grid-cols-1 xl:grid-cols-2 gap-4 items-start'
                : 'block'
            }
          >
            {latexPane !== 'preview' && (
              <div>
                <textarea
                  rows={28}
                  value={form.latexSource}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, latexSource: e.target.value }))
                  }
                  spellCheck={false}
                  placeholder="% Paste your Overleaf LaTeX CV source here..."
                  className="w-full rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] p-4 font-mono text-[12px] leading-relaxed text-[#111827] dark:text-[#E5E7EB] focus:border-[#0D9488] focus:outline-none"
                />
              </div>
            )}

            {latexPane !== 'write' && (
              <div className="rounded-sm border border-[#D1D5DB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#12171E] p-6 sm:p-8 max-h-[760px] overflow-y-auto">
                <LatexCvRenderer source={form.latexSource} />
              </div>
            )}
          </div>
        </section>
      ) : (
        /* ===================================================================
           MODE B: STRUCTURED SECTION EDITOR
           =================================================================== */
        <>
          {/* Contact & Interests */}
          <section className="space-y-4 border-t border-[#E5E7EB] dark:border-[#262D38] pt-6">
            <h3 className="font-serif text-lg font-semibold text-[#111827] dark:text-[#F9FAFB]">
              Header Contact Details &amp; Research Interests
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium">Affiliation Headline</label>
                <input
                  type="text"
                  value={form.headline}
                  onChange={(e) => setForm((p) => ({ ...p, headline: e.target.value }))}
                  className="mt-1 h-9 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium">Location</label>
                <input
                  type="text"
                  value={form.location}
                  onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
                  className="mt-1 h-9 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium">
                  Emails (comma-separated)
                </label>
                <input
                  type="text"
                  value={form.emails.join(', ')}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      emails: e.target.value
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean),
                    }))
                  }
                  className="mt-1 h-9 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 font-mono text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium">
                  Websites (comma-separated)
                </label>
                <input
                  type="text"
                  value={form.websites.join(', ')}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      websites: e.target.value
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean),
                    }))
                  }
                  className="mt-1 h-9 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 font-mono text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium">Research Interests Summary</label>
              <textarea
                rows={2}
                value={form.researchInterestsSummary}
                onChange={(e) =>
                  setForm((p) => ({ ...p, researchInterestsSummary: e.target.value }))
                }
                className="mt-1 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] p-2.5 text-xs"
              />
            </div>
          </section>

          {/* Education */}
          <section className="space-y-3 border-t border-[#E5E7EB] dark:border-[#262D38] pt-6">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-lg font-semibold">Education</h3>
              <button
                type="button"
                onClick={() =>
                  setForm((p) => ({
                    ...p,
                    education: [
                      ...p.education,
                      {
                        id: makeId('edu'),
                        period: '2026',
                        degree: 'Degree Title',
                        institution: 'Institution Name',
                        details: '',
                      },
                    ],
                  }))
                }
                className="inline-flex items-center gap-1 text-xs font-medium text-[#0D9488] dark:text-[#2DD4BF] hover:underline"
              >
                <Plus className="h-3.5 w-3.5" /> Add Education
              </button>
            </div>
            <div className="space-y-3">
              {form.education.map((edu, idx) => (
                <div
                  key={edu.id}
                  className="rounded-md border border-[#E5E7EB] dark:border-[#262D38] p-4 space-y-2.5"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                    <input
                      type="text"
                      value={edu.period}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          education: p.education.map((item, i) =>
                            i === idx ? { ...item, period: e.target.value } : item
                          ),
                        }))
                      }
                      placeholder="Expected Jan 28, 2028"
                      className="sm:col-span-3 h-9 rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-2.5 font-mono text-xs"
                    />
                    <input
                      type="text"
                      value={edu.degree}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          education: p.education.map((item, i) =>
                            i === idx ? { ...item, degree: e.target.value } : item
                          ),
                        }))
                      }
                      placeholder="Degree"
                      className="sm:col-span-4 h-9 rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-2.5 text-xs font-medium"
                    />
                    <input
                      type="text"
                      value={edu.institution}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          education: p.education.map((item, i) =>
                            i === idx ? { ...item, institution: e.target.value } : item
                          ),
                        }))
                      }
                      placeholder="University / Institution"
                      className="sm:col-span-4 h-9 rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-2.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setForm((p) => ({
                          ...p,
                          education: p.education.filter((_, i) => i !== idx),
                        }))
                      }
                      aria-label="Remove education item"
                      className="sm:col-span-1 inline-flex h-9 items-center justify-center rounded border border-[#E5E7EB] dark:border-[#262D38] text-[#6B7280] hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <input
                    type="text"
                    value={edu.details}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        education: p.education.map((item, i) =>
                          i === idx ? { ...item, details: e.target.value } : item
                        ),
                      }))
                    }
                    placeholder="Optional coursework / focus details"
                    className="h-9 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-2.5 text-xs"
                  />
                </div>
              ))}
            </div>
          </section>

          {/* Publications & Preprints */}
          <section className="space-y-3 border-t border-[#E5E7EB] dark:border-[#262D38] pt-6">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-lg font-semibold">
                CV Publications &amp; Preprints
              </h3>
              <button
                type="button"
                onClick={() =>
                  setForm((p) => ({
                    ...p,
                    publications: [
                      ...p.publications,
                      {
                        id: makeId('pub'),
                        year: '2026',
                        title: 'Paper Title',
                        authors: form.fullName,
                        venue: 'Venue / Preprint ID',
                        url: '',
                        bibtex: '',
                      },
                    ],
                  }))
                }
                className="inline-flex items-center gap-1 text-xs font-medium text-[#0D9488] dark:text-[#2DD4BF] hover:underline"
              >
                <Plus className="h-3.5 w-3.5" /> Add Publication
              </button>
            </div>

            <div className="space-y-3">
              {form.publications.map((pub, idx) => (
                <div
                  key={pub.id}
                  className="rounded-md border border-[#E5E7EB] dark:border-[#262D38] p-4 space-y-2.5"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                    <input
                      type="text"
                      value={pub.year}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          publications: p.publications.map((item, i) =>
                            i === idx ? { ...item, year: e.target.value } : item
                          ),
                        }))
                      }
                      placeholder="2026"
                      className="sm:col-span-2 h-9 rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-2.5 font-mono text-xs"
                    />
                    <input
                      type="text"
                      value={pub.title}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          publications: p.publications.map((item, i) =>
                            i === idx ? { ...item, title: e.target.value } : item
                          ),
                        }))
                      }
                      placeholder="Paper Title"
                      className="sm:col-span-9 h-9 rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-2.5 text-xs font-medium"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setForm((p) => ({
                          ...p,
                          publications: p.publications.filter((_, i) => i !== idx),
                        }))
                      }
                      aria-label="Remove publication"
                      className="sm:col-span-1 inline-flex h-9 items-center justify-center rounded border border-[#E5E7EB] dark:border-[#262D38] text-[#6B7280] hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <input
                      type="text"
                      value={pub.authors}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          publications: p.publications.map((item, i) =>
                            i === idx ? { ...item, authors: e.target.value } : item
                          ),
                        }))
                      }
                      placeholder="Authors"
                      className="h-9 rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-2.5 text-xs"
                    />
                    <input
                      type="text"
                      value={pub.venue}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          publications: p.publications.map((item, i) =>
                            i === idx ? { ...item, venue: e.target.value } : item
                          ),
                        }))
                      }
                      placeholder="Venue / SSRN ID"
                      className="h-9 rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-2.5 text-xs"
                    />
                    <input
                      type="url"
                      value={pub.url}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          publications: p.publications.map((item, i) =>
                            i === idx ? { ...item, url: e.target.value } : item
                          ),
                        }))
                      }
                      placeholder="https://ssrn.com/abstract=..."
                      className="h-9 rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-2.5 font-mono text-xs"
                    />
                  </div>
                  <textarea
                    rows={3}
                    value={pub.bibtex}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        publications: p.publications.map((item, i) =>
                          i === idx ? { ...item, bibtex: e.target.value } : item
                        ),
                      }))
                    }
                    placeholder="Optional BibTeX citation..."
                    className="w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] p-2.5 font-mono text-[11px]"
                  />
                </div>
              ))}
            </div>
          </section>

          {/* Honors & Competitions */}
          <section className="space-y-3 border-t border-[#E5E7EB] dark:border-[#262D38] pt-6">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-lg font-semibold">Honors &amp; Competitions</h3>
              <button
                type="button"
                onClick={() =>
                  setForm((p) => ({
                    ...p,
                    honors: [
                      ...p.honors,
                      {
                        id: makeId('hon'),
                        period: '2026',
                        title: 'Honor / Award',
                        organization: 'Organization',
                        details: '',
                      },
                    ],
                  }))
                }
                className="inline-flex items-center gap-1 text-xs font-medium text-[#0D9488] dark:text-[#2DD4BF] hover:underline"
              >
                <Plus className="h-3.5 w-3.5" /> Add Honor
              </button>
            </div>

            <div className="space-y-3">
              {form.honors.map((hon, idx) => (
                <div
                  key={hon.id}
                  className="rounded-md border border-[#E5E7EB] dark:border-[#262D38] p-4 space-y-2.5"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                    <input
                      type="text"
                      value={hon.period}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          honors: p.honors.map((item, i) =>
                            i === idx ? { ...item, period: e.target.value } : item
                          ),
                        }))
                      }
                      placeholder="October 2026"
                      className="sm:col-span-3 h-9 rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-2.5 font-mono text-xs"
                    />
                    <input
                      type="text"
                      value={hon.title}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          honors: p.honors.map((item, i) =>
                            i === idx ? { ...item, title: e.target.value } : item
                          ),
                        }))
                      }
                      placeholder="Award / Recognition"
                      className="sm:col-span-8 h-9 rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-2.5 text-xs font-medium"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setForm((p) => ({
                          ...p,
                          honors: p.honors.filter((_, i) => i !== idx),
                        }))
                      }
                      aria-label="Remove honor"
                      className="sm:col-span-1 inline-flex h-9 items-center justify-center rounded border border-[#E5E7EB] dark:border-[#262D38] text-[#6B7280] hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={hon.organization}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          honors: p.honors.map((item, i) =>
                            i === idx ? { ...item, organization: e.target.value } : item
                          ),
                        }))
                      }
                      placeholder="Role / Institution"
                      className="h-9 rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-2.5 text-xs"
                    />
                    <input
                      type="text"
                      value={hon.details}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          honors: p.honors.map((item, i) =>
                            i === idx ? { ...item, details: e.target.value } : item
                          ),
                        }))
                      }
                      placeholder="Teammates or details"
                      className="h-9 rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-2.5 text-xs"
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Experience */}
          <section className="space-y-3 border-t border-[#E5E7EB] dark:border-[#262D38] pt-6">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-lg font-semibold">
                Research &amp; Engineering Experience
              </h3>
              <button
                type="button"
                onClick={() =>
                  setForm((p) => ({
                    ...p,
                    experience: [
                      ...p.experience,
                      {
                        id: makeId('exp'),
                        period: 'Present',
                        role: 'Role Title',
                        organization: 'Organization',
                        url: '',
                        bullets: ['Key accomplishment or engineering contribution.'],
                      },
                    ],
                  }))
                }
                className="inline-flex items-center gap-1 text-xs font-medium text-[#0D9488] dark:text-[#2DD4BF] hover:underline"
              >
                <Plus className="h-3.5 w-3.5" /> Add Experience
              </button>
            </div>

            <div className="space-y-3">
              {form.experience.map((exp, idx) => (
                <div
                  key={exp.id}
                  className="rounded-md border border-[#E5E7EB] dark:border-[#262D38] p-4 space-y-2.5"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                    <input
                      type="text"
                      value={exp.period}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          experience: p.experience.map((item, i) =>
                            i === idx ? { ...item, period: e.target.value } : item
                          ),
                        }))
                      }
                      placeholder="Present"
                      className="sm:col-span-2 h-9 rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-2.5 font-mono text-xs"
                    />
                    <input
                      type="text"
                      value={exp.role}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          experience: p.experience.map((item, i) =>
                            i === idx ? { ...item, role: e.target.value } : item
                          ),
                        }))
                      }
                      placeholder="Role"
                      className="sm:col-span-3 h-9 rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-2.5 text-xs font-medium"
                    />
                    <input
                      type="text"
                      value={exp.organization}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          experience: p.experience.map((item, i) =>
                            i === idx ? { ...item, organization: e.target.value } : item
                          ),
                        }))
                      }
                      placeholder="Organization"
                      className="sm:col-span-3 h-9 rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-2.5 text-xs"
                    />
                    <input
                      type="url"
                      value={exp.url}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          experience: p.experience.map((item, i) =>
                            i === idx ? { ...item, url: e.target.value } : item
                          ),
                        }))
                      }
                      placeholder="https://..."
                      className="sm:col-span-3 h-9 rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-2.5 font-mono text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setForm((p) => ({
                          ...p,
                          experience: p.experience.filter((_, i) => i !== idx),
                        }))
                      }
                      aria-label="Remove experience"
                      className="sm:col-span-1 inline-flex h-9 items-center justify-center rounded border border-[#E5E7EB] dark:border-[#262D38] text-[#6B7280] hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#6B7280]">
                      Bullet Points (one per line)
                    </label>
                    <textarea
                      rows={3}
                      value={exp.bullets.join('\n')}
                      onChange={(e) =>
                        setForm((p) => ({
                          ...p,
                          experience: p.experience.map((item, i) =>
                            i === idx
                              ? {
                                  ...item,
                                  bullets: e.target.value
                                    .split('\n')
                                    .map((s) => s.trim())
                                    .filter(Boolean),
                                }
                              : item
                          ),
                        }))
                      }
                      className="mt-1 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] p-2.5 text-xs"
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Technical Skills */}
          <section className="space-y-3 border-t border-[#E5E7EB] dark:border-[#262D38] pt-6">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-lg font-semibold">Technical Skill Groups</h3>
              <button
                type="button"
                onClick={() =>
                  setForm((p) => ({
                    ...p,
                    skillGroups: [
                      ...p.skillGroups,
                      { id: makeId('sk'), category: 'Category', skills: ['Skill 1'] },
                    ],
                  }))
                }
                className="inline-flex items-center gap-1 text-xs font-medium text-[#0D9488] dark:text-[#2DD4BF] hover:underline"
              >
                <Plus className="h-3.5 w-3.5" /> Add Skill Group
              </button>
            </div>

            <div className="space-y-2.5">
              {form.skillGroups.map((group, idx) => (
                <div
                  key={group.id}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 rounded-md border border-[#E5E7EB] dark:border-[#262D38] p-3"
                >
                  <input
                    type="text"
                    value={group.category}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        skillGroups: p.skillGroups.map((g, i) =>
                          i === idx ? { ...g, category: e.target.value } : g
                        ),
                      }))
                    }
                    placeholder="Category (e.g., Languages)"
                    className="sm:col-span-3 h-9 rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-2.5 text-xs font-medium"
                  />
                  <input
                    type="text"
                    value={group.skills.join(', ')}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        skillGroups: p.skillGroups.map((g, i) =>
                          i === idx
                            ? {
                                ...g,
                                skills: e.target.value
                                  .split(',')
                                  .map((s) => s.trim())
                                  .filter(Boolean),
                              }
                            : g
                        ),
                      }))
                    }
                    placeholder="Comma-separated skills"
                    className="sm:col-span-8 h-9 rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-2.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setForm((p) => ({
                        ...p,
                        skillGroups: p.skillGroups.filter((_, i) => i !== idx),
                      }))
                    }
                    aria-label="Remove skill group"
                    className="sm:col-span-1 inline-flex h-9 items-center justify-center rounded border border-[#E5E7EB] dark:border-[#262D38] text-[#6B7280] hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </form>
  );
}
