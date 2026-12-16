// Lazy-loaded Interactive 3D Space Simulator (Oxyz) — Lightweight 60fps Canvas 3D Projection Engine
// Supports 360° orbit rotation, Zoom, Points A(x,y,z), Vectors u(a,b,c), Planes Ax+By+Cz+D=0, and Spheres (I, R).

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useCanvasZoomLock } from './useCanvasZoomLock';

const LAYER_META = {
  point: { label: 'Điểm', defaultName: 'A', color: '#2563EB' },
  vector: { label: 'Vector', defaultName: 'u', color: '#059669' },
  plane: { label: 'Mặt phẳng', defaultName: '(P)', color: '#2563EB' },
  sphere: { label: 'Mặt cầu', defaultName: '(S)', color: '#7C3AED' },
};

function nextDefaultLabel(kind, objects) {
  const count = objects.filter((o) => o.kind === kind).length;
  if (kind === 'point') return String.fromCharCode(65 + (count % 26));
  if (kind === 'vector') return ['u', 'v', 'w', 'n', 'a', 'b'][count % 6];
  if (kind === 'plane') return ['(P)', '(Q)', '(R)', '(α)', '(β)'][count % 5];
  return count === 0 ? '(S)' : `(S${count + 1})`;
}

export function Space3DSimulator() {
  const [objects, setObjects] = useState([]);
  const [camera, setCamera] = useState({ yaw: 0.72, pitch: 0.42, zoom: 44 });
  const [addingKind, setAddingKind] = useState(null);
  const [draft, setDraft] = useState({ label: 'A', a: 2, b: 1, c: 3, d: -4, r: 2 });

  const canvasRef = useRef(null);
  const dragRef = useRef(null);

  const zoomLock = useCanvasZoomLock(canvasRef, (e) => {
    const f = e.deltaY < 0 ? 1.1 : 0.9;
    setCamera((c) => ({ ...c, zoom: Math.max(20, Math.min(95, c.zoom * f)) }));
  });

  // Live geometric relations readout (Point-to-Plane distance & Sphere-Plane relative position)
  const relations = useMemo(() => {
    const out = [];
    const pt = objects.find((o) => o.visible && o.kind === 'point');
    const pl = objects.find((o) => o.visible && o.kind === 'plane');
    const sp = objects.find((o) => o.visible && o.kind === 'sphere');

    if (pt && pl) {
      const norm = Math.hypot(pl.a, pl.b, pl.c);
      if (norm > 1e-6) {
        const dist = Math.abs(pl.a * pt.x + pl.b * pt.y + pl.c * pt.z + pl.d) / norm;
        out.push(`d(${pt.label}, ${pl.label}) = ${dist.toFixed(2)}`);
      }
    }
    if (sp && pl) {
      const norm = Math.hypot(pl.a, pl.b, pl.c);
      if (norm > 1e-6) {
        const dist = Math.abs(pl.a * sp.x + pl.b * sp.y + pl.c * sp.z + pl.d) / norm;
        const pos =
          Math.abs(dist - sp.r) < 0.05
            ? 'Tiếp xúc'
            : dist < sp.r
              ? `Cắt theo đường tròn r = ${Math.sqrt(Math.max(0, sp.r * sp.r - dist * dist)).toFixed(2)}`
              : 'Không giao nhau';
        out.push(`${sp.label} & ${pl.label}: d(I, P) = ${dist.toFixed(2)} · ${pos}`);
      }
    }
    return out;
  }, [objects]);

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

    // Clean luminous white-slate observatory surface
    const bg = ctx.createRadialGradient(W * 0.5, H * 0.45, 20, W * 0.5, H * 0.5, W * 0.7);
    bg.addColorStop(0, '#FFFFFF');
    bg.addColorStop(1, '#F1F5F9');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const cosY = Math.cos(camera.yaw);
    const sinY = Math.sin(camera.yaw);
    const cosP = Math.cos(camera.pitch);
    const sinP = Math.sin(camera.pitch);

    // Project standard math Oxyz (z up, x toward front-left, y right) onto 2D screen
    function project(x, y, z) {
      // Rotate around Z (yaw)
      const x1 = x * cosY - y * sinY;
      const y1 = x * sinY + y * cosY;
      // Rotate around screen horizontal axis (pitch)
      const z2 = z * cosP - x1 * sinP;
      const depth = z * sinP + x1 * cosP;
      const persp = 18 / (18 - depth * 0.55);
      return {
        sx: W / 2 + y1 * camera.zoom * persp,
        sy: H / 2 - z2 * camera.zoom * persp,
        depth,
      };
    }

    function drawSegment(p1, p2, color, width = 1.4, dash = []) {
      const a = project(p1[0], p1[1], p1[2]);
      const b = project(p2[0], p2[1], p2[2]);
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.moveTo(a.sx, a.sy);
      ctx.lineTo(b.sx, b.sy);
      ctx.stroke();
      ctx.restore();
      return { a, b };
    }

    // Oxy floor grid
    const gridMax = 5;
    for (let i = -gridMax; i <= gridMax; i++) {
      drawSegment([i, -gridMax, 0], [i, gridMax, 0], 'rgba(148, 163, 184, 0.25)', 1);
      drawSegment([-gridMax, i, 0], [gridMax, i, 0], 'rgba(148, 163, 184, 0.25)', 1);
    }

    // 3D Axes Ox, Oy, Oz
    const axisLen = 5.4;
    const axes = [
      { to: [axisLen, 0, 0], neg: [-axisLen * 0.6, 0, 0], label: 'x', color: '#2563EB' },
      { to: [0, axisLen, 0], neg: [0, -axisLen * 0.6, 0], label: 'y', color: '#059669' },
      { to: [0, 0, axisLen], neg: [0, 0, -axisLen * 0.5], label: 'z', color: '#7C3AED' },
    ];
    for (const ax of axes) {
      drawSegment(ax.neg, [0, 0, 0], 'rgba(100,116,139,0.35)', 1.2, [4, 4]);
      const { b } = drawSegment([0, 0, 0], ax.to, ax.color, 2.2);
      ctx.fillStyle = ax.color;
      ctx.beginPath();
      ctx.arc(b.sx, b.sy, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '700 13px "JetBrains Mono", monospace';
      ctx.fillText(ax.label, b.sx + 7, b.sy + 4);
    }
    const origin = project(0, 0, 0);
    ctx.fillStyle = '#0F172A';
    ctx.font = '700 11px "JetBrains Mono", monospace';
    ctx.fillText('O', origin.sx - 12, origin.sy + 14);

    // Draw Planes Ax + By + Cz + D = 0
    for (const obj of objects) {
      if (!obj.visible || obj.kind !== 'plane') continue;
      const { a, b, c, d } = obj;
      const norm = Math.hypot(a, b, c);
      if (norm < 1e-6) continue;
      // Pick center point on plane closest to origin
      const t0 = -d / (norm * norm);
      const cx = a * t0;
      const cy = b * t0;
      const cz = c * t0;
      // Build orthonormal basis (u, v) spanning plane
      const nx = a / norm;
      const ny = b / norm;
      const nz = c / norm;
      const ref = Math.abs(nz) < 0.85 ? [0, 0, 1] : [1, 0, 0];
      // u = normalize(n x ref)
      let ux = ny * ref[2] - nz * ref[1];
      let uy = nz * ref[0] - nx * ref[2];
      let uz = nx * ref[1] - ny * ref[0];
      const uLen = Math.hypot(ux, uy, uz) || 1;
      ux /= uLen;
      uy /= uLen;
      uz /= uLen;
      // v = n x u
      const vx = ny * uz - nz * uy;
      const vy = nz * ux - nx * uz;
      const vz = nx * uy - ny * ux;

      const s = 3.2;
      const corners = [
        [cx + s * (ux + vx), cy + s * (uy + vy), cz + s * (uz + vz)],
        [cx + s * (-ux + vx), cy + s * (-uy + vy), cz + s * (-uz + vz)],
        [cx + s * (-ux - vx), cy + s * (-uy - vy), cz + s * (-uz - vz)],
        [cx + s * (ux - vx), cy + s * (uy - vy), cz + s * (uz - vz)],
      ].map((pt) => project(pt[0], pt[1], pt[2]));

      ctx.save();
      ctx.fillStyle = 'rgba(37, 99, 235, 0.14)';
      ctx.strokeStyle = 'rgba(37, 99, 235, 0.65)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      corners.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.sx, pt.sy) : ctx.lineTo(pt.sx, pt.sy)));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Normal vector arrow from plane center
      drawSegment([cx, cy, cz], [cx + nx * 1.5, cy + ny * 1.5, cz + nz * 1.5], '#1D4ED8', 2);
      const pCenter = project(cx, cy, cz);
      ctx.fillStyle = '#1D4ED8';
      ctx.font = '700 12px "Inter", sans-serif';
      ctx.fillText(obj.label, pCenter.sx + 6, pCenter.sy - 6);
      ctx.restore();
    }

    // Draw Spheres (I, R) via crisp 3D meridian + latitude rings
    for (const obj of objects) {
      if (!obj.visible || obj.kind !== 'sphere') continue;
      const { x, y, z, r } = obj;
      if (r <= 0) continue;
      const center = project(x, y, z);

      ctx.save();
      ctx.strokeStyle = 'rgba(124, 58, 237, 0.45)';
      ctx.lineWidth = 1.3;
      const steps = 36;
      // 3 orthogonal great circles + 2 latitude rings
      const drawCircle = (fn) => {
        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const th = (i / steps) * Math.PI * 2;
          const [px, py, pz] = fn(th);
          const pr = project(px, py, pz);
          if (i === 0) ctx.moveTo(pr.sx, pr.sy);
          else ctx.lineTo(pr.sx, pr.sy);
        }
        ctx.stroke();
      };

      drawCircle((th) => [x + r * Math.cos(th), y + r * Math.sin(th), z]);
      drawCircle((th) => [x + r * Math.cos(th), y, z + r * Math.sin(th)]);
      drawCircle((th) => [x, y + r * Math.cos(th), z + r * Math.sin(th)]);

      // Center dot & label
      ctx.fillStyle = '#7C3AED';
      ctx.beginPath();
      ctx.arc(center.sx, center.sy, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '700 11.5px "JetBrains Mono", monospace';
      ctx.fillText(`${obj.label} I(${x};${y};${z}) R=${r}`, center.sx + 8, center.sy - 6);
      ctx.restore();
    }

    // Draw Vectors u(a, b, c)
    for (const obj of objects) {
      if (!obj.visible || obj.kind !== 'vector') continue;
      const { a, b } = drawSegment([0, 0, 0], [obj.x, obj.y, obj.z], obj.color, 2.8);
      const angle = Math.atan2(b.sy - a.sy, b.sx - a.sx);
      ctx.save();
      ctx.fillStyle = obj.color;
      ctx.beginPath();
      ctx.moveTo(b.sx, b.sy);
      ctx.lineTo(b.sx - 10 * Math.cos(angle - 0.35), b.sy - 10 * Math.sin(angle - 0.35));
      ctx.lineTo(b.sx - 10 * Math.cos(angle + 0.35), b.sy - 10 * Math.sin(angle + 0.35));
      ctx.closePath();
      ctx.fill();
      ctx.font = '700 12px "JetBrains Mono", monospace';
      ctx.fillText(`→${obj.label}(${obj.x};${obj.y};${obj.z})`, b.sx + 8, b.sy - 4);
      ctx.restore();
    }

    // Draw Points A(x, y, z) with projection lines onto Oxy
    for (const obj of objects) {
      if (!obj.visible || obj.kind !== 'point') continue;
      drawSegment([obj.x, obj.y, 0], [obj.x, obj.y, obj.z], 'rgba(37, 99, 235, 0.45)', 1.2, [4, 3]);
      drawSegment([obj.x, 0, 0], [obj.x, obj.y, 0], 'rgba(148, 163, 184, 0.5)', 1, [3, 3]);
      drawSegment([0, obj.y, 0], [obj.x, obj.y, 0], 'rgba(148, 163, 184, 0.5)', 1, [3, 3]);
      const p = project(obj.x, obj.y, obj.z);
      ctx.save();
      ctx.fillStyle = obj.color;
      ctx.beginPath();
      ctx.arc(p.sx, p.sy, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#0F172A';
      ctx.font = '700 12px "JetBrains Mono", monospace';
      ctx.fillText(`${obj.label}(${obj.x}; ${obj.y}; ${obj.z})`, p.sx + 9, p.sy - 6);
      ctx.restore();
    }

    ctx.restore();
  }, [objects, camera]);

  function openLayerCreator(kind) {
    setAddingKind(kind);
    const label = nextDefaultLabel(kind, objects);
    if (kind === 'point') setDraft({ label, a: 2, b: 1, c: 3, d: 0, r: 2 });
    else if (kind === 'vector') setDraft({ label, a: 3, b: 2, c: 2, d: 0, r: 2 });
    else if (kind === 'plane') setDraft({ label, a: 1, b: 1, c: 2, d: -4, r: 2 });
    else setDraft({ label, a: 1, b: 1, c: 1, d: 0, r: 2.2 });
  }

  function handleAddObject(e) {
    e.preventDefault();
    if (!addingKind) return;
    const id = `obj-${Date.now()}`;
    if (addingKind === 'point') {
      setObjects((prev) => [
        ...prev,
        { id, kind: 'point', label: draft.label || 'M', x: Number(draft.a) || 0, y: Number(draft.b) || 0, z: Number(draft.c) || 0, color: '#2563EB', visible: true },
      ]);
    } else if (addingKind === 'vector') {
      setObjects((prev) => [
        ...prev,
        { id, kind: 'vector', label: draft.label || 'v', x: Number(draft.a) || 1, y: Number(draft.b) || 0, z: Number(draft.c) || 1, color: '#059669', visible: true },
      ]);
    } else if (addingKind === 'plane') {
      setObjects((prev) => [
        ...prev,
        { id, kind: 'plane', label: draft.label || '(P)', a: Number(draft.a) || 1, b: Number(draft.b) || 1, c: Number(draft.c) || 1, d: Number(draft.d) || -3, color: '#2563EB', visible: true },
      ]);
    } else if (addingKind === 'sphere') {
      setObjects((prev) => [
        ...prev,
        { id, kind: 'sphere', label: draft.label || '(S)', x: Number(draft.a) || 0, y: Number(draft.b) || 0, z: Number(draft.c) || 0, r: Math.max(0.3, Number(draft.r) || 2), color: '#7C3AED', visible: true },
      ]);
    }
    setAddingKind(null);
  }

  return (
    <div className="sim-split-layout">
      <aside className="sim-controls-col">
        <div className="sim-panel-head">
          <strong>Lớp hình học (Layers)</strong>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span className="mini-chip mono-num">{objects.length} lớp</span>
            {objects.length > 0 && (
              <button
                type="button"
                className="ribbon-btn"
                onClick={() => setObjects([])}
                title="Xóa toàn bộ các lớp"
              >
                Xóa hết
              </button>
            )}
          </div>
        </div>

        {/* Layer Quick-Add Bar: Add only what you need */}
        <div className="oxyz-layer-quickbar" role="group" aria-label="Thêm lớp hình học">
          {[
            ['point', '+ Điểm'],
            ['vector', '+ Vector'],
            ['plane', '+ Mặt phẳng'],
            ['sphere', '+ Mặt cầu'],
          ].map(([k, lbl]) => (
            <button
              key={k}
              type="button"
              className={`oxyz-layer-add-chip ${addingKind === k ? 'active' : ''}`}
              onClick={() => (addingKind === k ? setAddingKind(null) : openLayerCreator(k))}
            >
              {lbl}
            </button>
          ))}
        </div>

        {/* Collapsible Add Form (only visible when user picks a layer type) */}
        {addingKind && (
          <form className="oxyz-add-form" onSubmit={handleAddObject}>
            <div className="oxyz-form-head">
              <strong>Thêm lớp {LAYER_META[addingKind].label}</strong>
              <button type="button" className="sim-del-btn" onClick={() => setAddingKind(null)} aria-label="Đóng">
                ×
              </button>
            </div>
            <div className="oxyz-inputs-grid">
              <label>
                <span>Tên</span>
                <input value={draft.label} onChange={(e) => setDraft({ ...draft, label: e.target.value })} />
              </label>
              <label>
                <span>{addingKind === 'plane' ? 'A' : 'x'}</span>
                <input type="number" step="0.5" className="mono-num" value={draft.a} onChange={(e) => setDraft({ ...draft, a: e.target.value })} />
              </label>
              <label>
                <span>{addingKind === 'plane' ? 'B' : 'y'}</span>
                <input type="number" step="0.5" className="mono-num" value={draft.b} onChange={(e) => setDraft({ ...draft, b: e.target.value })} />
              </label>
              <label>
                <span>{addingKind === 'plane' ? 'C' : 'z'}</span>
                <input type="number" step="0.5" className="mono-num" value={draft.c} onChange={(e) => setDraft({ ...draft, c: e.target.value })} />
              </label>
              {addingKind === 'plane' && (
                <label>
                  <span>D</span>
                  <input type="number" step="0.5" className="mono-num" value={draft.d} onChange={(e) => setDraft({ ...draft, d: e.target.value })} />
                </label>
              )}
              {addingKind === 'sphere' && (
                <label>
                  <span>Bán kính R</span>
                  <input type="number" step="0.2" min="0.3" className="mono-num" value={draft.r} onChange={(e) => setDraft({ ...draft, r: e.target.value })} />
                </label>
              )}
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button type="submit" className="cta-primary btn-sm" style={{ flex: 1 }}>
                Thêm lớp {LAYER_META[addingKind].label}
              </button>
              <button type="button" className="ribbon-btn" onClick={() => setAddingKind(null)}>
                Hủy
              </button>
            </div>
          </form>
        )}

        {/* Active Layers List */}
        <div className="oxyz-obj-list">
          {objects.length === 0 && (
            <div className="oxyz-layer-empty">
              <strong>Hệ trục Oxyz đang trống</strong>
              <span>Chọn <em>+ Điểm</em>, <em>+ Vector</em>, <em>+ Mặt phẳng</em> hoặc <em>+ Mặt cầu</em> ở trên để thêm từng lớp khi cần.</span>
            </div>
          )}
          {objects.map((o) => (
            <div key={o.id} className={`oxyz-obj-row ${!o.visible ? 'is-hidden' : ''}`}>
              <button
                type="button"
                className="sim-color-dot"
                title={o.visible ? 'Ẩn lớp này' : 'Hiện lớp này'}
                style={{ background: o.visible ? o.color : '#CBD5E1' }}
                onClick={() =>
                  setObjects((prev) =>
                    prev.map((x) => (x.id === o.id ? { ...x, visible: !x.visible } : x))
                  )
                }
              />
              <div className="oxyz-obj-copy mono-num">
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <strong>{o.label}</strong>
                  <span className="oxyz-layer-kind">{LAYER_META[o.kind]?.label}</span>
                </div>
                <small>
                  {o.kind === 'point' && `(${o.x}; ${o.y}; ${o.z})`}
                  {o.kind === 'vector' && `(${o.x}; ${o.y}; ${o.z})`}
                  {o.kind === 'plane' && `${o.a}x + ${o.b}y + ${o.c}z + (${o.d}) = 0`}
                  {o.kind === 'sphere' && `Tâm (${o.x};${o.y};${o.z}), R = ${o.r}`}
                </small>
              </div>
              <button
                type="button"
                className="sim-del-btn"
                aria-label={`Xóa ${o.label}`}
                onClick={() => setObjects((prev) => prev.filter((x) => x.id !== o.id))}
              >
                ×
              </button>
            </div>
          ))}
        </div>

        {/* Live Geometric Relations */}
        {relations.length > 0 && (
          <div className="oxyz-relations-box">
            <strong>Vị trí tương đối &amp; Khoảng cách</strong>
            {relations.map((r, i) => (
              <span key={i} className="mono-num">
                {r}
              </span>
            ))}
          </div>
        )}
      </aside>

      <div ref={zoomLock.containerRef} className={`sim-canvas-col ${zoomLock.active ? 'is-zoom-active' : ''}`}>
        <div className="sim-canvas-toolbar">
          <span className="mono-num sim-coords-pill">Kéo chuột xoay 360°</span>
          <div className="sim-zoom-controls">
            <button
              type="button"
              className={`sim-lock-pill ${zoomLock.active ? 'active' : ''}`}
              onClick={zoomLock.toggle}
              title={zoomLock.active ? 'Nhấn để khóa cuộn chuột' : 'Chạm vào khung 3D để bật cuộn chuột phóng to'}
            >
              {zoomLock.active ? '✓ Cuộn Zoom: Bật' : 'Chạm để cuộn Zoom'}
            </button>
            <button type="button" className="ribbon-btn" onClick={() => setCamera({ yaw: 0.72, pitch: 0.42, zoom: 44 })}>
              Oxyz
            </button>
            <button type="button" className="ribbon-btn" onClick={() => setCamera({ yaw: 0, pitch: 1.52, zoom: 44 })}>
              Oxy
            </button>
            <button type="button" className="ribbon-btn" onClick={() => setCamera({ yaw: 0, pitch: 0.05, zoom: 44 })}>
              Oyz
            </button>
            <button
              type="button"
              className="ribbon-btn mono-num"
              onClick={() => setCamera((c) => ({ ...c, zoom: Math.min(90, c.zoom * 1.18) }))}
            >
              +
            </button>
            <button
              type="button"
              className="ribbon-btn mono-num"
              onClick={() => setCamera((c) => ({ ...c, zoom: Math.max(20, c.zoom * 0.84) }))}
            >
              −
            </button>
          </div>
        </div>

        <canvas
          ref={canvasRef}
          className="sim-canvas-surface"
          onPointerDown={(e) => {
            zoomLock.activate();
            dragRef.current = { x: e.clientX, y: e.clientY, yaw: camera.yaw, pitch: camera.pitch };
          }}
          onPointerMove={(e) => {
            const d = dragRef.current;
            if (!d) return;
            setCamera((c) => ({
              ...c,
              yaw: d.yaw + (e.clientX - d.x) * 0.008,
              pitch: Math.max(-1.45, Math.min(1.45, d.pitch + (e.clientY - d.y) * 0.008)),
            }));
          }}
          onPointerUp={() => {
            dragRef.current = null;
          }}
          onPointerLeave={() => {
            dragRef.current = null;
          }}
        />
      </div>
    </div>
  );
}
