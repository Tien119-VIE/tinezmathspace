// Safe KaTeX renderer for standalone formulas and mixed Vietnamese + LaTeX math text
import React, { useMemo } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderLatexPiece(latex, displayMode) {
  try {
    return katex.renderToString(latex.trim(), {
      displayMode,
      throwOnError: false,
      strict: 'ignore',
      trust: false,
    });
  } catch {
    return escapeHtml(latex);
  }
}

/**
 * Convert mixed text containing `$$...$$`, `\[...\]`, `$...$`, `\(...\)` into safe HTML with KaTeX.
 */
export function renderRichMathHtml(text) {
  const src = String(text || '');
  if (!src) return '';

  // Match display math ($$...$$ or \[...\]) or inline math ($...$ or \(...\))
  const tokenRe = /(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\$(?:\\.|[^$\\])+\$|\\\([\s\S]+?\\\))/g;
  let lastIdx = 0;
  let out = '';
  let match;

  while ((match = tokenRe.exec(src)) !== null) {
    if (match.index > lastIdx) {
      out += escapeHtml(src.slice(lastIdx, match.index)).replace(/\n/g, '<br/>');
    }
    const raw = match[0];
    if (raw.startsWith('$$') && raw.endsWith('$$')) {
      out += `<div class="rich-math-block">${renderLatexPiece(raw.slice(2, -2), true)}</div>`;
    } else if (raw.startsWith('\\[') && raw.endsWith('\\]')) {
      out += `<div class="rich-math-block">${renderLatexPiece(raw.slice(2, -2), true)}</div>`;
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
