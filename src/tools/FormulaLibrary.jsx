// Formula Library — Powered directly by FORMULAS_DATA from src/formulasData.js
// KaTeX crisp rendering + Grade/Topic filtering + Copy LaTeX + 1-click Save to Mistake Vault

import React, { useMemo, useState } from 'react';
import { FORMULAS_DATA } from '../formulasData';
import { MathFormula } from '../vault/MathText';

export function FormulaLibrary({ onSaveToVault, vaultItems = [], onOpenCommandPalette }) {
  const [grade, setGrade] = useState('all');
  const [topic, setTopic] = useState('all');
  const [search, setSearch] = useState('');
  const [copiedId, setCopiedId] = useState(null);

  const grades = ['Toán 10', 'Toán 11', 'Toán 12'];
  const topics = useMemo(() => [...new Set(FORMULAS_DATA.map((f) => f.topic))], []);

  const savedTitles = useMemo(
    () => new Set(vaultItems.map((v) => v.title)),
    [vaultItems]
  );

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return FORMULAS_DATA.filter((item) => {
      if (grade !== 'all' && item.grade !== grade) return false;
      if (topic !== 'all' && item.topic !== topic) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.topic.toLowerCase().includes(q) ||
        item.grade.toLowerCase().includes(q) ||
        (item.note || '').toLowerCase().includes(q) ||
        (item.tags || []).some((t) => t.toLowerCase().includes(q)) ||
        item.latex.toLowerCase().includes(q)
      );
    });
  }, [grade, topic, search]);

  async function handleCopy(item) {
    try {
      await navigator.clipboard.writeText(item.latex);
      setCopiedId(item.id);
      window.setTimeout(() => setCopiedId((cur) => (cur === item.id ? null : cur)), 1800);
    } catch {
      // Fallback copy if clipboard restricted
    }
  }

  return (
    <div className="formula-lib-shell">
      <div className="formula-lib-toolbar">
        <input
          type="search"
          className="vault-search-input"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Tìm công thức (VD: tích phân, oxyz, lượng giác, tứ phân vị, heron)…"
          aria-label="Tìm công thức toán học"
        />
        <div className="segmented-toggle compact">
          <button type="button" className={grade === 'all' ? 'active' : ''} onClick={() => setGrade('all')}>
            Tất cả ({FORMULAS_DATA.length})
          </button>
          {grades.map((g) => (
            <button key={g} type="button" className={grade === g ? 'active' : ''} onClick={() => setGrade(g)}>
              {g}
            </button>
          ))}
        </div>
        {onOpenCommandPalette && (
          <button type="button" className="ribbon-btn mono-num" onClick={onOpenCommandPalette}>
            ⌘ / Ctrl + K
          </button>
        )}
      </div>

      <div className="vault-pill-group">
        <span className="pill-group-label">Chuyên đề:</span>
        <button
          type="button"
          className={`filter-pill ${topic === 'all' ? 'active' : ''}`}
          onClick={() => setTopic('all')}
        >
          Tất cả
        </button>
        {topics.map((tp) => (
          <button
            key={tp}
            type="button"
            className={`filter-pill ${topic === tp ? 'active' : ''}`}
            onClick={() => setTopic(topic === tp ? 'all' : tp)}
          >
            {tp}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="empty">Không tìm thấy công thức phù hợp với từ khóa hiện tại.</div>
      ) : (
        <div className="formula-cards-grid">
          {visible.map((item) => {
            const isSaved = savedTitles.has(item.title);
            const isCopied = copiedId === item.id;
            return (
              <article key={item.id} className="formula-card">
                <div className="formula-card-head">
                  <div className="vault-card-tags">
                    <span className="pill-blue">{item.grade}</span>
                    <span className="q-topic-pill">{item.topic}</span>
                  </div>
                  <span className="adm-id-chip mono-num">{item.id}</span>
                </div>

                <h3>{item.title}</h3>
                <MathFormula latex={item.latex} displayMode />
                {item.note && <p className="formula-note">{item.note}</p>}

                <div className="formula-card-footer">
                  <div className="formula-tags">
                    {(item.tags || []).map((tag) => (
                      <span key={tag}>#{tag}</span>
                    ))}
                  </div>
                  <div className="formula-card-actions">
                    <button
                      type="button"
                      className="ribbon-btn"
                      onClick={() => handleCopy(item)}
                    >
                      {isCopied ? '✓ Đã Copy LaTeX' : 'Copy LaTeX'}
                    </button>
                    <button
                      type="button"
                      className={isSaved ? 'vault-saved-btn btn-xs' : 'vault-save-btn btn-xs'}
                      onClick={() =>
                        onSaveToVault?.({
                          kind: 'formula',
                          title: item.title,
                          topic: item.topic,
                          mastery: 'reviewing',
                          latex: item.latex,
                          note: item.note || `${item.grade} · ${item.topic}`,
                          correctAnswer: item.latex,
                          sourceExamTitle: `Thư viện Công thức · ${item.grade}`,
                        })
                      }
                    >
                      {isSaved ? '✓ Đã lưu Vault' : '+ Lưu vào Mistake Vault'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
