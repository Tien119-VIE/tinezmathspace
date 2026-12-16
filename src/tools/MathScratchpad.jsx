// Interactive Academic Math Scratchpad (Dot / Grid / Blank canvas + Ink colors + PNG export + Save to Mistake Vault)
import React, { useEffect, useRef, useState } from 'react';

const INK_COLORS = [
  { hex: '#0F172A', name: 'Mực đen' },
  { hex: '#2563EB', name: 'Xanh Cobalt' },
  { hex: '#DC2626', name: 'Đỏ nhấn' },
  { hex: '#059669', name: 'Xanh ngọc' },
];

export function MathScratchpad({ onSaveToVault }) {
  const [ink, setInk] = useState('#0F172A');
  const [lineWidth, setLineWidth] = useState(2.5);
  const [tool, setTool] = useState('pen'); // 'pen' | 'eraser'
  const [bgStyle, setBgStyle] = useState('dots'); // 'dots' | 'grid' | 'blank'
  const [strokes, setStrokes] = useState([]);
  const [savedNotice, setSavedNotice] = useState('');

  const canvasRef = useRef(null);
  const activeStrokeRef = useRef(null);

  // Redraw canvas whenever strokes or background changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const W = Math.max(320, Math.round(rect.width));
    const H = Math.max(420, Math.round(rect.height));
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
    }

    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, W, H);

    // Subtle paper pattern
    if (bgStyle === 'dots') {
      ctx.fillStyle = '#CBD5E1';
      for (let x = 22; x < W; x += 24) {
        for (let y = 22; y < H; y += 24) {
          ctx.beginPath();
          ctx.arc(x, y, 1.1, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (bgStyle === 'grid') {
      ctx.strokeStyle = '#F1F5F9';
      ctx.lineWidth = 1;
      for (let x = 0; x < W; x += 24) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H);
        ctx.stroke();
      }
      for (let y = 0; y < H; y += 24) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }
    }

    for (const st of strokes) {
      if (st.points.length < 2) continue;
      ctx.strokeStyle = st.tool === 'eraser' ? '#FFFFFF' : st.color;
      ctx.lineWidth = st.tool === 'eraser' ? st.width * 5 : st.width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      st.points.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
      ctx.stroke();
    }

    ctx.restore();
  }, [strokes, bgStyle]);

  function getPoint(e) {
    const rect = canvasRef.current.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function onPointerDown(e) {
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getPoint(e);
    const next = { tool, color: ink, width: lineWidth, points: [pt] };
    activeStrokeRef.current = next;
    setStrokes((prev) => [...prev, next]);
  }

  function onPointerMove(e) {
    const cur = activeStrokeRef.current;
    if (!cur) return;
    cur.points.push(getPoint(e));
    setStrokes((prev) => [...prev.slice(0, -1), { ...cur }]);
  }

  function onPointerUp() {
    activeStrokeRef.current = null;
  }

  function exportPng() {
    const dataUrl = canvasRef.current?.toDataURL('image/png');
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `tinez-bang-nhap-${Date.now()}.png`;
    a.click();
  }

  function saveToVault() {
    const dataUrl = canvasRef.current?.toDataURL('image/png');
    if (!dataUrl) return;
    onSaveToVault?.({
      kind: 'formula',
      title: `Bảng nháp Toán (${new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })})`,
      topic: 'Tổng hợp',
      mastery: 'reviewing',
      latex: '',
      note: 'Ảnh phác thảo lưu trực tiếp từ Bảng nháp Toán học.',
      cropImage: dataUrl,
      sourceExamTitle: 'Bảng nháp Toán học',
    });
    setSavedNotice('Đã lưu ảnh bảng nháp vào Sổ tay Lỗi sai!');
    window.setTimeout(() => setSavedNotice(''), 2500);
  }

  return (
    <div className="scratchpad-shell">
      <div className="scratchpad-toolbar">
        <div className="studio-ribbon-group">
          <div className="segmented-toggle compact">
            <button type="button" className={tool === 'pen' ? 'active' : ''} onClick={() => setTool('pen')}>
              Bút vẽ
            </button>
            <button type="button" className={tool === 'eraser' ? 'active' : ''} onClick={() => setTool('eraser')}>
              Tẩy
            </button>
          </div>

          <div className="ink-palette">
            {INK_COLORS.map((c) => (
              <button
                key={c.hex}
                type="button"
                className={`ink-dot ${tool === 'pen' && ink === c.hex ? 'active' : ''}`}
                style={{ background: c.hex }}
                aria-label={c.name}
                onClick={() => {
                  setTool('pen');
                  setInk(c.hex);
                }}
              />
            ))}
          </div>

          <label className="meta-inline-input">
            <span>Nét:</span>
            <input
              type="range"
              min={1}
              max={6}
              step={0.5}
              value={lineWidth}
              onChange={(e) => setLineWidth(Number(e.target.value))}
            />
          </label>

          <div className="segmented-toggle compact">
            {[
              ['dots', 'Lưới chấm'],
              ['grid', 'Ô ly'],
              ['blank', 'Trắng'],
            ].map(([k, lbl]) => (
              <button key={k} type="button" className={bgStyle === k ? 'active' : ''} onClick={() => setBgStyle(k)}>
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <div className="studio-ribbon-group">
          <button
            type="button"
            className="ribbon-btn"
            disabled={!strokes.length}
            onClick={() => setStrokes((prev) => prev.slice(0, -1))}
          >
            ↶ Hoàn tác
          </button>
          <button
            type="button"
            className="btn-danger-ghost"
            disabled={!strokes.length}
            onClick={() => setStrokes([])}
          >
            Xóa hết
          </button>
          <button type="button" className="ribbon-btn" onClick={exportPng}>
            Tải PNG
          </button>
          <button type="button" className="cta-primary btn-sm" onClick={saveToVault}>
            + Lưu vào Mistake Vault
          </button>
        </div>
      </div>

      {savedNotice && <div className="studio-info-pill success-pill">{savedNotice}</div>}

      <canvas
        ref={canvasRef}
        className="scratchpad-canvas"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
      />
    </div>
  );
}
