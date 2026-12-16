// TinezMathSpace — Pure Math Tools Engine
// 1) Variation Table Analyzer (Cubic, Biquadratic, Rational 1/1, Rational 2/1) + TikZ tkz-tab Generator
// 2) Numerical Local Extrema Detector for Parametric Lab
// 3) Grouped Statistics Calculator (Toán 12 mới: Mean, Q1, Q2, Q3, IQR ΔQ, Variance s², StdDev s)

export function fmtNum(v, digits = 2) {
  if (v === Infinity) return '+∞';
  if (v === -Infinity) return '-∞';
  if (!Number.isFinite(v)) return '—';
  const rounded = Math.abs(v) < 1e-9 ? 0 : Number(v.toFixed(digits));
  return String(rounded);
}

export function fmtTexNum(v, digits = 2) {
  if (v === Infinity) return '+\\infty';
  if (v === -Infinity) return '-\\infty';
  if (!Number.isFinite(v)) return '?';
  const rounded = Math.abs(v) < 1e-9 ? 0 : Number(v.toFixed(digits));
  return String(rounded);
}

function fmtSignedTerm(coeff, varPart, isFirst = false) {
  if (Math.abs(coeff) < 1e-9) return '';
  const sign = coeff < 0 ? '-' : isFirst ? '' : '+';
  const absVal = Math.abs(coeff);
  const numStr = varPart && Math.abs(absVal - 1) < 1e-9 ? '' : fmtNum(absVal);
  return `${isFirst ? sign : ` ${sign} `}${numStr}${varPart}`;
}

function buildPolyLatex(terms) {
  let out = '';
  for (const [c, v] of terms) {
    const piece = fmtSignedTerm(c, v, out === '');
    if (piece) out += piece;
  }
  return out || '0';
}

function solveQuadratic(A, B, C) {
  if (Math.abs(A) < 1e-9) {
    if (Math.abs(B) < 1e-9) return [];
    return [-C / B];
  }
  const delta = B * B - 4 * A * C;
  if (delta < -1e-9) return [];
  if (Math.abs(delta) <= 1e-9) return [-B / (2 * A)];
  const sq = Math.sqrt(delta);
  return [(-B - sq) / (2 * A), (-B + sq) / (2 * A)].sort((x, y) => x - y);
}

/**
 * Analyze a standard Vietnamese textbook function and produce a complete Variation Table model.
 * Supported `kind`: 'cubic' | 'quartic' | 'rational11' | 'rational21'
 */
export function analyzeVariationFunction(kind, rawCoeffs = {}) {
  const num = (k, def = 0) => {
    const v = Number(rawCoeffs[k]);
    return Number.isFinite(v) ? v : def;
  };

  let f;
  let df;
  let formulaLatex = '';
  let derivativeLatex = '';
  let domainText = 'D = ℝ';
  let asymptoteX = null;
  let asymptoteDesc = [];
  let critRoots = [];

  if (kind === 'cubic') {
    const a = num('a', 1);
    const b = num('b', -3);
    const c = num('c', 0);
    const d = num('d', 2);
    if (Math.abs(a) < 1e-9) return { ok: false, error: 'Hệ số a của hàm bậc 3 phải khác 0.' };
    f = (x) => a * x ** 3 + b * x ** 2 + c * x + d;
    df = (x) => 3 * a * x ** 2 + 2 * b * x + c;
    formulaLatex = `y = ${buildPolyLatex([[a, 'x^3'], [b, 'x^2'], [c, 'x'], [d, '']])}`;
    derivativeLatex = `y' = ${buildPolyLatex([[3 * a, 'x^2'], [2 * b, 'x'], [c, '']])}`;
    critRoots = solveQuadratic(3 * a, 2 * b, c);
  } else if (kind === 'quartic') {
    const a = num('a', 1);
    const b = num('b', -2);
    const c = num('c', 1);
    if (Math.abs(a) < 1e-9) return { ok: false, error: 'Hệ số a của hàm trùng phương phải khác 0.' };
    f = (x) => a * x ** 4 + b * x ** 2 + c;
    df = (x) => 4 * a * x ** 3 + 2 * b * x;
    formulaLatex = `y = ${buildPolyLatex([[a, 'x^4'], [b, 'x^2'], [c, '']])}`;
    derivativeLatex = `y' = ${buildPolyLatex([[4 * a, 'x^3'], [2 * b, 'x']])}`;
    const r = -b / (2 * a);
    critRoots = r > 1e-9 ? [-Math.sqrt(r), 0, Math.sqrt(r)] : [0];
  } else if (kind === 'rational11') {
    const a = num('a', 1);
    const b = num('b', 1);
    const c = num('c', 1);
    const d = num('d', -1);
    if (Math.abs(c) < 1e-9) return { ok: false, error: 'Hệ số c ở mẫu phải khác 0.' };
    const det = a * d - b * c;
    if (Math.abs(det) < 1e-9) return { ok: false, error: 'Hàm hằng vì ad - bc = 0.' };
    asymptoteX = -d / c;
    f = (x) => (a * x + b) / (c * x + d);
    df = (x) => det / (c * x + d) ** 2;
    const numStr = buildPolyLatex([[a, 'x'], [b, '']]);
    const denStr = buildPolyLatex([[c, 'x'], [d, '']]);
    formulaLatex = `y = \\frac{${numStr}}{${denStr}}`;
    derivativeLatex = `y' = \\frac{${fmtNum(det)}}{(${denStr})^2}`;
    domainText = `D = ℝ \\ {${fmtNum(asymptoteX)}}`;
    asymptoteDesc = [`TCĐ: x = ${fmtNum(asymptoteX)}`, `TCN: y = ${fmtNum(a / c)}`];
    critRoots = [];
  } else if (kind === 'rational21') {
    const a = num('a', 1);
    const b = num('b', -2);
    const c = num('c', 2);
    const p = num('p', 1);
    const q = num('q', -1);
    if (Math.abs(a) < 1e-9 || Math.abs(p) < 1e-9) {
      return { ok: false, error: 'Hệ số a và p phải khác 0.' };
    }
    asymptoteX = -q / p;
    f = (x) => (a * x * x + b * x + c) / (p * x + q);
    df = (x) => (a * p * x * x + 2 * a * q * x + (b * q - c * p)) / (p * x + q) ** 2;
    const numStr = buildPolyLatex([[a, 'x^2'], [b, 'x'], [c, '']]);
    const denStr = buildPolyLatex([[p, 'x'], [q, '']]);
    const derivNum = buildPolyLatex([[a * p, 'x^2'], [2 * a * q, 'x'], [b * q - c * p, '']]);
    formulaLatex = `y = \\frac{${numStr}}{${denStr}}`;
    derivativeLatex = `y' = \\frac{${derivNum}}{(${denStr})^2}`;
    domainText = `D = ℝ \\ {${fmtNum(asymptoteX)}}`;
    const kSlope = a / p;
    const lInt = (b - (a * q) / p) / p;
    asymptoteDesc = [
      `TCĐ: x = ${fmtNum(asymptoteX)}`,
      `TCX: y = ${buildPolyLatex([[kSlope, 'x'], [lInt, '']])}`,
    ];
    critRoots = solveQuadratic(a * p, 2 * a * q, b * q - c * p).filter(
      (r) => Math.abs(r - asymptoteX) > 1e-6
    );
  } else {
    return { ok: false, error: 'Dạng hàm chưa hỗ trợ.' };
  }

  // Deduplicate & merge critical points + asymptote in ascending x order
  const specials = [];
  for (const r of critRoots) {
    if (!specials.some((s) => Math.abs(s.x - r) < 1e-5)) {
      specials.push({ x: r, type: 'root' });
    }
  }
  if (asymptoteX !== null) {
    specials.push({ x: asymptoteX, type: 'asymptote' });
  }
  specials.sort((u, v) => u.x - v.x);

  // Build full ordered column nodes: [-∞, ...specials, +∞]
  const nodes = [
    { x: -Infinity, type: 'inf', label: '-∞', texLabel: '-\\infty' },
    ...specials.map((s) => ({
      ...s,
      label: fmtNum(s.x),
      texLabel: fmtTexNum(s.x),
    })),
    { x: Infinity, type: 'inf', label: '+∞', texLabel: '+\\infty' },
  ];

  // Determine y' sign on each open interval between adjacent nodes
  const intervals = [];
  for (let i = 0; i < nodes.length - 1; i++) {
    const left = nodes[i].x;
    const right = nodes[i + 1].x;
    let sampleX;
    if (left === -Infinity && right === Infinity) sampleX = 0;
    else if (left === -Infinity) sampleX = right - 2;
    else if (right === Infinity) sampleX = left + 2;
    else sampleX = (left + right) / 2;

    const slope = df(sampleX);
    const sign = slope > 0 ? '+' : '-';
    intervals.push({
      sign,
      dir: sign === '+' ? 'up' : 'down',
    });
  }

  // Compute y values / one-sided limits at each node
  const limitAtInf = (isPos) => {
    const bigX = isPos ? 1e5 : -1e5;
    if (kind === 'rational11') {
      const a = num('a', 1);
      const c = num('c', 1);
      return a / c;
    }
    const val = f(bigX);
    return val > 0 ? Infinity : -Infinity;
  };

  const enrichedNodes = nodes.map((nd, idx) => {
    if (nd.type === 'inf') {
      const lim = limitAtInf(nd.x === Infinity);
      return {
        ...nd,
        yPrimeAt: '',
        yVal: lim,
        yLabel: fmtNum(lim),
        yTex: fmtTexNum(lim),
        pos: lim === Infinity ? 'top' : lim === -Infinity ? 'bottom' : 'mid',
      };
    }
    if (nd.type === 'asymptote') {
      const eps = 1e-4;
      const yL = f(nd.x - eps) > 0 ? Infinity : -Infinity;
      const yR = f(nd.x + eps) > 0 ? Infinity : -Infinity;
      return {
        ...nd,
        yPrimeAt: '||',
        yLeft: yL,
        yRight: yR,
        yLeftLabel: fmtNum(yL),
        yRightLabel: fmtNum(yR),
        yLeftTex: fmtTexNum(yL),
        yRightTex: fmtTexNum(yR),
        leftPos: yL === Infinity ? 'top' : 'bottom',
        rightPos: yR === Infinity ? 'top' : 'bottom',
      };
    }
    // Critical root where y' = 0
    const yv = f(nd.x);
    const leftDir = intervals[idx - 1]?.dir;
    const rightDir = intervals[idx]?.dir;
    let extremum = null;
    let pos = 'mid';
    if (leftDir === 'up' && rightDir === 'down') {
      extremum = 'CĐ';
      pos = 'top';
    } else if (leftDir === 'down' && rightDir === 'up') {
      extremum = 'CT';
      pos = 'bottom';
    }
    return {
      ...nd,
      yPrimeAt: '0',
      yVal: yv,
      yLabel: fmtNum(yv),
      yTex: fmtTexNum(yv),
      extremum,
      pos,
    };
  });

  // Fix inf node vertical placement relative to adjacent arrow direction for clean SVG layout
  if (enrichedNodes[0].pos === 'mid') {
    enrichedNodes[0].pos = intervals[0]?.dir === 'up' ? 'bottom' : 'top';
  }
  const lastIdx = enrichedNodes.length - 1;
  if (enrichedNodes[lastIdx].pos === 'mid') {
    enrichedNodes[lastIdx].pos = intervals[intervals.length - 1]?.dir === 'up' ? 'top' : 'bottom';
  }

  return {
    ok: true,
    kind,
    formulaLatex,
    derivativeLatex,
    domainText,
    asymptoteDesc,
    nodes: enrichedNodes,
    intervals,
  };
}

/**
 * Generate clean LaTeX TikZ (`tkz-tab`) code for a Variation Table analysis.
 */
export function generateTikzVariationCode(analysis) {
  if (!analysis?.ok) return '';
  const xCols = analysis.nodes.map((n) => `$${n.texLabel}$`).join(', ');

  // Build \tkzTabLine tokens: , sign , 0/d , sign , ...
  const signTokens = [''];
  for (let i = 0; i < analysis.intervals.length; i++) {
    signTokens.push(analysis.intervals[i].sign);
    if (i < analysis.intervals.length - 1) {
      const midNode = analysis.nodes[i + 1];
      signTokens.push(midNode.type === 'asymptote' ? 'd' : 'z');
    }
  }
  signTokens.push('');

  // Build \tkzTabVar tokens
  const varTokens = analysis.nodes.map((nd) => {
    if (nd.type === 'asymptote') {
      const lMark = nd.leftPos === 'top' ? '+' : '-';
      const rMark = nd.rightPos === 'top' ? '+' : '-';
      return `${lMark}D${rMark}/ $${nd.yLeftTex}$ / $${nd.yRightTex}$`;
    }
    const mark = nd.pos === 'top' ? '+' : '-';
    return `${mark}/ $${nd.yTex}$`;
  });

  return [
    `% Bảng biến thiên của ${analysis.formulaLatex} — Xuất từ TinezMathSpace`,
    '% Yêu cầu gói: \\usepackage{tkz-tab}',
    '\\begin{tikzpicture}',
    `  \\tkzTabInit[nocadre=false, lgt=1.2, espcl=2.4]{$x$/0.8, $y'$/0.8, $y$/2.0}{${xCols}}`,
    `  \\tkzTabLine{${signTokens.join(', ')}}`,
    `  \\tkzTabVar{${varTokens.join(', ')}}`,
    '\\end{tikzpicture}',
  ].join('\n');
}

/**
 * Numerical local extrema finder for Parametric Lab (detects sign changes of f'(x)).
 */
export function findLocalExtrema(fn, m, xMin, xMax, samples = 320) {
  const extrema = [];
  const dx = (xMax - xMin) / samples;
  const h = Math.max(1e-4, dx * 0.15);
  const deriv = (x) => (fn(x + h, m) - fn(x - h, m)) / (2 * h);

  let prevX = xMin + h;
  let prevD = deriv(prevX);

  for (let i = 1; i < samples; i++) {
    const curX = xMin + i * dx;
    const curD = deriv(curX);

    if (
      Number.isFinite(prevD) &&
      Number.isFinite(curD) &&
      prevD * curD < 0 &&
      Math.abs(curD - prevD) < 80
    ) {
      let lo = prevX;
      let hi = curX;
      let dLo = prevD;
      for (let s = 0; s < 20; s++) {
        const mid = (lo + hi) / 2;
        const dMid = deriv(mid);
        if (!Number.isFinite(dMid)) break;
        if (dLo * dMid <= 0) hi = mid;
        else {
          lo = mid;
          dLo = dMid;
        }
      }
      const xExt = (lo + hi) / 2;
      const yExt = fn(xExt, m);
      if (Number.isFinite(yExt) && Math.abs(yExt) < 1e4) {
        const type = prevD > 0 && curD < 0 ? 'CĐ' : 'CT';
        if (!extrema.some((e) => Math.abs(e.x - xExt) < dx * 1.5)) {
          extrema.push({
            x: Number(xExt.toFixed(2)),
            y: Number(yExt.toFixed(2)),
            type,
          });
        }
      }
    }
    prevX = curX;
    prevD = curD;
  }

  return extrema.slice(0, 8);
}

/**
 * Compute Grouped Frequency Distribution Statistics (Toán 12 SGK mới):
 * Mean x̄, Quartiles Q1, Q2, Q3, Interquartile Range ΔQ = Q3 - Q1, Variance s², StdDev s.
 */
export function computeGroupedStats(rawRows = []) {
  const rows = rawRows
    .map((r) => ({
      from: Number(r.from),
      to: Number(r.to),
      freq: Number(r.freq),
    }))
    .filter(
      (r) =>
        Number.isFinite(r.from) &&
        Number.isFinite(r.to) &&
        r.to > r.from &&
        Number.isFinite(r.freq) &&
        r.freq >= 0
    );

  const n = rows.reduce((s, r) => s + r.freq, 0);
  if (!rows.length || n <= 0) {
    return { ok: false, error: 'Cần ít nhất 1 khoảng hợp lệ (a < b) với tổng tần số > 0.' };
  }

  let cum = 0;
  const enriched = rows.map((r) => {
    const mid = (r.from + r.to) / 2;
    const prevCum = cum;
    cum += r.freq;
    return { ...r, mid, width: r.to - r.from, prevCum, cumFreq: cum };
  });

  const mean = enriched.reduce((s, r) => s + r.freq * r.mid, 0) / n;
  const variance = enriched.reduce((s, r) => s + r.freq * (r.mid - mean) ** 2, 0) / n;
  const stdDev = Math.sqrt(variance);

  function quartile(k) {
    const target = (k * n) / 4;
    const grp =
      enriched.find((r) => r.freq > 0 && r.cumFreq >= target) ||
      enriched.filter((r) => r.freq > 0).slice(-1)[0];
    if (!grp) return NaN;
    return grp.from + ((target - grp.prevCum) / grp.freq) * grp.width;
  }

  const q1 = quartile(1);
  const q2 = quartile(2);
  const q3 = quartile(3);
  const iqr = q3 - q1;

  return {
    ok: true,
    n,
    rows: enriched,
    mean: Number(mean.toFixed(4)),
    q1: Number(q1.toFixed(4)),
    q2: Number(q2.toFixed(4)),
    q3: Number(q3.toFixed(4)),
    iqr: Number(iqr.toFixed(4)),
    variance: Number(variance.toFixed(4)),
    stdDev: Number(stdDev.toFixed(4)),
  };
}
