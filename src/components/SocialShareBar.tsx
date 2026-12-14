import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Link2 } from 'lucide-react';

const CANONICAL_ORIGIN = 'https://www.mukituinside.dev';

interface SocialShareBarProps {
  title: string;
  slug: string;
  label?: string;
  variant?: 'header' | 'footer';
}

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to legacy textarea copy
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.pointerEvents = 'none';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

function isMobileUserAgent(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Android|iPhone|iPad|iPod|IEMobile|Opera Mini|Mobile/i.test(
    navigator.userAgent
  );
}

function WhatsAppIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="h-[17px] w-[17px]"
    >
      <path
        fill="currentColor"
        d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2Zm5.76 14.01c-.24.68-1.41 1.3-1.95 1.38-.5.07-1.14.1-1.84-.12-.43-.14-.98-.32-1.69-.63-2.97-1.28-4.91-4.29-5.06-4.49-.15-.2-1.21-1.61-1.21-3.07 0-1.46.77-2.18 1.04-2.48.27-.3.59-.37.79-.37.2 0 .4 0 .57.01.18.01.43-.07.67.51.25.6.85 2.07.92 2.22.07.15.12.33.02.53-.1.2-.15.33-.3.5-.15.17-.31.39-.45.52-.15.15-.3.31-.13.61.17.3.77 1.27 1.65 2.06 1.14 1.01 2.09 1.33 2.39 1.48.3.15.47.12.64-.08.18-.2.74-.86.94-1.16.2-.3.4-.25.67-.15.27.1 1.73.82 2.03.97.3.15.5.22.57.35.07.12.07.72-.17 1.4Z"
      />
    </svg>
  );
}

function FacebookIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="h-[17px] w-[17px]"
    >
      <path
        fill="currentColor"
        d="M13.5 21.5v-8.2h2.76l.41-3.2H13.5V8.05c0-.93.26-1.56 1.59-1.56h1.7V3.63c-.3-.04-1.31-.13-2.48-.13-2.46 0-4.14 1.5-4.14 4.25v2.35H7.4v3.2h2.77v8.2h3.33Z"
      />
    </svg>
  );
}

function MessengerIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="h-[17px] w-[17px]"
    >
      <path
        fill="currentColor"
        d="M12 2.2C6.48 2.2 2 6.32 2 11.4c0 2.9 1.46 5.49 3.74 7.18v3.22l3.11-1.71c.99.27 2.05.42 3.15.42 5.52 0 10-4.12 10-9.2S17.52 2.2 12 2.2Zm1.04 12.39-2.55-2.72-4.97 2.72 5.47-5.8 2.61 2.72 4.91-2.72-5.47 5.8Z"
      />
    </svg>
  );
}

function XIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="h-[15px] w-[15px]"
    >
      <path
        fill="currentColor"
        d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.45-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77Z"
      />
    </svg>
  );
}

function LinkedInIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="h-[16px] w-[16px]"
    >
      <path
        fill="currentColor"
        d="M6.94 8.5H3.56V19.5H6.94V8.5ZM5.25 3.5A1.96 1.96 0 0 0 3.28 5.46c0 1.08.87 1.96 1.95 1.96h.02a1.96 1.96 0 1 0 0-3.92ZM20.72 13.06c0-3.38-1.8-4.95-4.21-4.95-1.94 0-2.81 1.07-3.3 1.82V8.5H9.83c.04.96 0 11 0 11h3.38v-6.14c0-.33.02-.66.12-.89.26-.66.86-1.34 1.86-1.34 1.31 0 1.84 1 1.84 2.47V19.5h3.38l.31-6.44Z"
      />
    </svg>
  );
}

export function SocialShareBar({
  title,
  slug,
  label = 'Share',
  variant = 'header',
}: SocialShareBarProps) {
  const [linkCopied, setLinkCopied] = useState(false);
  const [messengerCopied, setMessengerCopied] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  const linkTimerRef = useRef<number | null>(null);
  const messengerTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setIsMobile(isMobileUserAgent());
    return () => {
      if (linkTimerRef.current) window.clearTimeout(linkTimerRef.current);
      if (messengerTimerRef.current) window.clearTimeout(messengerTimerRef.current);
    };
  }, []);

  const canonicalUrl = useMemo(
    () => `${CANONICAL_ORIGIN}/post/${encodeURIComponent(slug)}`,
    [slug]
  );

  const shareUrls = useMemo(() => {
    const encodedUrl = encodeURIComponent(canonicalUrl);
    const encodedTitle = encodeURIComponent(title.trim());

    return {
      whatsapp: `https://api.whatsapp.com/send?text=${encodedTitle}%20%E2%80%94%20${encodedUrl}`,
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
      messengerMobile: `fb-messenger://share/?link=${encodedUrl}`,
      x: `https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`,
      linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
    };
  }, [canonicalUrl, title]);

  const handleCopyLink = async () => {
    const ok = await copyToClipboard(canonicalUrl);
    if (!ok) return;
    setLinkCopied(true);
    if (linkTimerRef.current) window.clearTimeout(linkTimerRef.current);
    linkTimerRef.current = window.setTimeout(() => setLinkCopied(false), 2000);
  };

  const handleDesktopMessengerShare = async () => {
    const ok = await copyToClipboard(canonicalUrl);
    if (!ok) return;
    setMessengerCopied(true);
    if (messengerTimerRef.current) window.clearTimeout(messengerTimerRef.current);
    messengerTimerRef.current = window.setTimeout(
      () => setMessengerCopied(false),
      2600
    );
  };

  const iconButtonBase =
    'inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] text-[#374151] dark:text-[#D1D5DB] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] dark:focus-visible:ring-[#2DD4BF]';

  return (
    <div
      role="group"
      aria-label="Share this post"
      className={`no-print flex flex-wrap items-center justify-between gap-3 ${
        variant === 'footer'
          ? 'mt-10 rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0F131A] px-4 py-3.5 sm:px-5'
          : 'mt-5 border-t border-[#E5E7EB]/80 dark:border-[#262D38]/80 pt-5'
      }`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-xs font-medium tracking-wide text-[#6B7280] dark:text-[#9CA3AF]">
          {label}
        </span>

        {/* 1. Copy Canonical Link */}
        <button
          type="button"
          onClick={handleCopyLink}
          aria-label="Copy share link"
          title="Copy canonical link"
          className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] dark:focus-visible:ring-[#2DD4BF] ${
            linkCopied
              ? 'border-[#0D9488] dark:border-[#2DD4BF] bg-[#0D9488]/10 dark:bg-[#2DD4BF]/10 text-[#0D9488] dark:text-[#2DD4BF]'
              : 'border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920] text-[#111827] dark:text-[#E5E7EB] hover:border-[#0D9488] dark:hover:border-[#2DD4BF] hover:text-[#0D9488] dark:hover:text-[#2DD4BF]'
          }`}
        >
          {linkCopied ? (
            <>
              <Check className="h-3.5 w-3.5" />
              <span>Copied!</span>
            </>
          ) : (
            <>
              <Link2 className="h-3.5 w-3.5" />
              <span>Share Link</span>
            </>
          )}
        </button>

        <span
          aria-hidden="true"
          className="hidden sm:inline-block h-5 w-px bg-[#E5E7EB] dark:bg-[#262D38] mx-0.5"
        />

        {/* 2. WhatsApp (Direct Mobile & Desktop Share) */}
        <a
          href={shareUrls.whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Share on WhatsApp"
          title="Share on WhatsApp"
          className={`${iconButtonBase} hover:border-[#16A34A] dark:hover:border-[#4ADE80] hover:text-[#15803D] dark:hover:text-[#4ADE80] hover:bg-[#16A34A]/5 dark:hover:bg-[#4ADE80]/10`}
        >
          <WhatsAppIcon />
        </a>

        {/* 3. Facebook (Direct Feed Share) */}
        <a
          href={shareUrls.facebook}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Share on Facebook"
          title="Share on Facebook"
          className={`${iconButtonBase} hover:border-[#1877F2] dark:hover:border-[#60A5FA] hover:text-[#1877F2] dark:hover:text-[#60A5FA] hover:bg-[#1877F2]/5 dark:hover:bg-[#60A5FA]/10`}
        >
          <FacebookIcon />
        </a>

        {/* 4. Messenger (Native Mobile App Deep Link / Desktop Clipboard Fallback) */}
        {isMobile ? (
          <a
            href={shareUrls.messengerMobile}
            aria-label="Share on Messenger"
            title="Share on Messenger"
            className={`${iconButtonBase} hover:border-[#0084FF] dark:hover:border-[#38BDF8] hover:text-[#0084FF] dark:hover:text-[#38BDF8] hover:bg-[#0084FF]/5 dark:hover:bg-[#38BDF8]/10`}
          >
            <MessengerIcon />
          </a>
        ) : (
          <button
            type="button"
            onClick={handleDesktopMessengerShare}
            aria-label="Share on Messenger"
            title="Share on Messenger (copies link to paste in Messenger)"
            className={`${iconButtonBase} ${
              messengerCopied
                ? 'border-[#0084FF] dark:border-[#38BDF8] text-[#0084FF] dark:text-[#38BDF8] bg-[#0084FF]/10 dark:bg-[#38BDF8]/10'
                : 'hover:border-[#0084FF] dark:hover:border-[#38BDF8] hover:text-[#0084FF] dark:hover:text-[#38BDF8] hover:bg-[#0084FF]/5 dark:hover:bg-[#38BDF8]/10'
            }`}
          >
            {messengerCopied ? (
              <Check className="h-4 w-4" />
            ) : (
              <MessengerIcon />
            )}
          </button>
        )}

        {/* 5. X / Twitter (Direct Post Intent) */}
        <a
          href={shareUrls.x}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Share on X"
          title="Share on X"
          className={`${iconButtonBase} hover:border-[#111827] dark:hover:border-[#F9FAFB] hover:text-[#111827] dark:hover:text-[#F9FAFB] hover:bg-[#111827]/5 dark:hover:bg-[#F9FAFB]/10`}
        >
          <XIcon />
        </a>

        {/* 6. LinkedIn (Direct Feed Post) */}
        <a
          href={shareUrls.linkedin}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Share on LinkedIn"
          title="Share on LinkedIn"
          className={`${iconButtonBase} hover:border-[#0A66C2] dark:hover:border-[#60A5FA] hover:text-[#0A66C2] dark:hover:text-[#60A5FA] hover:bg-[#0A66C2]/5 dark:hover:bg-[#60A5FA]/10`}
        >
          <LinkedInIcon />
        </a>
      </div>

      {/* Inline status feedback for desktop Messenger copy */}
      {messengerCopied && (
        <span
          role="status"
          aria-live="polite"
          className="text-xs font-medium text-[#0D9488] dark:text-[#2DD4BF]"
        >
          Link copied — paste in Messenger
        </span>
      )}
    </div>
  );
}
