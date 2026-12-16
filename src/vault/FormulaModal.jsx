// Modal "+ Thêm công thức" — supports KaTeX math formula with live preview & screenshot paste/upload
import React, { useEffect, useState } from 'react';
import { DEFAULT_TOPICS } from '../../shared/examEngine.mjs';
import { MathFormula } from './MathText';

const LATEX_SNIPPETS = [
  { label: 'Phân số', code: '\\frac{a}{b}' },
  { label: 'Tích phân', code: '\\int_{a}^{b} f(x)\\,dx' },
  { label: 'Căn bậc 2', code: '\\sqrt{a^2 + b^2}' },
  { label: 'Vectơ Oxyz', code: '\\vec{n} = (A; B; C)' },
  { label: 'Lượng giác', code: '\\sin^2 x + \\cos^2 x = 1' },
  { label: 'Logarit', code: '\\log_a b = \\frac{\\ln b}{\\ln a}' },
  { label: 'Tổ hợp', code: 'C_n^k = \\frac{n!}{k!(n-k)!}' },
];

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Không đọc được ảnh.'));
    reader.readAsDataURL(file);
  });
}

export function FormulaModal({ onSave, onClose }) {
  const [title, setTitle] = useState('');
  const [topic, setTopic] = useState('Oxyz');
  const [customTopic, setCustomTopic] = useState('');
  const [mastery, setMastery] = useState('reviewing');
  const [latex, setLatex] = useState('');
  const [note, setNote] = useState('');
  const [imageDataUrl, setImageDataUrl] = useState(null);
  const [pasteNotice, setPasteNotice] = useState('');
  const [err, setErr] = useState('');

  // Support Ctrl+V image paste anywhere inside the modal
  useEffect(() => {
    function handlePaste(e) {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type && item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            fileToDataUrl(file)
              .then((url) => {
                setImageDataUrl(url);
                setPasteNotice('Đã dán ảnh chụp từ Clipboard!');
              })
              .catch(() => setErr('Không thể đọc ảnh từ Clipboard.'));
            break;
          }
        }
      }
    }
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, []);

  function insertSnippet(snippet) {
    setLatex((prev) => (prev ? `${prev} ${snippet}` : snippet));
  }

  async function handleImageUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErr('Vui lòng chọn file ảnh (PNG, JPG, WebP).');
      return;
    }
    try {
      const url = await fileToDataUrl(file);
      setImageDataUrl(url);
      setPasteNotice(`Đã tải ảnh: ${file.name}`);
      setErr('');
    } catch {
      setErr('Không thể đọc file ảnh đã chọn.');
    }
    e.target.value = '';
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!title.trim()) {
      setErr('Hãy nhập tên công thức hoặc tiêu đề ngắn gọn.');
      return;
    }
    if (!latex.trim() && !imageDataUrl && !note.trim()) {
      setErr('Hãy nhập công thức KaTeX, dán ảnh chụp hoặc ghi chú nội dung.');
      return;
    }
    const finalTopic = topic === '__custom__' ? customTopic.trim() || 'Tổng hợp' : topic;
    onSave({
      kind: 'formula',
      title: title.trim(),
      topic: finalTopic,
      mastery,
      latex: latex.trim(),
      note: note.trim(),
      cropImage: imageDataUrl,
      wrongAnswer: null,
      correctAnswer: latex.trim() || note.trim() || 'Xem ảnh công thức',
      sourceExamTitle: 'Sổ tay cá nhân',
    });
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="formula-modal-title">
      <div className="modal-card wide">
        <div className="modal-head">
          <div>
            <span className="eyebrow">MISTAKE VAULT · THÊM CÔNG THỨC</span>
            <h2 id="formula-modal-title">Thêm Công thức / Ghi chú Toán học</h2>
          </div>
          <button type="button" className="icon-close-btn" aria-label="Đóng" onClick={onClose}>
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className="formula-form">
          <div className="formula-form-grid">
            <label className="studio-field grow">
              <span>Tên công thức / Dạng bài</span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="VD: Công thức tính thể tích khối chóp & góc giữa hai mặt phẳng"
                required
              />
            </label>

            <label className="studio-field">
              <span>Chuyên đề</span>
              <select value={topic} onChange={(e) => setTopic(e.target.value)}>
                {DEFAULT_TOPICS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
                <option value="__custom__">+ Tự nhập chuyên đề…</option>
              </select>
            </label>

            {topic === '__custom__' && (
              <label className="studio-field">
                <span>Tên chuyên đề mới</span>
                <input
                  type="text"
                  value={customTopic}
                  onChange={(e) => setCustomTopic(e.target.value)}
                  placeholder="VD: Số phức, Vật lý hạt nhân..."
                />
              </label>
            )}
          </div>

          {/* Mastery selector */}
          <div className="mastery-picker-row">
            <span>Mức độ nắm vững ban đầu:</span>
            <div className="mastery-pills">
              {[
                ['frequent_error', '🔴 Hay sai'],
                ['reviewing', '🟡 Đang ôn'],
                ['mastered', '🟢 Đã nắm chắc'],
              ].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={`mastery-pill state-${id} ${mastery === id ? 'active' : ''}`}
                  onClick={() => setMastery(id)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* KaTeX Editor + Quick Snippets + Live Preview */}
          <div className="katex-editor-block">
            <div className="katex-toolbar">
              <span>Công thức Toán (KaTeX / LaTeX)</span>
              <div className="snippet-chips">
                {LATEX_SNIPPETS.map((sn) => (
                  <button
                    key={sn.label}
                    type="button"
                    className="snippet-chip"
                    onClick={() => insertSnippet(sn.code)}
                  >
                    + {sn.label}
                  </button>
                ))}
              </div>
            </div>
            <textarea
              className="mono-num katex-input"
              rows={3}
              value={latex}
              onChange={(e) => setLatex(e.target.value)}
              placeholder="VD: \int_{0}^{\pi/2} \sin(2x)\,dx = 1"
            />
            <div className="katex-preview-box">
              <small>Xem trước công thức (KaTeX Live)</small>
              {latex.trim() ? (
                <MathFormula latex={latex} displayMode />
              ) : (
                <p className="katex-placeholder">
                  Gõ LaTeX phía trên hoặc chọn nút gợi ý nhanh để xem hiển thị toán học sắc nét.
                </p>
              )}
            </div>
          </div>

          {/* Screenshot Paste / Upload */}
          <div className="image-paste-block">
            <div className="image-paste-head">
              <div>
                <strong>Ảnh chụp công thức / sơ đồ (tùy chọn)</strong>
                <small>Nhấn Ctrl+V để dán trực tiếp ảnh chụp màn hình hoặc chọn file ảnh.</small>
              </div>
              <div className="studio-inline-actions">
                <label className="cta-secondary btn-sm file-trigger">
                  <span>Chọn ảnh</span>
                  <input type="file" accept="image/*" onChange={handleImageUpload} />
                </label>
                {imageDataUrl && (
                  <button
                    type="button"
                    className="btn-danger-ghost"
                    onClick={() => {
                      setImageDataUrl(null);
                      setPasteNotice('');
                    }}
                  >
                    Xóa ảnh
                  </button>
                )}
              </div>
            </div>
            {pasteNotice && <small className="text-emerald">{pasteNotice}</small>}
            {imageDataUrl && (
              <div className="pasted-image-preview">
                <img src={imageDataUrl} alt="Ảnh công thức đã đính kèm" />
              </div>
            )}
          </div>

          <label className="studio-field">
            <span>Ghi chú / Mẹo tránh sai</span>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="VD: Luôn kiểm tra điều kiện xác định trước khi bình phương 2 vế…"
            />
          </label>

          {err && (
            <p role="alert" className="error-inline">
              {err}
            </p>
          )}

          <div className="modal-actions">
            <button type="button" className="cta-secondary" onClick={onClose}>
              Hủy
            </button>
            <button type="submit" className="cta-primary">
              Lưu vào Mistake Vault →
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
