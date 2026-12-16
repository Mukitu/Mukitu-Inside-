import { Fragment, useEffect, useRef, type ReactNode } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import type {
  StudioFigureRef,
  StudioInputMode,
  StudioMediaRecord,
} from './types';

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
          ? 'block my-3 overflow-x-auto text-center max-w-full'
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
  | { type: 'italic'; value: string }
  | { type: 'underline'; value: string }
  | { type: 'smallcaps'; value: string }
  | { type: 'cite'; value: string };

function tokenizeStandardInline(line: string): InlineToken[] {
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

function unescapeLatexText(raw: string): string {
  return raw
    .replace(/\\textbackslash\{\}/g, '\\')
    .replace(/\\textasciitilde\{\}/g, '~')
    .replace(/\\textasciicircum\{\}/g, '^')
    .replace(/\\([&%$#_{}])/g, '$1')
    .replace(/~/g, '\u00A0')
    .replace(/---/g, '\u2014')
    .replace(/--/g, '\u2013')
    .replace(/``/g, '\u201C')
    .replace(/''/g, '\u201D')
    .replace(/\\noindent\b\s*/g, '')
    .replace(/\\label\{[^}]*\}/g, '')
    .replace(/\\vspace\*?\{[^}]*\}/g, '')
    .replace(/\\hspace\*?\{[^}]*\}/g, ' ')
    .replace(/\\par\b/g, ' ');
}

function tokenizeLatexInline(line: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  const pattern =
    /(?<!\\)\$([^$\n]+?)(?<!\\)\$|\\\((.+?)\\\)|\\textbf\{([^{}]*)\}|\\(?:textit|emph)\{([^{}]*)\}|\\texttt\{([^{}]*)\}|\\underline\{([^{}]*)\}|\\textsc\{([^{}]*)\}|\\cite(?:\[[^\]]*\])?\{([^{}]*)\}|\\ref\{([^{}]*)\}|\\eqref\{([^{}]*)\}/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(line)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({
        type: 'text',
        value: unescapeLatexText(line.slice(lastIndex, match.index)),
      });
    }
    if (match[1] !== undefined) {
      tokens.push({ type: 'math', value: match[1] });
    } else if (match[2] !== undefined) {
      tokens.push({ type: 'math', value: match[2] });
    } else if (match[3] !== undefined) {
      tokens.push({ type: 'bold', value: unescapeLatexText(match[3]) });
    } else if (match[4] !== undefined) {
      tokens.push({ type: 'italic', value: unescapeLatexText(match[4]) });
    } else if (match[5] !== undefined) {
      tokens.push({ type: 'code', value: unescapeLatexText(match[5]) });
    } else if (match[6] !== undefined) {
      tokens.push({ type: 'underline', value: unescapeLatexText(match[6]) });
    } else if (match[7] !== undefined) {
      tokens.push({ type: 'smallcaps', value: unescapeLatexText(match[7]) });
    } else if (match[8] !== undefined) {
      tokens.push({ type: 'cite', value: `[${match[8].trim()}]` });
    } else if (match[9] !== undefined) {
      tokens.push({ type: 'cite', value: match[9].trim() });
    } else if (match[10] !== undefined) {
      tokens.push({ type: 'cite', value: `(${match[10].trim()})` });
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < line.length) {
    tokens.push({
      type: 'text',
      value: unescapeLatexText(line.slice(lastIndex)),
    });
  }
  return tokens;
}

function renderInline(
  line: string,
  keyPrefix: string,
  inputMode: StudioInputMode
): ReactNode[] {
  const tokens =
    inputMode === 'latex'
      ? tokenizeLatexInline(line)
      : tokenizeStandardInline(line);

  return tokens.map((tok, idx) => {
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
      case 'underline':
        return (
          <span key={key} className="underline underline-offset-2">
            {tok.value}
          </span>
        );
      case 'smallcaps':
        return (
          <span key={key} className="uppercase tracking-[0.06em] text-[0.92em]">
            {tok.value}
          </span>
        );
      case 'cite':
        return (
          <span key={key} className="text-[#0F172A] font-medium">
            {tok.value}
          </span>
        );
      default:
        return <Fragment key={key}>{tok.value}</Fragment>;
    }
  });
}

export type StudioBlock =
  | { type: 'heading'; level: 1 | 2 | 3; text: string }
  | { type: 'math_block'; expression: string }
  | { type: 'code_block'; language: string; code: string }
  | { type: 'blockquote'; lines: string[] }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: string[] }
  | { type: 'table'; headers: string[]; rows: string[][]; caption?: string }
  | { type: 'figure'; mediaId: string; caption?: string }
  | { type: 'hr' }
  | { type: 'paragraph'; text: string };

/**
 * Extracts all studio-img:MEDIA_ID references embedded inline in page content
 * so StudioPageCanvas avoids duplicating inline figures in the trailing gallery.
 */
export function extractInlineMediaIds(content: string): Set<string> {
  const ids = new Set<string>();
  const regex = /studio-img:([a-zA-Z0-9_-]+)/g;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(content)) !== null) {
    ids.add(m[1]);
  }
  return ids;
}

function parseMarkdownTable(
  lines: string[]
): { headers: string[]; rows: string[][] } | null {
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

    // Inline uploaded studio image token: ![Caption](studio-img:img_xxx)
    const imgMatch = trimmed.match(/^!\[([^\]]*)\]\(studio-img:([a-zA-Z0-9_-]+)\)$/);
    if (imgMatch) {
      blocks.push({
        type: 'figure',
        caption: imgMatch[1].trim(),
        mediaId: imgMatch[2],
      });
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

    // Paragraph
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
        /^!\[([^\]]*)\]\(studio-img:[a-zA-Z0-9_-]+\)$/.test(next) ||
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

function stripLatexLineComment(line: string): string {
  let out = '';
  for (let i = 0; i < line.length; i++) {
    if (line[i] === '%' && (i === 0 || line[i - 1] !== '\\')) {
      break;
    }
    out += line[i];
  }
  return out;
}

function parseLatexTabular(
  rawBody: string,
  caption?: string
): { headers: string[]; rows: string[][]; caption?: string } | null {
  const tabMatch = rawBody.match(
    /\\begin\{tabular\*?\}(?:\{[^}]*\})?\{[^}]*\}([\s\S]*?)\\end\{tabular\*?\}/
  );
  const inner = (tabMatch ? tabMatch[1] : rawBody)
    .replace(/\\(?:toprule|midrule|bottomrule|hline|cline\{[^}]*\})/g, '')
    .trim();

  const rawRows = inner
    .split(/\\\\(?:\[[^\]]*\])?/)
    .map((r) => r.replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  if (rawRows.length === 0) return null;

  const parsedRows = rawRows.map((row) =>
    row.split(/(?<!\\)&/).map((cell) => cell.trim())
  );

  const headers = parsedRows[0];
  const rows = parsedRows.slice(1);
  return { headers, rows, caption };
}

/**
 * Parses raw LaTeX authoring code into structured StudioBlocks so users writing
 * \section{}, \textbf{}, \begin{itemize}, \begin{equation}, \begin{table}, and
 * \includegraphics{studio-img:...} see crisp live academic typesetting.
 */
export function parseLatexBlocks(content: string): StudioBlock[] {
  const rawLines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: StudioBlock[] = [];
  let i = 0;

  const collectEnv = (envName: string, firstLine: string): string => {
    const endMarker = `\\end{${envName}}`;
    const collected: string[] = [firstLine];
    if (firstLine.includes(endMarker)) {
      return firstLine;
    }
    i++;
    while (i < rawLines.length) {
      const current = rawLines[i];
      collected.push(current);
      if (current.includes(endMarker)) {
        break;
      }
      i++;
    }
    return collected.join('\n');
  };

  while (i < rawLines.length) {
    const rawLine = rawLines[i];
    const cleanLine = stripLatexLineComment(rawLine);
    const trimmed = cleanLine.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Ignore harmless preamble / document-wrapper lines if pasted from Overleaf
    if (
      /^\\(?:documentclass|usepackage|begin\{document\}|end\{document\}|maketitle|centering|clearpage|newpage|balance|pagestyle|thispagestyle|title|author|date|renewcommand|titleformat|singlespacing|onehalfspacing|doublespacing|label|vspace|hspace)\b/.test(
        trimmed
      )
    ) {
      i++;
      continue;
    }

    // Inline Markdown image token (still honored if user switches modes)
    const mdImg = trimmed.match(/^!\[([^\]]*)\]\(studio-img:([a-zA-Z0-9_-]+)\)$/);
    if (mdImg) {
      blocks.push({ type: 'figure', caption: mdImg[1].trim(), mediaId: mdImg[2] });
      i++;
      continue;
    }

    // Standalone \includegraphics[...]{studio-img:...}
    const standaloneImg = trimmed.match(
      /^\\includegraphics(?:\[[^\]]*\])?\{studio-img:([a-zA-Z0-9_-]+)\}$/
    );
    if (standaloneImg) {
      blocks.push({ type: 'figure', mediaId: standaloneImg[1] });
      i++;
      continue;
    }

    // LaTeX sectioning commands
    const secMatch = trimmed.match(
      /^\\(chapter|section|subsection|subsubsection|paragraph)\*?\{([\s\S]+)\}$/
    );
    if (secMatch) {
      const cmd = secMatch[1];
      const level: 1 | 2 | 3 =
        cmd === 'chapter' || cmd === 'section'
          ? 1
          : cmd === 'subsection'
            ? 2
            : 3;
      blocks.push({ type: 'heading', level, text: secMatch[2].trim() });
      i++;
      continue;
    }

    // Display math $$...$$
    if (trimmed.startsWith('$$')) {
      if (trimmed.length > 4 && trimmed.endsWith('$$')) {
        blocks.push({ type: 'math_block', expression: trimmed.slice(2, -2).trim() });
        i++;
        continue;
      }
      const mathLines: string[] = [trimmed.slice(2)];
      i++;
      while (i < rawLines.length) {
        const cur = rawLines[i];
        const closeIdx = cur.indexOf('$$');
        if (closeIdx !== -1) {
          mathLines.push(cur.slice(0, closeIdx));
          i++;
          break;
        }
        mathLines.push(cur);
        i++;
      }
      blocks.push({ type: 'math_block', expression: mathLines.join('\n').trim() });
      continue;
    }

    // Display math \[ ... \]
    if (trimmed.startsWith('\\[')) {
      if (trimmed.endsWith('\\]') && trimmed.length > 4) {
        blocks.push({ type: 'math_block', expression: trimmed.slice(2, -2).trim() });
        i++;
        continue;
      }
      const mathLines: string[] = [trimmed.slice(2)];
      i++;
      while (i < rawLines.length) {
        const cur = rawLines[i];
        const closeIdx = cur.indexOf('\\]');
        if (closeIdx !== -1) {
          mathLines.push(cur.slice(0, closeIdx));
          i++;
          break;
        }
        mathLines.push(cur);
        i++;
      }
      blocks.push({ type: 'math_block', expression: mathLines.join('\n').trim() });
      continue;
    }

    // LaTeX environments
    const envStart = trimmed.match(/^\\begin\{([a-zA-Z*]+)\}/);
    if (envStart) {
      const envName = envStart[1];
      const fullEnv = collectEnv(envName, rawLine);
      i++;

      // Math environments
      if (
        /^(?:equation\*?|align\*?|aligned|gather\*?|cases|pmatrix|bmatrix|vmatrix|matrix)$/.test(
          envName
        )
      ) {
        blocks.push({ type: 'math_block', expression: fullEnv.trim() });
        continue;
      }

      // Verbatim / Code listings
      if (envName === 'verbatim' || envName === 'lstlisting') {
        const inner = fullEnv
          .replace(new RegExp(`^\\s*\\\\begin\\{${envName}\\}(?:\\[[^\\]]*\\])?\\s*`), '')
          .replace(new RegExp(`\\s*\\\\end\\{${envName}\\}\\s*$`), '');
        blocks.push({ type: 'code_block', language: '', code: inner });
        continue;
      }

      const innerNoComments = fullEnv
        .split('\n')
        .map(stripLatexLineComment)
        .join('\n')
        .replace(
          new RegExp(`^\\s*\\\\begin\\{${envName.replace('*', '\\*')}\\}(?:\\[[^\\]]*\\])?`),
          ''
        )
        .replace(
          new RegExp(`\\\\end\\{${envName.replace('*', '\\*')}\\}\\s*$`),
          ''
        )
        .trim();

      // Abstract environment
      if (envName === 'abstract') {
        blocks.push({
          type: 'blockquote',
          lines: [`\\textbf{Abstract—} ${innerNoComments.replace(/\s+/g, ' ')}`],
        });
        continue;
      }

      // Quote environment
      if (envName === 'quote' || envName === 'quotation') {
        const qLines = innerNoComments
          .split(/\n{2,}/)
          .map((l) => l.replace(/\s+/g, ' ').trim())
          .filter(Boolean);
        blocks.push({ type: 'blockquote', lines: qLines });
        continue;
      }

      // Itemize / Enumerate lists
      if (envName === 'itemize' || envName === 'enumerate') {
        const items = innerNoComments
          .split(/\\item(?:\[[^\]]*\])?\s+/)
          .map((item) => item.replace(/\s+/g, ' ').trim())
          .filter(Boolean);
        if (items.length > 0) {
          blocks.push({
            type: envName === 'itemize' ? 'ul' : 'ol',
            items,
          });
        }
        continue;
      }

      // Figure environment
      if (envName === 'figure' || envName === 'figure*') {
        const imgMatch = innerNoComments.match(
          /\\includegraphics(?:\[[^\]]*\])?\{studio-img:([a-zA-Z0-9_-]+)\}/
        );
        const capMatch = innerNoComments.match(/\\caption\{([\s\S]*?)\}/);
        if (imgMatch) {
          blocks.push({
            type: 'figure',
            mediaId: imgMatch[1],
            caption: capMatch ? capMatch[1].trim() : undefined,
          });
        } else if (capMatch) {
          blocks.push({
            type: 'blockquote',
            lines: [`\\textbf{Figure:} ${capMatch[1].trim()}`],
          });
        }
        continue;
      }

      // Table / Tabular environment
      if (
        envName === 'table' ||
        envName === 'table*' ||
        envName === 'tabular' ||
        envName === 'tabular*'
      ) {
        const capMatch = innerNoComments.match(/\\caption\{([\s\S]*?)\}/);
        const parsedTable = parseLatexTabular(
          envName.startsWith('tabular') ? fullEnv : innerNoComments,
          capMatch ? capMatch[1].trim() : undefined
        );
        if (parsedTable) {
          blocks.push({ type: 'table', ...parsedTable });
        }
        continue;
      }

      // Generic fallback for unknown environments: treat inner text as paragraph
      if (innerNoComments) {
        blocks.push({
          type: 'paragraph',
          text: innerNoComments.replace(/\s+/g, ' '),
        });
      }
      continue;
    }

    // Horizontal rule
    if (/^\\(?:hrule|noindent\\rule)/.test(trimmed)) {
      blocks.push({ type: 'hr' });
      i++;
      continue;
    }

    // Paragraph (join consecutive lines until blank line or LaTeX block start)
    const paraLines: string[] = [trimmed];
    i++;
    while (i < rawLines.length) {
      const next = stripLatexLineComment(rawLines[i]).trim();
      if (
        !next ||
        next.startsWith('$$') ||
        next.startsWith('\\[') ||
        /^\\(?:begin|chapter|section|subsection|subsubsection|paragraph|includegraphics|documentclass|usepackage|end\{document\})\b/.test(
          next
        ) ||
        /^!\[([^\]]*)\]\(studio-img:[a-zA-Z0-9_-]+\)$/.test(next)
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
  inputMode?: StudioInputMode;
  mediaMap?: Record<string, StudioMediaRecord>;
  figures?: StudioFigureRef[];
  pageNumber?: number;
}

export function AcademicBodyRenderer({
  content,
  isThesis,
  twoColumn = false,
  isResearchTwoCol = false,
  inputMode = 'standard',
  mediaMap = {},
  figures = [],
  pageNumber = 1,
}: AcademicBodyRendererProps) {
  const blocks =
    inputMode === 'latex' ? parseLatexBlocks(content) : parseStudioBlocks(content);

  if (blocks.length === 0) {
    return (
      <p className="italic text-[#94A3B8] text-[0.92em]">
        {inputMode === 'latex'
          ? 'Write LaTeX code (e.g., \\section{Introduction}, \\textbf{bold}, \\begin{equation}...) to preview.'
          : 'Begin writing in the editor to compose this page.'}
      </p>
    );
  }

  let inlineFigCounter = 0;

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
                  {renderInline(block.text, key, inputMode)}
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
                  {renderInline(block.text, key, inputMode)}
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
                {renderInline(block.text, key, inputMode)}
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
                  <p key={`${key}-q-${lIdx}`}>
                    {renderInline(line, `${key}-q-${lIdx}`, inputMode)}
                  </p>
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
                    {renderInline(item, `${key}-ul-${iIdx}`, inputMode)}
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
                    {renderInline(item, `${key}-ol-${iIdx}`, inputMode)}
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
                {block.caption && (
                  <p className="mb-1 text-center text-[0.82em] font-semibold text-[#0F172A]">
                    {renderInline(block.caption, `${key}-cap`, inputMode)}
                  </p>
                )}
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
                          {renderInline(h, `${key}-th-${hIdx}`, inputMode)}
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
                            {renderInline(cell, `${key}-td-${rIdx}-${cIdx}`, inputMode)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );

          case 'figure': {
            inlineFigCounter += 1;
            const figRef = figures.find((f) => f.mediaId === block.mediaId);
            const media = mediaMap[block.mediaId];
            const safeWidth = Math.min(100, Math.max(30, figRef?.widthPercent ?? 80));
            const spanAllColumns = twoColumn && safeWidth >= 80;
            const captionText = (figRef?.caption || block.caption || '').trim();
            const figureWidthStyle = twoColumn
              ? spanAllColumns
                ? { width: `${safeWidth}%` }
                : { width: '100%' }
              : { width: `${safeWidth}%` };

            return (
              <figure
                key={key}
                className={`mx-auto my-3 flex flex-col items-center break-inside-avoid ${
                  spanAllColumns ? 'studio-col-span-all' : ''
                }`}
                style={figureWidthStyle}
              >
                {media?.dataUrl ? (
                  <img
                    src={media.dataUrl}
                    alt={captionText || figRef?.fileName || `Figure ${inlineFigCounter}`}
                    className={`${
                      twoColumn && !spanAllColumns ? 'max-h-[250px]' : 'max-h-[390px]'
                    } w-full object-contain rounded border border-[#E2E8F0] bg-[#FFFFFF]`}
                  />
                ) : (
                  <div className="flex h-28 w-full items-center justify-center rounded border border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-3 text-center text-xs text-[#64748B]">
                    Local image unavailable (upload again from device)
                  </div>
                )}
                {captionText && (
                  <figcaption
                    className={`mt-1.5 text-center leading-snug text-[#334155] ${
                      twoColumn ? 'text-[11px]' : 'text-[12px]'
                    }`}
                  >
                    <span className="font-semibold text-[#0F172A]">
                      {isResearchTwoCol
                        ? `Fig. ${pageNumber}.${inlineFigCounter}.`
                        : `Figure ${pageNumber}.${inlineFigCounter}:`}
                    </span>{' '}
                    {renderInline(captionText, `${key}-fcap`, inputMode)}
                  </figcaption>
                )}
              </figure>
            );
          }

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
                {renderInline(block.text, key, inputMode)}
              </p>
            );
        }
      })}
    </div>
  );
}
