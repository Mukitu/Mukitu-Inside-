import { Fragment, useEffect, useRef, type ReactNode } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

interface KatexFormulaProps {
  expression: string;
  displayMode?: boolean;
}

/**
 * Safe KaTeX renderer using DOM ref injection with `trust: false` (default)
 * so untrusted LaTeX commands cannot execute HTML/script payloads.
 */
export function KatexFormula({ expression, displayMode = false }: KatexFormulaProps) {
  const containerRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    try {
      katex.render(expression.trim(), el, {
        displayMode,
        throwOnError: false,
        strict: 'ignore',
        trust: false,
        errorColor: '#B91C1C',
      });
    } catch {
      el.textContent = expression;
    }
  }, [expression, displayMode]);

  return (
    <span
      ref={containerRef}
      className={
        displayMode
          ? 'block my-4 overflow-x-auto text-center max-w-full'
          : 'inline-block align-baseline'
      }
    />
  );
}

type InlineToken =
  | { type: 'text'; value: string }
  | { type: 'math'; value: string }
  | { type: 'code'; value: string }
  | { type: 'bold'; value: string }
  | { type: 'italic'; value: string };

function tokenizeInline(line: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  // Matches: $inline math$, \(inline math\), `code`, **bold**, *italic*
  const pattern =
    /(?<!\\)\$([^$\n]+?)(?<!\\)\$|\\\((.+?)\\\)|`([^`\n]+?)`|\*\*([^*\n]+?)\*\*|\*([^*\n]+?)\*/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(line)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: 'text', value: line.slice(lastIndex, match.index) });
    }
    if (match[1] !== undefined) {
      tokens.push({ type: 'math', value: match[1] });
    } else if (match[2] !== undefined) {
      tokens.push({ type: 'math', value: match[2] });
    } else if (match[3] !== undefined) {
      tokens.push({ type: 'code', value: match[3] });
    } else if (match[4] !== undefined) {
      tokens.push({ type: 'bold', value: match[4] });
    } else if (match[5] !== undefined) {
      tokens.push({ type: 'italic', value: match[5] });
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < line.length) {
    tokens.push({ type: 'text', value: line.slice(lastIndex) });
  }
  return tokens;
}

function renderInline(line: string, keyPrefix: string): ReactNode[] {
  return tokenizeInline(line).map((tok, idx) => {
    const key = `${keyPrefix}-${idx}`;
    switch (tok.type) {
      case 'math':
        return <KatexFormula key={key} expression={tok.value} displayMode={false} />;
      case 'code':
        return (
          <code
            key={key}
            className="rounded bg-[#F3F4F6] px-1.5 py-0.5 font-mono text-[0.86em] text-[#111827]"
          >
            {tok.value}
          </code>
        );
      case 'bold':
        return (
          <strong key={key} className="font-semibold text-[#0F172A]">
            {tok.value}
          </strong>
        );
      case 'italic':
        return (
          <em key={key} className="italic">
            {tok.value}
          </em>
        );
      default:
        return <Fragment key={key}>{tok.value}</Fragment>;
    }
  });
}

type StudioBlock =
  | { type: 'heading'; level: 1 | 2 | 3; text: string }
  | { type: 'math_block'; expression: string }
  | { type: 'code_block'; language: string; code: string }
  | { type: 'blockquote'; lines: string[] }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: string[] }
  | { type: 'table'; headers: string[]; rows: string[][] }
  | { type: 'hr' }
  | { type: 'paragraph'; text: string };

function parseMarkdownTable(lines: string[]): { headers: string[]; rows: string[][] } | null {
  if (lines.length < 2) return null;
  const splitRow = (row: string) =>
    row
      .trim()
      .replace(/^\|/, '')
      .replace(/\|$/, '')
      .split('|')
      .map((cell) => cell.trim());

  const headers = splitRow(lines[0]);
  const sep = splitRow(lines[1]);
  if (headers.length === 0 || sep.length !== headers.length) return null;
  if (!sep.every((cell) => /^:?-{3,}:?$/.test(cell))) return null;

  const rows = lines.slice(2).map(splitRow);
  return { headers, rows };
}

export function parseStudioBlocks(content: string): StudioBlock[] {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: StudioBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith('```')) {
      const language = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      blocks.push({ type: 'code_block', language, code: codeLines.join('\n') });
      continue;
    }

    // Display math: $$...$$ (single line or multiline)
    if (trimmed.startsWith('$$')) {
      if (trimmed.length > 4 && trimmed.endsWith('$$')) {
        blocks.push({
          type: 'math_block',
          expression: trimmed.slice(2, -2).trim(),
        });
        i++;
        continue;
      }
      const mathLines: string[] = [trimmed.slice(2)];
      i++;
      while (i < lines.length) {
        const current = lines[i];
        const closeIdx = current.indexOf('$$');
        if (closeIdx !== -1) {
          mathLines.push(current.slice(0, closeIdx));
          i++;
          break;
        }
        mathLines.push(current);
        i++;
      }
      blocks.push({
        type: 'math_block',
        expression: mathLines.join('\n').trim(),
      });
      continue;
    }

    // Display math: \[ ... \]
    if (trimmed.startsWith('\\[')) {
      if (trimmed.endsWith('\\]') && trimmed.length > 4) {
        blocks.push({
          type: 'math_block',
          expression: trimmed.slice(2, -2).trim(),
        });
        i++;
        continue;
      }
      const mathLines: string[] = [trimmed.slice(2)];
      i++;
      while (i < lines.length) {
        const current = lines[i];
        const closeIdx = current.indexOf('\\]');
        if (closeIdx !== -1) {
          mathLines.push(current.slice(0, closeIdx));
          i++;
          break;
        }
        mathLines.push(current);
        i++;
      }
      blocks.push({
        type: 'math_block',
        expression: mathLines.join('\n').trim(),
      });
      continue;
    }

    // Display math environment: \begin{equation|align|aligned|gather|pmatrix|bmatrix|cases}
    const envMatch = trimmed.match(
      /^\\begin\{(equation\*?|align\*?|aligned|gather\*?|cases|pmatrix|bmatrix|vmatrix|matrix)\}/
    );
    if (envMatch) {
      const envName = envMatch[1];
      const endMarker = `\\end{${envName}}`;
      const mathLines: string[] = [rawLine];
      i++;
      if (!trimmed.includes(endMarker)) {
        while (i < lines.length) {
          mathLines.push(lines[i]);
          const foundEnd = lines[i].includes(endMarker);
          i++;
          if (foundEnd) break;
        }
      }
      blocks.push({
        type: 'math_block',
        expression: mathLines.join('\n').trim(),
      });
      continue;
    }

    // Horizontal rule
    if (/^(?:---|\*\*\*|___)$/.test(trimmed)) {
      blocks.push({ type: 'hr' });
      i++;
      continue;
    }

    // Headings
    const headingMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length as 1 | 2 | 3;
      blocks.push({ type: 'heading', level, text: headingMatch[2].trim() });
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

    // Markdown table
    if (
      trimmed.includes('|') &&
      i + 1 < lines.length &&
      /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(lines[i + 1])
    ) {
      const tableLines: string[] = [lines[i], lines[i + 1]];
      i += 2;
      while (i < lines.length && lines[i].trim().includes('|')) {
        tableLines.push(lines[i]);
        i++;
      }
      const parsedTable = parseMarkdownTable(tableLines);
      if (parsedTable) {
        blocks.push({ type: 'table', ...parsedTable });
        continue;
      }
    }

    // Unordered list
    if (/^[-*+]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*+]\s+/, ''));
        i++;
      }
      blocks.push({ type: 'ul', items });
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i++;
      }
      blocks.push({ type: 'ol', items });
      continue;
    }

    // Paragraph (join consecutive plain lines until blank line or block start)
    const paraLines: string[] = [trimmed];
    i++;
    while (i < lines.length) {
      const next = lines[i].trim();
      if (
        !next ||
        next.startsWith('#') ||
        next.startsWith('>') ||
        next.startsWith('```') ||
        next.startsWith('$$') ||
        next.startsWith('\\[') ||
        next.startsWith('\\begin{') ||
        /^[-*+]\s+/.test(next) ||
        /^\d+\.\s+/.test(next) ||
        /^(?:---|\*\*\*|___)$/.test(next)
      ) {
        break;
      }
      paraLines.push(next);
      i++;
    }
    blocks.push({ type: 'paragraph', text: paraLines.join(' ') });
  }

  return blocks;
}

interface AcademicBodyRendererProps {
  content: string;
  isThesis: boolean;
  twoColumn?: boolean;
  isResearchTwoCol?: boolean;
}

export function AcademicBodyRenderer({
  content,
  isThesis,
  twoColumn = false,
  isResearchTwoCol = false,
}: AcademicBodyRendererProps) {
  const blocks = parseStudioBlocks(content);

  if (blocks.length === 0) {
    return (
      <p className="italic text-[#94A3B8] text-[0.92em]">
        Begin writing in the editor to compose this page.
      </p>
    );
  }

  return (
    <div
      className={`${
        twoColumn ? 'space-y-2.5' : 'space-y-3.5'
      } text-[#111827]`}
    >
      {blocks.map((block, idx) => {
        const key = `blk-${idx}`;
        switch (block.type) {
          case 'heading':
            if (block.level === 1) {
              return (
                <h2
                  key={key}
                  className={
                    isResearchTwoCol
                      ? 'pt-2.5 pb-0.5 text-center text-[1.04em] font-bold uppercase tracking-[0.06em] text-[#0F172A] break-after-avoid'
                      : twoColumn
                        ? 'pt-2 text-[1.12em] font-bold tracking-tight text-[#0F172A] border-b border-[#E5E7EB] pb-0.5 break-after-avoid'
                        : 'pt-3 text-[1.32em] font-bold tracking-tight text-[#0F172A] border-b border-[#E5E7EB] pb-1 break-after-avoid'
                  }
                >
                  {renderInline(block.text, key)}
                </h2>
              );
            }
            if (block.level === 2) {
              return (
                <h3
                  key={key}
                  className={
                    isResearchTwoCol
                      ? 'pt-1.5 text-[0.99em] font-semibold italic text-[#0F172A] break-after-avoid'
                      : twoColumn
                        ? 'pt-1.5 text-[1.03em] font-bold text-[#0F172A] break-after-avoid'
                        : 'pt-2.5 text-[1.14em] font-bold text-[#0F172A] break-after-avoid'
                  }
                >
                  {renderInline(block.text, key)}
                </h3>
              );
            }
            return (
              <h4
                key={key}
                className={
                  twoColumn
                    ? 'pt-1 text-[0.96em] font-semibold italic text-[#1E293B] break-after-avoid'
                    : 'pt-1.5 text-[1.02em] font-semibold italic text-[#1E293B] break-after-avoid'
                }
              >
                {renderInline(block.text, key)}
              </h4>
            );

          case 'math_block':
            return (
              <div
                key={key}
                className={`break-inside-avoid ${
                  twoColumn ? 'my-2 text-[0.9em] overflow-x-auto' : 'my-3'
                }`}
              >
                <KatexFormula expression={block.expression} displayMode />
              </div>
            );

          case 'code_block':
            return (
              <pre
                key={key}
                className={`break-inside-avoid overflow-x-auto rounded border border-[#E2E8F0] bg-[#F8FAFC] font-mono leading-relaxed text-[#0F172A] ${
                  twoColumn ? 'my-2 p-2 text-[0.76em]' : 'my-3 p-3 text-[0.82em]'
                }`}
              >
                <code>{block.code}</code>
              </pre>
            );

          case 'blockquote':
            return (
              <blockquote
                key={key}
                className={
                  isResearchTwoCol
                    ? 'my-2 border-l-2 border-[#0F172A] pl-2.5 py-0.5 text-[0.92em] leading-[1.42] text-[#1E293B] break-inside-avoid text-justify hyphens-auto'
                    : 'my-3 rounded border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2.5 text-[0.94em] italic text-[#334155] break-inside-avoid'
                }
              >
                {block.lines.map((line, lIdx) => (
                  <p key={`${key}-q-${lIdx}`}>{renderInline(line, `${key}-q-${lIdx}`)}</p>
                ))}
              </blockquote>
            );

          case 'ul':
            return (
              <ul
                key={key}
                className={`list-disc break-inside-avoid ${
                  twoColumn ? 'pl-4 space-y-1' : 'pl-6 space-y-1.5'
                }`}
              >
                {block.items.map((item, iIdx) => (
                  <li key={`${key}-ul-${iIdx}`}>
                    {renderInline(item, `${key}-ul-${iIdx}`)}
                  </li>
                ))}
              </ul>
            );

          case 'ol':
            return (
              <ol
                key={key}
                className={`list-decimal break-inside-avoid ${
                  twoColumn ? 'pl-4 space-y-1' : 'pl-6 space-y-1.5'
                }`}
              >
                {block.items.map((item, iIdx) => (
                  <li key={`${key}-ol-${iIdx}`}>
                    {renderInline(item, `${key}-ol-${iIdx}`)}
                  </li>
                ))}
              </ol>
            );

          case 'table':
            return (
              <div
                key={key}
                className={`break-inside-avoid overflow-x-auto ${
                  twoColumn ? 'my-2.5' : 'my-4'
                }`}
              >
                <table
                  className={`w-full border-collapse tabular-nums ${
                    twoColumn ? 'text-[0.8em]' : 'text-[0.88em]'
                  }`}
                >
                  <thead>
                    <tr className="border-y-2 border-[#0F172A]">
                      {block.headers.map((h, hIdx) => (
                        <th
                          key={`${key}-th-${hIdx}`}
                          className={
                            twoColumn
                              ? 'px-1.5 py-1 text-left font-semibold text-[#0F172A]'
                              : 'px-2.5 py-1.5 text-left font-semibold text-[#0F172A]'
                          }
                        >
                          {renderInline(h, `${key}-th-${hIdx}`)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="border-b-2 border-[#0F172A] divide-y divide-[#E2E8F0]">
                    {block.rows.map((row, rIdx) => (
                      <tr key={`${key}-tr-${rIdx}`}>
                        {row.map((cell, cIdx) => (
                          <td
                            key={`${key}-td-${rIdx}-${cIdx}`}
                            className={
                              twoColumn
                                ? 'px-1.5 py-1 text-[#1E293B]'
                                : 'px-2.5 py-1.5 text-[#1E293B]'
                            }
                          >
                            {renderInline(cell, `${key}-td-${rIdx}-${cIdx}`)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );

          case 'hr':
            return (
              <hr key={key} className="my-3 border-t border-[#CBD5E1]" />
            );

          default:
            return (
              <p
                key={key}
                className={
                  twoColumn
                    ? 'text-justify hyphens-auto indent-4 first:indent-0'
                    : isThesis
                      ? 'text-justify hyphens-auto indent-6 first:indent-0'
                      : 'text-left'
                }
              >
                {renderInline(block.text, key)}
              </p>
            );
        }
      })}
    </div>
  );
}
