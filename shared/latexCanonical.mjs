// TinezMathSpace — Canonical Simplified LaTeX Engine
// Converts noisy LaTeX sources (\newcommand, \def, colors, layout macros) into a clean
// Canonical Simplified LaTeX intermediate format, extracts structured questions (MCQ, True/False, Short Answer),
// supports deterministic exam shuffling (questions + choices with lockedGroup preservation),
// and exports clean Canonical .tex ready to compile to PDF anywhere.

import { foldAscii, normalizeShortAnswer, PRESETS } from './examEngine.mjs';

/**
 * Extract balanced `{ ... }` group starting at index `openIdx` (where str[openIdx] === '{').
 * Returns `{ content, endIdx }` where `endIdx` is the index right after the matching `}`.
 */
export function extractBracedGroup(str, openIdx) {
  if (str[openIdx] !== '{') return null;
  let depth = 0;
  let i = openIdx;
  while (i < str.length) {
    const ch = str[i];
    if (ch === '\\') {
      i += 2;
      continue;
    }
    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) {
        return { content: str.slice(openIdx + 1, i), endIdx: i + 1 };
      }
    }
    i++;
  }
  return null;
}

/**
 * Strip LaTeX `%` comments safely (preserving escaped `\%`).
 */
export function stripLatexComments(tex) {
  return String(tex || '')
    .split(/\r?\n/)
    .map((line) => {
      let out = '';
      for (let i = 0; i < line.length; i++) {
        if (line[i] === '\\' && i + 1 < line.length) {
          out += line[i] + line[i + 1];
          i++;
          continue;
        }
        if (line[i] === '%') break;
        out += line[i];
      }
      return out;
    })
    .join('\n');
}

/**
 * Parse and expand custom `\newcommand`, `\renewcommand`, `\providecommand`, and `\def` macros
 * (0, 1, or 2 arguments) from preamble/source, returning `{ body, expandedMacros }`.
 */
export function expandUserMacros(rawTex) {
  let src = stripLatexComments(rawTex);
  const macros = [];

  // 1) Collect \newcommand{\name}[nargs]{replacement}
  const newCmdRe = /\\(?:re|provide)?newcommand\*?\s*\{\s*(\\[A-Za-z]+)\s*\}\s*(?:\[(\d)\])?\s*\{/g;
  let match;
  const spansToRemove = [];

  while ((match = newCmdRe.exec(src)) !== null) {
    const start = match.index;
    const name = match[1];
    const nargs = Number(match[2] || 0);
    const braceStart = newCmdRe.lastIndex - 1;
    const group = extractBracedGroup(src, braceStart);
    if (!group) continue;
    macros.push({ name, nargs, replacement: group.content });
    spansToRemove.push([start, group.endIdx]);
    newCmdRe.lastIndex = group.endIdx;
  }

  // 2) Collect simple \def\name{replacement}
  const defRe = /\\def\s*(\\[A-Za-z]+)\s*(?:#1(?:#2)?)?\s*\{/g;
  while ((match = defRe.exec(src)) !== null) {
    const start = match.index;
    const name = match[1];
    const has2 = match[0].includes('#2');
    const has1 = match[0].includes('#1');
    const nargs = has2 ? 2 : has1 ? 1 : 0;
    const braceStart = defRe.lastIndex - 1;
    const group = extractBracedGroup(src, braceStart);
    if (!group) continue;
    macros.push({ name, nargs, replacement: group.content });
    spansToRemove.push([start, group.endIdx]);
    defRe.lastIndex = group.endIdx;
  }

  // Remove macro definition declarations from source
  spansToRemove.sort((a, b) => b[0] - a[0]);
  for (const [s, e] of spansToRemove) {
    src = src.slice(0, s) + src.slice(e);
  }

  // Built-in common Vietnamese math exam shorthand macros (safe defaults if not redefined)
  const builtinShorthands = [
    { name: '\\R', nargs: 0, replacement: '\\mathbb{R}' },
    { name: '\\N', nargs: 0, replacement: '\\mathbb{N}' },
    { name: '\\Z', nargs: 0, replacement: '\\mathbb{Z}' },
    { name: '\\Q', nargs: 0, replacement: '\\mathbb{Q}' },
    { name: '\\C', nargs: 0, replacement: '\\mathbb{C}' },
    { name: '\\vt', nargs: 1, replacement: '\\overrightarrow{#1}' },
    { name: '\\heva', nargs: 1, replacement: '\\begin{cases} #1 \\end{cases}' },
    { name: '\\hoac', nargs: 1, replacement: '\\left[ \\begin{aligned} #1 \\end{aligned} \\right.' },
  ];

  const definedNames = new Set(macros.map((m) => m.name));
  const allMacros = [
    ...macros,
    ...builtinShorthands.filter((b) => !definedNames.has(b.name)),
  ];

  // Expand each macro up to 2 passes (handles nested simple macros without infinite recursion)
  const expandedNames = new Set();
  for (let pass = 0; pass < 2; pass++) {
    for (const m of allMacros) {
      const escaped = m.name.replace(/\\/g, '\\\\');
      if (m.nargs === 0) {
        const re = new RegExp(`${escaped}(?![A-Za-z])`, 'g');
        if (re.test(src)) {
          expandedNames.add(m.name);
          src = src.replace(re, () => m.replacement);
        }
      } else {
        const re = new RegExp(`${escaped}(?![A-Za-z])`, 'g');
        let idx = 0;
        let out = '';
        let hit;
        while ((hit = re.exec(src)) !== null) {
          out += src.slice(idx, hit.index);
          let cursor = hit.index + m.name.length;
          const args = [];
          let ok = true;
          for (let a = 0; a < m.nargs; a++) {
            while (cursor < src.length && /\s/.test(src[cursor])) cursor++;
            if (src[cursor] === '{') {
              const g = extractBracedGroup(src, cursor);
              if (!g) {
                ok = false;
                break;
              }
              args.push(g.content);
              cursor = g.endIdx;
            } else {
              ok = false;
              break;
            }
          }
          if (ok && args.length === m.nargs) {
            expandedNames.add(m.name);
            let rep = m.replacement;
            args.forEach((arg, ai) => {
              rep = rep.replace(new RegExp(`#${ai + 1}`, 'g'), () => arg);
            });
            out += rep;
            idx = cursor;
            re.lastIndex = cursor;
          } else {
            out += m.name;
            idx = hit.index + m.name.length;
          }
        }
        out += src.slice(idx);
        src = out;
      }
    }
  }

  return {
    body: src,
    definedMacros: macros.map((m) => m.name),
    expandedMacros: [...expandedNames],
  };
}

/**
 * Unwrap single-argument decorative wrappers like `\textcolor{red}{X}` -> `X`, `\textbf{X}` -> `X` (when outside math or decorative).
 */
function unwrapTwoArgKeepSecond(src, cmdName) {
  const re = new RegExp(`\\\\${cmdName}\\s*(?:\\[[^\\]]*\\])?\\s*\\{`, 'g');
  let out = '';
  let idx = 0;
  let m;
  while ((m = re.exec(src)) !== null) {
    out += src.slice(idx, m.index);
    const first = extractBracedGroup(src, re.lastIndex - 1);
    if (!first) {
      out += m[0];
      idx = re.lastIndex;
      continue;
    }
    let cursor = first.endIdx;
    while (cursor < src.length && /\s/.test(src[cursor])) cursor++;
    const second = src[cursor] === '{' ? extractBracedGroup(src, cursor) : null;
    if (second) {
      out += second.content;
      idx = second.endIdx;
      re.lastIndex = second.endIdx;
    } else {
      out += '';
      idx = first.endIdx;
      re.lastIndex = first.endIdx;
    }
  }
  out += src.slice(idx);
  return out;
}

function unwrapOneArgKeepContent(src, cmdName) {
  const re = new RegExp(`\\\\${cmdName}\\s*\\{`, 'g');
  let out = '';
  let idx = 0;
  let m;
  while ((m = re.exec(src)) !== null) {
    out += src.slice(idx, m.index);
    const group = extractBracedGroup(src, re.lastIndex - 1);
    if (group) {
      out += group.content;
      idx = group.endIdx;
      re.lastIndex = group.endIdx;
    } else {
      out += m[0];
      idx = re.lastIndex;
    }
  }
  out += src.slice(idx);
  return out;
}

/**
 * Convert raw LaTeX into Canonical Simplified LaTeX:
 * - Expands custom macros (\newcommand, \def)
 * - Strips document preamble/footer (\documentclass, \usepackage, \begin{document}...)
 * - Strips layout & visual decoration (\color, \textcolor, \vspace, \hspace, \noindent, tcolorbox, minipage, etc.)
 * - Preserves all math meaning & delimiters ($...$, $$...$$, \frac, \int, pmatrix, cases, etc.)
 */
export function toCanonicalLatex(rawTex) {
  const { body: expanded, definedMacros, expandedMacros } = expandUserMacros(rawTex);
  let s = expanded;

  // Keep only inside \begin{document} ... \end{document} if present
  const docMatch = s.match(/\\begin\{document\}([\s\S]*?)\\end\{document\}/);
  if (docMatch) {
    s = docMatch[1];
  } else {
    // Strip preamble lines if no document env
    s = s
      .replace(/\\documentclass(?:\[[^\]]*\])?\{[^}]*\}/g, '')
      .replace(/\\usepackage(?:\[[^\]]*\])?\{[^}]*\}/g, '')
      .replace(/\\(?:pagestyle|thispagestyle|geometry|hypersetup|fancyhead|fancyfoot|setlength|setcounter)\b[^\n]*/g, '');
  }

  // Strip decorative environments while preserving their inner content
  s = s.replace(/\\begin\{(?:tcolorbox|minipage|center|flushleft|flushright|multicols|framed|mdframed|enumerate|itemize)\}(?:\[[^\]]*\])?(?:\{[^}]*\})?/g, '');
  s = s.replace(/\\end\{(?:tcolorbox|minipage|center|flushleft|flushright|multicols|framed|mdframed|enumerate|itemize)\}/g, '');

  // Unwrap decorative color / box commands
  s = unwrapTwoArgKeepSecond(s, 'textcolor');
  s = unwrapTwoArgKeepSecond(s, 'colorbox');
  s = unwrapOneArgKeepContent(s, 'mbox');
  s = unwrapOneArgKeepContent(s, 'hbox');
  s = unwrapOneArgKeepContent(s, 'fbox');

  // Remove standalone layout/color directives
  s = s.replace(/\\color(?:\[[^\]]*\])?\{[^}]*\}/g, '');
  s = s.replace(/\\(?:vspace|hspace|vskip|hskip)\*?\{[^}]*\}/g, ' ');
  s = s.replace(/\\(?:noindent|centering|raggedright|raggedleft|hfill|vfill|newpage|clearpage|pagebreak|medskip|bigskip|smallskip|allowbreak|displaystyle)\b/g, ' ');
  s = s.replace(/\\(?:tiny|scriptsize|footnotesize|small|normalsize|large|Large|LARGE|huge|Huge)\b/g, '');
  s = s.replace(/\\item\b/g, '\n');

  // Normalize \( ... \) -> $...$ and \[ ... \] -> $$...$$ for uniform KaTeX + Canonical output
  s = s.replace(/\\\(([\s\S]*?)\\\)/g, '$$$1$$');
  s = s.replace(/\\\[([\s\S]*?)\\\]/g, '\n$$$$\n$1\n$$$$\n');

  // Normalize \dfrac / \tfrac -> \frac (keeps canonical form concise and universal)
  s = s.replace(/\\[dt]frac\b/g, '\\frac');

  // Collapse excess blank lines & spaces
  s = s
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();

  return {
    canonical: s,
    stats: {
      definedMacros,
      expandedMacros,
      originalLength: String(rawTex || '').length,
      canonicalLength: s.length,
    },
  };
}

function cleanTextFragment(str) {
  let s = String(str || '').trim();
  // Keep inner text of \textbf / \textit / \emph / \underline outside math
  s = unwrapOneArgKeepContent(s, 'textbf');
  s = unwrapOneArgKeepContent(s, 'textit');
  s = unwrapOneArgKeepContent(s, 'emph');
  s = unwrapOneArgKeepContent(s, 'underline');
  // Preserve `\\` inside math ($...$, $$...$$) and LaTeX environments (\begin{...}...\end{...})!
  // Only normalize excessive spaces on plain lines.
  s = s.replace(/[ \t]{2,}/g, ' ').trim();
  return s;
}

/**
 * Extract consecutive `{...}` arguments following a command like `\choice`, `\choiceTF`.
 */
function extractConsecutiveGroups(str, startIdx, maxGroups = 4) {
  const groups = [];
  let cursor = startIdx;
  while (groups.length < maxGroups && cursor < str.length) {
    while (cursor < str.length && /\s/.test(str[cursor])) cursor++;
    if (str[cursor] !== '{') break;
    const g = extractBracedGroup(str, cursor);
    if (!g) break;
    groups.push(g.content);
    cursor = g.endIdx;
  }
  return { groups, endIdx: cursor };
}

/**
 * Parse a single `\begin{ex} ... \end{ex}` block into a structured question.
 */
function parseExBlock(rawBlock, number, fallbackSectionKey) {
  let block = rawBlock.trim();
  let explanation = '';
  let topic = 'Tổng hợp';

  // Optional topic metadata comment or tag like \topic{Oxyz}
  const topicMatch = block.match(/\\topic\{([^}]+)\}/);
  if (topicMatch) {
    topic = topicMatch[1].trim();
    block = block.replace(topicMatch[0], '').trim();
  }

  // Extract \loigiai{...}
  const lgIdx = block.search(/\\loigiai\s*\{/);
  if (lgIdx >= 0) {
    const braceIdx = block.indexOf('{', lgIdx);
    const g = extractBracedGroup(block, braceIdx);
    if (g) {
      explanation = cleanTextFragment(g.content);
      block = (block.slice(0, lgIdx) + block.slice(g.endIdx)).trim();
    }
  }

  // Case 1: \choiceTF (True / False 4 items a, b, c, d)
  const tfMatch = block.match(/\\choiceTF(?:\[[^\]]*\])?/);
  if (tfMatch) {
    const cmdStart = tfMatch.index;
    const { groups } = extractConsecutiveGroups(block, cmdStart + tfMatch[0].length, 4);
    const stem = cleanTextFragment(block.slice(0, cmdStart));
    const keys = ['a', 'b', 'c', 'd'];
    const answer = {};
    const subItems = groups.map((rawOpt, i) => {
      const isTrue = /\\True\b/i.test(rawOpt);
      const cleaned = cleanTextFragment(rawOpt.replace(/\\True\b/gi, ''));
      answer[keys[i]] = isTrue;
      return `${keys[i]}) ${cleaned}`;
    });
    const valid = groups.length === 4;
    return {
      number,
      sectionKey: 'PHAN_2',
      type: 'true_false',
      topic,
      promptText: stem,
      subItems,
      answer: valid ? answer : { a: null, b: null, c: null, d: null },
      explanation,
      status: valid ? 'valid' : 'error',
      error: valid ? null : `Câu ${number} (\\choiceTF) tìm thấy ${groups.length} ý — bắt buộc đủ 4 ý a, b, c, d.`,
    };
  }

  // Case 2: \shortans{...} (Short Answer)
  const saMatch = block.match(/\\shortans(?:\[[^\]]*\])?\s*\{/);
  if (saMatch) {
    const cmdStart = saMatch.index;
    const braceStart = cmdStart + saMatch[0].length - 1;
    const g = extractBracedGroup(block, braceStart);
    const rawAns = g ? g.content.replace(/\$/g, '').trim() : '';
    const norm = normalizeShortAnswer(rawAns);
    const stem = cleanTextFragment(block.slice(0, cmdStart));
    const warn =
      norm.length > 4
        ? `Đáp án "${norm}" dài ${norm.length} ký tự (> 4 ký tự chuẩn phiếu tô THPTQG).`
        : null;
    return {
      number,
      sectionKey: 'PHAN_3',
      type: 'short_answer',
      topic,
      promptText: stem,
      answer: norm,
      explanation,
      status: !norm ? 'error' : warn ? 'warning' : 'valid',
      error: !norm ? `Câu ${number} thiếu đáp án trong \\shortans{...}.` : null,
      warning: warn,
    };
  }

  // Case 3: \choice / \choice[2] (MCQ 4 options)
  const mcqMatch = block.match(/\\choice(?:\[[^\]]*\])?/);
  if (mcqMatch) {
    const cmdStart = mcqMatch.index;
    const { groups } = extractConsecutiveGroups(block, cmdStart + mcqMatch[0].length, 4);
    const stem = cleanTextFragment(block.slice(0, cmdStart));
    const letters = ['A', 'B', 'C', 'D'];
    let correctLetter = '';
    const choices = groups.map((rawOpt, i) => {
      const isTrue = /\\True\b/i.test(rawOpt);
      if (isTrue && !correctLetter) correctLetter = letters[i];
      const cleaned = cleanTextFragment(rawOpt.replace(/\\True\b/gi, ''));
      return `${letters[i]}. ${cleaned}`;
    });

    const missingAnswer = !correctLetter;
    return {
      number,
      sectionKey: fallbackSectionKey || 'PHAN_1',
      type: 'mcq',
      topic,
      promptText: stem,
      choices,
      answer: correctLetter || 'A',
      hasExplicitAnswer: !missingAnswer,
      explanation,
      status: groups.length !== 4 ? 'error' : missingAnswer ? 'warning' : 'valid',
      error:
        groups.length !== 4
          ? `Câu ${number} (\\choice) chỉ có ${groups.length} phương án (cần đủ 4 phương án A, B, C, D).`
          : null,
      warning: missingAnswer
        ? `Câu ${number} chưa đánh dấu \\True — tạm mặc định A, hãy kiểm tra và chọn lại đáp án đúng.`
        : null,
    };
  }

  // Fallback plain question inside \begin{ex}
  return {
    number,
    sectionKey: fallbackSectionKey || 'PHAN_1',
    type: 'mcq',
    topic,
    promptText: cleanTextFragment(block),
    choices: ['A. ', 'B. ', 'C. ', 'D. '],
    answer: 'A',
    explanation,
    status: 'warning',
    warning: `Câu ${number} chưa có lệnh \\choice, \\choiceTF hoặc \\shortans.`,
  };
}

/**
 * Parse plain-style LaTeX (`Câu 1. ... A. ... B. ... C. ... D. ...` or `*A.` for correct answer).
 */
function parsePlainLatexQuestions(canonicalText, preset = 'thptqg') {
  const presetDef = PRESETS[preset] || PRESETS.thptqg;
  let currentSection = presetDef.sections[0];
  const questions = [];

  // Split by question headings (`Câu 1.`, `CÂU 1:`, `\textbf{Câu 1.}`) or section tags `[PHAN 1]`
  const lines = canonicalText.split(/\r?\n/);
  const blocks = [];
  let activeBlock = null;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      if (activeBlock) activeBlock.lines.push('');
      continue;
    }

    const folded = foldAscii(cleanTextFragment(line));
    // Section tag `[PHAN 1]`, `[PHAN 2]`, `[PHAN 3]`, `[TIENG VIET]`, etc.
    const secTagMatch = folded.match(/^\[([^\]]+)\]$/);
    if (secTagMatch) {
      const tag = secTagMatch[1].replace(/[_-]+/g, ' ').trim();
      const matched = presetDef.sections.find((s) => foldAscii(s.headerTag) === tag || foldAscii(s.shortTitle) === tag);
      if (matched) currentSection = matched;
      continue;
    }

    const qMatch = cleanTextFragment(line).match(/^(?:C[âaÂA][uU]|B[àaÀA]i)\s*0*(\d+)\s*[.:\-)]?\s*(.*)$/);
    if (qMatch) {
      if (activeBlock) blocks.push(activeBlock);
      activeBlock = {
        number: Number(qMatch[1]),
        section: currentSection,
        lines: [qMatch[2] || ''],
      };
    } else if (activeBlock) {
      activeBlock.lines.push(line);
    }
  }
  if (activeBlock) blocks.push(activeBlock);

  for (const blk of blocks) {
    const full = blk.lines.join('\n').trim();
    const qType = blk.section.questionType;

    // Split optional explanation `Lời giải:`
    let body = full;
    let explanation = '';
    const lgMatch = body.match(/(?:^|\n)\s*(?:L[ờo]i\s+gi[ảa]i|H[ướu]ng\s+d[ẫa]n)\s*[:.]?\s*([\s\S]*)$/i);
    if (lgMatch) {
      explanation = cleanTextFragment(lgMatch[1]);
      body = body.slice(0, lgMatch.index).trim();
    }

    if (qType === 'short_answer') {
      const ansMatch = body.match(/(?:Đ[áa]p\s*[áa]n|KQ|Tr[ảa]\s*l[ờo]i)\s*[:=]\s*([^\n]+)/i);
      const rawAns = ansMatch ? ansMatch[1].replace(/\$/g, '').trim() : '';
      const stem = ansMatch ? body.slice(0, ansMatch.index).trim() : body;
      const norm = normalizeShortAnswer(rawAns);
      questions.push({
        number: blk.number,
        sectionKey: blk.section.key,
        type: 'short_answer',
        topic: 'Tổng hợp',
        promptText: cleanTextFragment(stem),
        answer: norm,
        explanation,
        status: !norm ? 'warning' : norm.length > 4 ? 'warning' : 'valid',
        warning: !norm
          ? `Câu ${blk.number} chưa có dòng "Đáp án: ..." — hãy điền đáp án ở bảng Live Preview.`
          : norm.length > 4
            ? `Đáp án "${norm}" dài ${norm.length} ký tự (> 4 ký tự).`
            : null,
      });
      continue;
    }

    if (qType === 'true_false') {
      const parts = body.split(/(?=(?:^|\n)\s*\*?[a-dA-D]\)\s+)/);
      const stem = cleanTextFragment(parts[0] || '');
      const subItems = [];
      const answer = { a: false, b: false, c: false, d: false };
      for (const p of parts.slice(1)) {
        const m = p.trim().match(/^(\*?)([a-dA-D])\)\s*([\s\S]*)$/);
        if (!m) continue;
        const key = m[2].toLowerCase();
        const isTrue = m[1] === '*' || /\\True\b/i.test(m[3]) || /\(\s*[ĐDT]\s*\)\s*$/i.test(m[3]);
        const txt = cleanTextFragment(
          m[3].replace(/\\True\b/gi, '').replace(/\(\s*[ĐDTSF]\s*\)\s*$/i, '')
        );
        answer[key] = isTrue;
        subItems.push(`${key}) ${txt}`);
      }
      questions.push({
        number: blk.number,
        sectionKey: blk.section.key,
        type: 'true_false',
        topic: 'Tổng hợp',
        promptText: stem,
        subItems,
        answer,
        explanation,
        status: subItems.length === 4 ? 'valid' : 'error',
        error:
          subItems.length === 4
            ? null
            : `Câu ${blk.number} Đúng/Sai chỉ tách được ${subItems.length}/4 ý a), b), c), d).`,
      });
      continue;
    }

    // MCQ: split A. B. C. D. (allow *A. or \True to mark right answer)
    const choiceRe = /(?:^|\s)(\*?\\?True\s*|\*?)([ABCD])\.\s+/g;
    const markers = [];
    let cm;
    while ((cm = choiceRe.exec(body)) !== null) {
      markers.push({
        index: cm.index,
        contentStart: choiceRe.lastIndex,
        letter: cm[2],
        markedCorrect: Boolean(cm[1] && cm[1].trim()),
      });
    }

    if (markers.length >= 4) {
      // Take the last 4 markers A, B, C, D in case stem contains a stray capital letter
      const four = markers.slice(-4);
      const stem = cleanTextFragment(body.slice(0, four[0].index));
      let correctLetter = '';
      const choices = four.map((mk, idx) => {
        const end = idx < four.length - 1 ? four[idx + 1].index : body.length;
        let rawOpt = body.slice(mk.contentStart, end).trim();
        const isRight = mk.markedCorrect || /\\True\b/i.test(rawOpt);
        if (isRight && !correctLetter) correctLetter = mk.letter;
        rawOpt = cleanTextFragment(rawOpt.replace(/\\True\b/gi, ''));
        return `${mk.letter}. ${rawOpt}`;
      });

      questions.push({
        number: blk.number,
        sectionKey: blk.section.key,
        type: 'mcq',
        topic: 'Tổng hợp',
        promptText: stem,
        choices,
        answer: correctLetter || 'A',
        hasExplicitAnswer: Boolean(correctLetter),
        explanation,
        status: correctLetter ? 'valid' : 'warning',
        warning: correctLetter
          ? null
          : `Câu ${blk.number} chưa đánh dấu đáp án đúng (*A. hoặc \\True) — có thể chọn nhanh ở bảng bên phải.`,
      });
    } else {
      questions.push({
        number: blk.number,
        sectionKey: blk.section.key,
        type: 'mcq',
        topic: 'Tổng hợp',
        promptText: cleanTextFragment(body),
        choices: ['A. ', 'B. ', 'C. ', 'D. '],
        answer: 'A',
        explanation,
        status: 'warning',
        warning: `Câu ${blk.number} chưa tách đủ 4 lựa chọn A. B. C. D.`,
      });
    }
  }

  return questions;
}

/**
 * Full pipeline: Raw LaTeX -> Canonical Simplified LaTeX -> Structured Questions + Diagnostics.
 */
export function parseLatexExam(rawTex, preset = 'thptqg') {
  const { canonical, stats } = toCanonicalLatex(rawTex);
  const presetDef = PRESETS[preset] || PRESETS.thptqg;

  // Detect whether source uses `\begin{ex} ... \end{ex}` blocks
  const exRe = /\\begin\{ex\}([\s\S]*?)\\end\{ex\}/g;
  const exMatches = [...canonical.matchAll(exRe)];

  let questions = [];
  if (exMatches.length > 0) {
    // Track section headers appearing before each \begin{ex}
    const headerPositions = [];
    const headerRe = /\[([^\]]+)\]/g;
    let hm;
    while ((hm = headerRe.exec(canonical)) !== null) {
      const tag = foldAscii(hm[1]).replace(/[_-]+/g, ' ').trim();
      const sec = presetDef.sections.find(
        (s) => foldAscii(s.headerTag) === tag || foldAscii(s.shortTitle) === tag
      );
      if (sec) headerPositions.push({ index: hm.index, key: sec.key });
    }

    const sectionCounters = {};
    questions = exMatches.map((m) => {
      const priorSec = [...headerPositions]
        .reverse()
        .find((h) => h.index < m.index);
      const fallbackKey = priorSec?.key || presetDef.sections[0].key;
      const parsed = parseExBlock(m[1], 0, fallbackKey);
      const secKey = preset === 'vact' ? fallbackKey : parsed.sectionKey;
      sectionCounters[secKey] = (sectionCounters[secKey] || 0) + 1;
      return {
        ...parsed,
        sectionKey: secKey,
        number: sectionCounters[secKey],
      };
    });
  } else {
    questions = parsePlainLatexQuestions(canonical, preset);
  }

  const errors = questions
    .filter((q) => q.status === 'error')
    .map((q) => ({ number: q.number, message: q.error }));
  const warnings = questions
    .filter((q) => q.status === 'warning')
    .map((q) => ({ number: q.number, message: q.warning }));

  return {
    canonical,
    stats,
    questions,
    errors,
    warnings,
    valid: questions.length > 0 && errors.length === 0,
  };
}

/**
 * Deterministic PRNG (Mulberry32) so Mã đề 101, 102, 103 always reproduce the exact same permutation.
 */
function seededRng(seed) {
  let a = Number(seed) || 101;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWithRng(arr, rng) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Shuffle exam questions (within each section, preserving `lockedGroup` clusters)
 * and shuffle A/B/C/D choices (updating the official answer letter automatically!).
 */
export function generateShuffledExamVariant(
  questions,
  { seed = 101, shuffleQuestions = true, shuffleChoices = true, lockedSections = {} } = {}
) {
  const rng = seededRng(seed);
  const sectionOrder = [...new Set(questions.map((q) => q.sectionKey))];
  const letters = ['A', 'B', 'C', 'D'];
  const result = [];

  for (const secKey of sectionOrder) {
    const secQs = questions.filter((q) => q.sectionKey === secKey);
    const sectionLocked = Boolean(lockedSections[secKey]);

    // Group questions into atomic units (lockedGroup items stay together in order!)
    const units = [];
    const seenGroups = new Map();
    for (const q of secQs) {
      if (q.lockedGroup) {
        if (!seenGroups.has(q.lockedGroup)) {
          const grp = [q];
          seenGroups.set(q.lockedGroup, grp);
          units.push(grp);
        } else {
          seenGroups.get(q.lockedGroup).push(q);
        }
      } else {
        units.push([q]);
      }
    }

    const orderedUnits =
      shuffleQuestions && !sectionLocked ? shuffleWithRng(units, rng) : units;
    const flatSecQs = orderedUnits.flat();

    flatSecQs.forEach((q, idx) => {
      const cloned = {
        ...q,
        number: idx + 1,
        choices: q.choices ? [...q.choices] : undefined,
        subItems: q.subItems ? [...q.subItems] : undefined,
        answer: q.type === 'true_false' && q.answer ? { ...q.answer } : q.answer,
      };

      // Shuffle MCQ choices A/B/C/D and remap official answer letter
      if (
        shuffleChoices &&
        cloned.type === 'mcq' &&
        Array.isArray(cloned.choices) &&
        cloned.choices.length === 4
      ) {
        const currentCorrectIdx = letters.indexOf(String(cloned.answer || '').toUpperCase());
        const tagged = cloned.choices.map((ch, ci) => ({
          body: ch.replace(/^[ABCD]\.\s*/i, '').trim(),
          isCorrect: ci === currentCorrectIdx,
        }));
        const mixed = shuffleWithRng(tagged, rng);
        cloned.choices = mixed.map((item, ni) => `${letters[ni]}. ${item.body}`);
        const newCorrectIdx = mixed.findIndex((item) => item.isCorrect);
        if (newCorrectIdx >= 0) cloned.answer = letters[newCorrectIdx];
      }

      result.push(cloned);
    });
  }

  return result;
}

/**
 * Export structured exam back to clean Canonical Simplified LaTeX (.tex)
 * ready to compile to PDF with zero macro conflicts!
 */
export function exportCanonicalLatex(exam, { includeSolutions = false, examCode = '' } = {}) {
  const presetDef = PRESETS[exam.preset] || PRESETS.thptqg;
  const headerLines = [
    '% =====================================================================',
    `% Canonical Simplified LaTeX — ${exam.title}${examCode ? ` (Mã đề ${examCode})` : ''}`,
    '% Xuất từ TinezMathSpace Studio · Không phụ thuộc macro/gói trang trí cũ',
    '% =====================================================================',
    '\\documentclass[12pt,a4paper]{article}',
    '\\usepackage[utf8]{inputenc}',
    '\\usepackage[vietnamese]{babel}',
    '\\usepackage{amsmath,amssymb}',
    '\\begin{document}',
    '',
    `\\section*{${exam.title}${examCode ? ` — Mã đề ${examCode}` : ''}}`,
    `\\textit{Thời gian làm bài: ${exam.durationMinutes || 90} phút}`,
    '',
  ];

  const body = [];
  for (const sec of presetDef.sections) {
    const qs = (exam.questions || []).filter((q) => q.sectionKey === sec.key);
    if (!qs.length) continue;
    body.push(`% [${sec.headerTag}]`);
    body.push(`\\subsection*{${sec.title}}`);
    body.push('');

    for (const q of qs) {
      body.push('\\begin{ex}');
      if (q.topic) body.push(`  \\topic{${q.topic}}`);
      body.push(`  ${q.promptText || ''}`);
      if (q.type === 'mcq' && q.choices?.length) {
        const letters = ['A', 'B', 'C', 'D'];
        body.push('  \\choice');
        q.choices.forEach((ch, ci) => {
          const clean = ch.replace(/^[ABCD]\.\s*/i, '').trim();
          const isTrue = letters[ci] === String(q.answer || '').toUpperCase();
          body.push(`    {${isTrue ? '\\True ' : ''}${clean}}`);
        });
      } else if (q.type === 'true_false' && q.subItems?.length) {
        const keys = ['a', 'b', 'c', 'd'];
        body.push('  \\choiceTF');
        q.subItems.forEach((sub, si) => {
          const clean = sub.replace(/^[a-d]\)\s*/i, '').trim();
          const isTrue = Boolean(q.answer?.[keys[si]]);
          body.push(`    {${isTrue ? '\\True ' : ''}${clean}}`);
        });
      } else if (q.type === 'short_answer') {
        body.push(`  \\shortans{${q.answer ?? ''}}`);
      }
      if (includeSolutions && q.explanation) {
        body.push(`  \\loigiai{${q.explanation}}`);
      }
      body.push('\\end{ex}');
      body.push('');
    }
  }

  return [...headerLines, ...body, '\\end{document}', ''].join('\n');
}

/**
 * Sample noisy LaTeX templates (including custom \newcommand, \color, \vspace)
 * so teachers can immediately see Canonical Simplification + Extraction + Shuffling in action!
 */
export function getSampleLatex(preset = 'thptqg') {
  if (preset === 'vact') {
    return `\\documentclass[12pt]{article}
\\usepackage{amsmath,amssymb,xcolor}
\\newcommand{\\R}{\\mathbb{R}}

\\begin{document}
[TIENG VIET]
\\begin{ex}
  \\topic{Tiếng Việt}
  Trong câu: "Lập luận khoa học đòi hỏi tư duy \\underline{\\hspace{1cm}} và dẫn chứng kiểm chứng được", từ nào điền vào chỗ trống chính xác nhất về chính tả và ngữ nghĩa?
  \\choice
    {chính chắn}
    {\\True chín chắn}
    {chín chắnng}
    {chỉnh chán}
  \\loigiai{Từ "chín chắn" mang nghĩa trưởng thành, suy nghĩ thấu đáo — dùng chuẩn ngữ cảnh học thuật.}
\\end{ex}

\\begin{ex}
  \\topic{Tiếng Việt}
  Câu nào dưới đây mắc lỗi ngữ pháp thiếu chủ ngữ?
  \\choice
    {\\True Qua tác phẩm đã phản ánh sâu sắc đời sống nông thôn.}
    {Tác phẩm đã phản ánh sâu sắc đời sống nông thôn.}
    {Nhà văn đã khắc họa chân thực số phận con người.}
    {Đọc xong trang cuối, tôi vẫn còn nhiều suy tư.}
  \\loigiai{Dùng "Qua tác phẩm..." biến thành phần chính thành trạng ngữ nên câu bị thiếu chủ ngữ.}
\\end{ex}

[TIENG ANH]
\\begin{ex}
  \\topic{Tiếng Anh}
  Choose the best option: "Not only \\underline{\\hspace{1cm}} the hypothesis, but it also revealed an unexpected thermal effect."
  \\choice
    {the experiment confirmed}
    {confirmed the experiment}
    {\\True did the experiment confirm}
    {was the experiment confirm}
  \\loigiai{"Not only" đứng đầu câu yêu cầu đảo ngữ: "Not only did the experiment confirm...".}
\\end{ex}

\\begin{ex}
  \\topic{Tiếng Anh}
  "Coastal wetlands help \\textbf{mitigate} storm surges during extreme weather events." The word "mitigate" is closest in meaning to:
  \\choice
    {\\True alleviate}
    {intensify}
    {overlook}
    {provoke}
  \\loigiai{"Mitigate" có nghĩa là làm dịu đi, giảm nhẹ (= alleviate).}
\\end{ex}

[TOAN HOC]
\\begin{ex}
  \\topic{Toán học}
  Cho cấp số nhân $(u_n)$ có số hạng đầu $u_1 = 3$ và công bội $q = 2$. Giá trị của $u_5$ bằng:
  \\choice
    {$24$}
    {\\True $48$}
    {$96$}
    {$32$}
  \\loigiai{$u_5 = u_1 \\cdot q^4 = 3 \\cdot 2^4 = 48$.}
\\end{ex}

\\begin{ex}
  \\topic{Toán học}
  Biết cặp số thực $(x; y) \\in \\R^2$ thỏa mãn đồng thời $x + y = 10$ và $2x - y = 5$. Tính tích $P = xy$.
  \\choice
    {\\True $25$}
    {$24$}
    {$21$}
    {$16$}
  \\loigiai{Cộng hai phương trình được $3x = 15 \\implies x = 5, y = 5 \\implies P = 25$.}
\\end{ex}

[TU DUY KHOA HOC]
\\begin{ex}
  \\topic{Tư duy khoa học}
  Giả sử mệnh đề "Nếu trời mưa thì mặt sân ướt" là đúng. Mệnh đề nào sau đây chắc chắn đúng theo quy tắc suy luận logic?
  \\choice
    {Nếu mặt sân ướt thì trời đang mưa.}
    {\\True Nếu mặt sân không ướt thì trời không mưa.}
    {Nếu trời không mưa thì mặt sân không ướt.}
    {Trời mưa hoặc mặt sân không ướt.}
  \\loigiai{Mệnh đề phản đảo của $P \\Rightarrow Q$ là $\\neg Q \\Rightarrow \\neg P$.}
\\end{ex}

\\begin{ex}
  \\topic{Tư duy khoa học}
  Sản lượng điện gió tăng từ $8{,}2$ TWh (năm 2022) lên $16{,}0$ TWh (năm 2024). Tỉ lệ tăng trưởng của điện gió trong giai đoạn này xấp xỉ:
  \\choice
    {$45\\%$}
    {$78\\%$}
    {\\True $95\\%$}
    {$110\\%$}
  \\loigiai{$\\dfrac{16{,}0 - 8{,}2}{8{,}2} \\times 100\\% \\approx 95{,}1\\%$.}
\\end{ex}
\\end{document}`;
  }

  if (preset === 'hk251') {
    return `\\documentclass[12pt]{article}
\\usepackage{amsmath,amssymb,xcolor}
\\newcommand{\\R}{\\mathbb{R}}
\\newcommand{\\vt}[1]{\\overrightarrow{#1}}

\\begin{document}
[PHAN 1]

\\begin{ex}
  \\topic{Đại số tuyến tính}
  \\textcolor{blue}{Cho ma trận} $A = \\begin{pmatrix} -2 & 3 & 3 & -1 \\\\ -3 & -1 & -2 & a \\\\ 3 & -2 & -1 & b \\\\ -1 & 3 & 3 & -2 \\end{pmatrix}$, với $a, b \\in \\R$. Tìm điều kiện cần và đủ để $A$ khả nghịch.
  \\choice
    {$3a + b - 9 = 0$}
    {\\True $3a + 3b - 9 \\neq 0$}
    {$3a + 3b - 9 = 0$}
    {$-9 \\neq 0$}
  \\loigiai{Biến đổi sơ cấp hàng để tính định thức $\\det(A) = 3a + 3b - 9$. Ma trận khả nghịch khi và chỉ khi $\\det(A) \\neq 0$.}
\\end{ex}

\\begin{ex}
  \\topic{Đại số tuyến tính}
  Trong $\\R^4$, cho $M = \\{(3,-2,5,-3), (-1,-2,1,-1), (-2,-3,3,m)\\}$ và $x = (-4,1,-2,4)$. Tìm tất cả giá trị của $m$ để $x$ là tổ hợp tuyến tính của $M$.
  \\choice
    {$m \\neq 0$}
    {$m = 0$}
    {\\True $m = -\\dfrac{5}{12}$}
    {$m = 1$}
  \\loigiai{Lập ma trận mở rộng $[M \\mid x]$ và đưa về dạng bậc thang để tìm điều kiện có nghiệm.}
\\end{ex}

\\begin{ex}
  \\topic{Đại số tuyến tính}
  Trong không gian $\\R^3$ với tích vô hướng $\\langle x, y \\rangle = 4x_1y_1 + 2x_2y_2 + 5x_3y_3$. Cho vector $u = (2, 3, 3)$. Tính độ dài của $u$ theo tích vô hướng này.
  \\choice
    {$4\\sqrt{6}$}
    {\\True $\\sqrt{79}$}
    {$3\\sqrt{10}$}
    {$5\\sqrt{3}$}
  \\loigiai{$\\|u\\| = \\sqrt{4(2^2) + 2(3^2) + 5(3^2)} = \\sqrt{16 + 18 + 45} = \\sqrt{79}$.}
\\end{ex}
\\end{document}`;
  }

  return `\\documentclass[12pt]{article}
\\usepackage{amsmath,amssymb,xcolor}
\\newcommand{\\R}{\\mathbb{R}}
\\newcommand{\\vt}[1]{\\overrightarrow{#1}}

\\begin{document}
[PHAN 1]
\\begin{ex}
  \\topic{Hàm số}
  \\vspace{4pt}\\textcolor{navy}{Cho hàm số} $y = x^3 - 3x^2 + 2$. Giá trị cực tiểu của hàm số đã cho bằng:
  \\choice
    {$2$}
    {\\True $-2$}
    {$0$}
    {$-1$}
  \\loigiai{Ta có $y' = 3x^2 - 6x = 0 \\iff x = 0$ hoặc $x = 2$. Giá trị cực tiểu là $y(2) = -2$.}
\\end{ex}

\\begin{ex}
  \\topic{Tích phân}
  Tính giá trị của tích phân $I = \\int_0^{\\pi/2} \\sin(2x)\\,dx$.
  \\choice
    {$0$}
    {$2$}
    {\\True $1$}
    {$\\dfrac{1}{2}$}
  \\loigiai{$I = \\left[-\\dfrac{1}{2}\\cos 2x\\right]_0^{\\pi/2} = 1$.}
\\end{ex}

\\begin{ex}
  \\topic{Oxyz}
  Trong không gian $Oxyz$, một vectơ pháp tuyến của mặt phẳng $(P): 2x - 3y + z - 5 = 0$ là:
  \\choice
    {\\True $\\vt{n}_1 = (2; -3; 1)$}
    {$\\vt{n}_2 = (2; 3; 1)$}
    {$\\vt{n}_3 = (2; -3; -5)$}
    {$\\vt{n}_4 = (-2; -3; 1)$}
  \\loigiai{Đọc trực tiếp hệ số của $x, y, z$ trong phương trình mặt phẳng $(P)$.}
\\end{ex}

[PHAN 2]
\\begin{ex}
  \\topic{Hàm số}
  Cho hàm số $y = \\dfrac{x^2 - 2x + 2}{x - 1}$ có đồ thị $(C)$. Xét tính đúng sai của các mệnh đề sau:
  \\choiceTF
    {\\True Tập xác định của hàm số là $D = \\R \\setminus \\{1\\}$.}
    {Đồ thị $(C)$ có tiệm cận đứng là $x = -1$.}
    {\\True Đồ thị $(C)$ có tiệm cận xiên là $y = x - 1$.}
    {\\True Hàm số đạt cực tiểu tại $x = 2$.}
  \\loigiai{Viết lại $y = x - 1 + \\dfrac{1}{x - 1}$, suy ra TCĐ là $x = 1$ (ý b sai) và TCX là $y = x - 1$.}
\\end{ex}

[PHAN 3]
\\begin{ex}
  \\topic{Tích phân}
  Tính giá trị tích phân $I = \\int_0^5 x\\,dx$ (nhập kết quả dưới dạng số thập phân).
  \\shortans{12,5}
  \\loigiai{$I = \\left.\\dfrac{x^2}{2}\\right|_0^5 = \\dfrac{25}{2} = 12{,}5$.}
\\end{ex}
\\end{document}`;
}
