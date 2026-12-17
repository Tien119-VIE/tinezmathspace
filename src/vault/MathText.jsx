// Safe KaTeX renderer for formulas, amsmath environments (align, gather, equation, cases, pmatrix/bmatrix/vmatrix),
// and LaTeX tabular tables mixed with Vietnamese text.
import React, { useMemo } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import { renderTikzToSvg } from '../../shared/tikzRender.mjs';

const KATEX_MACROS = {
  '\\R': '\\mathbb{R}',
  '\\N': '\\mathbb{N}',
  '\\Z': '\\mathbb{Z}',
  '\\Q': '\\mathbb{Q}',
  '\\C': '\\mathbb{C}',
  '\\vt': '\\overrightarrow{#1}',
  '\\heva': '\\begin{cases}#1\\end{cases}',
  '\\hoac': '\\left[\\begin{aligned}#1\\end{aligned}\\right.',
};

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Normalize minor amsmath / LaTeX quirks that KaTeX expects in slightly different form.
 */
function normalizeForKatex(latex) {
  let s = String(latex || '').trim();
  // KaTeX supports aligned / gathered / cases / pmatrix / bmatrix / vmatrix / array,
  // but not legacy eqnarray or equation* directly in all contexts -> map safely:
  s = s
    .replace(/\\begin\{eqnarray\*?\}/g, '\\begin{aligned}')
    .replace(/\\end\{eqnarray\*?\}/g, '\\end{aligned}')
    .replace(/\\begin\{equation\*?\}/g, '')
    .replace(/\\end\{equation\*?\}/g, '')
    .replace(/\\begin\{tabular\}\{([^}]*)\}/g, '\\begin{array}{$1}')
    .replace(/\\end\{tabular\}/g, '\\end{array}');
  // If top-level formula has `\\` line breaks outside any `\begin{...}` environment (e.g. FORMULAS_DATA multi-line rules),
  // wrap in `aligned` so KaTeX renders crisp multi-line equations!
  if (/\\\\/.test(s) && !/\\begin\{/.test(s)) {
    s = `\\begin{aligned}${s}\\end{aligned}`;
  }
  return s.trim();
}

function renderLatexPiece(latex, displayMode) {
  const normalized = normalizeForKatex(latex);
  if (!normalized) return '';
  try {
    return katex.renderToString(normalized, {
      displayMode,
      throwOnError: false,
      strict: 'ignore',
      trust: false,
      macros: KATEX_MACROS,
    });
  } catch {
    return escapeHtml(latex);
  }
}

/**
 * Convert a top-level `\begin{tabular}{cols} ... \end{tabular}` into a crisp HTML table
 * while recursively rendering inline `$...$` KaTeX inside every cell!
 */
function renderTabularToHtml(colSpec, body) {
  // Parse alignment spec like `|c|l|r|`
  const aligns = [];
  const hasVertBorders = colSpec.includes('|');
  for (const ch of colSpec) {
    if (ch === 'c') aligns.push('center');
    else if (ch === 'r') aligns.push('right');
    else if (ch === 'l' || ch === 'p') aligns.push('left');
  }

  // Clean \hline / \cline / \toprule / \midrule / \bottomrule and split rows by `\\`
  const cleaned = body
    .replace(/\\(?:toprule|midrule|bottomrule|hline)\b/g, '')
    .replace(/\\cline\{[^}]*\}/g, '')
    .trim();

  const rawRows = cleaned
    .split(/\\\\(?:\s*\[[^\]]*\])?/)
    .map((r) => r.trim())
    .filter(Boolean);

  if (!rawRows.length) return '';

  const rowsHtml = rawRows
    .map((rowStr, rIdx) => {
      // Split cells by unescaped `&`
      const cells = rowStr.split(/(?<!\\)&/).map((c) => c.trim());
      const tag = rIdx === 0 ? 'th' : 'td';
      const cellsHtml = cells
        .map((cell, cIdx) => {
          let colspan = '';
          let cellText = cell;
          const mc = cell.match(/^\\multicolumn\{(\d+)\}\{[^}]*\}\{([\s\S]*)\}$/);
          if (mc) {
            colspan = ` colspan="${Number(mc[1]) || 1}"`;
            cellText = mc[2].trim();
          }
          const align = aligns[cIdx] ? ` style="text-align:${aligns[cIdx]}"` : '';
          return `<${tag}${colspan}${align}>${renderRichMathHtml(cellText)}</${tag}>`;
        })
        .join('');
      return `<tr>${cellsHtml}</tr>`;
    })
    .join('');

  return `<div class="latex-tabular-wrap"><table class="latex-tabular ${hasVertBorders ? 'has-vgrid' : ''}"><tbody>${rowsHtml}</tbody></table></div>`;
}

/**
 * Convert mixed text containing:
 * - `\begin{tabular}{...}...\end{tabular}`
 * - Top-level amsmath/matrix environments (`align`, `align*`, `aligned`, `gather`, `gather*`, `equation`, `equation*`, `eqnarray*`, `cases`, `pmatrix`, `bmatrix`, `vmatrix`, `Vmatrix`, `matrix`, `array`)
 * - Display math `$$...$$`, `\[...\]`
 * - Inline math `$...$`, `\(...\)`
 * into safe HTML with crisp KaTeX rendering.
 */
const TIKZ_BLOCK_RE = /\\begin\{tikzpicture\}([\s\S]*?)\\end\{tikzpicture\}/g;

function renderTikzBlock(body) {
  try {
    const svg = renderTikzToSvg(body, { renderText: (t) => renderRichMathHtml(t) });
    if (svg) return `<div class="tikz-figure">${svg}</div>`;
  } catch {
    /* fall through to fallback */
  }
  return '<div class="tikz-figure tikz-fallback">Hình vẽ TikZ này chưa được hỗ trợ hiển thị.</div>';
}

export function renderRichMathHtml(text) {
  let src = String(text || '');
  if (!src) return '';
  src = src.replace(/\\(?:begin|end)\{center\}|\\centering\b/g, '');

  if (src.includes('\\begin{tikzpicture}')) {
    let out = '';
    let last = 0;
    let tm;
    TIKZ_BLOCK_RE.lastIndex = 0;
    while ((tm = TIKZ_BLOCK_RE.exec(src)) !== null) {
      out += renderRichMathHtml(src.slice(last, tm.index));
      out += renderTikzBlock(tm[1]);
      last = TIKZ_BLOCK_RE.lastIndex;
    }
    out += renderRichMathHtml(src.slice(last));
    return out;
  }

  const mathEnvs =
    'align\\*?|aligned|gather\\*?|gathered|equation\\*?|eqnarray\\*?|cases|dcases|pmatrix|bmatrix|Bmatrix|vmatrix|Vmatrix|matrix|smallmatrix|array|split';

  const tokenRe = new RegExp(
    [
      // 1) \begin{tabular}{spec}...\end{tabular}
      '\\\\begin\\{tabular\\}\\{([^}]*)\\}([\\s\\S]*?)\\\\end\\{tabular\\}',
      // 2) Display math $$...$$ or \[...\]
      '\\$\\$[\\s\\S]+?\\$\\$',
      '\\\\\\[[\\s\\S]+?\\\\\\]',
      // 3) Top-level amsmath / matrix environments outside $...$
      `\\\\begin\\{(${mathEnvs})\\}[\\s\\S]*?\\\\end\\{\\3\\}`,
      // 4) Inline math $...$ or \(...\)
      '\\$(?:\\\\.|[^$\\\\])+\\$',
      '\\\\\\([\\s\\S]+?\\\\\\)',
    ].join('|'),
    'g'
  );

  let lastIdx = 0;
  let out = '';
  let match;

  while ((match = tokenRe.exec(src)) !== null) {
    if (match.index > lastIdx) {
      out += escapeHtml(src.slice(lastIdx, match.index)).replace(/\n/g, '<br/>');
    }

    const raw = match[0];
    if (match[1] !== undefined && match[2] !== undefined) {
      // Tabular environment
      out += renderTabularToHtml(match[1], match[2]);
    } else if (raw.startsWith('$$') && raw.endsWith('$$')) {
      out += `<div class="rich-math-block">${renderLatexPiece(raw.slice(2, -2), true)}</div>`;
    } else if (raw.startsWith('\\[') && raw.endsWith('\\]')) {
      out += `<div class="rich-math-block">${renderLatexPiece(raw.slice(2, -2), true)}</div>`;
    } else if (raw.startsWith('\\begin{')) {
      out += `<div class="rich-math-block">${renderLatexPiece(raw, true)}</div>`;
    } else if (raw.startsWith('\\(') && raw.endsWith('\\)')) {
      out += renderLatexPiece(raw.slice(2, -2), false);
    } else {
      out += renderLatexPiece(raw.slice(1, -1), false);
    }

    lastIdx = tokenRe.lastIndex;
  }

  if (lastIdx < src.length) {
    out += escapeHtml(src.slice(lastIdx)).replace(/\n/g, '<br/>');
  }
  return out;
}

export function MathFormula({ latex, displayMode = true, className = '' }) {
  const html = useMemo(() => {
    const clean = String(latex || '').trim();
    if (!clean) return '';
    return renderLatexPiece(clean, displayMode);
  }, [latex, displayMode]);

  if (!html) return null;
  return (
    <div
      className={`katex-plate ${displayMode ? 'is-block' : 'is-inline'} ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

export function RichMathText({ text, className = '' }) {
  const html = useMemo(() => renderRichMathHtml(text), [text]);
  if (!html) return null;
  return (
    <div
      className={`rich-math-text ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
