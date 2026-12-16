// TinezMathSpace — Core Exam Engine (Strict .txt Parser, Scoring, PDF Auto-Crop Heuristics)
// Pure ESM module shared between React frontend and Node unit tests.

export const PRESETS = {
  thptqg: {
    id: 'thptqg',
    label: 'Toán THPTQG (Chuẩn 2025+)',
    shortLabel: 'THPTQG 2025+',
    defaultDurationMin: 90,
    maxScoreLabel: '10 điểm',
    sections: [
      {
        key: 'PHAN_1',
        headerTag: 'PHAN 1',
        title: 'Phần I · Trắc nghiệm 4 lựa chọn',
        shortTitle: 'Phần I (MCQ)',
        questionType: 'mcq',
        defaultPointsPerQuestion: 0.25,
        lockedOrder: false,
      },
      {
        key: 'PHAN_2',
        headerTag: 'PHAN 2',
        title: 'Phần II · Trắc nghiệm Đúng / Sai',
        shortTitle: 'Phần II (Đ/S)',
        questionType: 'true_false',
        progressiveRubric: { 0: 0, 1: 0.1, 2: 0.25, 3: 0.5, 4: 1.0 },
        lockedOrder: false,
      },
      {
        key: 'PHAN_3',
        headerTag: 'PHAN 3',
        title: 'Phần III · Trả lời ngắn',
        shortTitle: 'Phần III (TLN)',
        questionType: 'short_answer',
        defaultPointsPerQuestion: 0.5,
        lockedOrder: false,
      },
    ],
  },
  vact: {
    id: 'vact',
    label: 'ĐGNL ĐHQG TP.HCM (V-ACT)',
    shortLabel: 'V-ACT · ĐGNL',
    defaultDurationMin: 150,
    maxScoreLabel: '1200 điểm',
    sections: [
      {
        key: 'TIENG_VIET',
        headerTag: 'TIENG VIET',
        title: 'Tiếng Việt',
        shortTitle: 'Tiếng Việt',
        questionType: 'mcq',
        defaultSectionPoints: 300,
        lockedOrder: true,
      },
      {
        key: 'TIENG_ANH',
        headerTag: 'TIENG ANH',
        title: 'Tiếng Anh',
        shortTitle: 'Tiếng Anh',
        questionType: 'mcq',
        defaultSectionPoints: 300,
        lockedOrder: true,
      },
      {
        key: 'TOAN_HOC',
        headerTag: 'TOAN HOC',
        title: 'Toán học',
        shortTitle: 'Toán học',
        questionType: 'mcq',
        defaultSectionPoints: 300,
        lockedOrder: false,
      },
      {
        key: 'TU_DUY_KHOA_HOC',
        headerTag: 'TU DUY KHOA HOC',
        title: 'Tư duy khoa học',
        shortTitle: 'Tư duy khoa học',
        questionType: 'mcq',
        defaultSectionPoints: 300,
        lockedOrder: true,
      },
    ],
  },
};

export const PROGRESSIVE_TF_RUBRIC = { 0: 0, 1: 0.1, 2: 0.25, 3: 0.5, 4: 1.0 };

export const DEFAULT_TOPICS = [
  'Hàm số',
  'Lượng giác',
  'Tích phân',
  'Oxyz',
  'Xác suất',
  'Mũ & Logarit',
  'Hình không gian',
  'Dãy số & Cấp số',
  'Tiếng Việt',
  'Tiếng Anh',
  'Toán học',
  'Tư duy khoa học',
];

export function defaultScoringConfig(preset = 'thptqg') {
  if (preset === 'vact') {
    return {
      preset: 'vact',
      totalScale: 1200,
      sectionPoints: {
        TIENG_VIET: 300,
        TIENG_ANH: 300,
        TOAN_HOC: 300,
        TU_DUY_KHOA_HOC: 300,
      },
      lockedGroups: {
        TIENG_VIET: true,
        TIENG_ANH: true,
        TOAN_HOC: false,
        TU_DUY_KHOA_HOC: true,
      },
    };
  }
  return {
    preset: 'thptqg',
    part1PointsPerQuestion: 0.25,
    part2Rubric: { ...PROGRESSIVE_TF_RUBRIC },
    part3Mode: 'per_question', // 'per_question' | 'total'
    part3PointsPerQuestion: 0.5,
    part3TotalPoints: 3.0,
  };
}

/**
 * Remove Vietnamese diacritics and uppercase for tolerant header matching.
 */
export function foldAscii(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toUpperCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Normalize short-answer numeric text:
 * - trims outer and inner spaces around decimal/sign
 * - converts decimal comma `,` to `.`
 * - normalizes unicode minus `−`/`–` to `-`
 */
export function normalizeShortAnswer(raw) {
  if (raw == null) return '';
  let s = String(raw)
    .trim()
    .replace(/[−–—]/g, '-')
    .replace(/\s+/g, '')
    .replace(/,/g, '.');
  return s;
}

/**
 * Compare student short answer vs official answer with numeric equivalence (12,5 === 12.5 === 12.50).
 */
export function compareShortAnswer(studentRaw, expectedRaw) {
  const a = normalizeShortAnswer(studentRaw);
  const b = normalizeShortAnswer(expectedRaw);
  if (!a || !b) return false;
  if (a.toLowerCase() === b.toLowerCase()) return true;
  const numPattern = /^[+-]?(\d+(\.\d+)?|\.\d+)$/;
  if (numPattern.test(a) && numPattern.test(b)) {
    const na = Number(a);
    const nb = Number(b);
    if (Number.isFinite(na) && Number.isFinite(nb)) {
      return Math.abs(na - nb) < 1e-9;
    }
  }
  return false;
}

/**
 * Parse a section header like `[PHAN 1]`, `[PHẦN II]`, `[TIENG VIET]`, `[TƯ DUY KHOA HỌC]`.
 */
export function parseSectionHeader(line, preset = 'thptqg') {
  const match = line.trim().match(/^\[([^\]]+)\]$/);
  if (!match) return null;
  const tag = foldAscii(match[1]).replace(/[_-]+/g, ' ').trim();

  if (tag === 'PHAN 1' || tag === 'PHAN I' || tag === 'PART 1' || tag === 'TRAC NGHIEM') {
    return { key: 'PHAN_1', type: 'mcq', title: 'Phần I · Trắc nghiệm 4 lựa chọn' };
  }
  if (tag === 'PHAN 2' || tag === 'PHAN II' || tag === 'PART 2' || tag === 'DUNG SAI') {
    return { key: 'PHAN_2', type: 'true_false', title: 'Phần II · Trắc nghiệm Đúng / Sai' };
  }
  if (tag === 'PHAN 3' || tag === 'PHAN III' || tag === 'PART 3' || tag === 'TRA LOI NGAN') {
    return { key: 'PHAN_3', type: 'short_answer', title: 'Phần III · Trả lời ngắn' };
  }
  if (tag === 'TIENG VIET' || tag === 'NGON NGU TIENG VIET') {
    return { key: 'TIENG_VIET', type: 'mcq', title: 'Tiếng Việt' };
  }
  if (tag === 'TIENG ANH' || tag === 'NGON NGU TIENG ANH') {
    return { key: 'TIENG_ANH', type: 'mcq', title: 'Tiếng Anh' };
  }
  if (tag === 'TOAN HOC' || tag === 'TOAN') {
    return { key: 'TOAN_HOC', type: 'mcq', title: 'Toán học' };
  }
  if (tag === 'TU DUY KHOA HOC' || tag === 'KHOA HOC' || tag === 'SUY LUAN KHOA HOC') {
    return { key: 'TU_DUY_KHOA_HOC', type: 'mcq', title: 'Tư duy khoa học' };
  }

  return { unknown: true, rawTag: match[1].trim(), preset };
}

function parseBoolToken(tok) {
  const t = foldAscii(tok);
  if (t === 'D' || t === 'T' || t === 'TRUE' || t === 'DUNG') return true;
  if (t === 'S' || t === 'F' || t === 'FALSE' || t === 'SAI') return false;
  return null;
}

/**
 * Parse a True/False 4-item answer string into { a, b, c, d } booleans.
 * Accepts:
 *  - `Đ S Đ S`
 *  - `DSDS` / `ĐSĐS` / `TFTF`
 *  - `Đ-S-Đ-S` / `Đ, S, Đ, S`
 *  - `a) Đ, b) S, c) Đ, d) S` / `a: Đ b: S c: Đ d: S` / `a-Đ, b-S, c-Đ, d-S`
 */
export function parseTrueFalseAnswer(rawBody) {
  const body = String(rawBody || '').trim();
  if (!body) {
    return { ok: false, error: 'Thiếu đáp án Đúng/Sai (cần đủ 4 ý a, b, c, d).' };
  }

  // Case 1: Labeled format like `a) Đ, b) S, c) Đ, d) S` or `a: Đ b: S c: Đ d: S`
  const hasLabels = /\b[a-dA-D]\s*[):.\-\s]\s*[ĐDdTtSsFf]/i.test(body);
  if (hasLabels) {
    const labeledMatches = [...body.matchAll(/([a-zA-Z])\s*[):.\-]\s*([^\s,;|/]+)/g)];
    if (labeledMatches.length > 0) {
      const map = {};
      for (const m of labeledMatches) {
        const key = m[1].toLowerCase();
        if (!['a', 'b', 'c', 'd'].includes(key)) {
          return {
            ok: false,
            error: `Ý "${m[1]}" không hợp lệ — Đúng/Sai chỉ cho phép đúng 4 ý a, b, c, d.`,
          };
        }
        if (key in map) {
          return { ok: false, error: `Trùng nhãn ý "${key}" trong câu Đúng/Sai.` };
        }
        const val = parseBoolToken(m[2].replace(/[,;.]$/, ''));
        if (val === null) {
          return {
            ok: false,
            error: `Giá trị "${m[2]}" ở ý ${key} không hợp lệ (chỉ nhận Đ/D/T hoặc S/F).`,
          };
        }
        map[key] = val;
      }
      const keys = Object.keys(map);
      if (keys.length !== 4) {
        const missing = ['a', 'b', 'c', 'd'].filter((k) => !(k in map));
        return {
          ok: false,
          error: `Thiếu ý ${missing.join(', ')} — bắt buộc đủ 4 ý a, b, c, d.`,
        };
      }
      return { ok: true, value: { a: map.a, b: map.b, c: map.c, d: map.d } };
    }
  }

  // Case 2: Compact 4-char string like `DSDS`, `ĐSĐS`, `TFTF` (no separators)
  const compactFolded = foldAscii(body).replace(/\s+/g, '');
  if (/^[DTSF]+$/.test(compactFolded) && !/[-,;|/\s]/.test(body)) {
    if (compactFolded.length !== 4) {
      return {
        ok: false,
        error: `Tìm thấy ${compactFolded.length} ý ("${body}") — bắt buộc đúng 4 ý a, b, c, d.`,
      };
    }
    const vals = [...compactFolded].map((ch) => parseBoolToken(ch));
    return {
      ok: true,
      value: { a: vals[0], b: vals[1], c: vals[2], d: vals[3] },
    };
  }

  // Case 3: Delimited tokens like `Đ S Đ S`, `Đ-S-Đ-S`, `Đ, S, Đ, S`
  const tokens = body
    .split(/[\s,\-;|/]+/)
    .map((t) => t.trim())
    .filter(Boolean);

  if (tokens.length !== 4) {
    return {
      ok: false,
      error: `Tìm thấy ${tokens.length} ý ("${body}") — bắt buộc đúng 4 ý a, b, c, d.`,
    };
  }

  const parsed = [];
  for (let i = 0; i < tokens.length; i++) {
    const v = parseBoolToken(tokens[i]);
    if (v === null) {
      return {
        ok: false,
        error: `Ký hiệu "${tokens[i]}" không hợp lệ (chỉ nhận Đ/D/T hoặc S/F).`,
      };
    }
    parsed.push(v);
  }

  return {
    ok: true,
    value: { a: parsed[0], b: parsed[1], c: parsed[2], d: parsed[3] },
  };
}

/**
 * Strict Parser & Live Validator for answer `.txt` content.
 * Returns { items, errors, warnings, valid, sectionsSummary }.
 */
export function parseAnswerTxt(text, preset = 'thptqg') {
  const lines = String(text || '').split(/\r?\n/);
  const items = [];
  const errors = [];
  const warnings = [];

  const presetDef = PRESETS[preset] || PRESETS.thptqg;
  const allowedSectionKeys = new Set(presetDef.sections.map((s) => s.key));
  let currentSection = presetDef.sections[0];
  const seenKeyNumbers = new Set();

  for (let idx = 0; idx < lines.length; idx++) {
    const lineNo = idx + 1;
    const rawLine = lines[idx];
    const trimmed = rawLine.trim();

    // Ignore empty lines and comment lines starting with `#`
    if (!trimmed || trimmed.startsWith('#')) continue;

    // Check section header `[...]`
    if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
      const header = parseSectionHeader(trimmed, preset);
      if (!header || header.unknown) {
        errors.push({
          line: lineNo,
          raw: rawLine,
          message: `Dòng ${lineNo}: Header "${trimmed}" không hợp lệ cho cấu trúc ${presetDef.shortLabel}.`,
        });
        continue;
      }
      if (!allowedSectionKeys.has(header.key)) {
        errors.push({
          line: lineNo,
          raw: rawLine,
          message: `Dòng ${lineNo}: Phần [${header.key}] không thuộc cấu trúc ${presetDef.shortLabel}. Hãy đổi Preset hoặc sửa header.`,
        });
        continue;
      }
      currentSection = presetDef.sections.find((s) => s.key === header.key) || currentSection;
      continue;
    }

    // Parse question number and answer body: `1. A`, `1-a`, `1: A`, `Câu 1. Đ S Đ S`, `1) 12,5`
    const lineMatch = trimmed.match(/^(?:C[âa]u\s*)?(\d+)\s*[.:\-)]\s*(.+)$/i);
    if (!lineMatch) {
      errors.push({
        line: lineNo,
        raw: rawLine,
        message: `Dòng ${lineNo}: Không đúng định dạng "Số câu + (. / - / :) + Đáp án" ("${trimmed}").`,
      });
      continue;
    }

    const qNum = Number(lineMatch[1]);
    const body = lineMatch[2].trim();
    const dupKey = `${currentSection.key}:${qNum}`;
    if (seenKeyNumbers.has(dupKey)) {
      errors.push({
        line: lineNo,
        raw: rawLine,
        message: `Dòng ${lineNo}: Trùng số câu ${qNum} trong ${currentSection.shortTitle}.`,
      });
      continue;
    }
    seenKeyNumbers.add(dupKey);

    const qType = currentSection.questionType;

    if (qType === 'mcq') {
      const normalized = body.trim().toUpperCase();
      if (!['A', 'B', 'C', 'D'].includes(normalized)) {
        errors.push({
          line: lineNo,
          raw: rawLine,
          message: `Dòng ${lineNo} (Câu ${qNum}): Trắc nghiệm chỉ nhận A, B, C hoặc D (đang nhập "${body}").`,
        });
        items.push({
          line: lineNo,
          number: qNum,
          sectionKey: currentSection.key,
          sectionTitle: currentSection.shortTitle,
          type: 'mcq',
          answer: normalized,
          raw: body,
          status: 'error',
          error: `Chỉ nhận A/B/C/D (đang nhập "${body}")`,
        });
        continue;
      }
      items.push({
        line: lineNo,
        number: qNum,
        sectionKey: currentSection.key,
        sectionTitle: currentSection.shortTitle,
        type: 'mcq',
        answer: normalized,
        raw: body,
        status: 'valid',
      });
    } else if (qType === 'true_false') {
      const tf = parseTrueFalseAnswer(body);
      if (!tf.ok) {
        errors.push({
          line: lineNo,
          raw: rawLine,
          message: `Dòng ${lineNo} (Câu ${qNum}): ${tf.error}`,
        });
        items.push({
          line: lineNo,
          number: qNum,
          sectionKey: currentSection.key,
          sectionTitle: currentSection.shortTitle,
          type: 'true_false',
          answer: { a: null, b: null, c: null, d: null },
          raw: body,
          status: 'error',
          error: tf.error,
        });
        continue;
      }
      items.push({
        line: lineNo,
        number: qNum,
        sectionKey: currentSection.key,
        sectionTitle: currentSection.shortTitle,
        type: 'true_false',
        answer: tf.value,
        raw: body,
        status: 'valid',
      });
    } else if (qType === 'short_answer') {
      const normalized = normalizeShortAnswer(body);
      if (!normalized) {
        errors.push({
          line: lineNo,
          raw: rawLine,
          message: `Dòng ${lineNo} (Câu ${qNum}): Thiếu đáp án trả lời ngắn.`,
        });
        items.push({
          line: lineNo,
          number: qNum,
          sectionKey: currentSection.key,
          sectionTitle: currentSection.shortTitle,
          type: 'short_answer',
          answer: '',
          raw: body,
          status: 'error',
          error: 'Thiếu đáp án trả lời ngắn',
        });
        continue;
      }
      let status = 'valid';
      let warning = null;
      if (normalized.length > 4) {
        status = 'warning';
        warning = `Đáp án "${normalized}" dài ${normalized.length} ký tự (> 4 ký tự chuẩn phiếu tô THPTQG). Vẫn có thể xác nhận xuất bản.`;
        warnings.push({
          line: lineNo,
          raw: rawLine,
          message: `Dòng ${lineNo} (Câu ${qNum}): ${warning}`,
        });
      }
      items.push({
        line: lineNo,
        number: qNum,
        sectionKey: currentSection.key,
        sectionTitle: currentSection.shortTitle,
        type: 'short_answer',
        answer: normalized,
        raw: body,
        status,
        warning,
      });
    }
  }

  const sectionsSummary = presetDef.sections.map((sec) => ({
    key: sec.key,
    title: sec.shortTitle,
    count: items.filter((it) => it.sectionKey === sec.key).length,
    errorCount: items.filter((it) => it.sectionKey === sec.key && it.status === 'error').length,
  }));

  return {
    items,
    errors,
    warnings,
    valid: errors.length === 0 && items.length > 0,
    sectionsSummary,
  };
}

/**
 * Sample downloadable .txt templates for teachers.
 */
export function getSampleAnswerTxt(preset = 'thptqg') {
  if (preset === 'vact') {
    return `# File đáp án mẫu ĐGNL ĐHQG TP.HCM (V-ACT) — TinezMathSpace
# Dòng bắt đầu bằng # và dòng trống sẽ tự động được bỏ qua.
# Hỗ trợ các định dạng: 1. A | 2-b | 3: C

[TIENG VIET]
1. A
2. C
3. B
4. D

[TIENG ANH]
5. B
6. A
7. D
8. C

[TOAN HOC]
9. C
10. B
11. A
12. D

[TU DUY KHOA HOC]
13. B
14. D
15. A
16. C
`;
  }

  return `# File đáp án mẫu Toán THPTQG (Chuẩn 2025+) — TinezMathSpace
# Dòng bắt đầu bằng # và dòng trống sẽ tự động được bỏ qua.

[PHAN 1]
# Trắc nghiệm 4 lựa chọn: chấp nhận 1. A, 2-b, 3: C
1. A
2-b
3: C
4. D
5. B
6. A

[PHAN 2]
# Đúng/Sai bắt buộc đủ 4 ý a, b, c, d
# Chấp nhận: Đ S Đ S | DSDS | Đ-S-Đ-S | a) Đ, b) S, c) Đ, d) S
1. Đ S Đ S
2. a) S, b) Đ, c) Đ, d) S

[PHAN 3]
# Trả lời ngắn: tự chuẩn hóa dấu phẩy "," và dấu chấm "." (12,5 = 12.5)
1. 12,5
2. -3
3. 0.75
`;
}

/**
 * Format an answer object cleanly for UI display.
 */
export function formatAnswerDisplay(type, answer) {
  if (answer == null) return 'Chưa làm';
  if (type === 'mcq') {
    return answer ? String(answer).toUpperCase() : 'Chưa làm';
  }
  if (type === 'true_false') {
    const keys = ['a', 'b', 'c', 'd'];
    const anyFilled = keys.some((k) => answer[k] === true || answer[k] === false);
    if (!anyFilled) return 'Chưa làm';
    return keys
      .map((k) => {
        const v = answer[k];
        return `${k}) ${v === true ? 'Đ' : v === false ? 'S' : '–'}`;
      })
      .join(' · ');
  }
  if (type === 'short_answer') {
    const str = String(answer).trim();
    return str || 'Chưa làm';
  }
  return String(answer);
}

/**
 * Check whether a student has answered a question (at least partially for true_false).
 */
export function isQuestionAnswered(question, response) {
  if (response == null) return false;
  if (question.type === 'mcq') return Boolean(String(response).trim());
  if (question.type === 'true_false') {
    return ['a', 'b', 'c', 'd'].some((k) => response[k] === true || response[k] === false);
  }
  if (question.type === 'short_answer') {
    return Boolean(String(response).trim());
  }
  return false;
}

/**
 * Compute max possible points for an exam given its questions and scoring config.
 */
export function computeExamMaxScore(exam) {
  const preset = exam.preset || 'thptqg';
  const cfg = exam.scoring || defaultScoringConfig(preset);
  const questions = exam.questions || [];

  if (preset === 'vact') {
    const secPts = cfg.sectionPoints || {};
    const activeSections = PRESETS.vact.sections.filter((sec) =>
      questions.some((q) => q.sectionKey === sec.key)
    );
    const total = activeSections.reduce(
      (sum, sec) => sum + Number(secPts[sec.key] ?? sec.defaultSectionPoints ?? 300),
      0
    );
    return Number(total.toFixed(2));
  }

  // THPTQG
  const p1Count = questions.filter((q) => q.sectionKey === 'PHAN_1' || q.type === 'mcq').length;
  const p2Count = questions.filter((q) => q.sectionKey === 'PHAN_2' || q.type === 'true_false').length;
  const p3Count = questions.filter((q) => q.sectionKey === 'PHAN_3' || q.type === 'short_answer').length;

  const p1Total = p1Count * Number(cfg.part1PointsPerQuestion ?? 0.25);
  const p2Total = p2Count * Number(cfg.part2Rubric?.[4] ?? 1.0);
  const p3Total =
    cfg.part3Mode === 'total' && p3Count > 0
      ? Number(cfg.part3TotalPoints ?? 3.0)
      : p3Count * Number(cfg.part3PointsPerQuestion ?? 0.5);

  return Number((p1Total + p2Total + p3Total).toFixed(2));
}

/**
 * Grade a submitted exam attempt with full per-question, per-section, and per-topic breakdown.
 */
export function gradeExam(exam, answersMap = {}) {
  const preset = exam.preset || 'thptqg';
  const presetDef = PRESETS[preset] || PRESETS.thptqg;
  const cfg = exam.scoring || defaultScoringConfig(preset);
  const questions = exam.questions || [];

  const part3Questions = questions.filter(
    (q) => q.sectionKey === 'PHAN_3' || q.type === 'short_answer'
  );
  const part3PerQ =
    cfg.part3Mode === 'total' && part3Questions.length > 0
      ? Number(cfg.part3TotalPoints ?? 3.0) / part3Questions.length
      : Number(cfg.part3PointsPerQuestion ?? 0.5);

  const sectionCounts = {};
  for (const q of questions) {
    sectionCounts[q.sectionKey] = (sectionCounts[q.sectionKey] || 0) + 1;
  }

  const questionResults = questions.map((q) => {
    const studentAnswer = answersMap[q.id];
    const answered = isQuestionAnswered(q, studentAnswer);
    let maxPoints = 0;
    let earnedPoints = 0;
    let isCorrect = false;
    let partial = false;
    let subResults = null;
    let correctSubCount = 0;

    if (preset === 'vact') {
      const secTotal = Number(cfg.sectionPoints?.[q.sectionKey] ?? 300);
      const countInSec = sectionCounts[q.sectionKey] || 1;
      maxPoints = secTotal / countInSec;
      const expected = String(q.answer || '').trim().toUpperCase();
      const chosen = String(studentAnswer || '').trim().toUpperCase();
      isCorrect = Boolean(expected && chosen && expected === chosen);
      earnedPoints = isCorrect ? maxPoints : 0;
    } else if (q.type === 'mcq') {
      maxPoints = Number(cfg.part1PointsPerQuestion ?? 0.25);
      const expected = String(q.answer || '').trim().toUpperCase();
      const chosen = String(studentAnswer || '').trim().toUpperCase();
      isCorrect = Boolean(expected && chosen && expected === chosen);
      earnedPoints = isCorrect ? maxPoints : 0;
    } else if (q.type === 'true_false') {
      const rubric = cfg.part2Rubric || PROGRESSIVE_TF_RUBRIC;
      maxPoints = Number(rubric[4] ?? 1.0);
      subResults = {};
      for (const k of ['a', 'b', 'c', 'd']) {
        const exp = q.answer?.[k];
        const stu = studentAnswer?.[k];
        const ok = (stu === true || stu === false) && stu === exp;
        subResults[k] = { expected: exp, student: stu ?? null, ok };
        if (ok) correctSubCount++;
      }
      earnedPoints = Number(rubric[correctSubCount] ?? 0);
      isCorrect = correctSubCount === 4;
      partial = correctSubCount > 0 && correctSubCount < 4;
    } else if (q.type === 'short_answer') {
      maxPoints = part3PerQ;
      isCorrect = compareShortAnswer(studentAnswer, q.answer);
      earnedPoints = isCorrect ? maxPoints : 0;
    }

    return {
      question: q,
      studentAnswer: studentAnswer ?? null,
      answered,
      isCorrect,
      partial,
      subResults,
      correctSubCount,
      earnedPoints: Number(earnedPoints.toFixed(4)),
      maxPoints: Number(maxPoints.toFixed(4)),
    };
  });

  const totalEarned = Number(
    questionResults.reduce((s, r) => s + r.earnedPoints, 0).toFixed(2)
  );
  const totalMax = Number(
    questionResults.reduce((s, r) => s + r.maxPoints, 0).toFixed(2)
  );

  // Per-section analytics
  const sectionBreakdown = presetDef.sections
    .map((sec) => {
      const rows = questionResults.filter((r) => r.question.sectionKey === sec.key);
      if (!rows.length) return null;
      const earned = Number(rows.reduce((s, r) => s + r.earnedPoints, 0).toFixed(2));
      const max = Number(rows.reduce((s, r) => s + r.maxPoints, 0).toFixed(2));
      const correctCount = rows.filter((r) => r.isCorrect).length;
      const accuracy = max > 0 ? Math.round((earned / max) * 100) : 0;
      return {
        key: sec.key,
        title: sec.title,
        shortTitle: sec.shortTitle,
        totalQuestions: rows.length,
        correctCount,
        earned,
        max,
        accuracy,
      };
    })
    .filter(Boolean);

  // Per-topic analytics
  const topicMap = new Map();
  for (const r of questionResults) {
    const topic = r.question.topic || 'Tổng hợp';
    if (!topicMap.has(topic)) {
      topicMap.set(topic, { topic, earned: 0, max: 0, total: 0, correct: 0 });
    }
    const bucket = topicMap.get(topic);
    bucket.earned += r.earnedPoints;
    bucket.max += r.maxPoints;
    bucket.total += 1;
    if (r.isCorrect) bucket.correct += 1;
  }
  const topicBreakdown = [...topicMap.values()]
    .map((b) => ({
      ...b,
      earned: Number(b.earned.toFixed(2)),
      max: Number(b.max.toFixed(2)),
      accuracy: b.max > 0 ? Math.round((b.earned / b.max) * 100) : 0,
    }))
    .sort((a, b) => a.accuracy - b.accuracy);

  const wrongResults = questionResults.filter((r) => !r.isCorrect);
  const correctCount = questionResults.filter((r) => r.isCorrect).length;
  const unansweredCount = questionResults.filter((r) => !r.answered).length;
  const percentScore = totalMax > 0 ? Math.round((totalEarned / totalMax) * 100) : 0;

  return {
    totalEarned,
    totalMax,
    percentScore,
    correctCount,
    wrongCount: wrongResults.length,
    unansweredCount,
    totalQuestions: questions.length,
    sectionBreakdown,
    topicBreakdown,
    questionResults,
    wrongResults,
  };
}

/**
 * Group raw PDF text items into top-down visual lines.
 */
function groupItemsIntoLines(items = []) {
  const sorted = [...items]
    .filter((it) => String(it?.str || '').trim().length > 0)
    .sort((a, b) => a.y - b.y || a.x - b.x);

  const lines = [];
  for (const item of sorted) {
    const txt = String(item.str || '').trim();
    const h = item.height || 12;
    const last = lines[lines.length - 1];
    if (last && Math.abs(last.y - item.y) <= Math.max(6, Math.min(h, last.height) * 0.58)) {
      last.items.push(item);
      last.minX = Math.min(last.minX, item.x);
      last.maxX = Math.max(last.maxX, item.x + (item.width || txt.length * 5));
      last.minY = Math.min(last.minY, item.y);
      last.maxY = Math.max(last.maxY, item.y + h);
    } else {
      lines.push({
        y: item.y,
        minY: item.y,
        maxY: item.y + h,
        minX: item.x,
        maxX: item.x + (item.width || txt.length * 5),
        height: h,
        items: [item],
      });
    }
  }

  return lines.map((ln) => {
    ln.items.sort((a, b) => a.x - b.x);
    return {
      ...ln,
      text: ln.items.map((it) => String(it.str || '').trim()).join(' '),
    };
  });
}

function isPageChromeLine(foldedText, yRatio) {
  if (yRatio < 0.07 || yRatio > 0.93) {
    if (/TRANG\s*\d+\s*\/\s*\d+/i.test(foldedText)) return true;
    if (/GIA SU|TINEZ|MA DE|DAI SO|HK\d+/i.test(foldedText)) return true;
  }
  return false;
}

/**
 * Pure heuristic detector for PDF text items -> smart question crop boxes.
 * Handles:
 * - Question headers: `CÂU 1`, `CÂU 1 VẬN DỤNG`, `Câu 1.`, `Câu 01:`, `Bài 1.`
 * - Early stop markers: `→ Lời giải / Ghi chú:`, `Lời giải`, `HẾT`, `BẢNG ĐÁP ÁN` (strips blank grid boxes!)
 * - Tall math expressions (matrices, integrals, fractions) extending above/below the `CÂU N` baseline
 * - Shared context blocks: `(Đề từ Câu 21 đến Câu 22)`
 */
export function detectQuestionCropBoxes(pages, preset = 'thptqg') {
  const presetDef = PRESETS[preset] || PRESETS.thptqg;
  let currentSectionKey = presetDef.sections[0].key;
  const boxes = [];
  const contextBlocks = []; // { from, to, pageIndex, yStartRatio, yEndRatio, text }
  let reachedAnswerSection = false;

  const sectionMatchers =
    preset === 'vact'
      ? [
          { re: /TIENG\s+VIET/i, key: 'TIENG_VIET' },
          { re: /TIENG\s+ANH/i, key: 'TIENG_ANH' },
          { re: /TOAN\s+HOC/i, key: 'TOAN_HOC' },
          { re: /TU\s+DUY\s+KHOA\s+HOC/i, key: 'TU_DUY_KHOA_HOC' },
        ]
      : [
          { re: /(?:PHAN\s*(?:1|I)\b|TRAC NGHIEM NHIEU PHUONG AN)/i, key: 'PHAN_1' },
          { re: /(?:PHAN\s*(?:2|II)\b|TRAC NGHIEM DUNG\s*\/?\s*SAI)/i, key: 'PHAN_2' },
          { re: /(?:PHAN\s*(?:3|III)\b|TRAC NGHIEM TRA LOI NGAN|TRA LOI NGAN)/i, key: 'PHAN_3' },
        ];

  const stopLineRe =
    /^(?:->|→)?\s*(?:LOI GIAI|GHI CHU|HUONG DAN GIAI|DAP AN|BANG DAP AN|HET\b)/i;

  for (const page of pages) {
    if (reachedAnswerSection) break;
    const pageH = page.height || 1;
    const pageW = page.width || 1;
    const allItems = (page.items || []).filter((it) => String(it?.str || '').trim().length > 0);
    const lines = groupItemsIntoLines(allItems);

    const anchors = [];
    for (let li = 0; li < lines.length; li++) {
      const ln = lines[li];
      const yRatio = ln.y / pageH;
      const folded = foldAscii(ln.text);
      if (isPageChromeLine(folded, yRatio)) continue;

      // Detect Answer Key section -> stop scanning questions after this point
      if (/^(?:[*⋆★•\-\s]*)(?:BANG DAP AN|DAP AN DE|DAP AN CHI TIET)\b/i.test(folded)) {
        anchors.push({ kind: 'stop', y: ln.minY, lineIdx: li, stopAnswer: true });
        reachedAnswerSection = true;
        break;
      }

      // Detect `HẾT` marker
      if (/^[-—_\s]*HET[-—_\s]*$/i.test(folded)) {
        anchors.push({ kind: 'stop', y: ln.minY, lineIdx: li });
        continue;
      }

      // Detect `→ Lời giải / Ghi chú:` stop marker so we never capture empty grid boxes!
      if (stopLineRe.test(folded)) {
        anchors.push({ kind: 'stop', y: ln.minY, lineIdx: li });
        continue;
      }

      // Detect shared context block `(Đề từ Câu 21 đến Câu 22)`
      const ctxMatch = folded.match(/\(?\s*DE TU CAU\s+(\d+)\s+DEN\s+CAU\s+(\d+)\s*\)?/i);
      if (ctxMatch) {
        anchors.push({
          kind: 'context',
          y: ln.minY,
          lineIdx: li,
          from: Number(ctxMatch[1]),
          to: Number(ctxMatch[2]),
          text: ln.text,
        });
        continue;
      }

      // Detect section header
      let matchedSec = null;
      for (const sm of sectionMatchers) {
        if (sm.re.test(folded)) {
          matchedSec = sm.key;
          break;
        }
      }
      if (matchedSec && !/^(?:CAU|BAI|QUESTION)\s+\d+/i.test(folded)) {
        currentSectionKey = matchedSec;
        anchors.push({ kind: 'section', y: ln.minY, lineIdx: li, sectionKey: matchedSec });
        continue;
      }

      // Detect question header: `CÂU 1`, `CÂU 1 VẬN DỤNG`, `Câu 1.`, `Câu 01:`, `Bài 1.`
      const qMatch = folded.match(/^(?:CAU|BAI|QUESTION)\s*0*(\d+)(?:\s*[.:\-)]|\s+|$)/i);
      if (qMatch && ln.minX < pageW * 0.45) {
        anchors.push({
          kind: 'question',
          y: ln.minY,
          maxY: ln.maxY,
          lineIdx: li,
          number: Number(qMatch[1]),
          sectionKey: currentSectionKey,
          label: ln.text.slice(0, 80),
        });
      }
    }

    const headerFloorY = pageH * 0.065;
    const footerCeilY = pageH * 0.925;

    for (let i = 0; i < anchors.length; i++) {
      const cur = anchors[i];
      const prev = anchors[i - 1];
      const next = anchors[i + 1];

      if (cur.kind === 'context') {
        const yStart = Math.max(headerFloorY, cur.y - 14);
        const yEnd = Math.min(footerCeilY, next ? next.y - 8 : footerCeilY);
        contextBlocks.push({
          from: cur.from,
          to: cur.to,
          pageIndex: page.pageIndex,
          xStartRatio: 0.04,
          xEndRatio: 0.96,
          yStartRatio: Number(Math.max(0.02, yStart / pageH).toFixed(4)),
          yEndRatio: Number(Math.min(0.96, Math.max(yStart / pageH + 0.05, yEnd / pageH)).toFixed(4)),
          text: cur.text,
        });
        continue;
      }

      if (cur.kind !== 'question') continue;

      // Upper search ceiling: never cross the previous anchor (stop/section/question/context) or page header
      const upperBoundaryY = prev ? Math.max(headerFloorY, prev.y + 8) : headerFloorY;
      // Lower search floor: stop strictly before next anchor (`→ Lời giải / Ghi chú:`, next `CÂU`, `HẾT`, etc.)
      const lowerBoundaryY = next ? Math.min(footerCeilY, next.y - 4) : footerCeilY;

      // Expand slightly upward (up to 42pt) to capture tall matrix top rows aligned with `CÂU N`
      const matrixTopWindow = Math.max(upperBoundaryY, cur.y - 44);
      const questionItems = allItems.filter(
        (it) =>
          it.y >= matrixTopWindow &&
          it.y + (it.height || 10) <= lowerBoundaryY + 6 &&
          !isPageChromeLine(foldAscii(it.str), it.y / pageH)
      );

      let tightTopY = cur.y - 12;
      let tightBottomY = Math.min(lowerBoundaryY, cur.maxY + 24);
      if (questionItems.length > 0) {
        const minItemY = Math.min(...questionItems.map((it) => it.y));
        const maxItemY = Math.max(...questionItems.map((it) => it.y + (it.height || 12)));
        tightTopY = Math.max(upperBoundaryY, minItemY - 12);
        tightBottomY = Math.min(lowerBoundaryY, maxItemY + 14);
      }

      // If there's a shared context block right before this question on the same page, note it
      const matchedCtx = contextBlocks.find(
        (c) => cur.number >= c.from && cur.number <= c.to
      );

      const yStartRatio = Math.max(0.02, tightTopY / pageH);
      const yEndRatio = Math.min(0.96, Math.max(yStartRatio + 0.06, tightBottomY / pageH));

      const secDef =
        presetDef.sections.find((s) => s.key === cur.sectionKey) || presetDef.sections[0];

      boxes.push({
        id: `crop-p${page.pageIndex}-q${cur.number}-${boxes.length + 1}`,
        pageIndex: page.pageIndex,
        number: cur.number,
        sectionKey: cur.sectionKey,
        type: secDef.questionType,
        xStartRatio: 0.04,
        xEndRatio: 0.96,
        yStartRatio: Number(yStartRatio.toFixed(4)),
        yEndRatio: Number(yEndRatio.toFixed(4)),
        previewText: cur.label,
        pageWidth: pageW,
        pageHeight: pageH,
        contextBox: matchedCtx || null,
        lockedGroup: matchedCtx ? `ctx-${matchedCtx.from}-${matchedCtx.to}` : null,
      });
    }
  }

  // Attach any detected shared context block to matching questions (even across pages, e.g., Q22 on page 10!)
  if (contextBlocks.length > 0) {
    for (const box of boxes) {
      if (!box.contextBox) {
        const ctx = contextBlocks.find((c) => box.number >= c.from && box.number <= c.to);
        if (ctx) {
          box.contextBox = ctx;
          box.lockedGroup = `ctx-${ctx.from}-${ctx.to}`;
        }
      }
    }
  }

  return boxes;
}

/**
 * Auto-extract exam metadata (duration minutes, title hint) from first page text items.
 */
export function extractExamMetaFromPdfPages(pages = []) {
  const first = pages[0];
  if (!first) return {};
  const lines = groupItemsIntoLines(first.items || []);
  let durationMinutes = null;
  let title = null;

  for (const ln of lines) {
    const folded = foldAscii(ln.text);
    const durMatch = folded.match(/THOI GIAN\s*:?\s*(\d{2,3})\s*PHUT/i);
    if (durMatch) {
      durationMinutes = Number(durMatch[1]);
    }
    if (!title && /^(?:DE\s+(?:THI|CUOI KY|GIUA KY|MINH HOA|LUYEN TAP|SO))/i.test(folded)) {
      title = ln.text.trim();
    }
  }
  return { durationMinutes, title };
}

/**
 * Auto-extract official answers from a PDF's "BẢNG ĐÁP ÁN" / "ĐÁP ÁN" section!
 * Supports:
 * 1) Horizontal answer tables (row of question numbers `1 2 ... 11` above row of letters `B C ... D`)
 * 2) Inline pairs (`1. B  2. C` or `1B 2C 3D` or `Câu 1: B`)
 * Returns `{ found, count, txt, answersMap }` where `txt` is directly compatible with `parseAnswerTxt`.
 */
export function extractAnswerKeyFromPdfPages(pages = [], preset = 'thptqg') {
  const presetDef = PRESETS[preset] || PRESETS.thptqg;
  const answerMap = new Map(); // key: number -> { number, answer, type, sectionKey }
  let inAnswerZone = false;

  const isAnswerHeader = (folded) =>
    /(?:BANG DAP AN|DAP AN DE|DAP AN CHINH THUC|DAP AN THAM KHAO|PHIEU DAP AN)/i.test(folded);

  for (const page of pages) {
    const pageH = page.height || 1;
    const lines = groupItemsIntoLines(page.items || []).filter(
      (ln) => !isPageChromeLine(foldAscii(ln.text), ln.y / pageH)
    );

    const zoneLines = [];
    for (const ln of lines) {
      const folded = foldAscii(ln.text);
      if (isAnswerHeader(folded)) {
        inAnswerZone = true;
        continue;
      }
      if (inAnswerZone) {
        zoneLines.push(ln);
      }
    }

    if (!zoneLines.length) continue;

    // Pass 1: Horizontal table detection (a line of integers followed by a line of A/B/C/D tokens)
    const consumedLineIdx = new Set();
    for (let i = 0; i < zoneLines.length - 1; i++) {
      if (consumedLineIdx.has(i)) continue;
      const curTokens = zoneLines[i].items
        .flatMap((it) =>
          String(it.str || '')
            .trim()
            .split(/\s+/)
            .filter(Boolean)
            .map((tok, k, arr) => ({
              tok,
              x: it.x + (arr.length > 1 ? (k * (it.width || 24)) / arr.length : 0),
            }))
        );

      const isNumberRow =
        curTokens.length >= 2 && curTokens.every((t) => /^\d{1,3}$/.test(t.tok));
      if (!isNumberRow) continue;

      // Look at next 1-2 lines for matching A/B/C/D answer row
      for (let j = i + 1; j <= Math.min(i + 2, zoneLines.length - 1); j++) {
        const nextTokens = zoneLines[j].items
          .flatMap((it) =>
            String(it.str || '')
              .trim()
              .split(/\s+/)
              .filter(Boolean)
              .map((tok, k, arr) => ({
                tok: tok.toUpperCase(),
                x: it.x + (arr.length > 1 ? (k * (it.width || 24)) / arr.length : 0),
              }))
          );

        const isMcqRow =
          nextTokens.length >= 2 && nextTokens.every((t) => /^[ABCD]$/.test(t.tok));
        if (!isMcqRow) continue;

        if (curTokens.length === nextTokens.length) {
          for (let k = 0; k < curTokens.length; k++) {
            const num = Number(curTokens[k].tok);
            answerMap.set(num, {
              number: num,
              answer: nextTokens[k].tok,
              type: 'mcq',
            });
          }
        } else {
          // Pair by closest X coordinate
          const usedNext = new Set();
          for (const nt of curTokens) {
            let bestIdx = -1;
            let bestDist = Infinity;
            nextTokens.forEach((at, idx) => {
              if (usedNext.has(idx)) return;
              const d = Math.abs(at.x - nt.x);
              if (d < bestDist) {
                bestDist = d;
                bestIdx = idx;
              }
            });
            if (bestIdx >= 0) {
              usedNext.add(bestIdx);
              const num = Number(nt.tok);
              answerMap.set(num, {
                number: num,
                answer: nextTokens[bestIdx].tok,
                type: 'mcq',
              });
            }
          }
        }
        consumedLineIdx.add(i);
        consumedLineIdx.add(j);
        break;
      }
    }

    // Pass 2: Inline pairs in remaining lines (`1. B  2. C  3. A` or `1B 2C 3D` or `12 13 ... A B ...`)
    for (let i = 0; i < zoneLines.length; i++) {
      if (consumedLineIdx.has(i)) continue;
      const text = zoneLines[i].text.trim();
      const tokens = text.split(/\s+/).filter(Boolean);

      // Case 2a: Same line contains N numbers followed immediately by N A/B/C/D letters (like OCR line `12 13 ... 22 A B ... B`)
      if (tokens.length >= 4 && tokens.length % 2 === 0) {
        const half = tokens.length / 2;
        const firstHalf = tokens.slice(0, half);
        const secondHalf = tokens.slice(half);
        if (
          firstHalf.every((t) => /^\d{1,3}$/.test(t)) &&
          secondHalf.every((t) => /^[ABCD]$/i.test(t))
        ) {
          for (let k = 0; k < half; k++) {
            const num = Number(firstHalf[k]);
            if (!answerMap.has(num)) {
              answerMap.set(num, {
                number: num,
                answer: secondHalf[k].toUpperCase(),
                type: 'mcq',
              });
            }
          }
          continue;
        }
      }

      // Case 2b: Explicit pairs like `1. B`, `2: C`, `3-D`, `4A`
      const pairMatches = [...text.matchAll(/(?:C[âa]u\s*)?(\d{1,3})\s*[.:\-)]?\s*([ABCD])\b/gi)];
      for (const m of pairMatches) {
        const num = Number(m[1]);
        if (num >= 1 && num <= 200 && !answerMap.has(num)) {
          answerMap.set(num, {
            number: num,
            answer: m[2].toUpperCase(),
            type: 'mcq',
          });
        }
      }
    }
  }

  const ordered = [...answerMap.values()].sort((a, b) => a.number - b.number);
  if (!ordered.length) {
    return { found: false, count: 0, txt: '', answers: [] };
  }

  const defaultHeader = `[${presetDef.sections[0].headerTag}]`;
  const txtLines = [
    '# Đáp án được trích xuất tự động từ Bảng đáp án trong PDF',
    defaultHeader,
    ...ordered.map((it) => `${it.number}. ${it.answer}`),
  ];

  return {
    found: true,
    count: ordered.length,
    txt: txtLines.join('\n') + '\n',
    answers: ordered,
  };
}
