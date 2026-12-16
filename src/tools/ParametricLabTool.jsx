// Tool 2: Parametric Slider Lab (Đồ thị Tham số m real-time)
// Customizable Min/Max/Step + Play/Pause + Live Local Extrema (CĐ/CT) & Axis Intercept Markers

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { compileMathExpression, findAxisIntercepts } from '../../shared/mathEval.mjs';
import { findLocalExtrema } from '../../shared/mathToolsEngine.mjs';
import { useCanvasZoomLock } from './useCanvasZoomLock';

const PARAM_PRESETS = [
  { label: 'Bậc 3: x³ − 3mx + 1', expr: 'x^3 - 3*m*x + 1', min: -3, max: 3, step: 0.1, init: 1 },
  { label: 'Parabol: x² − 2mx + m', expr: 'x^2 - 2*m*x + m', min: -4, max: 4, step: 0.1, init: 1.5 },
  { label: 'Trùng phương: x⁴ − 2mx² + 1', expr: 'x^4 - 2*m*x^2 + 1', min: -3, max: 3, step: 0.1, init: 1 },
  { label: 'Phân thức: (x² − 2mx + 2)/(x − 1)', expr: '(x^2 - 2*m*x + 2)/(x - 1)', min: -3, max: 3, step: 0.1, init: 1 },
];

export function ParametricLabTool() {
  const [expr, setExpr] = useState(PARAM_PRESETS[0].expr);
  const [mVal, setMVal] = useState(1);
  const [mMin, setMMin] = useState(-3);
  const [mMax, setMMax] = useState(3);
  const [mStep, setMStep] = useState(0.1);
  const [playing, setPlaying] = useState(false);
  const [view, setView] = useState({ cx: 0, cy: 0, scale: 54 });

  const canvasRef = useRef(null);
  const dragRef = useRef(null);
  const dirRef = useRef(1);

  const zoomLock = useCanvasZoomLock(canvasRef, (e) => {
    const f = e.deltaY < 0 ? 1.14 : 0.88;
    setView((v) => ({ ...v, scale: Math.max(12, Math.min(200, v.scale * f)) }));
  });

  // Smooth Play / Pause animation for parameter m
  useEffect(() => {
    if (!playing) return;
    let rafId;
    let last = performance.now();
    const lo = Math.min(mMin, mMax);
    const hi = Math.max(mMin, mMax);
    const speed = Math.max(0.4, (hi - lo) * 0.25);

    function tick(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setMVal((prev) => {
        let next = prev + dirRef.current * dt * speed;
        if (next >= hi) {
          next = hi;
          dirRef.current = -1;
        } else if (next <= lo) {
          next = lo;
          dirRef.current = 1;
        }
        return Number(next.toFixed(2));
      });
      rafId = requestAnimationFrame(tick);
    }
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [playing, mMin, mMax]);

  const compiled = useMemo(() => compileMathExpression(expr), [expr]);

  const analysis = useMemo(() => {
    if (!compiled.ok) return { extrema: [], xRoots: [], yIntercept: null };
    const xHalf = 420 / view.scale;
    const xMin = view.cx - xHalf;
    const xMax = view.cx + xHalf;
    const extrema = findLocalExtrema(compiled.fn, mVal, xMin, xMax, 280);
    const { xRoots, yIntercept } = findAxisIntercepts(compiled.fn, mVal, xMin, xMax, 280);
    return { extrema, xRoots, yIntercept };
  }, [compiled, mVal, view]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const W = Math.max(320, Math.round(rect.width));
    const H = Math.max(360, Math.round(rect.height));
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
    }

    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, W, H);

    const toSX = (x) => W / 2 + (x - view.cx) * view.scale;
    const toSY = (y) => H / 2 - (y - view.cy) * view.scale;
    const toMX = (sx) => view.cx + (sx - W / 2) / view.scale;

    let step = 1;
    if (view.scale < 28) step = 2;
    if (view.scale < 14) step = 5;
    if (view.scale > 120) step = 0.5;

    const xMin = toMX(0);
    const xMax = toMX(W);
    const yMax = view.cy + H / 2 / view.scale;
    const yMin = view.cy - H / 2 / view.scale;

    // Grid
    ctx.strokeStyle = '#F1F5F9';
    ctx.lineWidth = 1;
    for (let x = Math.floor(xMin / step) * step; x <= xMax; x += step) {
      const sx = toSX(x);
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, H);
      ctx.stroke();
    }
    for (let y = Math.floor(yMin / step) * step; y <= yMax; y += step) {
      const sy = toSY(y);
      ctx.beginPath();
      ctx.moveTo(0, sy);
      ctx.lineTo(W, sy);
      ctx.stroke();
    }

    // Axes
    const oxY = toSY(0);
    const oyX = toSX(0);
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 1.6;
    if (oxY >= 0 && oxY <= H) {
      ctx.beginPath();
      ctx.moveTo(0, oxY);
      ctx.lineTo(W, oxY);
      ctx.stroke();
    }
    if (oyX >= 0 && oyX <= W) {
      ctx.beginPath();
      ctx.moveTo(oyX, 0);
      ctx.lineTo(oyX, H);
      ctx.stroke();
    }

    // Labels
    ctx.fillStyle = '#64748B';
    ctx.font = '600 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    for (let x = Math.floor(xMin / step) * step; x <= xMax; x += step) {
      const rx = Math.round(x * 100) / 100;
      if (rx !== 0 && oxY >= 14 && oxY <= H - 18) ctx.fillText(String(rx), toSX(rx), oxY + 15);
    }
    ctx.textAlign = 'right';
    for (let y = Math.floor(yMin / step) * step; y <= yMax; y += step) {
      const ry = Math.round(y * 100) / 100;
      if (ry !== 0 && oyX >= 26 && oyX <= W - 10) ctx.fillText(String(ry), oyX - 7, toSY(ry) + 4);
    }

    // Plot curve
    if (compiled.ok) {
      ctx.strokeStyle = '#2563EB';
      ctx.lineWidth = 2.8;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      let drawing = false;
      let prevSy = null;
      for (let sx = 0; sx <= W; sx += 1.5) {
        const y = compiled.fn(toMX(sx), mVal);
        if (!Number.isFinite(y) || Math.abs(y) > 1e4) {
          drawing = false;
          prevSy = null;
          continue;
        }
        const sy = toSY(y);
        if (prevSy !== null && Math.abs(sy - prevSy) > H * 0.65) drawing = false;
        if (!drawing) {
          ctx.moveTo(sx, sy);
          drawing = true;
        } else {
          ctx.lineTo(sx, sy);
        }
        prevSy = sy;
      }
      ctx.stroke();

      // Axis intercepts (Cobalt dots)
      ctx.font = '700 10.5px "JetBrains Mono", monospace';
      for (const rx of analysis.xRoots) {
        const sx = toSX(rx);
        const sy = toSY(0);
        if (sx < 8 || sx > W - 8 || sy < 8 || sy > H - 8) continue;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(sx, sy, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#2563EB';
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.fillStyle = '#1E40AF';
        ctx.textAlign = 'center';
        ctx.fillText(`(${rx}; 0)`, sx, sy + 18);
      }

      if (analysis.yIntercept !== null) {
        const sx = toSX(0);
        const sy = toSY(analysis.yIntercept);
        if (sx >= 8 && sx <= W - 8 && sy >= 8 && sy <= H - 8) {
          ctx.fillStyle = '#059669';
          ctx.beginPath();
          ctx.arc(sx, sy, 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 1.8;
          ctx.stroke();
          ctx.fillStyle = '#047857';
          ctx.textAlign = 'left';
          ctx.fillText(`Oy (0; ${analysis.yIntercept})`, sx + 9, sy - 6);
        }
      }

      // Local Extrema (CĐ Violet / CT Amber)
      for (const ext of analysis.extrema) {
        const sx = toSX(ext.x);
        const sy = toSY(ext.y);
        if (sx < 10 || sx > W - 10 || sy < 10 || sy > H - 10) continue;
        const fill = ext.type === 'CĐ' ? '#7C3AED' : '#EA580C';
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.arc(sx, sy, 6.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = fill;
        ctx.textAlign = 'center';
        ctx.fillText(
          `${ext.type} (${ext.x}; ${ext.y})`,
          sx,
          ext.type === 'CĐ' ? sy - 11 : sy + 18
        );
      }
    }

    ctx.restore();
  }, [compiled, mVal, view, analysis]);

  return (
    <div className="sim-split-layout">
      <aside className="sim-controls-col">
        {/* Highlighted Deep Navy m Telemetry Readout */}
        <div className="param-hero-badge">
          <div className="param-hero-top">
            <span>GIÁ TRỊ THAM SỐ HIỆN TẠI</span>
            <button
              type="button"
              className="timer-pause-btn"
              onClick={() => setPlaying((p) => !p)}
            >
              {playing ? '❚❚ Pause' : '▶ Play'}
            </button>
          </div>
          <div className="param-m-readout mono-num">m = {mVal.toFixed(2)}</div>
          <input
            type="range"
            min={Math.min(mMin, mMax)}
            max={Math.max(mMin, mMax)}
            step={Math.max(0.01, Number(mStep) || 0.1)}
            value={mVal}
            onChange={(e) => setMVal(Number(e.target.value))}
          />
          <div className="param-bounds-row">
            <label>
              <span>Min</span>
              <input type="number" className="mono-num" value={mMin} onChange={(e) => setMMin(Number(e.target.value))} />
            </label>
            <label>
              <span>Max</span>
              <input type="number" className="mono-num" value={mMax} onChange={(e) => setMMax(Number(e.target.value))} />
            </label>
            <label>
              <span>Step</span>
              <input type="number" step="0.05" min="0.01" className="mono-num" value={mStep} onChange={(e) => setMStep(Math.max(0.01, Number(e.target.value) || 0.1))} />
            </label>
          </div>
        </div>

        {/* Function Input */}
        <div className="sim-func-row">
          <span className="sim-y-prefix mono-num">y =</span>
          <input
            type="text"
            className="mono-num"
            value={expr}
            onChange={(e) => setExpr(e.target.value)}
            placeholder="x^3 - 3*m*x + 1"
          />
          {!compiled.ok && <small className="sim-err-msg">{compiled.error}</small>}
        </div>

        {/* Presets */}
        <div className="sim-presets-box">
          <span>Hàm chứa tham số m mẫu:</span>
          <div className="sim-preset-chips">
            {PARAM_PRESETS.map((p) => (
              <button
                key={p.expr}
                type="button"
                className="snippet-chip"
                onClick={() => {
                  setExpr(p.expr);
                  setMMin(p.min);
                  setMMax(p.max);
                  setMStep(p.step);
                  setMVal(p.init);
                }}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Live Extrema & Intercepts Telemetry */}
        <div className="oxyz-relations-box">
          <strong>Điểm đặc biệt tại m = {mVal.toFixed(2)}</strong>
          <div className="param-points-list mono-num">
            {analysis.extrema.length > 0 ? (
              analysis.extrema.map((e, i) => (
                <span key={`ext-${i}`} className={e.type === 'CĐ' ? 'pill-violet' : 'pill-soft'}>
                  {e.type}: ({e.x}; {e.y})
                </span>
              ))
            ) : (
              <small>Chưa có cực trị trong khung nhìn</small>
            )}
            <span className="pill-emerald">
              Giao Oy: {analysis.yIntercept !== null ? `(0; ${analysis.yIntercept})` : '—'}
            </span>
            <span className="pill-blue">
              Giao Ox: {analysis.xRoots.length ? analysis.xRoots.map((r) => `(${r}; 0)`).join(', ') : '0 nghiệm'}
            </span>
          </div>
        </div>
      </aside>

      <div ref={zoomLock.containerRef} className={`sim-canvas-col ${zoomLock.active ? 'is-zoom-active' : ''}`}>
        <div className="sim-canvas-toolbar">
          <span className="mono-num sim-coords-pill">
            y = {expr} · m = {mVal.toFixed(2)}
          </span>
          <div className="sim-zoom-controls">
            <button
              type="button"
              className={`sim-lock-pill ${zoomLock.active ? 'active' : ''}`}
              onClick={zoomLock.toggle}
              title={zoomLock.active ? 'Nhấn để khóa cuộn chuột' : 'Chạm vào đồ thị để bật cuộn chuột phóng to'}
            >
              {zoomLock.active ? '✓ Cuộn Zoom: Bật' : 'Chạm để cuộn Zoom'}
            </button>
            <button type="button" className="ribbon-btn mono-num" onClick={() => setView((v) => ({ ...v, scale: Math.min(200, v.scale * 1.25) }))}>+</button>
            <button type="button" className="ribbon-btn mono-num" onClick={() => setView((v) => ({ ...v, scale: Math.max(12, v.scale * 0.8) }))}>−</button>
            <button type="button" className="ribbon-btn" onClick={() => setView({ cx: 0, cy: 0, scale: 54 })}>Về gốc O</button>
          </div>
        </div>

        <canvas
          ref={canvasRef}
          className="sim-canvas-surface"
          onPointerDown={(e) => {
            zoomLock.activate();
            dragRef.current = { x: e.clientX, y: e.clientY, cx: view.cx, cy: view.cy };
          }}
          onPointerMove={(e) => {
            const d = dragRef.current;
            if (!d) return;
            setView((v) => ({
              ...v,
              cx: d.cx - (e.clientX - d.x) / v.scale,
              cy: d.cy + (e.clientY - d.y) / v.scale,
            }));
          }}
          onPointerUp={() => { dragRef.current = null; }}
          onPointerLeave={() => { dragRef.current = null; }}
        />
      </div>
    </div>
  );
}
