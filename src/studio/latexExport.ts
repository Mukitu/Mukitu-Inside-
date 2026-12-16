import { extractInlineMediaIds, parseStudioBlocks } from './mathAndMarkdown';
import {
  getEffectiveColumnMode,
  type StudioFigureRef,
  type StudioPage,
  type StudioProject,
} from './types';

function escapeLatexPlain(text: string): string {
  return text
    .replace(/\\/g, '\\textbackslash{}')
    .replace(/([&%$#_{}])/g, '\\$1')
    .replace(/~/g, '\\textasciitilde{}')
    .replace(/\^/g, '\\textasciicircum{}');
}

function sanitizeImageFilename(name: string): string {
  return (name || 'figure.png').replace(/[^a-zA-Z0-9._-]/g, '_');
}

/**
 * Converts Markdown inline formatting + inline LaTeX math ($...$ / \(...\))
 * into clean compilable LaTeX while escaping non-math special characters.
 */
function convertInlineToLatex(line: string): string {
  const pattern =
    /(?<!\\)\$([^$\n]+?)(?<!\\)\$|\\\((.+?)\\\)|`([^`\n]+?)`|\*\*([^*\n]+?)\*\*|\*([^*\n]+?)\*/g;

  let out = '';
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(line)) !== null) {
    if (match.index > lastIndex) {
      out += escapeLatexPlain(line.slice(lastIndex, match.index));
    }
    if (match[1] !== undefined) {
      out += `$${match[1]}$`;
    } else if (match[2] !== undefined) {
      out += `\\(${match[2]}\\)`;
    } else if (match[3] !== undefined) {
      out += `\\texttt{${escapeLatexPlain(match[3])}}`;
    } else if (match[4] !== undefined) {
      out += `\\textbf{${escapeLatexPlain(match[4])}}`;
    } else if (match[5] !== undefined) {
      out += `\\textit{${escapeLatexPlain(match[5])}}`;
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < line.length) {
    out += escapeLatexPlain(line.slice(lastIndex));
  }
  return out;
}

/**
 * Strips leading Roman/Arabic numbering from section headings when LaTeX's
 * automatic section numbering already prefixes them cleanly.
 */
function stripRedundantRomanPrefix(heading: string): string {
  return heading.replace(/^[IVXLCDM]+\.\s+/i, '').trim() || heading;
}

function formatFigureLatex(
  fig: StudioFigureRef | undefined,
  fallbackCaption: string | undefined,
  isTwoColumn: boolean
): string {
  const safeFile = sanitizeImageFilename(fig?.fileName || 'figure.png');
  const widthPct = fig?.widthPercent ?? 80;
  const ratio = (Math.min(100, Math.max(25, widthPct)) / 100).toFixed(2);
  const rawCaption = (fig?.caption || fallbackCaption || '').trim();
  const caption = rawCaption
    ? `\n  \\caption{${convertInlineToLatex(rawCaption)}}`
    : '';
  const spanFull = isTwoColumn && widthPct >= 80;
  const figEnv = spanFull ? 'figure*' : 'figure';
  const widthUnit = isTwoColumn && !spanFull ? '\\columnwidth' : '\\textwidth';
  const effectiveRatio = isTwoColumn && !spanFull ? '0.96' : ratio;

  return `\\begin{${figEnv}}[htbp]\n  \\centering\n  % Place local image file "${safeFile}" alongside this .tex file\n  \\includegraphics[width=${effectiveRatio}${widthUnit}]{${safeFile}}${caption}\n\\end{${figEnv}}`;
}

function pageContentToLatex(
  page: StudioPage,
  options: { isThesis: boolean; isTwoColumn: boolean; isResearchPaper: boolean }
): string {
  const inlineMediaIds = extractInlineMediaIds(page.content);
  const trailingFigures = page.figures.filter(
    (fig) => !inlineMediaIds.has(fig.mediaId)
  );

  // Raw LaTeX Code mode: preserve authored LaTeX commands verbatim while
  // substituting local studio-img:MEDIA_ID references with sanitized filenames.
  if (page.inputMode === 'latex') {
    const byMediaId = new Map(page.figures.map((f) => [f.mediaId, f]));
    let rawLatex = page.content.trim();
    rawLatex = rawLatex.replace(
      /studio-img:([a-zA-Z0-9_-]+)/g,
      (_match, mediaId: string) => {
        const fig = byMediaId.get(mediaId);
        return sanitizeImageFilename(fig?.fileName || 'figure.png');
      }
    );

    const trailingBlocks = trailingFigures.map((fig) =>
      formatFigureLatex(fig, undefined, options.isTwoColumn)
    );
    return [rawLatex, ...trailingBlocks].filter(Boolean).join('\n\n');
  }

  const blocks = parseStudioBlocks(page.content);
  const parts: string[] = [];

  for (const block of blocks) {
    switch (block.type) {
      case 'heading': {
        const headingText = options.isResearchPaper
          ? stripRedundantRomanPrefix(block.text)
          : block.text;
        const isReferences = /^references$/i.test(headingText.trim());
        const cmd =
          block.level === 1
            ? isReferences
              ? 'section*'
              : 'section'
            : block.level === 2
              ? 'subsection'
              : 'subsubsection';
        parts.push(`\\${cmd}{${convertInlineToLatex(headingText)}}`);
        break;
      }
      case 'math_block': {
        const trimmed = block.expression.trim();
        if (trimmed.startsWith('\\begin{')) {
          parts.push(trimmed);
        } else {
          parts.push(`\\[\n${trimmed}\n\\]`);
        }
        break;
      }
      case 'code_block': {
        parts.push(`\\begin{verbatim}\n${block.code}\n\\end{verbatim}`);
        break;
      }
      case 'blockquote': {
        const rawCombined = block.lines.join(' ').trim();
        if (
          options.isResearchPaper &&
          /^\*\*Abstract[—:-]?\*\*/i.test(rawCombined)
        ) {
          const cleanedAbs = rawCombined.replace(
            /^\*\*Abstract[—:-]?\*\*\s*/i,
            ''
          );
          parts.push(
            `\\begin{abstract}\n${convertInlineToLatex(cleanedAbs)}\n\\end{abstract}`
          );
          break;
        }
        const inner = block.lines.map(convertInlineToLatex).join('\n\n');
        parts.push(`\\begin{quote}\n${inner}\n\\end{quote}`);
        break;
      }
      case 'ul': {
        const items = block.items
          .map((item) => `  \\item ${convertInlineToLatex(item)}`)
          .join('\n');
        parts.push(`\\begin{itemize}\n${items}\n\\end{itemize}`);
        break;
      }
      case 'ol': {
        const items = block.items
          .map((item) => `  \\item ${convertInlineToLatex(item)}`)
          .join('\n');
        parts.push(`\\begin{enumerate}\n${items}\n\\end{enumerate}`);
        break;
      }
      case 'table': {
        const colSpec = block.headers.map(() => 'l').join(' ');
        const headerRow = block.headers.map(convertInlineToLatex).join(' & ');
        const bodyRows = block.rows
          .map((r) => `    ${r.map(convertInlineToLatex).join(' & ')} \\\\`)
          .join('\n');
        const wideTwoColTable =
          options.isTwoColumn && block.headers.length >= 5;
        const envName = wideTwoColTable ? 'table*' : 'table';
        const tabular = [
          `  \\begin{tabular}{${colSpec}}`,
          '    \\toprule',
          `    ${headerRow} \\\\`,
          '    \\midrule',
          bodyRows,
          '    \\bottomrule',
          '  \\end{tabular}',
        ].join('\n');

        if (options.isTwoColumn && !wideTwoColTable) {
          parts.push(
            `\\begin{${envName}}[htbp]\n  \\centering\n  \\resizebox{\\columnwidth}{!}{%\n${tabular}\n  }\n\\end{${envName}}`
          );
        } else {
          parts.push(
            `\\begin{${envName}}[htbp]\n  \\centering\n${tabular}\n\\end{${envName}}`
          );
        }
        break;
      }
      case 'figure': {
        const matched = page.figures.find((f) => f.mediaId === block.mediaId);
        parts.push(formatFigureLatex(matched, block.caption, options.isTwoColumn));
        break;
      }
      case 'hr': {
        parts.push(
          options.isTwoColumn
            ? '\\noindent\\rule{\\columnwidth}{0.4pt}'
            : '\\noindent\\rule{\\textwidth}{0.4pt}'
        );
        break;
      }
      default: {
        parts.push(convertInlineToLatex(block.text));
      }
    }
  }

  for (const fig of trailingFigures) {
    parts.push(formatFigureLatex(fig, undefined, options.isTwoColumn));
  }

  return parts.join('\n\n');
}

/**
 * Generates a 100% white-label, clean, compilable LaTeX (.tex) manuscript
 * supporting Standard/English and Raw LaTeX authoring across Single-Column
 * Thesis/Monograph, Academic Report, and Two-Column Research Paper layouts
 * with zero site names, watermarks, or third-party credits.
 */
export function generateLatexSource(
  project: StudioProject,
  pages: StudioPage[]
): string {
  const isThesis = project.format === 'thesis';
  const isResearchPaper = project.format === 'research_two_col';
  const isTwoColumn = getEffectiveColumnMode(project) === 'double';

  const paperOption =
    project.pageSize === 'Letter'
      ? 'letterpaper'
      : project.pageSize === 'Legal'
        ? 'legalpaper'
        : 'a4paper';
  const docClass = isThesis && !isTwoColumn ? 'report' : 'article';
  const classOptions = [
    `${project.fontSizePt}pt`,
    paperOption,
    ...(isTwoColumn ? ['twocolumn'] : []),
  ].join(',');

  const geometrySpec = isTwoColumn
    ? `${paperOption},top=0.75in,bottom=0.8in,left=0.68in,right=0.68in,columnsep=0.25in`
    : `${paperOption},margin=${isThesis ? '1in' : '0.85in'}`;

  const spacingCmd =
    project.lineSpacing === 'double'
      ? '\\doublespacing'
      : project.lineSpacing === 'onehalf'
        ? '\\onehalfspacing'
        : '\\singlespacing';

  const preambleLines = [
    `\\documentclass[${classOptions}]{${docClass}}`,
    '\\usepackage[utf8]{inputenc}',
    '\\usepackage[T1]{fontenc}',
    '\\usepackage{lmodern}',
    `\\usepackage[${geometrySpec}]{geometry}`,
    '\\usepackage{amsmath,amssymb,amsthm,mathtools}',
    '\\usepackage{graphicx}',
    '\\usepackage{booktabs}',
    '\\usepackage{setspace}',
    '\\usepackage{fancyhdr}',
    ...(isResearchPaper
      ? [
          '\\usepackage{titlesec}',
          '\\usepackage{balance}',
          '\\renewcommand{\\thesection}{\\Roman{section}}',
          '\\renewcommand{\\thesubsection}{\\Alph{subsection}}',
          '\\titleformat{\\section}{\\centering\\normalsize\\scshape\\bfseries}{\\thesection.}{0.5em}{}',
          '\\titleformat{\\subsection}{\\normalsize\\itshape\\bfseries}{\\thesubsection.}{0.5em}{}',
        ]
      : isTwoColumn
        ? ['\\usepackage{balance}']
        : []),
    '\\usepackage[hidelinks]{hyperref}',
    '',
    spacingCmd,
    project.showRunningHeader
      ? [
          '\\pagestyle{fancy}',
          '\\fancyhf{}',
          `\\lhead{\\small\\textit{${escapeLatexPlain(project.title.slice(0, 68))}}}`,
          project.showPageNumbers ? '\\cfoot{\\small\\thepage}' : '',
          '\\renewcommand{\\headrulewidth}{0.4pt}',
        ]
          .filter(Boolean)
          .join('\n')
      : project.showPageNumbers
        ? '\\pagestyle{plain}'
        : '\\pagestyle{empty}',
    '',
    `\\title{${escapeLatexPlain(project.title)}${
      project.subtitle.trim()
        ? ` \\\\[0.5em] \\large ${escapeLatexPlain(project.subtitle.trim())}`
        : ''
    }}`,
    `\\author{${escapeLatexPlain(project.author)}${
      project.department.trim()
        ? ` \\\\ \\small ${escapeLatexPlain(project.department.trim())}`
        : ''
    }${
      project.institution.trim()
        ? ` \\\\ \\small ${escapeLatexPlain(project.institution.trim())}`
        : ''
    }}`,
    `\\date{${escapeLatexPlain(project.dateLabel || '\\today')}}`,
    '',
    '\\begin{document}',
  ];

  const renderOptions = { isThesis, isTwoColumn, isResearchPaper };
  const bodySections: string[] = [];
  let emittedTitle = false;

  pages.forEach((page, index) => {
    if (page.kind === 'title') {
      emittedTitle = true;
      if (isThesis && !isTwoColumn) {
        const titleLines = [
          '\\begin{titlepage}',
          '  \\centering',
          '  \\vspace*{1.5cm}',
          project.institution.trim()
            ? `  {\\large\\textsc{${escapeLatexPlain(project.institution.trim())}}\\par}\n  \\vspace{0.4cm}`
            : '',
          project.department.trim()
            ? `  {\\normalsize ${escapeLatexPlain(project.department.trim())}\\par}\n  \\vspace{2cm}`
            : '\\vspace{1.5cm}',
          `  {\\LARGE\\bfseries ${escapeLatexPlain(project.title)}\\par}`,
          project.subtitle.trim()
            ? `  \\vspace{0.5cm}\n  {\\large\\itshape ${escapeLatexPlain(project.subtitle.trim())}\\par}`
            : '',
          '  \\vspace{2.2cm}',
          `  {\\large ${escapeLatexPlain(project.author)}\\par}`,
          project.advisor.trim()
            ? `  \\vspace{0.6cm}\n  {\\normalsize Advisor: ${escapeLatexPlain(project.advisor.trim())}\\par}`
            : '',
          page.content.trim()
            ? `  \\vspace{1.6cm}\n  \\begin{minipage}{0.82\\textwidth}\\centering\\small\n  ${pageContentToLatex(page, renderOptions)}\n  \\end{minipage}`
            : '',
          '  \\vfill',
          `  {\\normalsize ${escapeLatexPlain(project.dateLabel)}\\par}`,
          '\\end{titlepage}',
        ].filter(Boolean);
        bodySections.push(titleLines.join('\n'));
      } else {
        const topLines = [
          '\\maketitle',
          project.keywords.trim()
            ? `\\noindent\\textbf{\\textit{${
                isResearchPaper ? 'Index Terms---' : 'Keywords: '
              }}} ${escapeLatexPlain(project.keywords.trim())}\\par\\vspace{0.75em}`
            : '',
          page.content.trim() ? pageContentToLatex(page, renderOptions) : '',
        ].filter(Boolean);
        bodySections.push(topLines.join('\n\n'));
      }
      return;
    }

    if (page.kind === 'abstract') {
      const absBody = [
        !emittedTitle && isTwoColumn ? '\\maketitle' : '',
        '\\begin{abstract}',
        pageContentToLatex(page, renderOptions),
        project.keywords.trim()
          ? `\n\\noindent\\textbf{\\textit{${
              isResearchPaper ? 'Index Terms---' : 'Keywords: '
            }}} ${escapeLatexPlain(project.keywords.trim())}`
          : '',
        '\\end{abstract}',
        isThesis && !isTwoColumn ? '\\clearpage' : '',
      ].filter(Boolean);
      if (!emittedTitle && isTwoColumn) emittedTitle = true;
      bodySections.push(absBody.join('\n'));
      return;
    }

    const headingPrefix = page.kind === 'appendix' ? '\\appendix\n' : '';
    const renderedBody = pageContentToLatex(page, renderOptions);

    // Avoid duplicating a wrapper \section when body already begins with a heading
    const bodyStartsWithHeading =
      page.inputMode === 'latex'
        ? /^\s*\\(?:chapter|section)\*?\{/.test(page.content)
        : /^\s*#\s+/.test(page.content);
    const shouldEmitPageSection =
      !(isResearchPaper && bodyStartsWithHeading) &&
      !(page.inputMode === 'latex' && bodyStartsWithHeading) &&
      page.title.trim().length > 0;

    const sectionCommand = shouldEmitPageSection
      ? isThesis && !isTwoColumn && (page.kind === 'chapter' || page.kind === 'appendix')
        ? `\\chapter{${escapeLatexPlain(page.title)}}\n\n`
        : `\\section{${escapeLatexPlain(
            isResearchPaper ? stripRedundantRomanPrefix(page.title) : page.title
          )}}\n\n`
      : '';

    const pageBreak =
      !isResearchPaper && index < pages.length - 1 ? '\n\\clearpage' : '';
    bodySections.push(`${headingPrefix}${sectionCommand}${renderedBody}${pageBreak}`);
  });

  if (isTwoColumn) {
    bodySections.push('\\balance');
  }

  return `${preambleLines.join('\n')}\n\n${bodySections.join('\n\n')}\n\n\\end{document}\n`;
}
