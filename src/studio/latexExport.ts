import { parseStudioBlocks } from './mathAndMarkdown';
import type { StudioPage, StudioProject } from './types';

function escapeLatexPlain(text: string): string {
  return text
    .replace(/\\/g, '\\textbackslash{}')
    .replace(/([&%$#_{}])/g, '\\$1')
    .replace(/~/g, '\\textasciitilde{}')
    .replace(/\^/g, '\\textasciicircum{}');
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

function pageContentToLatex(page: StudioPage, isThesis: boolean): string {
  const blocks = parseStudioBlocks(page.content);
  const parts: string[] = [];

  for (const block of blocks) {
    switch (block.type) {
      case 'heading': {
        const cmd =
          block.level === 1
            ? isThesis
              ? 'section'
              : 'section'
            : block.level === 2
              ? 'subsection'
              : 'subsubsection';
        parts.push(`\\${cmd}{${convertInlineToLatex(block.text)}}`);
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
        parts.push(
          `\\begin{table}[htbp]\n  \\centering\n  \\begin{tabular}{${colSpec}}\n    \\toprule\n    ${headerRow} \\\\\n    \\midrule\n${bodyRows}\n    \\bottomrule\n  \\end{tabular}\n\\end{table}`
        );
        break;
      }
      case 'hr': {
        parts.push('\\noindent\\rule{\\textwidth}{0.4pt}');
        break;
      }
      default: {
        parts.push(convertInlineToLatex(block.text));
      }
    }
  }

  for (const fig of page.figures) {
    const safeFile = (fig.fileName || 'figure.png').replace(/[^a-zA-Z0-9._-]/g, '_');
    const ratio = (Math.min(100, Math.max(25, fig.widthPercent)) / 100).toFixed(2);
    const caption = fig.caption.trim()
      ? `\n  \\caption{${convertInlineToLatex(fig.caption.trim())}}`
      : '';
    parts.push(
      `\\begin{figure}[htbp]\n  \\centering\n  % Place local image file "${safeFile}" alongside this .tex file\n  \\includegraphics[width=${ratio}\\textwidth]{${safeFile}}${caption}\n\\end{figure}`
    );
  }

  return parts.join('\n\n');
}

/**
 * Generates a 100% white-label, clean, compilable LaTeX (.tex) manuscript
 * containing zero site names, watermarks, or third-party credits.
 */
export function generateLatexSource(
  project: StudioProject,
  pages: StudioPage[]
): string {
  const isThesis = project.format === 'thesis';
  const paperOption =
    project.pageSize === 'Letter'
      ? 'letterpaper'
      : project.pageSize === 'Legal'
        ? 'legalpaper'
        : 'a4paper';
  const docClass = isThesis ? 'report' : 'article';
  const margin = isThesis ? '1in' : '0.85in';
  const spacingCmd =
    project.lineSpacing === 'double'
      ? '\\doublespacing'
      : project.lineSpacing === 'onehalf'
        ? '\\onehalfspacing'
        : '\\singlespacing';

  const preamble = [
    `\\documentclass[${project.fontSizePt}pt,${paperOption}]{${docClass}}`,
    '\\usepackage[utf8]{inputenc}',
    '\\usepackage[T1]{fontenc}',
    '\\usepackage{lmodern}',
    `\\usepackage[${paperOption},margin=${margin}]{geometry}`,
    '\\usepackage{amsmath,amssymb,amsthm,mathtools}',
    '\\usepackage{graphicx}',
    '\\usepackage{booktabs}',
    '\\usepackage{setspace}',
    '\\usepackage{fancyhdr}',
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
      project.institution.trim()
        ? ` \\\\ \\small ${escapeLatexPlain(project.institution.trim())}`
        : ''
    }${
      project.department.trim()
        ? ` \\\\ \\small ${escapeLatexPlain(project.department.trim())}`
        : ''
    }}`,
    `\\date{${escapeLatexPlain(project.dateLabel || '\\today')}}`,
    '',
    '\\begin{document}',
  ].join('\n');

  const bodySections: string[] = [];

  pages.forEach((page, index) => {
    if (page.kind === 'title') {
      if (isThesis) {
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
            ? `  \\vspace{1.6cm}\n  \\begin{minipage}{0.82\\textwidth}\\centering\\small\n  ${pageContentToLatex(page, isThesis)}\n  \\end{minipage}`
            : '',
          '  \\vfill',
          `  {\\normalsize ${escapeLatexPlain(project.dateLabel)}\\par}`,
          '\\end{titlepage}',
        ].filter(Boolean);
        bodySections.push(titleLines.join('\n'));
      } else {
        const academicTop = [
          '\\maketitle',
          page.content.trim() ? pageContentToLatex(page, isThesis) : '',
        ].filter(Boolean);
        bodySections.push(academicTop.join('\n\n'));
      }
      return;
    }

    if (page.kind === 'abstract') {
      const absBody = [
        '\\begin{abstract}',
        pageContentToLatex(page, isThesis),
        project.keywords.trim()
          ? `\n\\noindent\\textbf{Keywords:} ${escapeLatexPlain(project.keywords.trim())}`
          : '',
        '\\end{abstract}',
        isThesis ? '\\clearpage' : '',
      ].filter(Boolean);
      bodySections.push(absBody.join('\n'));
      return;
    }

    const headingPrefix =
      page.kind === 'appendix'
        ? '\\appendix\n'
        : '';
    const sectionCommand = isThesis
      ? page.kind === 'chapter' || page.kind === 'appendix'
        ? `\\chapter{${escapeLatexPlain(page.title || `Section ${index + 1}`)}}`
        : `\\section{${escapeLatexPlain(page.title || `Section ${index + 1}`)}}`
      : `\\section{${escapeLatexPlain(page.title || `Section ${index + 1}`)}}`;

    const renderedBody = pageContentToLatex(page, isThesis);
    const pageBreak = index < pages.length - 1 ? '\n\\clearpage' : '';
    bodySections.push(`${headingPrefix}${sectionCommand}\n\n${renderedBody}${pageBreak}`);
  });

  return `${preamble}\n\n${bodySections.join('\n\n')}\n\n\\end{document}\n`;
}
