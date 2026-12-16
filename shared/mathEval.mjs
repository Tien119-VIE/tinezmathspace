// CSP-safe Recursive Descent Math Expression Evaluator (zero eval / zero Function constructor!)
// Supports: +, -, *, /, ^, (), implicit multiplication (2x, 2mx, 3(x+1), x sin(x)),
// variables `x` and parameter `m`, constants `pi`, `e`, and functions:
// sin, cos, tan, cot, asin, acos, atan, sqrt, abs, ln, log, exp, cbrt, floor, ceil.

const FUNCTIONS = {
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  cot: (v) => 1 / Math.tan(v),
  asin: Math.asin,
  acos: Math.acos,
  atan: Math.atan,
  sqrt: Math.sqrt,
  cbrt: Math.cbrt,
  abs: Math.abs,
  ln: Math.log,
  log: Math.log10,
  exp: Math.exp,
  floor: Math.floor,
  ceil: Math.ceil,
};

function tokenize(expr) {
  let s = String(expr || '')
    .trim()
    .replace(/^y\s*=\s*/i, '')
    .replace(/^f\s*\(\s*x\s*\)\s*=\s*/i, '')
    .replace(/[−–—]/g, '-')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/π/g, 'pi')
    .replace(/,/g, '.');

  const raw = [];
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (/\d|\./.test(ch)) {
      let num = '';
      let dots = 0;
      while (i < s.length && (/\d/.test(s[i]) || (s[i] === '.' && dots === 0))) {
        if (s[i] === '.') dots++;
        num += s[i++];
      }
      raw.push({ type: 'num', value: Number(num) });
      continue;
    }
    if (/[a-zA-Z]/.test(ch)) {
      let id = '';
      while (i < s.length && /[a-zA-Z]/.test(s[i])) id += s[i++];
      const low = id.toLowerCase();
      if (low in FUNCTIONS) {
        raw.push({ type: 'fn', value: low });
      } else if (low === 'pi') {
        raw.push({ type: 'num', value: Math.PI });
      } else if (low === 'e') {
        raw.push({ type: 'num', value: Math.E });
      } else if (low === 'x' || low === 'm') {
        raw.push({ type: 'var', value: low });
      } else {
        // Handle compact products like `mx`, `xm`, `msin` by splitting character-by-character if valid
        let j = 0;
        while (j < low.length) {
          const rest = low.slice(j);
          const fnKey = Object.keys(FUNCTIONS).find((k) => rest.startsWith(k));
          if (fnKey) {
            raw.push({ type: 'fn', value: fnKey });
            j += fnKey.length;
          } else if (rest.startsWith('pi')) {
            raw.push({ type: 'num', value: Math.PI });
            j += 2;
          } else if (low[j] === 'x' || low[j] === 'm') {
            raw.push({ type: 'var', value: low[j] });
            j++;
          } else if (low[j] === 'e') {
            raw.push({ type: 'num', value: Math.E });
            j++;
          } else {
            throw new Error(`Không nhận diện được ký hiệu "${id}"`);
          }
        }
      }
      continue;
    }
    if ('+-*/^()'.includes(ch)) {
      raw.push({ type: 'op', value: ch });
      i++;
      continue;
    }
    throw new Error(`Ký tự không hợp lệ "${ch}"`);
  }

  // Insert implicit `*` where appropriate: e.g. `2 x`, `x (`, `) x`, `) (`, `2 sin`, `m x`
  const tokens = [];
  for (let k = 0; k < raw.length; k++) {
    const cur = raw[k];
    const prev = tokens[tokens.length - 1];
    if (prev) {
      const prevEndsAtom =
        prev.type === 'num' ||
        prev.type === 'var' ||
        (prev.type === 'op' && prev.value === ')');
      const curStartsAtom =
        cur.type === 'num' ||
        cur.type === 'var' ||
        cur.type === 'fn' ||
        (cur.type === 'op' && cur.value === '(');
      if (prevEndsAtom && curStartsAtom) {
        tokens.push({ type: 'op', value: '*' });
      }
    }
    tokens.push(cur);
  }
  return tokens;
}

/**
 * Compile a math expression string into an AST evaluator `(x, m) => number`.
 * Returns `{ ok: true, fn, usesM }` or `{ ok: false, error }`.
 */
export function compileMathExpression(expr) {
  try {
    const tokens = tokenize(expr);
    if (!tokens.length) return { ok: false, error: 'Biểu thức trống.' };

    let pos = 0;
    const peek = () => tokens[pos];
    const consume = () => tokens[pos++];

    function parseExpr() {
      let node = parseTerm();
      while (peek()?.type === 'op' && (peek().value === '+' || peek().value === '-')) {
        const op = consume().value;
        const right = parseTerm();
        node = { kind: 'bin', op, left: node, right };
      }
      return node;
    }

    function parseTerm() {
      let node = parseUnary();
      while (peek()?.type === 'op' && (peek().value === '*' || peek().value === '/')) {
        const op = consume().value;
        const right = parseUnary();
        node = { kind: 'bin', op, left: node, right };
      }
      return node;
    }

    function parseUnary() {
      if (peek()?.type === 'op' && (peek().value === '+' || peek().value === '-')) {
        const op = consume().value;
        const arg = parseUnary();
        return { kind: 'unary', op, arg };
      }
      return parsePower();
    }

    function parsePower() {
      let base = parsePrimary();
      if (peek()?.type === 'op' && peek().value === '^') {
        consume();
        const exp = parseUnary(); // right-associative, handles `-x^2` cleanly
        return { kind: 'bin', op: '^', left: base, right: exp };
      }
      return base;
    }

    function parsePrimary() {
      const tok = peek();
      if (!tok) throw new Error('Thiếu toán hạng.');
      if (tok.type === 'num') {
        consume();
        return { kind: 'num', value: tok.value };
      }
      if (tok.type === 'var') {
        consume();
        return { kind: 'var', name: tok.value };
      }
      if (tok.type === 'fn') {
        consume();
        let arg;
        if (peek()?.type === 'op' && peek().value === '(') {
          consume();
          arg = parseExpr();
          if (peek()?.type !== 'op' || peek().value !== ')') {
            throw new Error('Thiếu dấu ngoặc đóng ")".');
          }
          consume();
        } else {
          arg = parseUnary();
        }
        return { kind: 'fn', name: tok.value, arg };
      }
      if (tok.type === 'op' && tok.value === '(') {
        consume();
        const inner = parseExpr();
        if (peek()?.type !== 'op' || peek().value !== ')') {
          throw new Error('Thiếu dấu ngoặc đóng ")".');
        }
        consume();
        return inner;
      }
      throw new Error(`Cú pháp không hợp lệ gần "${tok.value}".`);
    }

    const ast = parseExpr();
    if (pos < tokens.length) {
      throw new Error(`Thừa ký tự gần "${tokens[pos].value}".`);
    }

    const usesM = tokens.some((t) => t.type === 'var' && t.value === 'm');

    function evalAst(node, x, m) {
      switch (node.kind) {
        case 'num':
          return node.value;
        case 'var':
          return node.name === 'x' ? x : m;
        case 'unary': {
          const v = evalAst(node.arg, x, m);
          return node.op === '-' ? -v : v;
        }
        case 'fn':
          return FUNCTIONS[node.name](evalAst(node.arg, x, m));
        case 'bin': {
          const a = evalAst(node.left, x, m);
          const b = evalAst(node.right, x, m);
          if (node.op === '+') return a + b;
          if (node.op === '-') return a - b;
          if (node.op === '*') return a * b;
          if (node.op === '/') return b === 0 ? NaN : a / b;
          if (node.op === '^') return Math.pow(a, b);
          return NaN;
        }
        default:
          return NaN;
      }
    }

    return {
      ok: true,
      usesM,
      fn: (x, m = 0) => evalAst(ast, x, m),
    };
  } catch (err) {
    return { ok: false, error: err?.message || 'Biểu thức không hợp lệ.' };
  }
}

/**
 * Find approximate x-intercepts (roots) of `fn(x, m) = 0` inside `[xMin, xMax]` via sign-change + bisection,
 * plus the y-intercept `(0, fn(0, m))`.
 */
export function findAxisIntercepts(fn, m, xMin, xMax, samples = 360) {
  const xRoots = [];
  const dx = (xMax - xMin) / samples;
  let prevX = xMin;
  let prevY = fn(prevX, m);

  for (let i = 1; i <= samples; i++) {
    const curX = xMin + i * dx;
    const curY = fn(curX, m);

    if (Number.isFinite(curY) && Math.abs(curY) < 1e-6) {
      if (!xRoots.some((r) => Math.abs(r - curX) < dx * 1.5)) {
        xRoots.push(Number(curX.toFixed(3)));
      }
    } else if (
      Number.isFinite(prevY) &&
      Number.isFinite(curY) &&
      prevY * curY < 0 &&
      Math.abs(curY - prevY) < 40 // ignore vertical asymptote sign flips like 1/(x-1)
    ) {
      let lo = prevX;
      let hi = curX;
      let fLo = prevY;
      for (let step = 0; step < 24; step++) {
        const mid = (lo + hi) / 2;
        const fMid = fn(mid, m);
        if (!Number.isFinite(fMid)) break;
        if (Math.abs(fMid) < 1e-7) {
          lo = hi = mid;
          break;
        }
        if (fLo * fMid <= 0) {
          hi = mid;
        } else {
          lo = mid;
          fLo = fMid;
        }
      }
      const root = (lo + hi) / 2;
      const checkVal = fn(root, m);
      if (Number.isFinite(checkVal) && Math.abs(checkVal) < 0.05) {
        if (!xRoots.some((r) => Math.abs(r - root) < dx * 1.5)) {
          xRoots.push(Number(root.toFixed(3)));
        }
      }
    }

    prevX = curX;
    prevY = curY;
  }

  let yIntercept = null;
  if (xMin <= 0 && xMax >= 0) {
    const y0 = fn(0, m);
    if (Number.isFinite(y0) && Math.abs(y0) < 1e5) {
      yIntercept = Number(y0.toFixed(3));
    }
  }

  return { xRoots: xRoots.slice(0, 8), yIntercept };
}
