// MODULE 3: MISTAKE VAULT (Sổ tay Công thức & Lỗi sai)
import React, { useMemo, useState } from 'react';
import { DEFAULT_TOPICS } from '../../shared/examEngine.mjs';
import { MathFormula } from './MathText';
import { FormulaModal } from './FormulaModal';
import { RapidReviewModal } from './RapidReviewModal';

const MASTERY_META = [
  { id: 'frequent_error', label: '🔴 Hay sai' },
  { id: 'reviewing', label: '🟡 Đang ôn' },
  { id: 'mastered', label: '🟢 Đã nắm chắc' },
];

export function MistakeVault({
  items,
  onAddFormula,
  onUpdateItem,
  onDeleteItem,
  onGoToExams,
}) {
  const [topicFilter, setTopicFilter] = useState('all');
  const [masteryFilter, setMasteryFilter] = useState('all');
  const [kindFilter, setKindFilter] = useState('all'); // 'all' | 'mistake' | 'formula'
  const [search, setSearch] = useState('');
  const [formulaModalOpen, setFormulaModalOpen] = useState(false);
  const [rapidOpen, setRapidOpen] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState(null);
  const [noteDraft, setNoteDraft] = useState('');

  // Dynamic topics: showcase core topics + any custom topic saved by user
  const topicPills = useMemo(() => {
    const core = ['Lượng giác', 'Oxyz', 'Tích phân', 'Xác suất', 'Hàm số', 'Tư duy khoa học'];
    const dynamic = items.map((x) => x.topic).filter(Boolean);
    const merged = [...new Set([...core, ...dynamic])];
    return merged.filter((t) => core.includes(t) || dynamic.includes(t));
  }, [items]);

  const counts = useMemo(() => {
    return {
      total: items.length,
      frequent_error: items.filter((i) => i.mastery === 'frequent_error').length,
      reviewing: items.filter((i) => i.mastery === 'reviewing').length,
      mastered: items.filter((i) => i.mastery === 'mastered').length,
    };
  }, [items]);

  const visibleItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (topicFilter !== 'all' && item.topic !== topicFilter) return false;
      if (masteryFilter !== 'all' && item.mastery !== masteryFilter) return false;
      if (kindFilter !== 'all' && item.kind !== kindFilter) return false;
      if (!q) return true;
      return (
        (item.title || '').toLowerCase().includes(q) ||
        (item.topic || '').toLowerCase().includes(q) ||
        (item.note || '').toLowerCase().includes(q) ||
        (item.latex || '').toLowerCase().includes(q)
      );
    });
  }, [items, topicFilter, masteryFilter, kindFilter, search]);

  // Prioritize frequent_error -> reviewing -> mastered in Rapid Review deck
  const rapidDeck = useMemo(() => {
    const order = { frequent_error: 0, reviewing: 1, mastered: 2 };
    const base = visibleItems.length ? visibleItems : items;
    return [...base].sort((a, b) => (order[a.mastery] ?? 1) - (order[b.mastery] ?? 1));
  }, [visibleItems, items]);

  return (
    <div className="vault-shell">
      {/* Hero Banner */}
      <section className="vault-hero">
        <div className="vault-hero-copy">
          <span className="eyebrow">MISTAKE VAULT · SỔ TAY CÔNG THỨC &amp; LỖI SAI</span>
          <h1>Kho báu Công thức &amp; Lỗi sai Cá nhân</h1>
          <p>
            Biến mọi câu làm sai trong phòng thi thành điểm số thật. Lưu công thức bằng KaTeX hoặc ảnh chụp, lọc theo chuyên đề và tự giải lại với chế độ <strong>Ôn cấp tốc</strong>.
          </p>
          <div className="vault-hero-actions">
            <button
              type="button"
              className="cta-primary"
              disabled={rapidDeck.length === 0}
              onClick={() => setRapidOpen(true)}
            >
              <span>⚡ Ôn cấp tốc ({rapidDeck.length} thẻ)</span>
              <span className="cta-arrow" aria-hidden="true">→</span>
            </button>
            <button
              type="button"
              className="cta-secondary"
              onClick={() => setFormulaModalOpen(true)}
            >
              + Thêm công thức (KaTeX / Ảnh)
            </button>
            <button type="button" className="cta-secondary" onClick={onGoToExams}>
              Vào Luyện đề
            </button>
          </div>
        </div>

        <div className="vault-mastery-board">
          <div className="vault-stat-card state-frequent_error">
            <span>🔴 Hay sai</span>
            <strong className="mono-num">{String(counts.frequent_error).padStart(2, '0')}</strong>
            <small>Ưu tiên ôn ngay</small>
          </div>
          <div className="vault-stat-card state-reviewing">
            <span>🟡 Đang ôn</span>
            <strong className="mono-num">{String(counts.reviewing).padStart(2, '0')}</strong>
            <small>Cần củng cố</small>
          </div>
          <div className="vault-stat-card state-mastered">
            <span>🟢 Đã nắm chắc</span>
            <strong className="mono-num">{String(counts.mastered).padStart(2, '0')}</strong>
            <small>Sẵn sàng thi thật</small>
          </div>
        </div>
      </section>

      {/* Filter Controls */}
      <section className="vault-filters-panel" aria-label="Bộ lọc sổ tay lỗi sai">
        <div className="vault-filter-row">
          <input
            type="search"
            className="vault-search-input"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm công thức, lỗi sai, chuyên đề, ghi chú…"
            aria-label="Tìm trong sổ tay lỗi sai"
          />

          <div className="segmented-toggle compact">
            <button
              type="button"
              className={kindFilter === 'all' ? 'active' : ''}
              onClick={() => setKindFilter('all')}
            >
              Tất cả
            </button>
            <button
              type="button"
              className={kindFilter === 'mistake' ? 'active' : ''}
              onClick={() => setKindFilter('mistake')}
            >
              Lỗi sai đề thi
            </button>
            <button
              type="button"
              className={kindFilter === 'formula' ? 'active' : ''}
              onClick={() => setKindFilter('formula')}
            >
              Công thức
            </button>
          </div>
        </div>

        {/* Mastery Filter Pills */}
        <div className="vault-pill-group">
          <span className="pill-group-label">Mức độ:</span>
          <button
            type="button"
            className={`filter-pill ${masteryFilter === 'all' ? 'active' : ''}`}
            onClick={() => setMasteryFilter('all')}
          >
            Tất cả ({counts.total})
          </button>
          {MASTERY_META.map((m) => (
            <button
              key={m.id}
              type="button"
              className={`filter-pill ${masteryFilter === m.id ? 'active' : ''}`}
              onClick={() => setMasteryFilter(masteryFilter === m.id ? 'all' : m.id)}
            >
              {m.label} ({counts[m.id]})
            </button>
          ))}
        </div>

        {/* Topic Filter Pills */}
        <div className="vault-pill-group">
          <span className="pill-group-label">Chuyên đề:</span>
          <button
            type="button"
            className={`filter-pill ${topicFilter === 'all' ? 'active' : ''}`}
            onClick={() => setTopicFilter('all')}
          >
            Tất cả
          </button>
          {topicPills.map((tp) => (
            <button
              key={tp}
              type="button"
              className={`filter-pill ${topicFilter === tp ? 'active' : ''}`}
              onClick={() => setTopicFilter(topicFilter === tp ? 'all' : tp)}
            >
              {tp}
            </button>
          ))}
        </div>
      </section>

      {/* Vault Items Grid */}
      {visibleItems.length === 0 ? (
        <div className="empty">
          Không tìm thấy thẻ nào khớp bộ lọc hiện tại. Bạn có thể bấm <strong>+ Thêm công thức</strong> hoặc lưu câu sai sau khi nộp bài thi.
        </div>
      ) : (
        <section className="vault-grid" aria-label="Danh sách lỗi sai và công thức">
          {visibleItems.map((item) => {
            const isEditingNote = editingNoteId === item.id;
            return (
              <article key={item.id} className={`vault-card state-${item.mastery}`}>
                <div className="vault-card-head">
                  <div className="vault-card-tags">
                    <span className={item.kind === 'formula' ? 'pill-violet' : 'pill-blue'}>
                      {item.kind === 'formula' ? 'Công thức' : 'Lỗi sai đề thi'}
                    </span>
                    <span className="q-topic-pill">{item.topic}</span>
                  </div>
                  <button
                    type="button"
                    className="btn-danger-ghost"
                    aria-label={`Xóa ${item.title}`}
                    onClick={() => onDeleteItem(item.id)}
                  >
                    Xóa
                  </button>
                </div>

                <h3>{item.title}</h3>
                {item.sourceExamTitle && (
                  <small className="vault-source">{item.sourceExamTitle}</small>
                )}

                {item.cropImage && (
                  <div className="vault-crop-wrap">
                    <img src={item.cropImage} alt={item.title} loading="lazy" />
                  </div>
                )}

                {item.latex && <MathFormula latex={item.latex} displayMode />}

                {item.kind === 'mistake' && (item.wrongAnswer || item.correctAnswer) && (
                  <div className="answer-compare-row compact">
                    {item.wrongAnswer && (
                      <div className="answer-chip is-wrong">
                        <span>Đã chọn sai</span>
                        <strong className="mono-num">{item.wrongAnswer}</strong>
                      </div>
                    )}
                    {item.correctAnswer && (
                      <div className="answer-chip is-correct">
                        <span>Đáp án đúng</span>
                        <strong className="mono-num">{item.correctAnswer}</strong>
                      </div>
                    )}
                  </div>
                )}

                {/* Editable personal note */}
                <div className="vault-note-area">
                  {isEditingNote ? (
                    <div className="vault-note-editor">
                      <textarea
                        rows={2}
                        value={noteDraft}
                        onChange={(e) => setNoteDraft(e.target.value)}
                      />
                      <div className="vault-note-actions">
                        <button
                          type="button"
                          className="cta-secondary btn-sm"
                          onClick={() => setEditingNoteId(null)}
                        >
                          Hủy
                        </button>
                        <button
                          type="button"
                          className="cta-primary btn-sm"
                          onClick={() => {
                            onUpdateItem(item.id, { note: noteDraft.trim() });
                            setEditingNoteId(null);
                          }}
                        >
                          Lưu ghi chú
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="vault-note-display">
                      <p>{item.note || 'Chưa có ghi chú cá nhân.'}</p>
                      <button
                        type="button"
                        className="link-inline-btn"
                        onClick={() => {
                          setEditingNoteId(item.id);
                          setNoteDraft(item.note || '');
                        }}
                      >
                        Sửa ghi chú
                      </button>
                    </div>
                  )}
                </div>

                {/* Quick 1-click Mastery Switcher */}
                <div className="vault-card-footer">
                  {MASTERY_META.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      className={`mastery-pill state-${m.id} ${item.mastery === m.id ? 'active' : ''}`}
                      onClick={() => onUpdateItem(item.id, { mastery: m.id })}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </article>
            );
          })}
        </section>
      )}

      {formulaModalOpen && (
        <FormulaModal
          onClose={() => setFormulaModalOpen(false)}
          onSave={(payload) => {
            onAddFormula(payload);
            setFormulaModalOpen(false);
          }}
        />
      )}

      {rapidOpen && rapidDeck.length > 0 && (
        <RapidReviewModal
          items={rapidDeck}
          onUpdateMastery={(id, nextMastery) =>
            onUpdateItem(id, { mastery: nextMastery })
          }
          onClose={() => setRapidOpen(false)}
        />
      )}
    </div>
  );
}
