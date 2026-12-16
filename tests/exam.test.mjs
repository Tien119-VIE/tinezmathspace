import test from 'node:test';
import assert from 'node:assert/strict';
import {
  compareShortAnswer,
  computeExamMaxScore,
  defaultScoringConfig,
  detectQuestionCropBoxes,
  extractAnswerKeyFromPdfPages,
  getSampleAnswerTxt,
  gradeExam,
  normalizeShortAnswer,
  parseAnswerTxt,
  parseTrueFalseAnswer,
} from '../shared/examEngine.mjs';
import {
  exportCanonicalLatex,
  generateShuffledExamVariant,
  getSampleLatex,
  parseLatexExam,
  toCanonicalLatex,
} from '../shared/latexCanonical.mjs';
import { compileMathExpression, findAxisIntercepts } from '../shared/mathEval.mjs';
import {
  analyzeVariationFunction,
  computeGroupedStats,
  findLocalExtrema,
  generateTikzVariationCode,
} from '../shared/mathToolsEngine.mjs';
import { FORMULAS_DATA } from '../src/formulasData.js';

test('strict .txt parser handles THPTQG 3 parts, comments, blank lines & all answer formats', () => {
  const txt = `
# Ghi chú đầu file

[PHAN 1]
1. A
2-b
3: C

[PHAN 2]
1. Đ S Đ S
2. DSDS
3. Đ-S-Đ-S
4. a) Đ, b) S, c) Đ, d) S

[PHAN 3]
1. 12,5
2. -3
3. 12345
`;
  const parsed = parseAnswerTxt(txt, 'thptqg');
  assert.equal(parsed.errors.length, 0);
  assert.equal(parsed.valid, true);
  assert.equal(parsed.items.length, 10);

  // Part 1 MCQ
  assert.equal(parsed.items[0].answer, 'A');
  assert.equal(parsed.items[1].answer, 'B');
  assert.equal(parsed.items[2].answer, 'C');

  // Part 2 True/False all 4 syntaxes
  const expectedTf = { a: true, b: false, c: true, d: false };
  assert.deepEqual(parsed.items[3].answer, expectedTf);
  assert.deepEqual(parsed.items[4].answer, expectedTf);
  assert.deepEqual(parsed.items[5].answer, expectedTf);
  assert.deepEqual(parsed.items[6].answer, expectedTf);

  // Part 3 Short answer normalization + >4 char warning (still valid!)
  assert.equal(parsed.items[7].answer, '12.5');
  assert.equal(parsed.items[7].status, 'valid');
  assert.equal(parsed.items[9].answer, '12345');
  assert.equal(parsed.items[9].status, 'warning');
  assert.equal(parsed.warnings.length, 1);
});

test('strict .txt parser rejects invalid MCQ option and incomplete/extra True-False with exact line numbers', () => {
  const txt = `[PHAN 1]
1. E
[PHAN 2]
1. Đ S Đ
2. Đ S Đ S Đ`;
  const parsed = parseAnswerTxt(txt, 'thptqg');
  assert.equal(parsed.valid, false);
  assert.equal(parsed.errors.length, 3);
  assert.equal(parsed.errors[0].line, 2);
  assert.equal(parsed.errors[1].line, 4);
  assert.equal(parsed.errors[2].line, 5);

  assert.equal(parseTrueFalseAnswer('a) Đ, b) S, c) Đ').ok, false);
  assert.equal(parseTrueFalseAnswer('T F T F').ok, true);
  assert.deepEqual(parseTrueFalseAnswer('T F T F').value, { a: true, b: false, c: true, d: false });
});

test('strict .txt parser handles V-ACT 4 fixed sections cleanly', () => {
  const sample = getSampleAnswerTxt('vact');
  const parsed = parseAnswerTxt(sample, 'vact');
  assert.equal(parsed.valid, true);
  assert.equal(parsed.errors.length, 0);
  assert.equal(parsed.items.length, 16);
  assert.deepEqual(
    parsed.sectionsSummary.map((s) => s.count),
    [4, 4, 4, 4]
  );
});

test('short answer numeric equivalence normalizes comma, dot, and extra whitespace', () => {
  assert.equal(normalizeShortAnswer('  12 , 5 '), '12.5');
  assert.equal(compareShortAnswer('12,5', '12.5'), true);
  assert.equal(compareShortAnswer('12.50', '12,5'), true);
  assert.equal(compareShortAnswer('−3', '-3'), true);
  assert.equal(compareShortAnswer('12,6', '12.5'), false);
});

test('THPTQG progressive scoring rubric awards 0.1 / 0.25 / 0.5 / 1.0 for Part II and normalizes Part III', () => {
  const exam = {
    id: 'test-thpt',
    preset: 'thptqg',
    scoring: defaultScoringConfig('thptqg'),
    questions: [
      { id: 'q1', number: 1, sectionKey: 'PHAN_1', type: 'mcq', topic: 'Hàm số', answer: 'A' },
      { id: 'q2', number: 1, sectionKey: 'PHAN_2', type: 'true_false', topic: 'Oxyz', answer: { a: true, b: false, c: true, d: false } },
      { id: 'q3', number: 2, sectionKey: 'PHAN_2', type: 'true_false', topic: 'Hàm số', answer: { a: true, b: true, c: true, d: true } },
      { id: 'q4', number: 3, sectionKey: 'PHAN_2', type: 'true_false', topic: 'Tích phân', answer: { a: false, b: false, c: true, d: true } },
      { id: 'q5', number: 4, sectionKey: 'PHAN_2', type: 'true_false', topic: 'Xác suất', answer: { a: true, b: false, c: false, d: true } },
      { id: 'q6', number: 1, sectionKey: 'PHAN_3', type: 'short_answer', topic: 'Tích phân', answer: '12.5' },
    ],
  };

  assert.equal(computeExamMaxScore(exam), 4.75);

  const result = gradeExam(exam, {
    q1: 'A', // +0.25
    q2: { a: true, b: true, c: false, d: true }, // 1/4 right => +0.1
    q3: { a: true, b: true, c: false, d: false }, // 2/4 right => +0.25
    q4: { a: false, b: false, c: true, d: false }, // 3/4 right => +0.5
    q5: { a: true, b: false, c: false, d: true }, // 4/4 right => +1.0
    q6: ' 12,5 ', // normalized match => +0.5
  });

  assert.equal(result.totalEarned, 2.6);
  assert.equal(result.totalMax, 4.75);
  assert.equal(result.questionResults[1].earnedPoints, 0.1);
  assert.equal(result.questionResults[2].earnedPoints, 0.25);
  assert.equal(result.questionResults[3].earnedPoints, 0.5);
  assert.equal(result.questionResults[4].earnedPoints, 1.0);
  assert.equal(result.questionResults[5].isCorrect, true);
});

test('V-ACT grading aggregates 4 sections on 1200 scale accurately', () => {
  const exam = {
    id: 'test-vact',
    preset: 'vact',
    scoring: defaultScoringConfig('vact'),
    questions: [
      { id: 'tv1', number: 1, sectionKey: 'TIENG_VIET', type: 'mcq', topic: 'Tiếng Việt', answer: 'A' },
      { id: 'tv2', number: 2, sectionKey: 'TIENG_VIET', type: 'mcq', topic: 'Tiếng Việt', answer: 'B' },
      { id: 'en1', number: 3, sectionKey: 'TIENG_ANH', type: 'mcq', topic: 'Tiếng Anh', answer: 'C' },
      { id: 'm1', number: 4, sectionKey: 'TOAN_HOC', type: 'mcq', topic: 'Toán học', answer: 'D' },
      { id: 's1', number: 5, sectionKey: 'TU_DUY_KHOA_HOC', type: 'mcq', topic: 'Tư duy khoa học', answer: 'A' },
    ],
  };

  assert.equal(computeExamMaxScore(exam), 1200);
  const res = gradeExam(exam, { tv1: 'A', tv2: 'C', en1: 'C', m1: 'D', s1: 'B' });
  // Tiếng Việt 1/2 = 150, Tiếng Anh 1/1 = 300, Toán 1/1 = 300, TDKH 0/1 = 0 => 750
  assert.equal(res.totalEarned, 750);
  assert.equal(res.sectionBreakdown.length, 4);
});

test('PDF text-coordinate auto-cropper detects Phần and Câu bounding boxes in order', () => {
  const boxes = detectQuestionCropBoxes(
    [
      {
        pageIndex: 0,
        width: 600,
        height: 1000,
        items: [
          { str: 'Phần 1. Trắc nghiệm nhiều phương án', x: 40, y: 60, height: 14 },
          { str: 'Câu 1. Tìm cực trị hàm số', x: 40, y: 120, height: 12 },
          { str: 'Câu 2. Tính tích phân sau', x: 40, y: 340, height: 12 },
          { str: 'Phần 2. Trắc nghiệm Đúng Sai', x: 40, y: 580, height: 14 },
          { str: 'Câu 1. Xét các mệnh đề trong Oxyz', x: 40, y: 640, height: 12 },
        ],
      },
    ],
    'thptqg'
  );

  assert.equal(boxes.length, 3);
  assert.equal(boxes[0].sectionKey, 'PHAN_1');
  assert.equal(boxes[0].number, 1);
  assert.ok(boxes[0].yEndRatio > boxes[0].yStartRatio);
  assert.equal(boxes[1].sectionKey, 'PHAN_1');
  assert.equal(boxes[1].number, 2);
  assert.equal(boxes[2].sectionKey, 'PHAN_2');
  assert.equal(boxes[2].type, 'true_false');
});

test('PDF auto-cropper stops before Lời giải / Ghi chú and extracts horizontal BẢNG ĐÁP ÁN', () => {
  const pages = [
    {
      pageIndex: 0,
      width: 600,
      height: 1000,
      items: [
        { str: 'CÂU 1 VẬN DỤNG Cho ma trận A khả nghịch.', x: 40, y: 180, height: 12 },
        { str: 'A. 3a+b-9=0   B. 3a+3b-9!=0', x: 40, y: 240, height: 12 },
        { str: '→ Lời giải / Ghi chú:', x: 40, y: 270, height: 12 },
        { str: 'CÂU 2 VẬN DỤNG Tìm m.', x: 40, y: 650, height: 12 },
      ],
    },
    {
      pageIndex: 9,
      width: 600,
      height: 1000,
      items: [
        { str: '⋆ BẢNG ĐÁP ÁN', x: 40, y: 580, height: 14 },
        { str: '1 2 3 4 5', x: 60, y: 630, height: 12 },
        { str: 'B C C B A', x: 60, y: 660, height: 12 },
      ],
    },
  ];

  const boxes = detectQuestionCropBoxes(pages, 'thptqg');
  assert.equal(boxes.length, 2);
  // Box 1 must stop before `→ Lời giải / Ghi chú:` (y=270 => 0.27) rather than extending to Câu 2 (y=650)
  assert.ok(boxes[0].yEndRatio <= 0.28);

  const keyRes = extractAnswerKeyFromPdfPages(pages, 'thptqg');
  assert.equal(keyRes.found, true);
  assert.equal(keyRes.count, 5);
  assert.deepEqual(
    keyRes.answers.map((a) => a.answer),
    ['B', 'C', 'C', 'B', 'A']
  );
});

test('Canonical Simplified LaTeX expands custom macros, strips decorative commands, and extracts all 3 question types', () => {
  const sample = getSampleLatex('thptqg');
  const { canonical, stats } = toCanonicalLatex(sample);

  // Macros \R and \vt expanded; preamble & \textcolor & \vspace removed
  assert.ok(canonical.includes('\\mathbb{R}'));
  assert.ok(canonical.includes('\\overrightarrow{n}_1'));
  assert.equal(canonical.includes('\\documentclass'), false);
  assert.equal(canonical.includes('\\textcolor'), false);
  assert.equal(canonical.includes('\\vspace'), false);
  assert.ok(stats.expandedMacros.includes('\\R'));
  assert.ok(stats.expandedMacros.includes('\\vt'));

  const parsed = parseLatexExam(sample, 'thptqg');
  assert.equal(parsed.valid, true);
  assert.equal(parsed.questions.length, 5);
  assert.equal(parsed.questions[0].type, 'mcq');
  assert.equal(parsed.questions[0].answer, 'B');
  assert.equal(parsed.questions[3].type, 'true_false');
  assert.deepEqual(parsed.questions[3].answer, { a: true, b: false, c: true, d: true });
  assert.equal(parsed.questions[4].type, 'short_answer');
  assert.equal(parsed.questions[4].answer, '12.5');
});

test('Shuffled exam variant remaps official MCQ answers accurately and round-trips through Canonical .tex export', () => {
  const parsed = parseLatexExam(getSampleLatex('hk251'), 'thptqg');
  assert.equal(parsed.valid, true);
  assert.equal(parsed.questions.length, 3);

  const variant101 = generateShuffledExamVariant(parsed.questions, {
    seed: 101,
    shuffleQuestions: true,
    shuffleChoices: true,
  });

  // Verify every shuffled question still maps its official answer letter to the EXACT original correct choice text
  const letters = ['A', 'B', 'C', 'D'];
  for (const sq of variant101) {
    const orig = parsed.questions.find((o) => o.promptText === sq.promptText);
    assert.ok(orig);
    const origBody = orig.choices[letters.indexOf(orig.answer)].replace(/^[ABCD]\.\s*/, '').trim();
    const newBody = sq.choices[letters.indexOf(sq.answer)].replace(/^[ABCD]\.\s*/, '').trim();
    assert.equal(newBody, origBody);
  }

  // Export clean Canonical .tex and re-parse -> must remain 100% valid with same question count
  const exported = exportCanonicalLatex(
    { title: 'HK251 Ca 1', preset: 'thptqg', durationMinutes: 70, questions: variant101 },
    { includeSolutions: true, examCode: '101' }
  );
  const reparsed = parseLatexExam(exported, 'thptqg');
  assert.equal(reparsed.valid, true);
  assert.equal(reparsed.questions.length, 3);
});

test('Canonical V-ACT LaTeX sample parses all 4 fixed sections separately', () => {
  const parsed = parseLatexExam(getSampleLatex('vact'), 'vact');
  assert.equal(parsed.valid, true);
  assert.equal(parsed.questions.length, 8);
  assert.deepEqual(
    parsed.questions.map((q) => q.sectionKey),
    [
      'TIENG_VIET',
      'TIENG_VIET',
      'TIENG_ANH',
      'TIENG_ANH',
      'TOAN_HOC',
      'TOAN_HOC',
      'TU_DUY_KHOA_HOC',
      'TU_DUY_KHOA_HOC',
    ]
  );

  // V-ACT is allowed to shuffle
  const vactShuffled = generateShuffledExamVariant(parsed.questions, {
    seed: 205,
    shuffleQuestions: true,
    shuffleChoices: true,
  });
  assert.equal(vactShuffled.length, 8);
});

test('True/False (PHAN_2) can shuffle question order while preserving a, b, c, d sub-items', () => {
  const sample = parseLatexExam(getSampleLatex('thptqg'), 'thptqg').questions;
  const tfOrig = sample.filter((q) => q.sectionKey === 'PHAN_2');
  const shuffled = generateShuffledExamVariant(sample, {
    seed: 999,
    shuffleQuestions: true,
    shuffleChoices: true,
  });
  const tfAfter = shuffled.filter((q) => q.sectionKey === 'PHAN_2');
  assert.equal(tfAfter.length, tfOrig.length);
  tfAfter.forEach((sq) => {
    const orig = tfOrig.find((o) => o.promptText === sq.promptText);
    assert.ok(orig);
    assert.deepEqual(sq.subItems, orig.subItems);
    assert.deepEqual(sq.answer, orig.answer);
  });
});

test('Canonical LaTeX preserves \\\\ row breaks inside pmatrix, cases, align*, and tabular', () => {
  const tex = `
\\begin{ex}
Cho ma trận $A = \\begin{pmatrix} 1 & 2 \\\\ 3 & 4 \\end{pmatrix}$ và hệ:
\\begin{align*}
x + y &= 3 \\\\
2x - y &= 0
\\end{align*}
Bảng số liệu:
\\begin{tabular}{|c|c|}
\\hline
$x$ & $0$ \\\\
\\hline
$f(x)$ & $1$ \\\\
\\hline
\\end{tabular}
\\choice{\\True $1$}{$2$}{$3$}{$4$}
\\end{ex}`;

  const parsed = parseLatexExam(tex, 'thptqg');
  assert.equal(parsed.valid, true);
  const prompt = parsed.questions[0].promptText;
  assert.ok(prompt.includes('1 & 2 \\\\ 3 & 4'));
  assert.ok(prompt.includes('\\begin{align*}'));
  assert.ok(prompt.includes('x + y &= 3 \\\\'));
  assert.ok(prompt.includes('\\begin{tabular}{|c|c|}'));
});

test('CSP-safe math expression parser evaluates 2D functions with parameter m and finds axis intercepts', () => {
  const c1 = compileMathExpression('x^2 - 2*m*x + 1');
  assert.equal(c1.ok, true);
  assert.equal(c1.usesM, true);
  // When m = 1: (x - 1)^2 => f(0) = 1, f(1) = 0, f(3) = 4
  assert.equal(c1.fn(0, 1), 1);
  assert.equal(c1.fn(1, 1), 0);
  assert.equal(c1.fn(3, 1), 4);

  const c2 = compileMathExpression('x^2 - 4');
  assert.equal(c2.ok, true);
  const ic = findAxisIntercepts(c2.fn, 0, -5, 5, 200);
  assert.equal(ic.yIntercept, -4);
  assert.ok(ic.xRoots.some((r) => Math.abs(r + 2) < 0.02));
  assert.ok(ic.xRoots.some((r) => Math.abs(r - 2) < 0.02));

  // Implicit multiplication & trig
  const c3 = compileMathExpression('2x + sin(0)');
  assert.equal(c3.ok, true);
  assert.equal(c3.fn(3, 0), 6);

  // Reject unsafe code injection attempts
  assert.equal(compileMathExpression('window.alert(1)').ok, false);
});

test('FORMULAS_DATA exports intact dataset from formulasData.txt for Formula Library & Ctrl+K', () => {
  assert.equal(FORMULAS_DATA.length, 24);
  assert.ok(FORMULAS_DATA.every((f) => f.id && f.topic && f.grade && f.title && f.latex));
});

test('Variation Table Engine analyzes cubic, quartic, rational 1/1, rational 2/1 & outputs valid TikZ tkz-tab', () => {
  // Cubic y = x^3 - 3x^2 + 2 => roots 0 (CĐ=2), 2 (CT=-2)
  const cub = analyzeVariationFunction('cubic', { a: 1, b: -3, c: 0, d: 2 });
  assert.equal(cub.ok, true);
  assert.equal(cub.nodes.length, 4);
  assert.equal(cub.nodes[1].label, '0');
  assert.equal(cub.nodes[1].extremum, 'CĐ');
  assert.equal(cub.nodes[1].yLabel, '2');
  assert.equal(cub.nodes[2].label, '2');
  assert.equal(cub.nodes[2].extremum, 'CT');
  assert.equal(cub.nodes[2].yLabel, '-2');

  const tikz = generateTikzVariationCode(cub);
  assert.ok(tikz.includes('\\tkzTabInit'));
  assert.ok(tikz.includes('\\tkzTabLine'));
  assert.ok(tikz.includes('\\tkzTabVar'));

  // Rational 1/1: y = (2x - 1)/(x - 1) => vertical asymptote x = 1 (`||`)
  const r11 = analyzeVariationFunction('rational11', { a: 2, b: -1, c: 1, d: -1 });
  assert.equal(r11.ok, true);
  assert.equal(r11.nodes[1].type, 'asymptote');
  assert.equal(r11.nodes[1].label, '1');
  assert.equal(r11.nodes[1].yPrimeAt, '||');

  // Rational 2/1: y = (x^2 - 2x + 2)/(x - 1) => roots 0, 2 and asymptote 1
  const r21 = analyzeVariationFunction('rational21', { a: 1, b: -2, c: 2, p: 1, q: -1 });
  assert.equal(r21.ok, true);
  assert.equal(r21.nodes.length, 5);
  assert.equal(r21.nodes[2].type, 'asymptote');
});

test('Parametric Lab local extrema detector finds CĐ/CT accurately for x^3 - 3*m*x + 1', () => {
  const c = compileMathExpression('x^3 - 3*m*x + 1');
  assert.equal(c.ok, true);
  // At m = 1: y = x^3 - 3x + 1 => CĐ(-1; 3), CT(1; -1)
  const ext = findLocalExtrema(c.fn, 1, -4, 4, 300);
  assert.equal(ext.length, 2);
  assert.equal(ext[0].type, 'CĐ');
  assert.ok(Math.abs(ext[0].x + 1) < 0.05 && Math.abs(ext[0].y - 3) < 0.05);
  assert.equal(ext[1].type, 'CT');
  assert.ok(Math.abs(ext[1].x - 1) < 0.05 && Math.abs(ext[1].y + 1) < 0.05);
});

test('Grouped Statistics engine computes Mean, Q1, Q2, Q3, ΔQ, Variance & StdDev accurately (Toán 12 mới)', () => {
  const stats = computeGroupedStats([
    { from: 20, to: 25, freq: 5 },
    { from: 25, to: 30, freq: 12 },
    { from: 30, to: 35, freq: 18 },
    { from: 35, to: 40, freq: 10 },
    { from: 40, to: 45, freq: 5 },
  ]);
  assert.equal(stats.ok, true);
  assert.equal(stats.n, 50);
  assert.equal(stats.mean, 32.3);
  // Q1: target 12.5 in [25;30), prevCum=5, freq=12 => 25 + (7.5/12)*5 = 28.125
  assert.equal(stats.q1, 28.125);
  // Q2: target 25 in [30;35), prevCum=17, freq=18 => 30 + (8/18)*5 = 32.2222
  assert.ok(Math.abs(stats.q2 - 32.2222) < 1e-3);
  // Q3: target 37.5 in [35;40), prevCum=35, freq=10 => 35 + (2.5/10)*5 = 36.25
  assert.equal(stats.q3, 36.25);
  assert.equal(stats.iqr, 8.125);
  assert.ok(stats.variance > 0 && Math.abs(stats.stdDev - Math.sqrt(stats.variance)) < 1e-3);
});
