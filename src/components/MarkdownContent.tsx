import { Fragment, useState } from 'react';
import { Check, Code2, Copy } from 'lucide-react';
import { sanitizeImageUrl } from '../utils/url';

export interface MarkdownHeading {
  id: string;
  label: string;
  level: 2 | 3;
}

type ParsedBlock =
  | { type: 'heading'; level: 2 | 3; text: string; id: string }
  | { type: 'paragraph'; text: string }
  | { type: 'image'; alt: string; url: string }
  | { type: 'blockquote'; lines: string[] }
  | { type: 'list'; ordered: boolean; items: string[] }
  | { type: 'code'; language: string; code: string }
  | { type: 'table'; headers: string[]; rows: string[][] };

function slugify(text: string, index: number): string {
  const base = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base ? `sec-${base}-${index}` : `sec-heading-${index}`;
}

function parseMarkdown(raw: string): ParsedBlock[] {
  const lines = raw.replace(/\r\n/g, '\n').split('\n');
  const blocks: ParsedBlock[] = [];
  let i = 0;
  let headingIdx = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith('```')) {
      const language = trimmed.slice(3).trim() || 'text';
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++; // skip closing fence
      blocks.push({ type: 'code', language, code: codeLines.join('\n') });
      continue;
    }

    // Standalone Markdown image: ![caption](https://...)
    const imgMatch = trimmed.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (imgMatch) {
      blocks.push({
        type: 'image',
        alt: imgMatch[1].trim(),
        url: imgMatch[2].trim(),
      });
      i++;
      continue;
    }

    // Headings (## or ###)
    const headingMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      const level: 2 | 3 = headingMatch[1].length >= 3 ? 3 : 2;
      const text = headingMatch[2].trim();
      blocks.push({
        type: 'heading',
        level,
        text,
        id: slugify(text, headingIdx++),
      });
      i++;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      blocks.push({ type: 'blockquote', lines: quoteLines });
      continue;
    }

    // Markdown pipe table
    if (
      trimmed.includes('|') &&
      i + 1 < lines.length &&
      /^\s*\|?[\s:-]+\|[\s|:-]*$/.test(lines[i + 1])
    ) {
      const splitRow = (rowLine: string) =>
        rowLine
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((cell) => cell.trim());

      const headers = splitRow(trimmed);
      i += 2; // skip header and separator
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().includes('|')) {
        rows.push(splitRow(lines[i]));
        i++;
      }
      blocks.push({ type: 'table', headers, rows });
      continue;
    }

    // Unordered list
    if (/^[-*+]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*+]\s+/, ''));
        i++;
      }
      blocks.push({ type: 'list', ordered: false, items });
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i++;
      }
      blocks.push({ type: 'list', ordered: true, items });
      continue;
    }

    // Standard paragraph
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !lines[i].trim().startsWith('```') &&
      !lines[i].trim().startsWith('#') &&
      !lines[i].trim().startsWith('>') &&
      !/^!\[[^\]]*\]\([^)]+\)$/.test(lines[i].trim()) &&
      !/^[-*+]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    blocks.push({ type: 'paragraph', text: paraLines.join(' ') });
  }

  return blocks;
}

export function extractHeadingsFromMarkdown(content: string): MarkdownHeading[] {
  return parseMarkdown(content)
    .filter((b): b is Extract<ParsedBlock, { type: 'heading' }> => b.type === 'heading')
    .map((b) => ({ id: b.id, label: b.text, level: b.level }));
}

function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/**
 * Safely renders inline Markdown (**bold**, *italic*, `code`, [link](https://...))
 * using pure React elements — zero dangerouslySetInnerHTML.
 */
function renderInline(text: string): React.ReactNode[] {
  const tokenRegex =
    /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  const parts = text.split(tokenRegex);

  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong
          key={idx}
          className="font-semibold text-[#111827] dark:text-[#F9FAFB]"
        >
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return (
        <em key={idx} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={idx}
          className="rounded bg-[#F2EFE9] dark:bg-[#1C2330] px-1.5 py-0.5 font-mono text-[0.86em] text-[#0D9488] dark:text-[#2DD4BF] break-words"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (linkMatch) {
      const [, label, href] = linkMatch;
      if (isSafeHttpUrl(href)) {
        return (
          <a
            key={idx}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#0D9488] dark:text-[#2DD4BF] underline underline-offset-4 hover:opacity-80 break-words"
          >
            {label}
          </a>
        );
      }
      return <Fragment key={idx}>{label}</Fragment>;
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
}

function MarkdownFigureImage({ src, alt }: { src: string; alt: string }) {
  const [loaded, setLoaded] = useState(false);

  return (
    <figure className="my-8 max-w-full">
      <div className="relative overflow-hidden rounded-sm border border-[#E5E7EB] dark:border-[#262D38] bg-[#F1EFE9] dark:bg-[#161C24]">
        {!loaded && (
          <div
            aria-hidden="true"
            className="aspect-[16/9] w-full animate-pulse bg-[#EAE6DC] dark:bg-[#1B222D]"
          />
        )}
        <img
          src={src}
          alt={alt || 'Article illustration'}
          referrerPolicy="no-referrer"
          loading="lazy"
          decoding="async"
          onLoad={() => setLoaded(true)}
          className={`w-full object-cover transition-opacity duration-500 ${
            loaded ? 'opacity-100' : 'opacity-0 absolute inset-0 h-full'
          }`}
        />
      </div>
      {alt && (
        <figcaption className="mt-2.5 text-center text-xs text-[#6B7280] dark:text-[#9CA3AF]">
          {alt}
        </figcaption>
      )}
    </figure>
  );
}

interface MarkdownContentProps {
  content: string;
  disableDropcap?: boolean;
}

export function MarkdownContent({
  content,
  disableDropcap = false,
}: MarkdownContentProps) {
  const [copiedCodeIdx, setCopiedCodeIdx] = useState<number | null>(null);
  const blocks = parseMarkdown(content);
  let renderedFirstParagraph = false;

  const handleCopyCode = async (code: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      const el = document.createElement('textarea');
      el.value = code;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    setCopiedCodeIdx(idx);
    setTimeout(() => setCopiedCodeIdx(null), 2000);
  };

  if (blocks.length === 0) {
    return (
      <p className="my-6 text-sm italic text-[#6B7280] dark:text-[#9CA3AF]">
        No body content has been added to this publication yet.
      </p>
    );
  }

  return (
    <div>
      {blocks.map((block, index) => {
        switch (block.type) {
          case 'heading':
            if (block.level === 2) {
              return (
                <h2
                  key={block.id}
                  id={block.id}
                  className="scroll-mt-28 mt-10 mb-4 font-serif text-2xl sm:text-[1.65rem] font-semibold leading-snug text-[#111827] dark:text-[#F9FAFB]"
                >
                  {block.text}
                </h2>
              );
            }
            return (
              <h3
                key={block.id}
                id={block.id}
                className="scroll-mt-28 mt-8 mb-3 font-serif text-xl font-semibold leading-snug text-[#111827] dark:text-[#F9FAFB]"
              >
                {block.text}
              </h3>
            );

          case 'paragraph': {
            const useDropCap = !disableDropcap && !renderedFirstParagraph;
            renderedFirstParagraph = true;
            return (
              <p
                key={index}
                className={`my-5 text-[16px] sm:text-[17px] leading-[1.82] text-[#1F2937] dark:text-[#D1D5DB] break-words ${
                  useDropCap ? 'editorial-dropcap' : ''
                }`}
              >
                {renderInline(block.text)}
              </p>
            );
          }

          case 'image': {
            const safeImg = sanitizeImageUrl(block.url);
            if (!safeImg) return null;
            return <MarkdownFigureImage key={index} src={safeImg} alt={block.alt} />;
          }

          case 'blockquote':
            return (
              <figure
                key={index}
                className="my-9 border-y border-[#E5E7EB] dark:border-[#262D38] py-7 px-2 sm:px-6 text-center"
              >
                <blockquote className="font-serif text-xl sm:text-2xl italic leading-relaxed text-[#111827] dark:text-[#F3F4F6]">
                  “{block.lines.join(' ')}”
                </blockquote>
              </figure>
            );

          case 'list':
            if (block.ordered) {
              return (
                <ol
                  key={index}
                  className="my-6 space-y-3 pl-5 list-decimal text-[16px] leading-[1.75] text-[#1F2937] dark:text-[#D1D5DB] marker:font-mono marker:text-xs marker:font-semibold marker:text-[#0D9488] dark:marker:text-[#2DD4BF]"
                >
                  {block.items.map((item, i) => (
                    <li key={i} className="pl-1.5">
                      {renderInline(item)}
                    </li>
                  ))}
                </ol>
              );
            }
            return (
              <ul
                key={index}
                className="my-6 space-y-3 pl-5 list-disc text-[16px] leading-[1.75] text-[#1F2937] dark:text-[#D1D5DB] marker:text-[#0D9488] dark:marker:text-[#2DD4BF]"
              >
                {block.items.map((item, i) => (
                  <li key={i} className="pl-1.5">
                    {renderInline(item)}
                  </li>
                ))}
              </ul>
            );

          case 'table':
            return (
              <div
                key={index}
                className="my-9 max-w-full overflow-x-auto rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#FFFFFF] dark:bg-[#141920]"
              >
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E5E7EB] dark:border-[#262D38] bg-[#FAF9F6] dark:bg-[#0F131A]">
                      {block.headers.map((header, i) => (
                        <th
                          key={i}
                          className="px-4 py-3 text-xs font-semibold text-[#111827] dark:text-[#F9FAFB] whitespace-nowrap"
                        >
                          {header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E7EB] dark:divide-[#262D38]">
                    {block.rows.map((row, rIdx) => (
                      <tr
                        key={rIdx}
                        className="hover:bg-[#FAF9F6]/70 dark:hover:bg-white/[0.02] transition-colors"
                      >
                        {row.map((cell, cIdx) => (
                          <td
                            key={cIdx}
                            className={`px-4 py-3 tabular-nums ${
                              cIdx === 0
                                ? 'font-medium text-[#111827] dark:text-[#F3F4F6]'
                                : 'text-[#374151] dark:text-[#D1D5DB]'
                            }`}
                          >
                            {renderInline(cell)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );

          case 'code':
            return (
              <div
                key={index}
                className="my-8 max-w-full overflow-hidden rounded-md border border-[#E5E7EB] dark:border-[#262D38] bg-[#111827] text-[#F3F4F6]"
              >
                <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-[#0B0F17] px-4 py-2.5 text-xs">
                  <div className="flex min-w-0 items-center gap-2 font-mono text-[#9CA3AF]">
                    <Code2 className="h-3.5 w-3.5 shrink-0 text-[#2DD4BF]" />
                    <span className="truncate">{block.language}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyCode(block.code, index)}
                    className="inline-flex min-h-[32px] shrink-0 items-center gap-1.5 rounded px-2 py-1 font-sans text-xs font-medium text-[#D1D5DB] hover:bg-white/10 hover:text-white transition-colors"
                  >
                    {copiedCodeIdx === index ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#2DD4BF]" />
                        <span className="text-[#2DD4BF]">Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="max-w-full overflow-x-auto p-4 sm:p-5 font-mono text-[13px] leading-relaxed text-[#E5E7EB]">
                  <code>{block.code}</code>
                </pre>
              </div>
            );
        }
      })}
    </div>
  );
}
