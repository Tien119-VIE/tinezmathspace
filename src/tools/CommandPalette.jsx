// Global Command Palette (Ctrl + K / Cmd + K)
// Instant formula search across FORMULAS_DATA (with live KaTeX + Copy + Save to Vault) + quick jump to Tools & Pages.

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FORMULAS_DATA } from '../formulasData';
import { MathFormula } from '../vault/MathText';

const QUICK_ACTIONS = [
  { id: 'tool:vtable', label: 'Tạo Bảng Biến Thiên (SGK · TikZ)', hint: 'Bậc 3, bậc 4, phân thức 1/1 & 2/1 · Xuất PNG/TikZ', badge: 'BBT' },
  { id: 'tool:paramlab', label: 'Mở Đồ thị Tham số m (Slider Lab)', hint: 'Thanh trượt m Play/Pause · Cực trị & Giao điểm', badge: 'Tham số m' },
  { id: 'tool:trigstats', label: 'Vòng tròn Lượng giác & Thống kê 12', hint: 'Kéo điểm M · Q₁, Q₂, Q₃, ΔQ, s² & Histogram', badge: 'LG & TK' },
  { id: 'tool:graph2d', label: 'Mở Mô phỏng Đồ thị 2D (Oxy)', hint: 'Vẽ nhiều hàm số, kéo Zoom/Pan', badge: '2D Oxy' },
  { id: 'tool:space3d', label: 'Mở Mô phỏng Không gian 3D (Oxyz)', hint: 'Xoay 360°, Điểm, Vector, Mặt phẳng, Mặt cầu', badge: '3D Oxyz' },
  { id: 'tool:formulas', label: 'Mở Thư viện Công thức Toán 10–12', hint: 'Lọc theo lớp & chuyên đề, Copy LaTeX', badge: 'KaTeX' },
  { id: 'tool:scratchpad', label: 'Mở Bảng nháp Toán học', hint: 'Vẽ hình phác thảo & lưu Mistake Vault', badge: 'Nháp' },
  { id: 'page:exams', label: 'Đi tới Chế độ Luyện đề thực chiến', hint: 'Phòng thi OMR & Exam Studio', badge: 'Đề thi' },
  { id: 'page:vault', label: 'Đi tới Sổ tay Công thức & Lỗi sai', hint: 'Ôn cấp tốc Flashcard', badge: 'Vault' },
];

export function CommandPalette({ open, onClose, onNavigate, onSaveToVault }) {
  const [query, setQuery] = useState('');
  const [copiedId, setCopiedId] = useState(null);
  const [savedIds, setSavedIds] = useState({});
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      window.requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const matchedActions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return QUICK_ACTIONS;
    return QUICK_ACTIONS.filter(
      (a) =>
        a.label.toLowerCase().includes(q) ||
        a.hint.toLowerCase().includes(q) ||
        a.badge.toLowerCase().includes(q)
    );
  }, [query]);

  const matchedFormulas = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return FORMULAS_DATA.slice(0, 6);
    return FORMULAS_DATA.filter(
      (f) =>
        f.title.toLowerCase().includes(q) ||
        f.topic.toLowerCase().includes(q) ||
        f.grade.toLowerCase().includes(q) ||
        (f.note || '').toLowerCase().includes(q) ||
        (f.tags || []).some((t) => t.toLowerCase().includes(q)) ||
        f.latex.toLowerCase().includes(q)
    ).slice(0, 10);
  }, [query]);

  if (!open) return null;

  async function handleCopy(f) {
    try {
      await navigator.clipboard.writeText(f.latex);
      setCopiedId(f.id);
      window.setTimeout(() => setCopiedId((cur) => (cur === f.id ? null : cur)), 1500);
    } catch {
      // ignore
    }
  }

  return (
    <div
      className="cmdk-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Tra cứu công thức và điều hướng nhanh"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="cmdk-dialog">
        <div className="cmdk-input-row">
          <svg className="cmdk-search-ico" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <circle cx="9" cy="9" r="5.5" />
            <path d="m13.5 13.5 3.3 3.3" strokeLinecap="round" />
          </svg>
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tra công thức Toán (VD: oxyz, tích phân, cos, tứ phân vị) hoặc nhảy nhanh sang công cụ…"
          />
          <kbd className="mono-num">ESC</kbd>
        </div>

        <div className="cmdk-body">
          {matchedActions.length > 0 && (
            <div className="cmdk-group">
              <div className="cmdk-group-title">Nhảy nhanh Công cụ &amp; Không gian</div>
              <div className="cmdk-action-list">
                {matchedActions.map((act) => (
                  <button
                    key={act.id}
                    type="button"
                    className="cmdk-action-item"
                    onClick={() => {
                      onNavigate(act.id);
                      onClose();
                    }}
                  >
                    <div>
                      <strong>{act.label}</strong>
                      <small>{act.hint}</small>
                    </div>
                    <span className="pill-blue mono-num">{act.badge}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="cmdk-group">
            <div className="cmdk-group-title">
              Công thức Toán ({matchedFormulas.length}/{FORMULAS_DATA.length})
            </div>
            {matchedFormulas.length === 0 ? (
              <p className="cmdk-empty">Không tìm thấy công thức khớp &ldquo;{query}&rdquo;.</p>
            ) : (
              <div className="cmdk-formula-list">
                {matchedFormulas.map((f) => (
                  <div key={f.id} className="cmdk-formula-item">
                    <div className="cmdk-formula-head">
                      <div>
                        <strong>{f.title}</strong>
                        <small>
                          {f.grade} · {f.topic}
                        </small>
                      </div>
                      <div className="cmdk-formula-btns">
                        <button type="button" className="ribbon-btn" onClick={() => handleCopy(f)}>
                          {copiedId === f.id ? '✓ Đã copy' : 'Copy LaTeX'}
                        </button>
                        <button
                          type="button"
                          className={savedIds[f.id] ? 'vault-saved-btn btn-xs' : 'vault-save-btn btn-xs'}
                          onClick={() => {
                            onSaveToVault?.({
                              kind: 'formula',
                              title: f.title,
                              topic: f.topic,
                              mastery: 'reviewing',
                              latex: f.latex,
                              note: f.note || `${f.grade} · ${f.topic}`,
                              correctAnswer: f.latex,
                              sourceExamTitle: `Tra cứu nhanh · ${f.grade}`,
                            });
                            setSavedIds((prev) => ({ ...prev, [f.id]: true }));
                          }}
                        >
                          {savedIds[f.id] ? '✓ Đã lưu' : '+ Vault'}
                        </button>
                      </div>
                    </div>
                    <MathFormula latex={f.latex} displayMode={false} className="cmdk-katex" />
                    {f.note && <small className="cmdk-formula-note">{f.note}</small>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
