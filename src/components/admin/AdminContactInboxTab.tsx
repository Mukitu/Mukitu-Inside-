import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  Inbox,
  Loader2,
  Mail,
  MailCheck,
  MailOpen,
  Plus,
  RefreshCw,
  Save,
  Trash2,
} from 'lucide-react';
import { contactService } from '../../services/contactService';
import { formatPostDate } from '../../services/postsService';
import { settingsService } from '../../services/settingsService';
import type {
  ContactInquiryRecord,
  ContactSettings,
  SameAsLink,
  SeoPersonSettings,
} from '../../types/content';

interface AdminContactInboxTabProps {
  initialSettings: ContactSettings;
  initialSeo: SeoPersonSettings;
  onSaved: (next: ContactSettings) => void;
  onSavedSeo: (next: SeoPersonSettings) => void;
  onUnreadCountChange: (count: number) => void;
}

export function AdminContactInboxTab({
  initialSettings,
  initialSeo,
  onSaved,
  onSavedSeo,
  onUnreadCountChange,
}: AdminContactInboxTabProps) {
  // Inbox state
  const [inquiries, setInquiries] = useState<ContactInquiryRecord[]>([]);
  const [loadingInbox, setLoadingInbox] = useState(true);
  const [inboxError, setInboxError] = useState<string | null>(null);
  const [inboxFilter, setInboxFilter] = useState<'all' | 'unread'>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Contact settings + synced social/academic links state
  const [form, setForm] = useState<ContactSettings>(initialSettings);
  const [sameAsLinks, setSameAsLinks] = useState<SameAsLink[]>(initialSeo.sameAs);
  const [newTopic, setNewTopic] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    setForm(initialSettings);
  }, [initialSettings]);

  useEffect(() => {
    setSameAsLinks(initialSeo.sameAs);
  }, [initialSeo]);

  const loadInbox = useCallback(async () => {
    setLoadingInbox(true);
    setInboxError(null);
    const res = await contactService.fetchInquiries();
    setInquiries(res.inquiries);
    setInboxError(res.error);
    onUnreadCountChange(res.inquiries.filter((item) => !item.read).length);
    setLoadingInbox(false);
  }, [onUnreadCountChange]);

  useEffect(() => {
    loadInbox();
    const unsubscribe = contactService.subscribeToInquiries(() => {
      loadInbox();
    });
    return unsubscribe;
  }, [loadInbox]);

  const unreadCount = useMemo(
    () => inquiries.filter((i) => !i.read).length,
    [inquiries]
  );

  const visibleInquiries = useMemo(
    () =>
      inboxFilter === 'unread'
        ? inquiries.filter((i) => !i.read)
        : inquiries,
    [inquiries, inboxFilter]
  );

  const handleToggleRead = async (item: ContactInquiryRecord) => {
    const nextRead = !item.read;
    const res = await contactService.markInquiryRead(item.id, nextRead);
    if (!res.ok) {
      setInboxError(res.error ?? 'Failed to update inquiry status.');
      return;
    }
    setInquiries((prev) => {
      const updated = prev.map((row) =>
        row.id === item.id ? { ...row, read: nextRead } : row
      );
      onUnreadCountChange(updated.filter((r) => !r.read).length);
      return updated;
    });
  };

  const handleDeleteInquiry = async (id: string) => {
    const res = await contactService.deleteInquiry(id);
    if (!res.ok) {
      setInboxError(res.error ?? 'Failed to delete inquiry.');
      return;
    }
    setConfirmDeleteId(null);
    setInquiries((prev) => {
      const updated = prev.filter((r) => r.id !== id);
      onUnreadCountChange(updated.filter((r) => !r.read).length);
      return updated;
    });
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveError(null);

    const updatedSeo: SeoPersonSettings = {
      ...initialSeo,
      sameAs: sameAsLinks,
    };

    const [contactRes, seoRes] = await Promise.all([
      settingsService.saveSettingSection('contact', form),
      settingsService.saveSettingSection('seo_person', updatedSeo),
    ]);

    setIsSaving(false);
    if (!contactRes.ok || !seoRes.ok) {
      setSaveError(
        contactRes.error || seoRes.error || 'Failed to save Contact settings.'
      );
      return;
    }
    onSaved(form);
    onSavedSeo(updatedSeo);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2600);
  };

  const addTopic = () => {
    const trimmed = newTopic.trim();
    if (!trimmed) return;
    setForm((p) => ({ ...p, topics: [...p.topics, trimmed] }));
    setNewTopic('');
  };

  return (
    <div className="space-y-10">
      {/* SECTION 1: Live Inquiries Inbox */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] dark:border-[#262D38] pb-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-serif text-2xl font-semibold text-[#111827] dark:text-[#F9FAFB]">
                Live Inquiries Inbox
              </h2>
              {unreadCount > 0 && (
                <span className="rounded-full bg-[#0D9488] px-2.5 py-0.5 font-mono text-[11px] font-medium text-white tabular-nums">
                  {unreadCount} unread
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
              Real-time submissions from the Contact page (<code>contact_inquiries</code>{' '}
              table).
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setInboxFilter('all')}
                className={`rounded px-2.5 py-1 transition-colors ${
                  inboxFilter === 'all'
                    ? 'bg-[#FFFFFF] dark:bg-[#1E2633] font-medium text-[#111827] dark:text-[#F9FAFB]'
                    : 'text-[#6B7280]'
                }`}
              >
                All ({inquiries.length})
              </button>
              <button
                type="button"
                onClick={() => setInboxFilter('unread')}
                className={`rounded px-2.5 py-1 transition-colors ${
                  inboxFilter === 'unread'
                    ? 'bg-[#FFFFFF] dark:bg-[#1E2633] font-medium text-[#111827] dark:text-[#F9FAFB]'
                    : 'text-[#6B7280]'
                }`}
              >
                Unread ({unreadCount})
              </button>
            </div>

            <button
              type="button"
              onClick={loadInbox}
              aria-label="Refresh inbox"
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#E5E7EB] dark:border-[#262D38] px-2.5 text-xs text-[#4B5563] dark:text-[#9CA3AF] hover:border-[#0D9488] hover:text-[#0D9488]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          </div>
        </div>

        {inboxError && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-md border border-red-300 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-3.5 text-xs text-red-800 dark:text-red-200"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{inboxError}</span>
          </div>
        )}

        {loadingInbox ? (
          <div className="space-y-3" aria-busy="true" aria-label="Loading inquiries">
            {[0, 1].map((idx) => (
              <div
                key={idx}
                className="rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] p-4 sm:p-5 animate-pulse"
              >
                <div className="h-4 w-1/2 rounded bg-[#E5E7EB] dark:bg-[#262D38]" />
                <div className="mt-2 h-3 w-1/3 rounded bg-[#EAE6DC] dark:bg-[#1D2430]" />
                <div className="mt-4 h-3.5 w-full rounded bg-[#EAE6DC] dark:bg-[#1D2430]" />
              </div>
            ))}
          </div>
        ) : visibleInquiries.length === 0 ? (
          <div className="rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] p-8 text-center">
            <Inbox className="mx-auto h-6 w-6 text-[#9CA3AF]" />
            <p className="mt-2 font-serif text-base font-semibold text-[#111827] dark:text-[#F9FAFB]">
              {inboxFilter === 'unread' ? 'All caught up' : 'No inquiries received yet'}
            </p>
            <p className="mt-1 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
              Messages sent through the public Contact page will appear here immediately.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {visibleInquiries.map((inq) => {
              const replySubject = encodeURIComponent(
                `Re: [${inq.topic}] Inquiry via Mukitu Inside`
              );
              const replyBody = encodeURIComponent(
                `Dear ${inq.sender_name},\n\nThank you for reaching out via Mukitu Inside regarding "${inq.topic}".\n\n---\nBest regards,\nMukitu Islam Nishat\nmukituinside.dev | mukisoft.tech`
              );
              const mailtoHref = `mailto:${encodeURIComponent(
                inq.sender_email
              )}?subject=${replySubject}&body=${replyBody}`;

              return (
                <article
                  key={inq.id}
                  className={`rounded-md border p-4 sm:p-5 transition-colors ${
                    inq.read
                      ? 'border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920]'
                      : 'border-[#0D9488]/45 bg-[#0D9488]/[0.04] dark:bg-[#0D9488]/[0.08]'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="font-semibold text-sm text-[#111827] dark:text-[#F9FAFB] break-words">
                          {inq.sender_name}
                        </span>
                        <span className="font-mono text-xs text-[#0D9488] dark:text-[#2DD4BF] break-all">
                          {inq.sender_email}
                        </span>
                        {!inq.read && (
                          <span className="rounded bg-[#0D9488] px-1.5 py-0.5 text-[10px] font-medium text-white">
                            New
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                        Topic: <span className="font-medium">{inq.topic}</span> ·{' '}
                        <span className="tabular-nums">
                          {formatPostDate(inq.created_at)}
                        </span>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <a
                        href={mailtoHref}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#111827] dark:bg-[#0D9488] px-3.5 py-1.5 text-[11px] font-medium text-white hover:bg-[#0D9488] dark:hover:bg-[#14B8A6] transition-colors whitespace-nowrap"
                      >
                        <Mail className="h-3.5 w-3.5" />
                        <span>Reply via Email</span>
                      </a>

                      <button
                        type="button"
                        onClick={() => handleToggleRead(inq)}
                        className="inline-flex min-h-[38px] items-center gap-1 rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#0D1014] px-2.5 py-1.5 text-[11px] font-medium text-[#374151] dark:text-[#D1D5DB] hover:border-[#0D9488] whitespace-nowrap"
                      >
                        {inq.read ? (
                          <>
                            <MailOpen className="h-3.5 w-3.5" />
                            <span>Mark Unread</span>
                          </>
                        ) : (
                          <>
                            <MailCheck className="h-3.5 w-3.5 text-[#0D9488]" />
                            <span>Mark Read</span>
                          </>
                        )}
                      </button>

                      {confirmDeleteId === inq.id ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleDeleteInquiry(inq.id)}
                            className="min-h-[38px] rounded bg-red-600 px-3 py-1.5 text-[11px] font-medium text-white hover:bg-red-700"
                          >
                            Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="min-h-[38px] rounded border border-[#E5E7EB] dark:border-[#262D38] px-2.5 py-1.5 text-[11px] text-[#4B5563] dark:text-[#9CA3AF]"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(inq.id)}
                          aria-label={`Delete inquiry from ${inq.sender_name}`}
                          className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#0D1014] p-1.5 text-[#6B7280] hover:border-red-500 hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="mt-3 whitespace-pre-wrap break-words border-t border-[#E5E7EB] dark:border-[#262D38] pt-3 text-xs sm:text-sm leading-relaxed text-[#374151] dark:text-[#D1D5DB]">
                    {inq.message}
                  </p>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* SECTION 2: Contact Page Settings Editor */}
      <form
        onSubmit={handleSaveSettings}
        className="space-y-6 border-t border-[#E5E7EB] dark:border-[#262D38] pt-8"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="font-serif text-xl font-semibold text-[#111827] dark:text-[#F9FAFB]">
              Contact Page &amp; Email Settings
            </h3>
            <p className="text-xs text-[#6B7280] dark:text-[#9CA3AF]">
              Customize public email channels, location, response time note, and inquiry
              topics.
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
                <span>Save Contact Settings</span>
              </>
            )}
          </button>
        </div>

        {saveError && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-md border border-red-300 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-3.5 text-xs text-red-800 dark:text-red-200"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{saveError}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium">Page Heading</label>
            <input
              type="text"
              value={form.heading}
              onChange={(e) => setForm((p) => ({ ...p, heading: e.target.value }))}
              className="mt-1 h-9 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium">Eyebrow Label</label>
            <input
              type="text"
              value={form.eyebrow}
              onChange={(e) => setForm((p) => ({ ...p, eyebrow: e.target.value }))}
              className="mt-1 h-9 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-xs"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-medium">Intro Description</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              className="mt-1 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] p-2.5 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium">Academic / Personal Email</label>
            <input
              type="email"
              value={form.academicEmail}
              onChange={(e) => setForm((p) => ({ ...p, academicEmail: e.target.value }))}
              className="mt-1 h-9 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 font-mono text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium">
              Editorial / Organization Email
            </label>
            <input
              type="email"
              value={form.editorialEmail}
              onChange={(e) => setForm((p) => ({ ...p, editorialEmail: e.target.value }))}
              className="mt-1 h-9 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 font-mono text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium">Academic Card Title</label>
            <input
              type="text"
              value={form.academicTitle}
              onChange={(e) => setForm((p) => ({ ...p, academicTitle: e.target.value }))}
              className="mt-1 h-9 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium">Editorial Card Title</label>
            <input
              type="text"
              value={form.editorialTitle}
              onChange={(e) => setForm((p) => ({ ...p, editorialTitle: e.target.value }))}
              className="mt-1 h-9 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium">Location &amp; Timezone</label>
            <input
              type="text"
              value={form.location}
              onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
              className="mt-1 h-9 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium">Response Time Note</label>
            <input
              type="text"
              value={form.responseNote}
              onChange={(e) => setForm((p) => ({ ...p, responseNote: e.target.value }))}
              className="mt-1 h-9 w-full rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-xs"
            />
          </div>
        </div>

        {/* Topics Editor */}
        <div className="space-y-2.5">
          <label className="block text-xs font-medium">Inquiry Form Topics</label>
          <div className="flex gap-2">
            <input
              type="text"
              value={newTopic}
              onChange={(e) => setNewTopic(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addTopic();
                }
              }}
              placeholder="Add inquiry topic..."
              className="h-9 flex-1 rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-xs"
            />
            <button
              type="button"
              onClick={addTopic}
              className="inline-flex h-9 items-center gap-1 rounded bg-[#0D9488] px-3 text-xs font-medium text-white hover:bg-[#0F766E]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add</span>
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {form.topics.map((topic, idx) => (
              <span
                key={`${topic}-${idx}`}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-2.5 py-1 text-xs"
              >
                <span>{topic}</span>
                <button
                  type="button"
                  onClick={() =>
                    setForm((p) => ({
                      ...p,
                      topics: p.topics.filter((_, i) => i !== idx),
                    }))
                  }
                  aria-label={`Remove topic ${topic}`}
                  className="text-[#6B7280] hover:text-red-600"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        </div>

        {/* Social & Academic Directory Links (synced with Contact sidebar, About & Google Knowledge Panel) */}
        <div className="space-y-2.5 border-t border-[#E5E7EB] dark:border-[#262D38] pt-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <label className="block text-xs font-medium text-[#111827] dark:text-[#F9FAFB]">
                Social &amp; Academic Links
              </label>
              <p className="text-[11px] text-[#6B7280] dark:text-[#9CA3AF]">
                Synced live with the Contact directory, About page, and Google Knowledge
                Panel <code>sameAs</code> schema.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setSameAsLinks((prev) => [...prev, { label: 'Platform', url: '' }])
              }
              className="inline-flex items-center gap-1 text-xs font-medium text-[#0D9488] dark:text-[#2DD4BF] hover:underline"
            >
              <Plus className="h-3.5 w-3.5" /> Add Social Link
            </button>
          </div>
          <div className="space-y-2">
            {sameAsLinks.map((link, idx) => (
              <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <input
                  type="text"
                  value={link.label}
                  onChange={(e) =>
                    setSameAsLinks((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, label: e.target.value } : item
                      )
                    )
                  }
                  placeholder="Label (e.g., LinkedIn, GitHub, SSRN)"
                  className="sm:col-span-3 h-9 rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-2.5 text-xs font-medium"
                />
                <input
                  type="url"
                  value={link.url}
                  onChange={(e) =>
                    setSameAsLinks((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, url: e.target.value } : item
                      )
                    )
                  }
                  placeholder="https://..."
                  className="sm:col-span-8 h-9 rounded border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-2.5 font-mono text-xs"
                />
                <button
                  type="button"
                  onClick={() =>
                    setSameAsLinks((prev) => prev.filter((_, i) => i !== idx))
                  }
                  aria-label="Remove social link"
                  className="sm:col-span-1 inline-flex h-9 items-center justify-center rounded border border-[#E5E7EB] dark:border-[#262D38] text-[#6B7280] hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </form>
    </div>
  );
}
