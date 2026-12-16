// Rapid Review Mode (Chế độ Ôn cấp tốc — Flashcard / Active Recall)
import React, { useEffect, useState } from 'react';
import { MathFormula } from './MathText';

const MASTERY_LABELS = {
  frequent_error: '🔴 Hay sai',
  reviewing: '🟡 Đang ôn',
  mastered: '🟢 Đã nắm chắc',
};

export function RapidReviewModal({ items, onUpdateMastery, onClose }) {
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [scratchAnswer, setScratchAnswer] = useState('');
  const [sessionStats, setSessionStats] = useState({ reviewed: 0, masteredNow: 0 });
  const [finished, setFinished] = useState(false);

  const current = items[index] || null;

  useEffect(() => {
    function onKeyDown(e) {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (finished || !current) return;
      if (
        e.code === 'Space' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        setRevealed(true);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [finished, current, onClose]);

  function handleRate(nextMastery) {
    if (!current) return;
    onUpdateMastery(current.id, nextMastery);
    setSessionStats((prev) => ({
      reviewed: prev.reviewed + 1,
      masteredNow: prev.masteredNow + (nextMastery === 'mastered' ? 1 : 0),
    }));
    if (index + 1 >= items.length) {
      setFinished(true);
    } else {
      setIndex((i) => i + 1);
      setRevealed(false);
      setScratchAnswer('');
    }
  }

  return (
    <div className="modal-backdrop rapid-backdrop" role="dialog" aria-modal="true" aria-labelledby="rapid-title">
      <div className="rapid-stage">
        <div className="rapid-header">
          <div>
            <span className="eyebrow">CHẾ ĐỘ ÔN CẤP TỐC · ACTIVE RECALL</span>
            <h2 id="rapid-title">Tự giải lại — Ẩn đáp án cũ</h2>
          </div>
          <div className="rapid-header-right">
            {!finished && (
              <span className="mono-num rapid-counter">
                Thẻ {index + 1} / {items.length}
              </span>
            )}
            <button type="button" className="icon-close-btn" aria-label="Đóng chế độ ôn cấp tốc" onClick={onClose}>
              ×
            </button>
          </div>
        </div>

        {/* Progress track */}
        <div className="rapid-progress">
          <span
            style={{
              width: `${items.length ? Math.round(((finished ? items.length : index) / items.length) * 100) : 0}%`,
            }}
          />
        </div>

        {finished || !current ? (
          <div className="rapid-done-card">
            <div className="rapid-done-badge mono-num">HOÀN THÀNH PHIÊN ÔN</div>
            <h3>Bạn đã ôn xong {sessionStats.reviewed} thẻ!</h3>
            <p>
              Có <strong className="mono-num">{sessionStats.masteredNow}</strong> thẻ được cập nhật lên trạng thái{' '}
              <strong>🟢 Đã nắm chắc</strong>. Tiếp tục duy trì nhịp độ này mỗi ngày!
            </p>
            <div className="modal-actions center">
              <button
                type="button"
                className="cta-secondary"
                onClick={() => {
                  setIndex(0);
                  setRevealed(false);
                  setScratchAnswer('');
                  setSessionStats({ reviewed: 0, masteredNow: 0 });
                  setFinished(false);
                }}
              >
                Ôn lại vòng nữa
              </button>
              <button type="button" className="cta-primary" onClick={onClose}>
                Quay lại Mistake Vault
              </button>
            </div>
          </div>
        ) : (
          <div className="rapid-card">
            <div className="rapid-card-meta">
              <span className="q-topic-pill">{current.topic}</span>
              <span className="pill-soft">
                {current.kind === 'formula' ? 'Công thức' : 'Lỗi sai từ đề thi'}
              </span>
              <span className={`mastery-badge state-${current.mastery}`}>
                {MASTERY_LABELS[current.mastery] || MASTERY_LABELS.reviewing}
              </span>
            </div>

            <h3 className="rapid-card-title">{current.title}</h3>

            {/* FRONT: Cropped question image (or formula prompt) with answers hidden */}
            {current.cropImage ? (
              <div className="rapid-image-box">
                <img src={current.cropImage} alt={current.title} />
              </div>
            ) : (
              <div className="rapid-prompt-box">
                <p>
                  Hãy thử tự viết lại công thức / lời giải cho mục <strong>&ldquo;{current.title}&rdquo;</strong> ra giấy nháp hoặc nhập nhanh bên dưới trước khi bấm <b>Hiện đáp án</b>.
                </p>
              </div>
            )}

            {!revealed ? (
              <div className="rapid-recall-zone">
                <label className="studio-field">
                  <span>Nháp đáp án mới của bạn (không bắt buộc — đáp án cũ đang được ẩn)</span>
                  <input
                    type="text"
                    className="mono-num"
                    value={scratchAnswer}
                    onChange={(e) => setScratchAnswer(e.target.value)}
                    placeholder="VD: B, hoặc Đ-S-Đ-Đ, hoặc 12,5…"
                  />
                </label>
                <div className="rapid-reveal-cta">
                  <button
                    type="button"
                    className="cta-primary"
                    onClick={() => setRevealed(true)}
                  >
                    Hiện đáp án <span className="kbd-hint mono-num">Space</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="rapid-answer-reveal">
                <div className="reveal-grid">
                  {current.correctAnswer && (
                    <div className="answer-chip is-correct">
                      <span>Đáp án đúng / Công thức chuẩn</span>
                      <strong className="mono-num">{current.correctAnswer}</strong>
                    </div>
                  )}
                  {current.wrongAnswer && (
                    <div className="answer-chip is-wrong">
                      <span>Lần trước bạn chọn sai</span>
                      <strong className="mono-num">{current.wrongAnswer}</strong>
                    </div>
                  )}
                  {scratchAnswer.trim() && (
                    <div className="answer-chip is-neutral">
                      <span>Bạn vừa tự giải lại</span>
                      <strong className="mono-num">{scratchAnswer.trim()}</strong>
                    </div>
                  )}
                </div>

                {current.latex && <MathFormula latex={current.latex} displayMode />}

                {current.note && (
                  <p className="review-explanation">
                    <strong>Ghi chú / Mẹo nhớ:</strong> {current.note}
                  </p>
                )}

                <div className="rapid-rate-bar">
                  <span>Cập nhật mức độ ngay:</span>
                  <div className="rapid-rate-btns">
                    <button
                      type="button"
                      className="rate-btn is-red"
                      onClick={() => handleRate('frequent_error')}
                    >
                      🔴 Vẫn hay sai
                    </button>
                    <button
                      type="button"
                      className="rate-btn is-amber"
                      onClick={() => handleRate('reviewing')}
                    >
                      🟡 Đang ôn thêm
                    </button>
                    <button
                      type="button"
                      className="rate-btn is-green"
                      onClick={() => handleRate('mastered')}
                    >
                      🟢 Đã nắm chắc
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
