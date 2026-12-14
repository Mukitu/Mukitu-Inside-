import type { CvSettings } from '../types/content';

/**
 * Escapes special LaTeX characters in plain structured text so generated `.tex`
 * compiles cleanly in Overleaf / pdfLaTeX / XeLaTeX.
 */
export function escapeLatex(text: string): string {
  return text
    .replace(/\\/g, '\\textbackslash{}')
    .replace(/&/g, '\\&')
    .replace(/%/g, '\\%')
    .replace(/\$/g, '\\$')
    .replace(/#/g, '\\#')
    .replace(/_/g, '\\_')
    .replace(/\{/g, '\\{')
    .replace(/\}/g, '\\}')
    .replace(/~/g, '\\textasciitilde{}')
    .replace(/\^/g, '\\textasciicircum{}');
}

/**
 * Generates an Overleaf-ready academic LaTeX CV source document from structured
 * `CvSettings` data.
 */
export function generateLatexFromStructuredCv(
  cv: Omit<CvSettings, 'renderMode' | 'latexSource'>
): string {
  const lines: string[] = [];

  lines.push('% Mukitu Inside — Academic Curriculum Vitae (Overleaf / pdfLaTeX Ready)');
  lines.push('\\documentclass[10.5pt,letterpaper]{article}');
  lines.push('\\usepackage[margin=0.65in]{geometry}');
  lines.push('\\usepackage[hidelinks]{hyperref}');
  lines.push('\\usepackage{enumitem}');
  lines.push('\\pagestyle{empty}');
  lines.push('');
  lines.push('\\begin{document}');
  lines.push('');

  // Centered LaTeX Academic Header
  lines.push('\\begin{center}');
  lines.push(
    `  {\\LARGE \\textbf{${escapeLatex(cv.fullName)}}}${
      cv.bengaliName ? ` \\quad (${escapeLatex(cv.bengaliName)})` : ''
    } \\\\`
  );
  if (cv.headline) {
    lines.push(`  \\textit{${escapeLatex(cv.headline)}} \\\\`);
  }

  const contactParts: string[] = [];
  if (cv.location) {
    contactParts.push(escapeLatex(cv.location));
  }
  for (const email of cv.emails) {
    const clean = email.trim();
    if (clean) {
      contactParts.push(`\\href{mailto:${clean}}{${escapeLatex(clean)}}`);
    }
  }
  for (const rawUrl of cv.websites) {
    const clean = rawUrl.trim();
    if (clean) {
      const display = clean.replace(/^https?:\/\//, '');
      contactParts.push(`\\href{${clean}}{${escapeLatex(display)}}`);
    }
  }
  if (contactParts.length > 0) {
    lines.push(`  \\small ${contactParts.join(' \\cdot ')}`);
  }
  lines.push('\\end{center}');
  lines.push('');

  // 1. Research Interests
  if (cv.researchInterestsSummary.trim()) {
    lines.push('\\section*{Research Interests}');
    lines.push(escapeLatex(cv.researchInterestsSummary.trim()));
    lines.push('');
  }

  // 2. Education
  if (cv.education.length > 0) {
    lines.push('\\section*{Education}');
    for (const edu of cv.education) {
      lines.push(
        `\\textbf{${escapeLatex(edu.institution)}} \\hfill \\textit{${escapeLatex(edu.period)}} \\\\`
      );
      lines.push(`${escapeLatex(edu.degree)}`);
      if (edu.details.trim()) {
        lines.push('\\begin{itemize}');
        lines.push(`  \\item ${escapeLatex(edu.details.trim())}`);
        lines.push('\\end{itemize}');
      }
      lines.push('');
    }
  }

  // 3. Publications & Preprints
  if (cv.publications.length > 0) {
    lines.push('\\section*{Publications \\& Preprints}');
    lines.push('\\begin{itemize}');
    for (const pub of cv.publications) {
      const linkSuffix = pub.url.trim()
        ? ` [\\href{${pub.url.trim()}}{Link}]`
        : '';
      lines.push(
        `  \\item \\textbf{${escapeLatex(pub.title)}} \\hfill \\textit{${escapeLatex(
          pub.year
        )}} \\\\ ${escapeLatex(pub.authors)}${
          pub.venue ? ` \\cdot \\textit{${escapeLatex(pub.venue)}}` : ''
        }${linkSuffix}`
      );
    }
    lines.push('\\end{itemize}');
    lines.push('');
  }

  // 4. Honors & Awards
  if (cv.honors.length > 0) {
    lines.push('\\section*{Honors \\& Competitions}');
    for (const hon of cv.honors) {
      lines.push(
        `\\textbf{${escapeLatex(hon.title)}} \\hfill \\textit{${escapeLatex(hon.period)}} \\\\`
      );
      if (hon.organization) {
        lines.push(`\\textit{${escapeLatex(hon.organization)}}`);
      }
      if (hon.details.trim()) {
        lines.push('\\begin{itemize}');
        lines.push(`  \\item ${escapeLatex(hon.details.trim())}`);
        lines.push('\\end{itemize}');
      }
      lines.push('');
    }
  }

  // 5. Research & Engineering Experience
  if (cv.experience.length > 0) {
    lines.push('\\section*{Research \\& Engineering Experience}');
    for (const exp of cv.experience) {
      const orgPart = exp.url.trim()
        ? `\\href{${exp.url.trim()}}{${escapeLatex(exp.organization)}}`
        : escapeLatex(exp.organization);
      lines.push(
        `\\textbf{${escapeLatex(exp.role)}} — ${orgPart} \\hfill \\textit{${escapeLatex(
          exp.period
        )}}`
      );
      if (exp.bullets.length > 0) {
        lines.push('\\begin{itemize}');
        for (const bullet of exp.bullets) {
          lines.push(`  \\item ${escapeLatex(bullet)}`);
        }
        lines.push('\\end{itemize}');
      }
      lines.push('');
    }
  }

  // 6. Technical Skills
  if (cv.skillGroups.length > 0) {
    lines.push('\\section*{Technical Skills}');
    lines.push('\\begin{itemize}');
    for (const group of cv.skillGroups) {
      lines.push(
        `  \\item \\textbf{${escapeLatex(group.category)}:} ${escapeLatex(
          group.skills.join(', ')
        )}`
      );
    }
    lines.push('\\end{itemize}');
    lines.push('');
  }

  lines.push('\\end{document}');
  return lines.join('\n');
}

/**
 * Triggers a client-side download of a `.tex` LaTeX source file.
 */
export function downloadTexFile(filename: string, texContent: string): void {
  const safeName = filename.replace(/[^a-zA-Z0-9_-]/g, '_') || 'Academic_CV';
  const blob = new Blob([`${texContent.trim()}\n`], {
    type: 'application/x-tex;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${safeName}.tex`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
