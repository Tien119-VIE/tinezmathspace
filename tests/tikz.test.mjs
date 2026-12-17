import test from 'node:test';
import assert from 'node:assert/strict';
import { evalExpr, parseColor, renderTikzToSvg } from '../shared/tikzRender.mjs';

const plain = (t) => `<span>${t}</span>`;

test('evalExpr handles units, trig degrees and variables', () => {
  assert.equal(evalExpr('2*3+1'), 7);
  assert.ok(Math.abs(evalExpr('sin(30)') - 0.5) < 1e-9);
  assert.ok(Math.abs(evalExpr('2pt') - 0.0703) < 1e-3);
  assert.equal(evalExpr('{\\i*2}'.replace('\\i', '3')), 6);
  assert.equal(evalExpr('x^2', { x: 4 }), 16);
});

test('parseColor mixes deepteal!75 and red!20', () => {
  assert.match(parseColor('deepteal!75'), /^#[0-9a-f]{6}$/);
  assert.equal(parseColor('red!100'), '#ff0000');
  assert.equal(parseColor('unknowncolor'), null);
});

test('fractal squares with scope + foreach + node render to SVG', () => {
  const svg = renderTikzToSvg(
    `[scale=0.85]
\\begin{scope}
\\fill[deepteal!75] (0,0) rectangle (2.7,2.7);
\\node[below=4pt] at (1.35,0) {$H_0$};
\\end{scope}
\\begin{scope}[xshift=3.2cm]
\\foreach \\i/\\j in {0/0,2/1,0/2,2/2}{
  \\fill[deepteal!75] (\\i*0.9,\\j*0.9) rectangle ++(0.9,0.9);
}
\\end{scope}`,
    { renderText: plain }
  );
  assert.ok(svg.startsWith('<svg'));
  assert.equal((svg.match(/<path /g) || []).length, 5);
  assert.ok(svg.includes('foreignObject'));
});

test('coordinates, polygon, dots and labels render', () => {
  const svg = renderTikzToSvg(
    `[scale=1.4, line join=round, every node/.style={font=\\small}]
\\coordinate (O) at (0,0);
\\coordinate (M) at (5,0);
\\coordinate (N) at (0,5);
\\coordinate (A1) at (2.5,0);
\\coordinate (B1) at (2.5,2.5);
\\draw (O)--(M)--(N)--cycle;
\\draw[fill=gray!20] (O) rectangle (B1);
\\foreach \\p in {O,M,N}{ \\fill (\\p) circle (1.5pt); }
\\node[above right] at (B1) {$B_1$};
\\draw[dashed,->] (A1) -- ($(A1)!0.5!(B1)$);`,
    { renderText: plain }
  );
  assert.ok(svg.includes('<ellipse'));
  assert.ok(svg.includes('stroke-dasharray'));
  assert.ok((svg.match(/<foreignObject/g) || []).length >= 1);
});

test('tkz-euclide subset and plot work', () => {
  const svg = renderTikzToSvg(
    `\\tkzDefPoints{0/0/A, 4/0/B, 2/3/C}
\\tkzDrawPolygon(A,B,C)
\\tkzDrawPoints(A,B,C)
\\tkzLabelPoints[below](A,B)
\\draw[blue] plot[domain=-2:2, samples=20] (\\x,{\\x*\\x});`,
    { renderText: plain }
  );
  assert.ok(svg.includes('<path'));
  assert.ok((svg.match(/<ellipse/g) || []).length === 3);
});

test('unsupported / empty tikz returns null instead of throwing', () => {
  assert.equal(renderTikzToSvg('\\foo bar;', { renderText: plain }), null);
});
