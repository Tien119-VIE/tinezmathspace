// Lightweight TikZ -> SVG renderer (browser-safe, no TeX engine).
// Supports the TikZ subset used in Vietnamese Math exams:
//  \draw \fill \filldraw \path \node \coordinate, scopes (xshift/yshift/shift/scale/rotate), \foreach (lists & ranges),
//  coordinates (cartesian, polar, names, relative ++/+, $(A)!t!(B)$), --, -|, |-, to, cycle, circle, ellipse, rectangle,
//  arc, grid, plot (parametric/function), controls, arrows, colors (red!20, deepteal!75), dashed/dotted/thick,
//  plus a small tkz-euclide subset (tkzDefPoints, tkzDrawPolygon, tkzDrawSegments, tkzDrawPoints, tkzLabelPoints).

const CM = 34; // px per cm
const PT = 1 / 28.4528; // cm per pt
const MAX_OPS = 12000;
const MAX_LOOP = 2500;

const BASE_COLORS = {
  black: '#000000', white: '#ffffff', red: '#ff0000', green: '#00bf00', blue: '#0000ff',
  cyan: '#00ffff', magenta: '#ff00ff', yellow: '#ffff00', gray: '#808080', grey: '#808080',
  darkgray: '#404040', lightgray: '#bfbfbf', brown: '#bf8040', lime: '#bfff00', olive: '#808000',
  orange: '#ff8000', pink: '#ffbfbf', purple: '#bf0040', teal: '#008080', violet: '#800080',
  deepteal: '#0f766e', cobalt: '#2563eb', navy: '#0f172a',
};

function hexToRgb(h) {
  const s = h.replace('#', '');
  return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
}
function rgbToHex(r) {
  return '#' + r.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
}
function mixHex(a, p, b) {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  return rgbToHex(A.map((v, i) => v * p + B[i] * (1 - p)));
}

export function parseColor(spec, extra = {}) {
  if (!spec) return null;
  const parts = String(spec).trim().split('!');
  const named = (n) => {
    const k = String(n || '').trim().toLowerCase();
    if (/^#[0-9a-f]{6}$/.test(k)) return k;
    return extra[k] || BASE_COLORS[k] || null;
  };
  let cur = named(parts[0]);
  if (!cur) return null;
  for (let i = 1; i < parts.length; i += 2) {
    const pct = parseFloat(parts[i]);
    if (!Number.isFinite(pct)) return cur;
    const other = parts[i + 1] !== undefined ? named(parts[i + 1]) || '#ffffff' : '#ffffff';
    cur = mixHex(cur, pct / 100, other);
  }
  return cur;
}

// ---------- Expression evaluator (safe, no eval) ----------
const UNITS = { cm: 1, pt: PT, mm: 0.1, in: 2.54, bp: 2.54 / 72, em: 0.35, ex: 0.16 };

export function evalExpr(input, vars = {}) {
  let s = String(input ?? '').trim();
  while (s.startsWith('{') && s.endsWith('}')) s = s.slice(1, -1).trim();
  if (!s) throw new Error('empty');
  const tokRe = /\s*(?:(\d*\.?\d+(?:[eE][+-]?\d+)?)(cm|pt|mm|in|bp|em|ex)?|([A-Za-z_]+)|(.))/y;
  const toks = [];
  let m;
  tokRe.lastIndex = 0;
  while (tokRe.lastIndex < s.length && (m = tokRe.exec(s)) !== null) {
    if (m[1] !== undefined) toks.push({ t: 'n', v: parseFloat(m[1]) * (m[2] ? UNITS[m[2]] : 1) });
    else if (m[3] !== undefined) toks.push({ t: 'i', v: m[3] });
    else if (m[4] !== undefined && m[4].trim()) toks.push({ t: 'o', v: m[4] });
  }
  let p = 0;
  const peek = () => toks[p];
  const eat = (v) => {
    if (toks[p] && toks[p].t === 'o' && toks[p].v === v) {
      p++;
      return true;
    }
    return false;
  };
  function primary() {
    const tk = toks[p++];
    if (!tk) throw new Error('eof');
    if (tk.t === 'n') return tk.v;
    if (tk.t === 'o' && tk.v === '(') {
      const v = expr();
      if (!eat(')')) throw new Error(')');
      return v;
    }
    if (tk.t === 'i') {
      const name = tk.v;
      if (eat('(')) {
        const args = [];
        let rad = false;
        if (!eat(')')) {
          do {
            args.push(expr());
            if (peek() && peek().t === 'i' && peek().v === 'r') {
              rad = true;
              p++;
            }
          } while (eat(','));
          if (!eat(')')) throw new Error(')');
        }
        return callFn(name, args, rad);
      }
      if (name === 'pi') return Math.PI;
      if (name in vars) return Number(vars[name]);
      throw new Error(`var ${name}`);
    }
    throw new Error('tok');
  }
  function callFn(name, a, rad) {
    const ang = (v) => (rad ? v : (v * Math.PI) / 180);
    const inv = (v) => (rad ? v : (v * 180) / Math.PI);
    switch (name) {
      case 'sin': return Math.sin(ang(a[0]));
      case 'cos': return Math.cos(ang(a[0]));
      case 'tan': return Math.tan(ang(a[0]));
      case 'asin': return inv(Math.asin(a[0]));
      case 'acos': return inv(Math.acos(a[0]));
      case 'atan': return inv(Math.atan(a[0]));
      case 'atan2': return inv(Math.atan2(a[0], a[1]));
      case 'sqrt': return Math.sqrt(a[0]);
      case 'abs': return Math.abs(a[0]);
      case 'exp': return Math.exp(a[0]);
      case 'ln': return Math.log(a[0]);
      case 'log10': return Math.log10(a[0]);
      case 'floor': return Math.floor(a[0]);
      case 'ceil': return Math.ceil(a[0]);
      case 'round': return Math.round(a[0]);
      case 'min': return Math.min(...a);
      case 'max': return Math.max(...a);
      case 'pow': return Math.pow(a[0], a[1]);
      case 'mod': return a[0] % a[1];
      default: throw new Error(`fn ${name}`);
    }
  }
  function unary() {
    if (eat('-')) return -unary();
    if (eat('+')) return unary();
    return power();
  }
  function power() {
    const b = primary();
    if (eat('^')) return Math.pow(b, unary());
    return b;
  }
  function term() {
    let v = unary();
    for (;;) {
      if (eat('*')) v *= unary();
      else if (eat('/')) v /= unary();
      else return v;
    }
  }
  function expr() {
    let v = term();
    for (;;) {
      if (eat('+')) v += term();
      else if (eat('-')) v -= term();
      else return v;
    }
  }
  const out = expr();
  if (p < toks.length) throw new Error('trailing');
  if (!Number.isFinite(out)) throw new Error('nan');
  return out;
}

// ---------- String helpers ----------
function balanced(src, i, open, close) {
  let depth = 0;
  for (let k = i; k < src.length; k++) {
    const ch = src[k];
    if (ch === '\\') {
      k++;
      continue;
    }
    if (ch === open) depth++;
    else if (ch === close) {
      depth--;
      if (depth === 0) return k;
    }
  }
  throw new Error('unbalanced');
}

function splitTop(str, sep = ',') {
  const out = [];
  let depth = 0;
  let cur = '';
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (ch === '\\' && i + 1 < str.length) {
      cur += ch + str[i + 1];
      i++;
      continue;
    }
    if ('{[('.includes(ch)) depth++;
    else if ('}])'.includes(ch)) depth--;
    if (ch === sep && depth === 0) {
      out.push(cur);
      cur = '';
    } else cur += ch;
  }
  if (cur.trim() !== '') out.push(cur);
  return out;
}

function parseOpts(str) {
  return splitTop(String(str || ''))
    .map((o) => o.trim())
    .filter(Boolean)
    .map((o) => {
      const idx = o.indexOf('=');
      if (idx < 0) return [o, null];
      return [o.slice(0, idx).trim(), o.slice(idx + 1).trim()];
    });
}

function subst(text, vars) {
  const names = Object.keys(vars).sort((a, b) => b.length - a.length);
  let s = text;
  for (const n of names) {
    s = s.replace(new RegExp(`\\\\${n}(?![A-Za-z])`, 'g'), String(vars[n]));
  }
  return s;
}

const fmt = (v) => Number(v.toFixed(2));
const strip = (s) => String(s ?? '').replace(/^\{|\}$/g, '').trim();

// ---------- Affine transforms (math space, cm) ----------
const IDENT = [1, 0, 0, 1, 0, 0];
function mul(M, L) {
  const [a, b, c, d, e, f] = M;
  const [a2, b2, c2, d2, e2, f2] = L;
  return [a * a2 + c * b2, b * a2 + d * b2, a * c2 + c * d2, b * c2 + d * d2, a * e2 + c * f2 + e, b * e2 + d * f2 + f];
}
const applyTf = (M, x, y) => [M[0] * x + M[2] * y + M[4], M[1] * x + M[3] * y + M[5]];
const linTf = (M, x, y) => [M[0] * x + M[2] * y, M[1] * x + M[3] * y];
const tfScale = (M) => Math.sqrt(Math.abs(M[0] * M[3] - M[1] * M[2])) || 1;

function applyTransformOpts(M, opts, ctx) {
  let T = M;
  for (const [k, v] of opts) {
    try {
      if (k === 'scale' && v) {
        const s = evalExpr(v, ctx.nv);
        T = mul(T, [s, 0, 0, s, 0, 0]);
      } else if (k === 'xscale' && v) T = mul(T, [evalExpr(v, ctx.nv), 0, 0, 1, 0, 0]);
      else if (k === 'yscale' && v) T = mul(T, [1, 0, 0, evalExpr(v, ctx.nv), 0, 0]);
      else if (k === 'xshift' && v) T = mul(T, [1, 0, 0, 1, evalExpr(v, ctx.nv), 0]);
      else if (k === 'yshift' && v) T = mul(T, [1, 0, 0, 1, 0, evalExpr(v, ctx.nv)]);
      else if (k === 'shift' && v) {
        const inner = strip(v).replace(/^\(|\)$/g, '');
        const [x, y] = splitTop(inner).map((t) => evalExpr(t, ctx.nv));
        T = mul(T, [1, 0, 0, 1, x, y]);
      } else if (k === 'rotate' && v) {
        const th = (evalExpr(v, ctx.nv) * Math.PI) / 180;
        T = mul(T, [Math.cos(th), Math.sin(th), -Math.sin(th), Math.cos(th), 0, 0]);
      }
    } catch {
      /* ignore bad transform option */
    }
  }
  return T;
}

const TRANSFORM_KEYS = new Set(['scale', 'xscale', 'yscale', 'xshift', 'yshift', 'shift', 'rotate']);

// ---------- Styles ----------
const ARROW_RE = /^(<|stealth'?|latex'?|to|>)?-+(>>?|stealth'?|latex'?|to)?$/;

function newStyle() {
  return {
    color: null, drawColor: null, fillColor: null, textColor: null, drawFlag: undefined,
    width: 1.1, dash: null, opacity: 1, fillOpacity: 1, strokeOpacity: 1, arrowStart: false, arrowEnd: false,
    step: null, radius: null, startAngle: null, endAngle: null, domain: null, samples: 40,
  };
}

function applyStyleOpts(st, opts, ctx) {
  const s = { ...st };
  const col = (v) => parseColor(v, ctx.colors);
  for (const [k, v] of opts) {
    if (TRANSFORM_KEYS.has(k)) continue;
    if (k === 'draw') {
      if (v === 'none') s.drawFlag = false;
      else {
        s.drawFlag = true;
        if (v) s.drawColor = col(v) || s.drawColor;
      }
    } else if (k === 'fill') {
      if (v === 'none') s.fillColor = null;
      else if (v) s.fillColor = col(v) || s.fillColor;
    } else if (k === 'color') s.color = col(v) || s.color;
    else if (k === 'text') s.textColor = col(v) || s.textColor;
    else if (k === 'opacity') {
      s.opacity = Math.max(0, Math.min(1, Number(v)));
    } else if (k === 'fill opacity') s.fillOpacity = Number(v);
    else if (k === 'draw opacity') s.strokeOpacity = Number(v);
    else if (k === 'line width') {
      try {
        s.width = Math.max(0.8, evalExpr(v, ctx.nv) * CM * 1.25);
      } catch {
        /* ignore */
      }
    } else if (k === 'ultra thin') s.width = 0.4;
    else if (k === 'very thin') s.width = 0.55;
    else if (k === 'thin') s.width = 0.8;
    else if (k === 'semithick') s.width = 1.35;
    else if (k === 'thick') s.width = 1.75;
    else if (k === 'very thick') s.width = 2.5;
    else if (k === 'ultra thick') s.width = 3.4;
    else if (k === 'dashed' || k === 'densely dashed') s.dash = k === 'dashed' ? '5 4' : '4 2';
    else if (k === 'loosely dashed') s.dash = '5 7';
    else if (k === 'dotted' || k === 'densely dotted') s.dash = '1.4 3';
    else if (k === 'loosely dotted') s.dash = '1.4 6';
    else if (k === 'solid') s.dash = null;
    else if (k === 'pattern') s.fillColor = s.fillColor || '#e2e8f0';
    else if (k === 'step' && v) s.step = v;
    else if (k === 'radius' && v) s.radius = v;
    else if (k === 'start angle') s.startAngle = v;
    else if (k === 'end angle') s.endAngle = v;
    else if (k === 'domain' && v) s.domain = v;
    else if (k === 'samples' && v) s.samples = Math.min(400, Math.max(2, parseInt(v, 10) || 40));
    else if (v === null && ARROW_RE.test(k) && /[<>]|stealth|latex|to/.test(k)) {
      const [l, r] = k.split(/-+/);
      s.arrowStart = Boolean(l);
      s.arrowEnd = Boolean(r);
    } else if (v === null && col(k)) s.color = col(k);
  }
  return s;
}

// ---------- Text sizing for nodes ----------
function estimateText(text) {
  const t = String(text || '')
    .replace(/\$/g, '')
    .replace(/\\[a-zA-Z]+/g, 'x')
    .replace(/[{}^_\\]/g, '');
  return { w: Math.max(9, t.length * 7.4), h: 17 };
}

// ---------- Interpreter ----------
function makeCtx(opts, renderText) {
  const ctx = {
    ops: [],
    coords: new Map(),
    colors: {},
    renderText,
    errors: 0,
    loops: 0,
    nv: {},
    vars: {},
    tf: IDENT,
    baseOpts: [],
  };
  let ux = 1;
  let uy = 1;
  for (const [k, v] of opts) {
    try {
      if (k === 'x' && v) ux = evalExpr(v, {});
      else if (k === 'y' && v) uy = evalExpr(v, {});
    } catch {
      /* ignore */
    }
  }
  ctx.tf = [ux, 0, 0, uy, 0, 0];
  ctx.tf = applyTransformOpts(ctx.tf, opts, ctx);
  ctx.baseOpts = opts.filter(([k]) => !TRANSFORM_KEYS.has(k) && k !== 'x' && k !== 'y');
  return ctx;
}

function child(ctx, extra = {}) {
  return { ...ctx, ...extra, nv: { ...ctx.nv, ...(extra.nv || {}) }, vars: { ...ctx.vars, ...(extra.vars || {}) } };
}

function numVars(vars) {
  const out = {};
  for (const [k, v] of Object.entries(vars)) {
    const n = Number(v);
    if (Number.isFinite(n)) out[k] = n;
  }
  return out;
}

function pushOp(ctx, op) {
  if (ctx.ops.length < MAX_OPS) ctx.ops.push(op);
}

function resolveCoord(str, ctx, base) {
  let s = str.trim();
  if (s.startsWith('$') && s.endsWith('$')) return resolveCalc(s.slice(1, -1).trim(), ctx, base);
  const top = splitTop(s);
  if (top.length >= 2) {
    const [x, y] = top.map((t) => evalExpr(t, ctx.nv));
    return applyTf(ctx.tf, x, y);
  }
  if (/^[^:]+:[^:]+$/.test(s) && !/^[A-Za-z_][\w'.-]*$/.test(s)) {
    const [a, r] = s.split(':');
    const ang = (evalExpr(a, ctx.nv) * Math.PI) / 180;
    const rad = evalExpr(r, ctx.nv);
    return applyTf(ctx.tf, rad * Math.cos(ang), rad * Math.sin(ang));
  }
  const name = s.split('.')[0].trim();
  if (ctx.coords.has(name)) return ctx.coords.get(name);
  throw new Error(`coord ${s}`);
}

function parenParts(s) {
  // Split "(A)!0.5!(B)" / "(A)+(1,2)" into top-level tokens
  const parts = [];
  let i = 0;
  while (i < s.length) {
    if (s[i] === '(') {
      const e = balanced(s, i, '(', ')');
      parts.push({ t: 'p', v: s.slice(i + 1, e) });
      i = e + 1;
    } else if ('+-!'.includes(s[i])) {
      parts.push({ t: 'o', v: s[i] });
      i++;
    } else if (/\s/.test(s[i])) i++;
    else {
      let j = i;
      while (j < s.length && !'(!+-'.includes(s[j])) j++;
      parts.push({ t: 'x', v: s.slice(i, j) });
      i = j;
    }
  }
  return parts;
}

function resolveCalc(s, ctx, base) {
  if (s.includes('!')) {
    const segs = s.split('!').map((t) => t.trim());
    const strip1 = (t) => (t.startsWith('(') && t.endsWith(')') ? t.slice(1, -1) : t);
    const A = resolveCoord(strip1(segs[0]), ctx, base);
    const t = evalExpr(segs[1], ctx.nv);
    const B = resolveCoord(strip1(segs[2]), ctx, base);
    return [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t];
  }
  const parts = parenParts(s);
  let acc = [0, 0];
  let sign = 1;
  for (const pt of parts) {
    if (pt.t === 'o') sign = pt.v === '-' ? -1 : 1;
    else if (pt.t === 'p') {
      const raw = pt.v;
      let q;
      if (splitTop(raw).length >= 2) {
        const [x, y] = splitTop(raw).map((u) => evalExpr(u, ctx.nv));
        q = linTf(ctx.tf, x, y);
        if (acc[0] === 0 && acc[1] === 0 && parts[0] === pt) q = applyTf(ctx.tf, x, y);
      } else q = resolveCoord(raw, ctx, base);
      acc = [acc[0] + sign * q[0], acc[1] + sign * q[1]];
      sign = 1;
    }
  }
  return acc;
}

function placeNode(ctx, pos, text, opts, name, baseStyle) {
  const st = applyStyleOpts(baseStyle, opts, ctx);
  const { w, h } = estimateText(text);
  let dx = 0;
  let dy = 0;
  let ext = (key) => {
    const o = opts.find(([k]) => k === key || k.startsWith(`${key}=`));
    return o;
  };
  void ext;
  const gap = (len) => {
    if (!len) return 3.6;
    try {
      return 3.6 + evalExpr(len, ctx.nv) * CM;
    } catch {
      return 3.6;
    }
  };
  for (const [k, v] of opts) {
    const words = k.split(/\s+/);
    const set = new Set(words);
    const only = words.every((x) => ['above', 'below', 'left', 'right'].includes(x));
    if (only && words.length) {
      const g = gap(v);
      if (set.has('above')) dy -= h / 2 + g;
      if (set.has('below')) dy += h / 2 + g;
      if (set.has('left')) dx -= w / 2 + g;
      if (set.has('right')) dx += w / 2 + g;
    } else if (k === 'anchor' && v) {
      const a = new Set(v.split(/\s+/));
      if (a.has('north')) dy += h / 2;
      if (a.has('south')) dy -= h / 2;
      if (a.has('west')) dx += w / 2;
      if (a.has('east')) dx -= w / 2;
    } else if (k === 'xshift' && v) {
      try {
        dx += evalExpr(v, ctx.nv) * CM;
      } catch {
        /* ignore */
      }
    } else if (k === 'yshift' && v) {
      try {
        dy -= evalExpr(v, ctx.nv) * CM;
      } catch {
        /* ignore */
      }
    }
  }
  const box = opts.some(([k, v]) => (k === 'draw' && v !== 'none') || k === 'circle' || k === 'rectangle');
  const circle = opts.some(([k]) => k === 'circle');
  pushOp(ctx, {
    t: 'node', x: pos[0], y: pos[1], dx, dy, w, h, text,
    color: st.textColor || st.color || null, box, circle,
    stroke: st.drawColor || st.color || '#000000', fill: st.fillColor,
    opacity: st.opacity,
  });
  if (name) ctx.coords.set(name, pos);
}

function nodePos(opts) {
  for (const [k, v] of opts) {
    if (k === 'midway') return 0.5;
    if (k === 'near start') return 0.15;
    if (k === 'near end') return 0.85;
    if (k === 'at start') return 0;
    if (k === 'at end') return 1;
    if (k === 'pos' && v) {
      const n = Number(v);
      if (Number.isFinite(n)) return n;
    }
  }
  return null;
}

function runPath(text, kind, stmtOpts, ctx) {
  const S = text;
  const n = S.length;
  const baseStyle = applyStyleOpts(applyStyleOpts(newStyle(), ctx.baseOpts, ctx), stmtOpts, ctx);
  const subs = [];
  const shapes = [];
  let sub = null;
  let cur = null;
  let relBase = null;
  let op = null;
  let pendingNodes = [];
  let lastSeg = null;
  let i = 0;

  const startSub = (p) => {
    sub = { pts: [p], closed: false };
    subs.push(sub);
    cur = p;
    relBase = p;
  };
  const lineTo = (p) => {
    if (!sub) startSub(p);
    else {
      lastSeg = [sub.pts[sub.pts.length - 1], p];
      sub.pts.push(p);
      cur = p;
    }
  };
  const flushPending = (from, to) => {
    for (const pn of pendingNodes) {
      const t = pn.pos ?? 0.5;
      placeNode(ctx, [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t], pn.text, pn.opts, pn.name, baseStyle);
    }
    pendingNodes = [];
  };
  const skipWs = () => {
    while (i < n && /\s/.test(S[i])) i++;
  };
  const readOpts = () => {
    skipWs();
    if (S[i] === '[') {
      const e = balanced(S, i, '[', ']');
      const o = parseOpts(S.slice(i + 1, e));
      i = e + 1;
      return o;
    }
    return [];
  };

  while (i < n) {
    skipWs();
    if (i >= n) break;
    const ch = S[i];

    if (S.startsWith('++(', i) || (ch === '+' && S[i + 1] === '(')) {
      const rel2 = S.startsWith('++(', i);
      i += rel2 ? 2 : 1;
      const e = balanced(S, i, '(', ')');
      const inner = S.slice(i + 1, e);
      i = e + 1;
      const [dx, dy] = splitTop(inner).map((t) => evalExpr(t, ctx.nv));
      const d = linTf(ctx.tf, dx, dy);
      const b = relBase || cur || applyTf(ctx.tf, 0, 0);
      const p = [b[0] + d[0], b[1] + d[1]];
      if (op) {
        applyOp(p);
      } else startSub(p);
      if (rel2) relBase = p;
      continue;
    }
    if (ch === '(') {
      const e = balanced(S, i, '(', ')');
      const inner = S.slice(i + 1, e);
      i = e + 1;
      const p = resolveCoord(inner, ctx, relBase);
      if (op) applyOp(p);
      else startSub(p);
      relBase = p;
      continue;
    }
    if (S.startsWith('--', i)) {
      op = '--';
      i += 2;
      continue;
    }
    if (S.startsWith('-|', i)) {
      op = '-|';
      i += 2;
      continue;
    }
    if (S.startsWith('|-', i)) {
      op = '|-';
      i += 2;
      continue;
    }
    if (S.startsWith('..', i)) {
      i += 2;
      skipWs();
      if (S.startsWith('controls', i)) {
        i += 8;
        skipWs();
        const readPt = () => {
          skipWs();
          const e = balanced(S, i, '(', ')');
          const p = resolveCoord(S.slice(i + 1, e), ctx, relBase);
          i = e + 1;
          return p;
        };
        const c1 = readPt();
        skipWs();
        let c2 = c1;
        if (S.startsWith('and', i)) {
          i += 3;
          c2 = readPt();
        }
        skipWs();
        if (S.startsWith('..', i)) i += 2;
        const end = readPt();
        const st0 = cur;
        for (let k = 1; k <= 24; k++) {
          const t = k / 24;
          const u = 1 - t;
          lineTo([
            u * u * u * st0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * end[0],
            u * u * u * st0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * end[1],
          ]);
        }
        relBase = end;
      }
      continue;
    }
    const word = /^[A-Za-z]+/.exec(S.slice(i));
    if (!word) {
      i++;
      continue;
    }
    const w = word[0];
    if (w === 'cycle') {
      if (sub) sub.closed = true;
      i += 5;
      op = null;
      continue;
    }
    if (w === 'to') {
      i += 2;
      readOpts();
      op = '--';
      continue;
    }
    if (w === 'node' || w === 'coordinate') {
      i += w.length;
      const nopts = readOpts();
      skipWs();
      let name = null;
      if (S[i] === '(') {
        const e = balanced(S, i, '(', ')');
        name = S.slice(i + 1, e).trim();
        i = e + 1;
      }
      skipWs();
      let at = null;
      if (S.startsWith('at', i) && !/[A-Za-z]/.test(S[i + 2] || '')) {
        i += 2;
        skipWs();
        const e = balanced(S, i, '(', ')');
        at = resolveCoord(S.slice(i + 1, e), ctx, relBase);
        i = e + 1;
      }
      skipWs();
      let label = '';
      if (S[i] === '{') {
        const e = balanced(S, i, '{', '}');
        label = S.slice(i + 1, e);
        i = e + 1;
      }
      if (w === 'coordinate') {
        const p = at || cur || applyTf(ctx.tf, 0, 0);
        if (name) ctx.coords.set(name, p);
        continue;
      }
      const posOpt = nodePos(nopts);
      if (!at && op && sub) {
        pendingNodes.push({ text: label, opts: nopts, name, pos: posOpt });
      } else if (!at && posOpt !== null && lastSeg) {
        placeNode(
          ctx,
          [lastSeg[0][0] + (lastSeg[1][0] - lastSeg[0][0]) * posOpt, lastSeg[0][1] + (lastSeg[1][1] - lastSeg[0][1]) * posOpt],
          label, nopts, name, baseStyle
        );
      } else {
        placeNode(ctx, at || cur || applyTf(ctx.tf, 0, 0), label, nopts, name, baseStyle);
      }
      continue;
    }
    if (w === 'circle' || w === 'ellipse') {
      i += w.length;
      const copts = readOpts();
      skipWs();
      let rx;
      let ry;
      const st = applyStyleOpts(baseStyle, copts, ctx);
      if (S[i] === '(') {
        const e = balanced(S, i, '(', ')');
        const inner = S.slice(i + 1, e);
        i = e + 1;
        const parts = inner.split(/\band\b/);
        rx = evalExpr(parts[0], ctx.nv);
        ry = parts[1] ? evalExpr(parts[1], ctx.nv) : rx;
      } else if (st.radius) {
        rx = evalExpr(st.radius, ctx.nv);
        ry = rx;
      } else throw new Error('circle');
      const sc = tfScale(ctx.tf);
      const c = cur || applyTf(ctx.tf, 0, 0);
      shapes.push({ t: 'circle', cx: c[0], cy: c[1], rx: rx * sc, ry: ry * sc, style: st });
      continue;
    }
    if (w === 'rectangle') {
      i += 9;
      skipWs();
      let relMode = 0;
      if (S.startsWith('++', i)) {
        relMode = 2;
        i += 2;
      } else if (S[i] === '+') {
        relMode = 1;
        i += 1;
      }
      const e = balanced(S, i, '(', ')');
      let p;
      if (relMode) {
        const [rdx, rdy] = splitTop(S.slice(i + 1, e)).map((t) => evalExpr(t, ctx.nv));
        const d = linTf(ctx.tf, rdx, rdy);
        p = [cur[0] + d[0], cur[1] + d[1]];
      } else p = resolveCoord(S.slice(i + 1, e), ctx, relBase);
      i = e + 1;
      const a = cur;
      subs.push({ pts: [a, [p[0], a[1]], p, [a[0], p[1]]], closed: true });
      cur = p;
      relBase = p;
      sub = null;
      op = null;
      continue;
    }
    if (w === 'arc') {
      i += 3;
      const aopts = readOpts();
      skipWs();
      let a0;
      let a1;
      let r;
      const st = applyStyleOpts(baseStyle, aopts, ctx);
      if (S[i] === '(') {
        const e = balanced(S, i, '(', ')');
        const [aa, bb, rr] = S.slice(i + 1, e).split(':');
        a0 = evalExpr(aa, ctx.nv);
        a1 = evalExpr(bb, ctx.nv);
        r = evalExpr(rr, ctx.nv);
        i = e + 1;
      } else {
        a0 = evalExpr(st.startAngle ?? '0', ctx.nv);
        a1 = evalExpr(st.endAngle ?? '90', ctx.nv);
        r = evalExpr(st.radius ?? '1', ctx.nv);
      }
      const sc = tfScale(ctx.tf);
      const rot = Math.atan2(ctx.tf[1], ctx.tf[0]);
      const rr = r * sc;
      const t0 = (a0 * Math.PI) / 180 + rot;
      const t1 = (a1 * Math.PI) / 180 + rot;
      const center = [cur[0] - rr * Math.cos(t0), cur[1] - rr * Math.sin(t0)];
      for (let k = 1; k <= 36; k++) {
        const t = t0 + ((t1 - t0) * k) / 36;
        lineTo([center[0] + rr * Math.cos(t), center[1] + rr * Math.sin(t)]);
      }
      op = null;
      continue;
    }
    if (w === 'grid') {
      i += 4;
      const gopts = readOpts();
      skipWs();
      const e = balanced(S, i, '(', ')');
      const p = resolveCoord(S.slice(i + 1, e), ctx, relBase);
      i = e + 1;
      const st = applyStyleOpts(baseStyle, gopts, ctx);
      const stepCm = st.step ? evalExpr(st.step, ctx.nv) : 1;
      const step = Math.max(0.05, stepCm * Math.hypot(ctx.tf[0], ctx.tf[1]));
      const a = cur;
      const x0 = Math.min(a[0], p[0]);
      const x1 = Math.max(a[0], p[0]);
      const y0 = Math.min(a[1], p[1]);
      const y1 = Math.max(a[1], p[1]);
      let cnt = 0;
      for (let x = x0; x <= x1 + 1e-6 && cnt < 200; x += step, cnt++) subs.push({ pts: [[x, y0], [x, y1]], closed: false, style: st });
      for (let y = y0; y <= y1 + 1e-6 && cnt < 400; y += step, cnt++) subs.push({ pts: [[x0, y], [x1, y]], closed: false, style: st });
      cur = p;
      sub = null;
      continue;
    }
    if (w === 'plot') {
      i += 4;
      const popts = readOpts();
      skipWs();
      const st = applyStyleOpts(baseStyle, popts, ctx);
      const e = balanced(S, i, '(', ')');
      const expr = S.slice(i + 1, e);
      i = e + 1;
      const vm = /\\([A-Za-z]+)/.exec(expr);
      if (!vm) throw new Error('plot');
      const v = vm[1];
      const [d0, d1] = (st.domain || '-3:3').split(':').map((t) => evalExpr(t, ctx.nv));
      const parts = splitTop(expr);
      for (let k = 0; k <= st.samples; k++) {
        const t = d0 + ((d1 - d0) * k) / st.samples;
        const local = { ...ctx.nv, [v]: t };
        const sx = subst(parts[0], { [v]: t });
        const sy = subst(parts[1], { [v]: t });
        try {
          const px = evalExpr(sx, local);
          const py = evalExpr(sy, local);
          const P = applyTf(ctx.tf, px, py);
          if (k === 0 && !sub) startSub(P);
          else lineTo(P);
        } catch {
          sub = null;
        }
      }
      op = null;
      continue;
    }
    i += w.length;
  }

  function applyOp(p) {
    const from = cur;
    if (!sub) {
      startSub(p);
    } else if (op === '-|') {
      lineTo([p[0], from[1]]);
      lineTo(p);
    } else if (op === '|-') {
      lineTo([from[0], p[1]]);
      lineTo(p);
    } else lineTo(p);
    if (pendingNodes.length && from) flushPending(from, p);
    op = null;
  }

  // Finalize style flags by command kind
  const color = baseStyle.color || '#000000';
  let draw = false;
  let fill = false;
  if (kind === 'draw') draw = true;
  else if (kind === 'fill' || kind === 'shade') fill = true;
  else if (kind === 'filldraw' || kind === 'shadedraw') {
    draw = true;
    fill = true;
  }
  if (baseStyle.drawFlag === true) draw = true;
  if (baseStyle.drawFlag === false) draw = false;
  if (baseStyle.fillColor && kind !== 'node') fill = true;
  if (kind === 'path' && baseStyle.drawFlag === undefined && !baseStyle.fillColor) draw = false;

  const emit = (style, pts, closed, isGrid) => {
    const useDraw = isGrid ? true : draw;
    pushOp(ctx, {
      t: 'path', pts, closed,
      stroke: useDraw ? style.drawColor || style.color || '#000000' : null,
      fill: fill && !isGrid ? style.fillColor || style.color || color : null,
      width: style.width, dash: style.dash,
      opacity: style.opacity, fillOpacity: style.fillOpacity, strokeOpacity: style.strokeOpacity,
      arrowStart: style.arrowStart, arrowEnd: style.arrowEnd,
    });
  };
  for (const sp of subs) {
    if (sp.pts.length < 2 && !sp.closed) continue;
    emit(sp.style || baseStyle, sp.pts, sp.closed, Boolean(sp.style));
  }
  for (const sh of shapes) {
    const s = sh.style;
    pushOp(ctx, {
      t: 'circle', cx: sh.cx, cy: sh.cy, rx: sh.rx, ry: sh.ry,
      stroke: draw ? s.drawColor || s.color || '#000000' : null,
      fill: fill ? s.fillColor || s.color || color : null,
      width: s.width, dash: s.dash, opacity: s.opacity, fillOpacity: s.fillOpacity, strokeOpacity: s.strokeOpacity,
    });
  }
  // Nodes pending without a following coordinate: place at current point
  for (const pn of pendingNodes) placeNode(ctx, cur || applyTf(ctx.tf, 0, 0), pn.text, pn.opts, pn.name, baseStyle);
}

// ----- tkz-euclide mini subset -----
function readTkz(src, i) {
  let j = i + 1;
  const name = /^[A-Za-z]+/.exec(src.slice(j))[0];
  j += name.length;
  const groups = [];
  for (;;) {
    let k = j;
    while (k < src.length && /[ \t]/.test(src[k])) k++;
    const ch = src[k];
    if (ch === '[') {
      const e = balanced(src, k, '[', ']');
      groups.push({ t: '[', v: src.slice(k + 1, e) });
      j = e + 1;
    } else if (ch === '(') {
      const e = balanced(src, k, '(', ')');
      groups.push({ t: '(', v: src.slice(k + 1, e) });
      j = e + 1;
    } else if (ch === '{') {
      const e = balanced(src, k, '{', '}');
      groups.push({ t: '{', v: src.slice(k + 1, e) });
      j = e + 1;
    } else break;
  }
  return { name, groups, end: j };
}

function labelFor(nm) {
  const m = /^([A-Za-z]+)(\d+)$/.exec(nm);
  return m ? `$${m[1]}_{${m[2]}}$` : `$${nm.replace(/_(\w+)/, '_{$1}')}$`;
}

function runTkz(cmd, ctx) {
  const { name, groups } = cmd;
  const opts = parseOpts(groups.find((g) => g.t === '[')?.v || '');
  const paren = groups.filter((g) => g.t === '(').map((g) => g.v);
  const brace = groups.filter((g) => g.t === '{').map((g) => g.v);
  const base = applyStyleOpts(applyStyleOpts(newStyle(), ctx.baseOpts, ctx), opts, ctx);
  const getP = (nm) => {
    const p = ctx.coords.get(nm.trim());
    if (!p) throw new Error(`pt ${nm}`);
    return p;
  };
  const stroke = base.drawColor || base.color || '#000000';
  if (name === 'tkzDefPoints') {
    for (const it of splitTop(brace[0] || '')) {
      const [x, y, nm] = it.split('/').map((t) => t.trim());
      ctx.coords.set(nm, applyTf(ctx.tf, evalExpr(x, ctx.nv), evalExpr(y, ctx.nv)));
    }
  } else if (name === 'tkzDefPoint') {
    const [x, y] = splitTop(paren[0] || '').map((t) => evalExpr(t, ctx.nv));
    ctx.coords.set((brace[0] || '').trim(), applyTf(ctx.tf, x, y));
  } else if (name === 'tkzDefMidPoint') {
    const [a, b] = (paren[0] || '').split(',').map(getP);
    ctx.lastPoint = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  } else if (name === 'tkzGetPoint') {
    if (ctx.lastPoint) ctx.coords.set((brace[0] || '').trim(), ctx.lastPoint);
  } else if (name === 'tkzDrawPolygon') {
    const pts = (paren[0] || '').split(',').map(getP);
    pushOp(ctx, { t: 'path', pts, closed: true, stroke, fill: base.fillColor, width: base.width, dash: base.dash, opacity: base.opacity, fillOpacity: base.fillOpacity, strokeOpacity: base.strokeOpacity });
  } else if (name === 'tkzDrawSegment' || name === 'tkzDrawSegments') {
    for (const tk of (paren[0] || '').trim().split(/\s+/)) {
      const pts = tk.split(',').map(getP);
      if (pts.length >= 2) pushOp(ctx, { t: 'path', pts, closed: false, stroke, fill: null, width: base.width, dash: base.dash, opacity: base.opacity, fillOpacity: 1, strokeOpacity: 1 });
    }
  } else if (name === 'tkzDrawPoint' || name === 'tkzDrawPoints') {
    for (const nm of (paren[0] || '').split(',')) {
      const p = getP(nm);
      pushOp(ctx, { t: 'circle', cx: p[0], cy: p[1], rx: 2.6 / CM, ry: 2.6 / CM, stroke: null, fill: base.fillColor || base.color || '#000000', width: 1, dash: null, opacity: 1, fillOpacity: 1, strokeOpacity: 1, abs: true });
    }
  } else if (name === 'tkzLabelPoints' || name === 'tkzLabelPoint') {
    const lopts = opts.length ? opts : [['above', null]];
    for (const nm of (paren[0] || '').split(',')) {
      const p = getP(nm);
      placeNode(ctx, p, brace[0] || labelFor(nm.trim()), lopts, null, base);
    }
  }
}

function interpret(src, ctx) {
  let i = 0;
  const n = src.length;
  while (i < n) {
    while (i < n && /\s/.test(src[i])) i++;
    if (i >= n) break;
    if (src[i] === ';') {
      i++;
      continue;
    }
    try {
      if (src[i] === '{') {
        const e = balanced(src, i, '{', '}');
        interpret(src.slice(i + 1, e), child(ctx));
        i = e + 1;
        continue;
      }
      if (src.startsWith('\\begin{scope}', i)) {
        let j = i + '\\begin{scope}'.length;
        let opts = [];
        const m = /^\s*\[/.exec(src.slice(j));
        if (m) {
          const s0 = j + m[0].length - 1;
          const e = balanced(src, s0, '[', ']');
          opts = parseOpts(src.slice(s0 + 1, e));
          j = e + 1;
        }
        let depth = 1;
        let k = j;
        const re = /\\begin\{scope\}|\\end\{scope\}/g;
        re.lastIndex = j;
        let mm;
        let end = -1;
        while ((mm = re.exec(src)) !== null) {
          depth += mm[0].startsWith('\\begin') ? 1 : -1;
          if (depth === 0) {
            end = mm.index;
            k = re.lastIndex;
            break;
          }
        }
        if (end < 0) {
          end = n;
          k = n;
        }
        const inner = src.slice(j, end);
        const cc = child(ctx, { tf: applyTransformOpts(ctx.tf, opts, ctx), baseOpts: [...ctx.baseOpts, ...opts.filter(([key]) => !TRANSFORM_KEYS.has(key))] });
        interpret(inner, cc);
        i = k;
        continue;
      }
      if (src.startsWith('\\foreach', i)) {
        const inIdx = src.indexOf(' in', i);
        const rest = src.slice(i + 8);
        const hm = /^\s*((?:\\[A-Za-z]+\s*\/?\s*)+)\s+in\s*/.exec(rest);
        if (!hm) throw new Error('foreach');
        const names = hm[1].split('/').map((t) => t.trim().replace(/^\\/, '')).filter(Boolean);
        let j = i + 8 + hm[0].length;
        void inIdx;
        let listStr;
        if (src[j] === '{') {
          const e = balanced(src, j, '{', '}');
          listStr = src.slice(j + 1, e);
          j = e + 1;
        } else {
          const e = src.indexOf('\\', j + 1);
          listStr = src.slice(j, e < 0 ? n : e);
          j = e < 0 ? n : e;
        }
        while (j < n && /\s/.test(src[j])) j++;
        let body;
        if (src[j] === '{') {
          const e = balanced(src, j, '{', '}');
          body = src.slice(j + 1, e);
          j = e + 1;
        } else {
          let depth = 0;
          let e = j;
          for (; e < n; e++) {
            const c = src[e];
            if ('{[('.includes(c)) depth++;
            else if ('}])'.includes(c)) depth--;
            else if (c === ';' && depth === 0) break;
          }
          body = src.slice(j, e + 1);
          j = e + 1;
        }
        const items = expandList(splitTop(subst(listStr, ctx.vars)).map((t) => t.trim()), ctx);
        for (const it of items) {
          if (++ctx.loops > MAX_LOOP) break;
          const vals = it.split('/').map((t) => t.trim());
          const vv = {};
          names.forEach((nm, idx) => {
            vv[nm] = vals[idx] ?? vals[vals.length - 1];
          });
          const cc = child(ctx, { vars: vv, nv: numVars(vv) });
          interpret(body, cc);
        }
        i = j;
        continue;
      }
      if (src[i] === '\\' && src.startsWith('\\tkz', i)) {
        const cmd = readTkz(src, i);
        runTkz(cmd, ctx);
        i = cmd.end;
        continue;
      }
    } catch {
      ctx.errors++;
      i++;
      continue;
    }
    // generic ';'-terminated statement
    let depth = 0;
    let e = i;
    for (; e < n; e++) {
      const c = src[e];
      if (c === '\\') {
        e++;
        continue;
      }
      if ('{[('.includes(c)) depth++;
      else if ('}])'.includes(c)) depth--;
      else if (c === ';' && depth <= 0) break;
    }
    const stmt = subst(src.slice(i, e).trim(), ctx.vars);
    i = e + 1;
    try {
      runStatement(stmt, ctx);
    } catch {
      ctx.errors++;
    }
  }
}

function expandList(items, ctx) {
  const out = [];
  for (let k = 0; k < items.length; k++) {
    if (items[k] === '...' || items[k] === '\\ldots' || items[k] === '\\dots') {
      try {
        const last = evalExpr(out[out.length - 1], ctx.nv);
        const prev = out.length >= 2 ? evalExpr(out[out.length - 2], ctx.nv) : last - 1;
        const next = evalExpr(items[k + 1], ctx.nv);
        let step = out.length >= 2 ? last - prev : next >= last ? 1 : -1;
        if (!step) step = 1;
        for (let v = last + step, c = 0; (step > 0 ? v < next - 1e-9 : v > next + 1e-9) && c < MAX_LOOP; v += step, c++) {
          out.push(String(Number(v.toFixed(6))));
        }
      } catch {
        /* ignore malformed range */
      }
    } else out.push(items[k]);
  }
  return out;
}

function runStatement(stmt, ctx) {
  let m = /^\\(pgfmathsetmacro)\s*\{\\([A-Za-z]+)\}\s*\{([\s\S]*)\}\s*$/.exec(stmt);
  if (m) {
    const v = evalExpr(m[3], ctx.nv);
    ctx.vars[m[2]] = Number(v.toFixed(6));
    ctx.nv[m[2]] = ctx.vars[m[2]];
    return;
  }
  m = /^\\definecolor\s*\{([^}]*)\}\s*\{([^}]*)\}\s*\{([^}]*)\}/.exec(stmt);
  if (m) {
    const nm = m[1].trim().toLowerCase();
    if (/^html$/i.test(m[2].trim()) && /^[0-9a-fA-F]{6}$/.test(m[3].trim())) ctx.colors[nm] = `#${m[3].trim().toLowerCase()}`;
    else if (/^rgb$/i.test(m[2].trim())) {
      const [r, g, b] = m[3].split(',').map((t) => parseFloat(t) * 255);
      ctx.colors[nm] = rgbToHex([r, g, b]);
    }
    return;
  }
  m = /^\\coordinate\s*(?:\[[^\]]*\])?\s*\(([^)]*)\)\s*at\s*(\([\s\S]*\))\s*$/.exec(stmt);
  if (m) {
    const e = balanced(m[2], 0, '(', ')');
    ctx.coords.set(m[1].trim(), resolveCoord(m[2].slice(1, e), ctx, null));
    return;
  }
  m = /^\\(draw|fill|filldraw|path|shade|shadedraw|node)\b\s*/.exec(stmt);
  if (!m) return;
  const kind = m[1];
  let rest = stmt.slice(m[0].length);
  let opts = [];
  if (kind === 'node') {
    runPath(`node ${rest}`, 'node', [], ctx);
    return;
  }
  if (rest.startsWith('[')) {
    const e = balanced(rest, 0, '[', ']');
    opts = parseOpts(rest.slice(1, e));
    rest = rest.slice(e + 1);
  }
  runPath(rest, kind, opts, ctx);
}

// ---------- SVG output ----------
function esc(v) {
  return String(v).replace(/[^#\w.\-\s,]/g, '');
}

function arrowHead(from, to, size = 8) {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const bx = to[0] - ux * size;
  const by = to[1] - uy * size;
  return `M${fmt(to[0])} ${fmt(to[1])} L${fmt(bx - uy * size * 0.38)} ${fmt(by + ux * size * 0.38)} L${fmt(bx + uy * size * 0.38)} ${fmt(by - ux * size * 0.38)} Z`;
}

export function renderTikzToSvg(body, { renderText = (t) => String(t) } = {}) {
  let src = String(body || '').replace(/(^|[^\\])%[^\n]*/g, '$1');
  let pictureOpts = [];
  const m = /^\s*\[/.exec(src);
  if (m) {
    try {
      const e = balanced(src, m[0].length - 1, '[', ']');
      pictureOpts = parseOpts(src.slice(m[0].length, e));
      src = src.slice(e + 1);
    } catch {
      /* ignore picture options */
    }
  }
  const ctx = makeCtx(pictureOpts, renderText);
  interpret(src, ctx);
  if (!ctx.ops.length) return null;

  const X = (x) => x * CM;
  const Y = (y) => -y * CM;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  const grow = (x, y, pad = 0) => {
    minX = Math.min(minX, x - pad);
    maxX = Math.max(maxX, x + pad);
    minY = Math.min(minY, y - pad);
    maxY = Math.max(maxY, y + pad);
  };

  const parts = [];
  const nodesHtml = [];
  for (const op of ctx.ops) {
    if (op.t === 'path') {
      const pts = op.pts.map(([x, y]) => [X(x), Y(y)]);
      pts.forEach(([x, y]) => grow(x, y, 2));
      let d = `M${fmt(pts[0][0])} ${fmt(pts[0][1])}`;
      for (let k = 1; k < pts.length; k++) d += ` L${fmt(pts[k][0])} ${fmt(pts[k][1])}`;
      if (op.closed) d += ' Z';
      const attrs = [
        `d="${d}"`,
        `fill="${op.fill ? esc(op.fill) : 'none'}"`,
        op.fill && op.fillOpacity !== 1 ? `fill-opacity="${fmt(op.fillOpacity * op.opacity)}"` : op.fill && op.opacity !== 1 ? `fill-opacity="${fmt(op.opacity)}"` : '',
        `stroke="${op.stroke ? esc(op.stroke) : 'none'}"`,
        op.stroke ? `stroke-width="${fmt(op.width)}"` : '',
        op.stroke && op.strokeOpacity * op.opacity !== 1 ? `stroke-opacity="${fmt(op.strokeOpacity * op.opacity)}"` : '',
        op.dash ? `stroke-dasharray="${esc(op.dash)}"` : '',
        'stroke-linejoin="round" stroke-linecap="round"',
      ].filter(Boolean);
      parts.push(`<path ${attrs.join(' ')}/>`);
      if (op.stroke && !op.closed && pts.length >= 2) {
        if (op.arrowEnd) parts.push(`<path d="${arrowHead(pts[pts.length - 2], pts[pts.length - 1])}" fill="${esc(op.stroke)}"/>`);
        if (op.arrowStart) parts.push(`<path d="${arrowHead(pts[1], pts[0])}" fill="${esc(op.stroke)}"/>`);
      }
    } else if (op.t === 'circle') {
      const rx = op.abs ? op.rx * CM : op.rx * CM;
      const ry = op.abs ? op.ry * CM : op.ry * CM;
      grow(X(op.cx), Y(op.cy), Math.max(rx, ry) + 2);
      const attrs = [
        `cx="${fmt(X(op.cx))}" cy="${fmt(Y(op.cy))}" rx="${fmt(rx)}" ry="${fmt(ry)}"`,
        `fill="${op.fill ? esc(op.fill) : 'none'}"`,
        op.fill && op.opacity !== 1 ? `fill-opacity="${fmt(op.fillOpacity * op.opacity)}"` : '',
        `stroke="${op.stroke ? esc(op.stroke) : 'none'}"`,
        op.stroke ? `stroke-width="${fmt(op.width)}"` : '',
        op.dash ? `stroke-dasharray="${esc(op.dash)}"` : '',
      ].filter(Boolean);
      parts.push(`<ellipse ${attrs.join(' ')}/>`);
    } else if (op.t === 'node') {
      const cx = X(op.x) + op.dx;
      const cy = Y(op.y) + op.dy;
      grow(cx, cy, Math.max(op.w, op.h) / 2 + 3);
      const bw = op.w + 10;
      const bh = op.h + 8;
      if (op.box) {
        parts.push(
          op.circle
            ? `<ellipse cx="${fmt(cx)}" cy="${fmt(cy)}" rx="${fmt(bw / 2)}" ry="${fmt(bw / 2)}" fill="${op.fill ? esc(op.fill) : 'none'}" stroke="${esc(op.stroke)}" stroke-width="1.1"/>`
            : `<rect x="${fmt(cx - bw / 2)}" y="${fmt(cy - bh / 2)}" width="${fmt(bw)}" height="${fmt(bh)}" fill="${op.fill ? esc(op.fill) : 'none'}" stroke="${esc(op.stroke)}" stroke-width="1.1"/>`
        );
      } else if (op.fill) {
        parts.push(`<rect x="${fmt(cx - bw / 2)}" y="${fmt(cy - bh / 2)}" width="${fmt(bw)}" height="${fmt(bh)}" fill="${esc(op.fill)}"/>`);
      }
      const html = renderText(op.text);
      if (html) {
        const fw = Math.max(24, op.w + 24);
        const fh = 30;
        nodesHtml.push(
          `<foreignObject x="${fmt(cx - fw / 2)}" y="${fmt(cy - fh / 2)}" width="${fmt(fw)}" height="${fh}" style="overflow:visible"><div class="tikz-node-label"${op.color ? ` style="color:${esc(op.color)}"` : ''}>${html}</div></foreignObject>`
        );
      }
    }
  }
  if (!Number.isFinite(minX)) return null;
  const pad = 12;
  const vx = minX - pad;
  const vy = minY - pad;
  const vw = Math.max(20, maxX - minX + pad * 2);
  const vh = Math.max(20, maxY - minY + pad * 2);
  return `<svg class="tikz-svg" xmlns="http://www.w3.org/2000/svg" viewBox="${fmt(vx)} ${fmt(vy)} ${fmt(vw)} ${fmt(vh)}" width="${fmt(vw)}" height="${fmt(vh)}" role="img" aria-label="Hình vẽ TikZ">${parts.join('')}${nodesHtml.join('')}</svg>`;
}
