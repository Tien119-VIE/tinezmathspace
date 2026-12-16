// Interactive 2D Graph Simulator (Oxy) — Multi-function, Pan/Zoom, Axis Intercepts, Real-time Parameter `m`
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { compileMathExpression, findAxisIntercepts } from '../../shared/mathEval.mjs';
import { useCanvasZoomLock } from './useCanvasZoomLock';

const PALETTE = ['#2563EB', '#059669', '#7C3AED', '#EA580C', '#DB2777'];

const PRESET_FUNCS = [
  { label: 'Parabol chứa m', expr: 'x^2 - 2*m*x + 1' },
  { label: 'Hàm bậc 3', expr: 'x^3 - 3*x' },
  { label: 'Lượng giác sin(x)', expr: 'sin(x)' },
  { label: 'Phân thức (x+1)/(x-1)', expr: '(x+1)/(x-1)' },
  { label: 'Mũ & Logarit', expr: 'ln(x + 2)' },
];

export function Graph2DSimulator() {
  const [funcs, setFuncs] = useState([
    { id: 'f1', expr: 'x^2 - 2*m*x + 1', color: PALETTE[0], visible: true },
    { id: 'f2', expr: 'sin(x)', color: PALETTE[1], visible: true },
  ]);
  const [paramM, setParamM] = useState(1);
  const [animatingM, setAnimatingM] = useState(false);
  const [showIntercepts, setShowIntercepts] = useState(true);
  const [view, setView] = useState({ cx: 0, cy: 0, scale: 52 }); // pixels per unit
  const [cursorCoords, setCursorCoords] = useState(null);

  const canvasRef = useRef(null);
  const dragRef = useRef(null);
  const animDirRef = useRef(1);

  const zoomLock = useCanvasZoomLock(canvasRef, (e) => {
    const factor = e.deltaY < 0 ? 1.14 : 0.88;
    setView((v) => ({ ...v, scale: Math.max(10, Math.min(220, v.scale * factor)) }));
  });

  // Smooth real-time animation for parameter `m`
  useEffect(() => {
    if (!animatingM) return;
    let rafId;
    let last = performance.now();
    function tick(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setParamM((prev) => {
        let next = prev + animDirRef.current * dt * 1.4;
        if (next >= 4) {
          next = 4;
          animDirRef.current = -1;
        } else if (next <= -4) {
          next = -4;
          animDirRef.current = 1;
        }
        return Number(next.toFixed(2));
      });
      rafId = requestAnimationFrame(tick);
    }
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [animatingM]);

  const compiled = useMemo(
    () =>
      funcs.map((f) => ({
        ...f,
        compiled: compileMathExpression(f.expr),
      })),
    [funcs]
  );

  const anyUsesM = compiled.some((f) => f.visible && f.compiled.ok && f.compiled.usesM);

  const interceptsByFunc = useMemo(() => {
    const xHalf = 460 / view.scale;
    const xMin = view.cx - xHalf;
    const xMax = view.cx + xHalf;
    return compiled.map((f) => {
      if (!f.visible || !f.compiled.ok) return { id: f.id, xRoots: [], yIntercept: null };
      const res = findAxisIntercepts(f.compiled.fn, paramM, xMin, xMax, 280);
      return { id: f.id, color: f.color, expr: f.expr, ...res };
    });
  }, [compiled, paramM, view]);

  // Draw crisp HiDPI 2D graph
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const W = Math.max(320, Math.round(rect.width));
    const H = Math.max(320, Math.round(rect.height));
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
    }

    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.scale(dpr, dpr);

    // Pure white surface
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, W, H);

    const toScreenX = (x) => W / 2 + (x - view.cx) * view.scale;
    const toScreenY = (y) => H / 2 - (y - view.cy) * view.scale;
    const toMathX = (sx) => view.cx + (sx - W / 2) / view.scale;

    // Adaptive grid step
    let step = 1;
    if (view.scale < 26) step = 2;
    if (view.scale < 13) step = 5;
    if (view.scale > 120) step = 0.5;

    const xMin = toMathX(0);
    const xMax = toMathX(W);
    const yMax = view.cy + H / 2 / view.scale;
    const yMin = view.cy - H / 2 / view.scale;

    // Minor grid
    ctx.strokeStyle = '#F1F5F9';
    ctx.lineWidth = 1;
    const startX = Math.floor(xMin / step) * step;
    for (let x = startX; x <= xMax; x += step) {
      const sx = toScreenX(x);
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, H);
      ctx.stroke();
    }
    const startY = Math.floor(yMin / step) * step;
    for (let y = startY; y <= yMax; y += step) {
      const sy = toScreenY(y);
      ctx.beginPath();
      ctx.moveTo(0, sy);
      ctx.lineTo(W, sy);
      ctx.stroke();
    }

    // Main axes Ox, Oy
    const oxY = toScreenY(0);
    const oyX = toScreenX(0);
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 1.6;
    if (oxY >= 0 && oxY <= H) {
      ctx.beginPath();
      ctx.moveTo(0, oxY);
      ctx.lineTo(W, oxY);
      ctx.stroke();
      // Arrow Ox
      ctx.fillStyle = '#64748B';
      ctx.beginPath();
      ctx.moveTo(W - 4, oxY);
      ctx.lineTo(W - 12, oxY - 4);
      ctx.lineTo(W - 12, oxY + 4);
      ctx.closePath();
      ctx.fill();
    }
    if (oyX >= 0 && oyX <= W) {
      ctx.beginPath();
      ctx.moveTo(oyX, 0);
      ctx.lineTo(oyX, H);
      ctx.stroke();
      // Arrow Oy
      ctx.fillStyle = '#64748B';
      ctx.beginPath();
      ctx.moveTo(oyX, 4);
      ctx.lineTo(oyX - 4, 12);
      ctx.lineTo(oyX + 4, 12);
      ctx.closePath();
      ctx.fill();
    }

    // Axis ticks & labels
    ctx.fillStyle = '#64748B';
    ctx.font = '600 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    for (let x = startX; x <= xMax; x += step) {
      const rx = Math.round(x * 100) / 100;
      if (rx === 0) continue;
      const sx = toScreenX(rx);
      if (oxY >= 14 && oxY <= H - 18) {
        ctx.fillText(String(rx), sx, oxY + 15);
      }
    }
    ctx.textAlign = 'right';
    for (let y = startY; y <= yMax; y += step) {
      const ry = Math.round(y * 100) / 100;
      if (ry === 0) continue;
      const sy = toScreenY(ry);
      if (oyX >= 28 && oyX <= W - 10) {
        ctx.fillText(String(ry), oyX - 7, sy + 4);
      }
    }
    if (oyX >= 12 && oyX <= W - 12 && oxY >= 12 && oxY <= H - 12) {
      ctx.fillText('O', oyX - 6, oxY + 14);
    }

    // Plot each visible function
    for (const f of compiled) {
      if (!f.visible || !f.compiled.ok) continue;
      ctx.strokeStyle = f.color;
      ctx.lineWidth = 2.6;
      ctx.lineJoin = 'round';
      ctx.beginPath();

      let drawing = false;
      let prevSy = null;
      const pxStep = 1.5;

      for (let sx = 0; sx <= W; sx += pxStep) {
        const x = toMathX(sx);
        const y = f.compiled.fn(x, paramM);
        if (!Number.isFinite(y) || Math.abs(y) > 1e4) {
          drawing = false;
          prevSy = null;
          continue;
        }
        const sy = toScreenY(y);
        // Break stroke cleanly across vertical asymptotes (like 1/(x-1) or tan(x))
        if (prevSy !== null && Math.abs(sy - prevSy) > H * 0.65) {
          drawing = false;
        }
        if (!drawing) {
          ctx.moveTo(sx, sy);
          drawing = true;
        } else {
          ctx.lineTo(sx, sy);
        }
        prevSy = sy;
      }
      ctx.stroke();
    }

    // Draw axis intercepts
    if (showIntercepts) {
      ctx.font = '700 10.5px "JetBrains Mono", monospace';
      for (const info of interceptsByFunc) {
        if (!info.color) continue;
        // Ox roots
        for (const rx of info.xRoots) {
          const sx = toScreenX(rx);
          const sy = toScreenY(0);
          if (sx < 8 || sx > W - 8 || sy < 8 || sy > H - 8) continue;
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(sx, sy, 5.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = info.color;
          ctx.lineWidth = 2.2;
          ctx.stroke();
          ctx.fillStyle = '#0F172A';
          ctx.textAlign = 'center';
          ctx.fillText(`(${rx}; 0)`, sx, sy - 10);
        }
        // Oy intercept
        if (info.yIntercept !== null) {
          const sx = toScreenX(0);
          const sy = toScreenY(info.yIntercept);
          if (sx >= 8 && sx <= W - 8 && sy >= 8 && sy <= H - 8) {
            ctx.fillStyle = info.color;
            ctx.beginPath();
            ctx.arc(sx, sy, 4.8, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = 1.8;
            ctx.stroke();
            ctx.fillStyle = '#0F172A';
            ctx.textAlign = 'left';
            ctx.fillText(`(0; ${info.yIntercept})`, sx + 9, sy - 6);
          }
        }
      }
    }

    ctx.restore();
  }, [compiled, paramM, view, showIntercepts, interceptsByFunc]);

  function addFunction(expr = '') {
    const nextColor = PALETTE[funcs.length % PALETTE.length];
    setFuncs((prev) => [
      ...prev,
      { id: `f-${Date.now()}-${prev.length}`, expr: expr || 'x^3 - 3*x', color: nextColor, visible: true },
    ]);
  }

  function handlePointerDown(e) {
    zoomLock.activate();
    dragRef.current = { startX: e.clientX, startY: e.clientY, cx: view.cx, cy: view.cy };
  }

  function handlePointerMove(e) {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (rect) {
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      const mx = view.cx + (sx - rect.width / 2) / view.scale;
      const my = view.cy - (sy - rect.height / 2) / view.scale;
      setCursorCoords({ x: mx.toFixed(2), y: my.toFixed(2) });
    }
    const d = dragRef.current;
    if (!d) return;
    const dx = (e.clientX - d.startX) / view.scale;
    const dy = (e.clientY - d.startY) / view.scale;
    setView((v) => ({ ...v, cx: d.cx - dx, cy: d.cy + dy }));
  }

  function handlePointerUp() {
    dragRef.current = null;
  }

  return (
    <div className="sim-split-layout">
      {/* Left Control Panel */}
      <aside className="sim-controls-col">
        <div className="sim-panel-head">
          <strong>Biểu thức hàm số y = f(x)</strong>
          <button type="button" className="ribbon-btn is-tinted" onClick={() => addFunction('cos(x)')}>
            + Thêm đồ thị
          </button>
        </div>

        <div className="sim-func-list">
          {compiled.map((f) => (
            <div key={f.id} className={`sim-func-row ${!f.compiled.ok ? 'has-error' : ''}`}>
              <button
                type="button"
                className="sim-color-dot"
                style={{ background: f.visible ? f.color : '#CBD5E1' }}
                title={f.visible ? 'Ẩn đồ thị' : 'Hiện đồ thị'}
                onClick={() =>
                  setFuncs((prev) =>
                    prev.map((x) => (x.id === f.id ? { ...x, visible: !x.visible } : x))
                  )
                }
              />
              <span className="sim-y-prefix mono-num">y =</span>
              <input
                type="text"
                className="mono-num"
                value={f.expr}
                aria-label="Biểu thức hàm số"
                onChange={(e) =>
                  setFuncs((prev) =>
                    prev.map((x) => (x.id === f.id ? { ...x, expr: e.target.value } : x))
                  )
                }
                placeholder="VD: x^3 - 3*x"
              />
              {funcs.length > 1 && (
                <button
                  type="button"
                  className="sim-del-btn"
                  aria-label="Xóa đồ thị"
                  onClick={() => setFuncs((prev) => prev.filter((x) => x.id !== f.id))}
                >
                  ×
                </button>
              )}
              {!f.compiled.ok && <small className="sim-err-msg">{f.compiled.error}</small>}
            </div>
          ))}
        </div>

        {/* Parameter m Slider */}
        <div className={`sim-param-card ${anyUsesM ? 'is-live' : ''}`}>
          <div className="sim-param-head">
            <span>
              Tham số <strong className="mono-num">m = {paramM}</strong>
            </span>
            <button
              type="button"
              className="ribbon-btn"
              onClick={() => setAnimatingM((a) => !a)}
            >
              {animatingM ? '❚❚ Dừng' : '▶ Chạy m'}
            </button>
          </div>
          <input
            type="range"
            min={-5}
            max={5}
            step={0.1}
            value={paramM}
            onChange={(e) => setParamM(Number(e.target.value))}
          />
          <small>
            Dùng biến <code>m</code> trong biểu thức (VD: <code>x^2 - 2*m*x + 1</code>) để xem đồ thị biến thiên real-time.
          </small>
        </div>

        {/* Presets */}
        <div className="sim-presets-box">
          <span>Mẫu nhanh:</span>
          <div className="sim-preset-chips">
            {PRESET_FUNCS.map((p) => (
              <button
                key={p.expr}
                type="button"
                className="snippet-chip"
                onClick={() => addFunction(p.expr)}
              >
                + {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Detected Axis Intercepts */}
        <div className="sim-intercepts-box">
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={showIntercepts}
              onChange={(e) => setShowIntercepts(e.target.checked)}
            />
            <span>Tự đánh dấu giao điểm trục Ox, Oy</span>
          </label>
          {showIntercepts && (
            <div className="sim-intercept-list">
              {interceptsByFunc.map((info) =>
                info.color ? (
                  <div key={info.id} className="sim-intercept-item">
                    <i style={{ background: info.color }} />
                    <div className="mono-num">
                      <span>Oy: {info.yIntercept !== null ? `(0; ${info.yIntercept})` : '—'}</span>
                      <span>
                        Ox:{' '}
                        {info.xRoots.length
                          ? info.xRoots.map((r) => `(${r}; 0)`).join(', ')
                          : 'Không thấy trong khung'}
                      </span>
                    </div>
                  </div>
                ) : null
              )}
            </div>
          )}
        </div>
      </aside>

      {/* Right Interactive 2D Canvas */}
      <div ref={zoomLock.containerRef} className={`sim-canvas-col ${zoomLock.active ? 'is-zoom-active' : ''}`}>
        <div className="sim-canvas-toolbar">
          <span className="mono-num sim-coords-pill">
            {cursorCoords ? `x = ${cursorCoords.x} · y = ${cursorCoords.y}` : 'Kéo để di chuyển'}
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
            <button
              type="button"
              className="ribbon-btn mono-num"
              onClick={() => setView((v) => ({ ...v, scale: Math.min(220, v.scale * 1.25) }))}
            >
              +
            </button>
            <button
              type="button"
              className="ribbon-btn mono-num"
              onClick={() => setView((v) => ({ ...v, scale: Math.max(10, v.scale * 0.8) }))}
            >
              −
            </button>
            <button
              type="button"
              className="ribbon-btn"
              onClick={() => setView({ cx: 0, cy: 0, scale: 52 })}
            >
              Về gốc O
            </button>
          </div>
        </div>

        <canvas
          ref={canvasRef}
          className="sim-canvas-surface"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={() => {
            handlePointerUp();
            setCursorCoords(null);
          }}
        />
      </div>
    </div>
  );
}
