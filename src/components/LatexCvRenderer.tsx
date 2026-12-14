import React, { useMemo } from 'react';
import { sanitizeHref } from '../utils/url';

interface LatexCvRendererProps {
  source: string;
}

/**
 * Extracts a balanced `{ ... }` argument starting at `startIndex` (which must point to `{`).
 * Returns `{ content, endIndex }` where `endIndex` is the index immediately after `}`.
 */
function readBraceGroup(
  text: string,
  startIndex: number
): { content: string; endIndex: number } | null {
  let i = startIndex;
  while (i < text.length && /\s/.test(text[i])) i++;
  if (text[i] !== '{') return null;

  let depth = 0;
  let content = '';
  for (let pos = i; pos < text.length; pos++) {
    const ch = text[pos];
    if (ch === '\\' && pos + 1 < text.length) {
      if (depth > 0) {
        content += ch + text[pos + 1];
      }
      pos++;
      continue;
    }
    if (ch === '{') {
      if (depth > 0) content += ch;
      depth++;
    } else if (ch === '}') {
      depth--;
      if (depth === 0) {
        return { content, endIndex: pos + 1 };
      }
      content += ch;
    } else if (depth > 0) {
      content += ch;
    }
  }
  return null;
}

/**
 * Strips unescaped `%` LaTeX comments line-by-line while keeping `\%`.
 */
function stripLatexComments(raw: string): string {
  return raw
    .split('\n')
    .map((line) => {
      let out = '';
      for (let i = 0; i < line.length; i++) {
        if (line[i] === '\\' && i + 1 < line.length) {
          out += line[i] + line[i + 1];
          i++;
          continue;
        }
        if (line[i] === '%') {
          break;
        }
        out += line[i];
      }
      return out;
    })
    .join('\n');
}

/**
 * Strips LaTeX preamble (`\documentclass...` up to `\begin{document}`) and `\end{document}`.
 */
function extractDocumentBody(raw: string): string {
  const cleaned = stripLatexComments(raw);
  const beginIdx = cleaned.indexOf('\\begin{document}');
  let body =
    beginIdx !== -1 ? cleaned.slice(beginIdx + '\\begin{document}'.length) : cleaned;
  const endIdx = body.lastIndexOf('\\end{document}');
  if (endIdx !== -1) {
    body = body.slice(0, endIdx);
  }
  return body.trim();
}

/**
 * Normalizes plain LaTeX typographic sequences outside of commands.
 */
function normalizePlainText(text: string): string {
  return text
    .replace(/---/g, '—')
    .replace(/--/g, '–')
    .replace(/``/g, '“')
    .replace(/''/g, '”')
    .replace(/~/g, '\u00A0');
}

/**
 * Safely renders inline LaTeX commands into React nodes without any HTML injection.
 * Supports: \textbf{}, \textit{}, \emph{}, \texttt{}, \underline{}, \textsc{},
 * \href{url}{label}, \url{url}, font size groups ({\LARGE ...}, {\small ...}),
 * line breaks (\\), and common LaTeX escapes/symbols.
 */
function renderInlineLatex(input: string, keyPrefix = 'in'): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  let textBuf = '';
  let i = 0;
  let k = 0;

  const flushText = () => {
    if (textBuf) {
      nodes.push(
        <React.Fragment key={`${keyPrefix}-t-${k++}`}>
          {normalizePlainText(textBuf)}
        </React.Fragment>
      );
      textBuf = '';
    }
  };

  while (i < input.length) {
    const ch = input[i];

    // Scoped group e.g. {\LARGE \textbf{Name}} or {\small ...}
    if (ch === '{') {
      const grp = readBraceGroup(input, i);
      if (grp) {
        flushText();
        let inner = grp.content.trim();
        let sizeClass = '';
        if (/^\\(Huge|huge|LARGE)\b/.test(inner)) {
          sizeClass = 'text-2xl sm:text-[1.85rem] leading-tight tracking-tight';
          inner = inner.replace(/^\\(Huge|huge|LARGE)\b\s*/, '');
        } else if (/^\\Large\b/.test(inner)) {
          sizeClass = 'text-xl leading-snug';
          inner = inner.replace(/^\\Large\b\s*/, '');
        } else if (/^\\large\b/.test(inner)) {
          sizeClass = 'text-base';
          inner = inner.replace(/^\\large\b\s*/, '');
        } else if (/^\\(small|footnotesize|scriptsize)\b/.test(inner)) {
          sizeClass = 'text-[12.5px]';
          inner = inner.replace(/^\\(small|footnotesize|scriptsize)\b\s*/, '');
        } else if (/^\\bfseries\b/.test(inner)) {
          sizeClass = 'font-bold';
          inner = inner.replace(/^\\bfseries\b\s*/, '');
        } else if (/^\\itshape\b/.test(inner)) {
          sizeClass = 'italic';
          inner = inner.replace(/^\\itshape\b\s*/, '');
        } else if (/^\\scshape\b/.test(inner)) {
          sizeClass = 'uppercase tracking-[0.06em] text-[0.92em]';
          inner = inner.replace(/^\\scshape\b\s*/, '');
        }

        const rendered = renderInlineLatex(inner, `${keyPrefix}-g${k++}`);
        if (sizeClass) {
          nodes.push(
            <span key={`${keyPrefix}-sp-${k++}`} className={sizeClass}>
              {rendered}
            </span>
          );
        } else {
          nodes.push(
            <React.Fragment key={`${keyPrefix}-fr-${k++}`}>
              {rendered}
            </React.Fragment>
          );
        }
        i = grp.endIndex;
        continue;
      }
    }

    if (ch === '\\') {
      // Explicit line break \\ (with optional [spacing])
      if (input[i + 1] === '\\') {
        flushText();
        nodes.push(<br key={`${keyPrefix}-br-${k++}`} />);
        i += 2;
        if (input[i] === '[') {
          const closeBracket = input.indexOf(']', i);
          if (closeBracket !== -1) i = closeBracket + 1;
        }
        continue;
      }

      // Escaped single symbols: \& \% \$ \# \_ \{ \}
      const next = input[i + 1];
      if (next && '&%$#_{}'.includes(next)) {
        textBuf += next;
        i += 2;
        continue;
      }

      // Command name
      const cmdMatch = input.slice(i + 1).match(/^([a-zA-Z]+)\*?/);
      if (cmdMatch) {
        const cmd = cmdMatch[1];
        let afterCmd = i + 1 + cmdMatch[0].length;

        // Symbol macros
        if (cmd === 'cdot') {
          textBuf += ' · ';
          i = afterCmd;
          continue;
        }
        if (cmd === 'bullet' || cmd === 'textbullet') {
          textBuf += ' • ';
          i = afterCmd;
          continue;
        }
        if (cmd === 'textbar') {
          textBuf += ' | ';
          i = afterCmd;
          continue;
        }
        if (cmd === 'quad' || cmd === 'qquad') {
          textBuf += '  ';
          i = afterCmd;
          continue;
        }
        if (cmd === 'LaTeX') {
          textBuf += 'LaTeX';
          i = afterCmd;
          continue;
        }
        if (cmd === 'textbackslash') {
          const optEmpty = readBraceGroup(input, afterCmd);
          textBuf += '\\';
          i = optEmpty ? optEmpty.endIndex : afterCmd;
          continue;
        }
        if (cmd === 'textasciitilde') {
          const optEmpty = readBraceGroup(input, afterCmd);
          textBuf += '~';
          i = optEmpty ? optEmpty.endIndex : afterCmd;
          continue;
        }
        if (cmd === 'textasciicircum') {
          const optEmpty = readBraceGroup(input, afterCmd);
          textBuf += '^';
          i = optEmpty ? optEmpty.endIndex : afterCmd;
          continue;
        }

        // Formatting macros with 1 brace argument
        if (
          cmd === 'textbf' ||
          cmd === 'textit' ||
          cmd === 'emph' ||
          cmd === 'texttt' ||
          cmd === 'underline' ||
          cmd === 'textsc'
        ) {
          const arg = readBraceGroup(input, afterCmd);
          if (arg) {
            flushText();
            const children = renderInlineLatex(arg.content, `${keyPrefix}-${cmd}-${k++}`);
            if (cmd === 'textbf') {
              nodes.push(
                <strong
                  key={`${keyPrefix}-b-${k++}`}
                  className="font-semibold text-[#111827] dark:text-[#F9FAFB] print:text-[#111827]"
                >
                  {children}
                </strong>
              );
            } else if (cmd === 'textit' || cmd === 'emph') {
              nodes.push(
                <em key={`${keyPrefix}-i-${k++}`} className="italic">
                  {children}
                </em>
              );
            } else if (cmd === 'texttt') {
              nodes.push(
                <code
                  key={`${keyPrefix}-tt-${k++}`}
                  className="font-mono text-[0.9em] text-[#1F2937] dark:text-[#E5E7EB]"
                >
                  {children}
                </code>
              );
            } else if (cmd === 'underline') {
              nodes.push(
                <span key={`${keyPrefix}-u-${k++}`} className="underline underline-offset-2">
                  {children}
                </span>
              );
            } else if (cmd === 'textsc') {
              nodes.push(
                <span
                  key={`${keyPrefix}-sc-${k++}`}
                  className="uppercase tracking-[0.06em] text-[0.92em]"
                >
                  {children}
                </span>
              );
            }
            i = arg.endIndex;
            continue;
          }
        }

        // \href{url}{label}
        if (cmd === 'href') {
          const urlArg = readBraceGroup(input, afterCmd);
          if (urlArg) {
            const labelArg = readBraceGroup(input, urlArg.endIndex);
            if (labelArg) {
              flushText();
              const safeUrl = sanitizeHref(urlArg.content.trim());
              const labelNodes = renderInlineLatex(
                labelArg.content,
                `${keyPrefix}-href-${k++}`
              );
              if (safeUrl) {
                const isExternal =
                  safeUrl.startsWith('http://') || safeUrl.startsWith('https://');
                nodes.push(
                  <a
                    key={`${keyPrefix}-a-${k++}`}
                    href={safeUrl}
                    target={isExternal ? '_blank' : undefined}
                    rel={isExternal ? 'noopener noreferrer' : undefined}
                    className="text-[#0F766E] dark:text-[#2DD4BF] print:text-[#111827] underline decoration-[#0D9488]/40 underline-offset-2 hover:decoration-[#0D9488] break-words"
                  >
                    {labelNodes}
                  </a>
                );
              } else {
                nodes.push(
                  <span key={`${keyPrefix}-a-plain-${k++}`}>{labelNodes}</span>
                );
              }
              i = labelArg.endIndex;
              continue;
            }
          }
        }

        // \url{url}
        if (cmd === 'url') {
          const urlArg = readBraceGroup(input, afterCmd);
          if (urlArg) {
            flushText();
            const rawUrl = urlArg.content.trim();
            const safeUrl = sanitizeHref(rawUrl);
            if (safeUrl) {
              nodes.push(
                <a
                  key={`${keyPrefix}-url-${k++}`}
                  href={safeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono text-[0.9em] text-[#0F766E] dark:text-[#2DD4BF] print:text-[#111827] underline underline-offset-2 break-all"
                >
                  {rawUrl.replace(/^https?:\/\//, '')}
                </a>
              );
            } else {
              nodes.push(
                <span key={`${keyPrefix}-url-plain-${k++}`} className="font-mono text-[0.9em] break-all">
                  {rawUrl}
                </span>
              );
            }
            i = urlArg.endIndex;
            continue;
          }
        }

        // Skip benign layout commands like \vspace{...}, \hspace{...}, \small, \noindent, \LARGE
        if (
          cmd === 'vspace' ||
          cmd === 'hspace' ||
          cmd === 'setlength' ||
          cmd === 'pagestyle'
        ) {
          const skipArg = readBraceGroup(input, afterCmd);
          i = skipArg ? skipArg.endIndex : afterCmd;
          if (cmd === 'setlength') {
            const skipArg2 = readBraceGroup(input, i);
            if (skipArg2) i = skipArg2.endIndex;
          }
          continue;
        }

        if (
          cmd === 'noindent' ||
          cmd === 'small' ||
          cmd === 'footnotesize' ||
          cmd === 'normalsize' ||
          cmd === 'large' ||
          cmd === 'Large' ||
          cmd === 'LARGE' ||
          cmd === 'centering'
        ) {
          i = afterCmd;
          while (i < input.length && input[i] === ' ') i++;
          continue;
        }

        // Fallback: skip unknown backslash command cleanly without rendering raw control word
        i = afterCmd;
        continue;
      }
    }

    textBuf += ch;
    i++;
  }

  flushText();
  return nodes;
}

/**
 * Renders a single line that may contain `\hfill` (splitting into left/right justified flex layout).
 */
function renderLatexLine(line: string, key: string): React.ReactNode {
  const trimmed = line.trim();
  if (!trimmed) return null;

  // Handle \hfill splitting (authentic LaTeX right-aligned dates / locations)
  if (trimmed.includes('\\hfill')) {
    const [left, ...rest] = trimmed.split('\\hfill');
    const right = rest.join(' ').trim();
    return (
      <div
        key={key}
        className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-0.5 sm:gap-4 min-w-0"
      >
        <div className="min-w-0 break-words">{renderInlineLatex(left.trim(), `${key}-l`)}</div>
        <div className="shrink-0 sm:text-right text-[12.5px] sm:text-[13px] text-[#374151] dark:text-[#CBD5E1] print:text-[#374151] tabular-nums break-words">
          {renderInlineLatex(right, `${key}-r`)}
        </div>
      </div>
    );
  }

  return <div key={key} className="min-w-0 break-words">{renderInlineLatex(trimmed, key)}</div>;
}

type LatexBlock =
  | { type: 'center'; lines: string[] }
  | { type: 'section'; title: string }
  | { type: 'subsection'; title: string }
  | { type: 'itemize'; ordered: boolean; items: string[] }
  | { type: 'rule' }
  | { type: 'paragraph'; lines: string[] };

/**
 * Parses sanitized LaTeX document body into structured academic CV blocks.
 */
function parseLatexBlocks(rawSource: string): LatexBlock[] {
  const body = extractDocumentBody(rawSource);
  const rawLines = body.split('\n');
  const blocks: LatexBlock[] = [];

  let i = 0;
  let paragraphLines: string[] = [];

  const flushParagraph = () => {
    if (paragraphLines.length > 0) {
      blocks.push({ type: 'paragraph', lines: paragraphLines });
      paragraphLines = [];
    }
  };

  while (i < rawLines.length) {
    const line = rawLines[i].trim();

    if (!line) {
      flushParagraph();
      i++;
      continue;
    }

    // \begin{center} ... \end{center}
    if (/^\\begin\{center\}/.test(line)) {
      flushParagraph();
      const centerLines: string[] = [];
      const remainder = line.replace(/^\\begin\{center\}/, '').trim();
      if (remainder && !remainder.includes('\\end{center}')) {
        centerLines.push(remainder);
      }
      i++;
      while (i < rawLines.length && !rawLines[i].includes('\\end{center}')) {
        const l = rawLines[i].trim();
        if (l) centerLines.push(l);
        i++;
      }
      i++; // skip \end{center}
      blocks.push({ type: 'center', lines: centerLines });
      continue;
    }

    // \begin{itemize} or \begin{enumerate}
    if (/^\\begin\{(itemize|enumerate)\}/.test(line)) {
      flushParagraph();
      const ordered = line.includes('enumerate');
      const endTag = ordered ? '\\end{enumerate}' : '\\end{itemize}';
      const items: string[] = [];
      let currentItem = '';
      i++;
      while (i < rawLines.length && !rawLines[i].includes(endTag)) {
        const l = rawLines[i].trim();
        if (!l) {
          i++;
          continue;
        }
        if (/^\\item\b/.test(l)) {
          if (currentItem) items.push(currentItem.trim());
          currentItem = l.replace(/^\\item(\[[^\]]*\])?\s*/, '');
        } else {
          currentItem = currentItem ? `${currentItem} ${l}` : l;
        }
        i++;
      }
      if (currentItem) items.push(currentItem.trim());
      i++; // skip \end{...}
      blocks.push({ type: 'itemize', ordered, items });
      continue;
    }

    // \section{...} or \section*{...}
    const secMatch = line.match(/^\\section\*?\s*/);
    if (secMatch) {
      const arg = readBraceGroup(line, secMatch[0].length);
      if (arg) {
        flushParagraph();
        blocks.push({ type: 'section', title: arg.content.trim() });
        i++;
        continue;
      }
    }

    // \subsection{...} or \subsection*{...}
    const subMatch = line.match(/^\\subsection\*?\s*/);
    if (subMatch) {
      const arg = readBraceGroup(line, subMatch[0].length);
      if (arg) {
        flushParagraph();
        blocks.push({ type: 'subsection', title: arg.content.trim() });
        i++;
        continue;
      }
    }

    // \hrule / \titlerule
    if (/^\\(hrule|titlerule|rule\{)/.test(line)) {
      flushParagraph();
      blocks.push({ type: 'rule' });
      i++;
      continue;
    }

    // Ignore stray \vspace or \noindent-only lines
    if (/^\\(vspace|bigskip|medskip|smallskip)\b/.test(line)) {
      flushParagraph();
      i++;
      continue;
    }

    paragraphLines.push(line);
    i++;
  }

  flushParagraph();
  return blocks;
}

/**
 * Renders raw LaTeX CV source into an authentic Overleaf / Computer Modern
 * academic Curriculum Vitae layout. Zero raw HTML injection.
 */
export function LatexCvRenderer({ source }: LatexCvRendererProps) {
  const blocks = useMemo(() => parseLatexBlocks(source), [source]);

  if (blocks.length === 0) {
    return (
      <div className="py-12 text-center text-sm text-[#6B7280] dark:text-[#9CA3AF]">
        No LaTeX CV content yet. Add sections with{' '}
        <code className="font-mono">\section*&#123;Education&#125;</code> in the Admin CV
        Builder.
      </div>
    );
  }

  return (
    <div className="latex-cv-paper max-w-full text-[14px] sm:text-[14.5px] leading-[1.52] text-[#1F2937] dark:text-[#E5E7EB] print:text-[#111827] space-y-4 break-words">
      {blocks.map((block, idx) => {
        if (block.type === 'center') {
          return (
            <header
              key={`center-${idx}`}
              className="text-center pb-3 border-b border-[#111827]/20 dark:border-[#4B5563]/60 print:border-[#111827]/30 space-y-1 break-words"
            >
              {block.lines.map((rawLine, lIdx) => {
                // Split explicit trailing \\ into clean vertical header rows
                const cleaned = rawLine.replace(/\\\\\s*(\[[^\]]*\])?$/, '').trim();
                if (!cleaned) return null;
                return (
                  <div
                    key={`c-${idx}-${lIdx}`}
                    className={
                      lIdx === 0
                        ? 'text-[#111827] dark:text-[#F9FAFB] print:text-[#111827] break-words'
                        : 'text-[12.5px] sm:text-[13px] text-[#374151] dark:text-[#CBD5E1] print:text-[#374151] break-words'
                    }
                  >
                    {renderInlineLatex(cleaned, `c-${idx}-${lIdx}`)}
                  </div>
                );
              })}
            </header>
          );
        }

        if (block.type === 'section') {
          return (
            <h2
              key={`sec-${idx}`}
              className="cv-latex-section-heading pt-2.5 pb-1 text-[13.5px] font-bold uppercase tracking-[0.11em] text-[#111827] dark:text-[#F9FAFB] print:text-[#111827] border-b-[1.5px] border-[#111827] dark:border-[#9CA3AF] print:border-[#111827]"
            >
              {renderInlineLatex(block.title, `sec-${idx}`)}
            </h2>
          );
        }

        if (block.type === 'subsection') {
          return (
            <h3
              key={`sub-${idx}`}
              className="pt-1.5 text-[14px] font-semibold text-[#111827] dark:text-[#F3F4F6] print:text-[#111827]"
            >
              {renderInlineLatex(block.title, `sub-${idx}`)}
            </h3>
          );
        }

        if (block.type === 'rule') {
          return (
            <hr
              key={`rule-${idx}`}
              className="border-t border-[#111827]/30 dark:border-[#4B5563]"
            />
          );
        }

        if (block.type === 'itemize') {
          const ListTag = block.ordered ? 'ol' : 'ul';
          return (
            <ListTag
              key={`list-${idx}`}
              className={`-mt-2 space-y-1.5 pl-5 ${
                block.ordered ? 'list-decimal' : 'list-disc'
              } marker:text-[#4B5563] dark:marker:text-[#9CA3AF] print:marker:text-[#111827]`}
            >
              {block.items.map((item, iIdx) => {
                // Split item lines by `\\` so `\hfill` inside the first line of an item aligns properly
                const segments = item.split(/\\\\(?:\[[^\]]*\])?/);
                return (
                  <li key={`item-${idx}-${iIdx}`} className="pl-0.5 space-y-0.5">
                    {segments.map((seg, sIdx) =>
                      renderLatexLine(seg, `li-${idx}-${iIdx}-${sIdx}`)
                    )}
                  </li>
                );
              })}
            </ListTag>
          );
        }

        // Standard paragraph block (each line separated cleanly; trailing \\ stripped)
        return (
          <div key={`p-${idx}`} className="space-y-0.5 cv-section">
            {block.lines.map((rawLine, lIdx) => {
              const cleaned = rawLine.replace(/\\\\\s*(\[[^\]]*\])?$/, '').trim();
              if (!cleaned) return null;
              return renderLatexLine(cleaned, `p-${idx}-${lIdx}`);
            })}
          </div>
        );
      })}
    </div>
  );
}
