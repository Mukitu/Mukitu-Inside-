import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  Copy,
  Loader2,
  Mail,
  Send,
} from 'lucide-react';
import type { ContactSettings, SeoPersonSettings } from '../types/content';
import { contactService } from '../services/contactService';
import { isSupabaseConfigured } from '../lib/supabase';
import { isSafeHttpUrl } from '../utils/url';

interface ContactViewProps {
  contactSettings: ContactSettings;
  seoPerson: SeoPersonSettings;
}

export function ContactView({ contactSettings, seoPerson }: ContactViewProps) {
  const topics =
    contactSettings.topics.length > 0
      ? contactSettings.topics
      : ['General'];

  const [copiedEmail, setCopiedEmail] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState<string>(topics[0]);
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedRecord, setSubmittedRecord] = useState<{
    name: string;
    topic: string;
  } | null>(null);

  useEffect(() => {
    if (!topics.includes(topic)) {
      setTopic(topics[0]);
    }
  }, [topics, topic]);

  const handleCopy = async (addr: string) => {
    try {
      await navigator.clipboard.writeText(addr);
    } catch {
      const el = document.createElement('textarea');
      el.value = addr;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    setCopiedEmail(addr);
    setTimeout(() => setCopiedEmail(null), 2200);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setIsSubmitting(true);

    const result = await contactService.submitInquiry({
      topic,
      sender_name: name,
      sender_email: email,
      message,
    });

    setIsSubmitting(false);

    if (!result.ok) {
      setSubmitError(
        result.error ?? 'Unable to submit your inquiry right now. Please try again.'
      );
      return;
    }

    setSubmittedRecord({ name: name.trim(), topic });
    setName('');
    setEmail('');
    setMessage('');
  };

  const targetEmail = topic.toLowerCase().includes('engineering')
    ? contactSettings.editorialEmail || contactSettings.academicEmail
    : contactSettings.academicEmail || contactSettings.editorialEmail;

  const safeSameAs = seoPerson.sameAs.filter((item) => isSafeHttpUrl(item.url));

  return (
    <div className="mx-auto max-w-[1080px] px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <header className="border-b border-[#E5E7EB] dark:border-[#262D38] pb-8 max-w-2xl">
        <p className="text-xs font-medium text-[#0D9488] dark:text-[#2DD4BF]">
          {contactSettings.eyebrow}
        </p>
        <h1 className="mt-2 font-serif text-3xl sm:text-4xl font-semibold text-[#111827] dark:text-[#F9FAFB]">
          {contactSettings.heading}
        </h1>
        <p className="mt-3 text-base leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">
          {contactSettings.description}
        </p>
      </header>

      {/* Direct One-Click Copy Email Cards */}
      <section
        aria-label="Direct Email Channels"
        className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6"
      >
        {[
          {
            kicker: contactSettings.academicKicker,
            title: contactSettings.academicTitle,
            description: contactSettings.academicDescription,
            address: contactSettings.academicEmail,
            accent: 'text-[#0D9488] dark:text-[#2DD4BF]',
          },
          {
            kicker: contactSettings.editorialKicker,
            title: contactSettings.editorialTitle,
            description: contactSettings.editorialDescription,
            address: contactSettings.editorialEmail,
            accent: 'text-[#D97706] dark:text-[#F59E0B]',
          },
        ]
          .filter((card) => Boolean(card.address))
          .map((card) => {
            const isCopied = copiedEmail === card.address;
            return (
              <div
                key={card.address}
                className="rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] p-6 flex flex-col justify-between"
              >
                <div>
                  <p className={`text-xs font-semibold ${card.accent}`}>
                    {card.kicker}
                  </p>
                  <h2 className="mt-1.5 font-serif text-xl font-semibold text-[#111827] dark:text-[#F9FAFB]">
                    {card.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">
                    {card.description}
                  </p>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E7EB] dark:border-[#262D38] pt-4">
                  <a
                    href={`mailto:${card.address}`}
                    className="inline-flex items-center gap-2 font-mono text-xs sm:text-sm font-medium text-[#111827] dark:text-[#F3F4F6] hover:text-[#0D9488] dark:hover:text-[#2DD4BF] break-all"
                  >
                    <Mail className="h-4 w-4 shrink-0 text-[#0D9488] dark:text-[#2DD4BF]" />
                    <span>{card.address}</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => handleCopy(card.address)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 py-1.5 text-xs font-medium text-[#111827] dark:text-[#F3F4F6] hover:border-[#0D9488] dark:hover:border-[#2DD4BF] transition-colors whitespace-nowrap shrink-0"
                  >
                    {isCopied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#0D9488] dark:text-[#2DD4BF]" />
                        <span className="text-[#0D9488] dark:text-[#2DD4BF]">
                          Copied!
                        </span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5 text-[#6B7280]" />
                        <span>Copy Email</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
      </section>

      {/* Real Supabase Inquiry Form + Verified Links */}
      <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="min-w-0 lg:col-span-8">
          <div className="rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] p-5 sm:p-8">
            <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#111827] dark:text-[#F9FAFB]">
              Send an Inquiry
            </h2>
            <p className="mt-1.5 text-sm text-[#6B7280] dark:text-[#9CA3AF]">
              Submissions are stored directly in the Mukitu Inside inquiry ledger.
            </p>

            {!isSupabaseConfigured && (
              <div className="mt-5 rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] p-4 text-xs leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">
                <span className="font-semibold text-[#111827] dark:text-[#F9FAFB]">
                  Configuration Notice:
                </span>{' '}
                Configure <span className="font-mono break-all">VITE_SUPABASE_URL</span> and{' '}
                <span className="font-mono break-all">VITE_SUPABASE_ANON_KEY</span> to enable live form
                submissions, or email{' '}
                <a
                  href={`mailto:${contactSettings.academicEmail}`}
                  className="font-mono text-[#0D9488] dark:text-[#2DD4BF] underline break-all"
                >
                  {contactSettings.academicEmail}
                </a>{' '}
                directly.
              </div>
            )}

            {submitError && (
              <div
                role="alert"
                className="mt-5 flex items-start gap-2.5 rounded-md border border-red-300 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-4 text-xs leading-relaxed text-red-800 dark:text-red-200"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Submission failed</p>
                  <p className="mt-0.5">{submitError}</p>
                </div>
              </div>
            )}

            {submittedRecord ? (
              <div
                role="status"
                className="mt-6 rounded-md border border-[#0D9488]/40 bg-[#0D9488]/10 p-6"
              >
                <div className="flex items-center gap-2 text-xs font-semibold text-[#0D9488] dark:text-[#2DD4BF]">
                  <Check className="h-4 w-4" />
                  <span>Message Received</span>
                </div>
                <h3 className="mt-2 font-serif text-xl font-semibold text-[#111827] dark:text-[#F9FAFB]">
                  Thank you, {submittedRecord.name}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#374151] dark:text-[#D1D5DB]">
                  Your <strong className="font-semibold">{submittedRecord.topic}</strong>{' '}
                  inquiry has been saved successfully. {contactSettings.responseNote}
                </p>
                <div className="mt-5">
                  <button
                    type="button"
                    onClick={() => {
                      setSubmittedRecord(null);
                      setTopic(topics[0]);
                    }}
                    className="inline-flex min-h-[40px] items-center rounded-full border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] px-5 py-2 text-xs font-medium text-[#111827] dark:text-[#F3F4F6] hover:border-[#0D9488]"
                  >
                    Send Another Message
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-6 space-y-5">
                <div>
                  <label
                    htmlFor="contact-topic"
                    className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]"
                  >
                    Topic
                  </label>
                  <select
                    id="contact-topic"
                    value={topic}
                    disabled={isSubmitting}
                    onChange={(e) => setTopic(e.target.value)}
                    className="mt-1.5 h-10 w-full rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-sm text-[#111827] dark:text-[#F3F4F6] focus:border-[#0D9488] dark:focus:border-[#2DD4BF] focus:outline-none disabled:opacity-60"
                  >
                    {topics.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]"
                    >
                      Name
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      disabled={isSubmitting}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your full name"
                      className="mt-1.5 h-10 w-full rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-sm text-[#111827] dark:text-[#F3F4F6] placeholder:text-[#9CA3AF] focus:border-[#0D9488] dark:focus:border-[#2DD4BF] focus:outline-none disabled:opacity-60"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]"
                    >
                      Email
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      required
                      disabled={isSubmitting}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@university.edu"
                      className="mt-1.5 h-10 w-full rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] px-3 text-sm text-[#111827] dark:text-[#F3F4F6] placeholder:text-[#9CA3AF] focus:border-[#0D9488] dark:focus:border-[#2DD4BF] focus:outline-none disabled:opacity-60"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-xs font-medium text-[#374151] dark:text-[#D1D5DB]"
                  >
                    Message
                  </label>
                  <textarea
                    id="contact-message"
                    rows={5}
                    required
                    disabled={isSubmitting}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share context about your lab, research paper, or project inquiry..."
                    className="mt-1.5 w-full rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0D1014] p-3 text-sm text-[#111827] dark:text-[#F3F4F6] placeholder:text-[#9CA3AF] focus:border-[#0D9488] dark:focus:border-[#2DD4BF] focus:outline-none disabled:opacity-60"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#111827] dark:bg-[#0D9488] px-6 py-2.5 text-xs font-medium text-white hover:bg-[#0D9488] dark:hover:bg-[#14B8A6] transition-colors disabled:opacity-60"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        <span>Submitting…</span>
                      </>
                    ) : (
                      <>
                        <Send className="h-3.5 w-3.5" />
                        <span>Submit Inquiry</span>
                      </>
                    )}
                  </button>

                  {targetEmail && (
                    <a
                      href={`mailto:${targetEmail}`}
                      className="text-xs text-[#6B7280] dark:text-[#9CA3AF] hover:text-[#0D9488] dark:hover:text-[#2DD4BF] break-all"
                    >
                      Or email <span className="font-mono break-all">{targetEmail}</span> directly
                    </a>
                  )}
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Academic & Organization Directory Sidebar */}
        <aside className="min-w-0 lg:col-span-4 space-y-6">
          {safeSameAs.length > 0 && (
            <div className="rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] p-6">
              <h2 className="font-serif text-lg font-semibold text-[#111827] dark:text-[#F9FAFB]">
                Verified Academic Links
              </h2>
              <ul className="mt-4 divide-y divide-[#E5E7EB] dark:divide-[#262D38] text-sm">
                {safeSameAs.map((link) => (
                  <li
                    key={`${link.label}-${link.url}`}
                    className="py-2.5 first:pt-0 last:pb-0"
                  >
                    <a
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between text-[#374151] dark:text-[#D1D5DB] hover:text-[#0D9488] dark:hover:text-[#2DD4BF] transition-colors"
                    >
                      <span>{link.label}</span>
                      <ArrowUpRight className="h-4 w-4" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] p-6 text-xs leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">
            <p className="font-semibold text-[#111827] dark:text-[#F9FAFB]">
              Availability &amp; Time Zone
            </p>
            <p className="mt-1.5">
              Based in {contactSettings.location}. {contactSettings.responseNote}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
