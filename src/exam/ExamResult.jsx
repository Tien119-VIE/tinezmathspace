// MODULE 2B: EXAM RESULT ANALYTICS + 1-CLICK MISTAKE VAULT INTEGRATION
import React, { useMemo, useState } from 'react';
import { PRESETS, formatAnswerDisplay } from '../../shared/examEngine.mjs';
import { RichMathText } from '../vault/MathText';

function formatElapsed(sec) {
  const s = Math.max(0, Math.round(sec || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')} phút ${String(r).padStart(2, '0')} giây`;
}

export function ExamResult({
  exam,
  attempt,
  vaultItems,
  onSaveToVault,
  onSaveAllWrongToVault,
  onRetake,
  onBackToList,
  onOpenVault,
}) {
  const [reviewFilter, setReviewFilter] = useState('wrong'); // 'wrong' | 'all'
  const [batchSavedMsg, setBatchSavedMsg] = useState('');

  const grading = attempt.grading;
  const presetDef = PRESETS[exam.preset] || PRESETS.thptqg;

  const savedQuestionIds = useMemo(() => {
    const set = new Set();
    for (const v of vaultItems || []) {
      if (v.sourceExamId === exam.id && v.sourceQuestionId) {
        set.add(v.sourceQuestionId);
      }
    }
    return set;
  }, [vaultItems, exam.id]);

  const rowsToShow =
    reviewFilter === 'wrong' ? grading.wrongResults : grading.questionResults;

  const strongestTopic = [...grading.topicBreakdown].sort((a, b) => b.accuracy - a.accuracy)[0];
  const weakestTopic = grading.topicBreakdown[0];

  function buildVaultPayload(row) {
    const q = row.question;
    return {
      kind: 'mistake',
      title: `${exam.title} · Câu ${q.number} (${q.topic || 'Tổng hợp'})`,
      topic: q.topic || 'Tổng hợp',
      mastery: 'frequent_error',
      latex: '',
      note: q.explanation || 'Cần giải lại cẩn thận và kiểm tra bẫy đề.',
      cropImage: q.cropImage || null,
      wrongAnswer: formatAnswerDisplay(q.type, row.studentAnswer),
      correctAnswer: formatAnswerDisplay(q.type, q.answer),
      sourceExamId: exam.id,
      sourceQuestionId: q.id,
      sourceExamTitle: exam.title,
    };
  }

  function handleSaveAllWrong() {
    const payloads = grading.wrongResults.map(buildVaultPayload);
    if (!payloads.length) return;
    const res = onSaveAllWrongToVault(payloads);
    setBatchSavedMsg(
      res?.addedCount > 0
        ? `Đã lưu ${res.addedCount} câu sai mới vào Sổ tay Lỗi sai (Mistake Vault).`
        : 'Tất cả các câu sai trong bài này đã được cập nhật trong Mistake Vault.'
    );
  }

  return (
    <div className="result-shell">
      <div className="result-topbar">
        <div>
          <span className="eyebrow">KẾT QUẢ BÀI THI · {presetDef.shortLabel}</span>
          <h1>{exam.title}</h1>
        </div>
        <div className="result-top-actions">
          <button type="button" className="cta-secondary" onClick={onBackToList}>
            ← Danh sách đề
          </button>
          <button type="button" className="cta-secondary" onClick={onRetake}>
            Làm lại đề này
          </button>
          <button type="button" className="cta-primary" onClick={onOpenVault}>
            Mở Sổ tay Lỗi sai →
          </button>
        </div>
      </div>

      {/* Hero Score Bento */}
      <section className="result-hero-grid" aria-label="Tổng quan điểm số">
        <div className="result-score-card">
          <span className="score-kicker">TỔNG ĐIỂM ĐẠT ĐƯỢC</span>
          <div className="score-big mono-num">
            <strong>{grading.totalEarned}</strong>
            <span>/ {grading.totalMax}</span>
          </div>
          <div className="score-bar-track">
            <span style={{ width: `${grading.percentScore}%` }} />
          </div>
          <small className="mono-num">
            Hiệu suất {grading.percentScore}% · {presetDef.label}
          </small>
        </div>

        <div className="result-kpi-card">
          <span>Thời gian hoàn thành</span>
          <strong className="mono-num">{formatElapsed(attempt.elapsedSeconds)}</strong>
          <small>Giới hạn đề: {exam.durationMinutes} phút</small>
        </div>

        <div className="result-kpi-card">
          <span>Số câu đúng tuyệt đối</span>
          <strong className="mono-num text-emerald">
            {grading.correctCount}/{grading.totalQuestions}
          </strong>
          <small>
            Sai / chưa trọn điểm: {grading.wrongCount} · Bỏ trống: {grading.unansweredCount}
          </small>
        </div>

        <div className="result-kpi-card">
          <span>Gợi ý trọng tâm ôn tập</span>
          <strong>
            {weakestTopic && weakestTopic.accuracy < 100
              ? `Ưu tiên: ${weakestTopic.topic}`
              : 'Phong độ rất ổn định!'}
          </strong>
          <small>
            {strongestTopic
              ? `Điểm mạnh: ${strongestTopic.topic} (${strongestTopic.accuracy}%)`
              : 'Đã hoàn thành tất cả các câu'}
          </small>
        </div>
      </section>

      {/* Strength / Weakness Charts */}
      <section className="result-charts-grid">
        <div className="result-panel">
          <div className="result-panel-head">
            <h2>Phân tích theo từng phần đề thi</h2>
            <small>Điểm đạt được / Điểm tối đa</small>
          </div>
          <div className="chart-bars-list">
            {grading.sectionBreakdown.map((sec) => {
              const tone =
                sec.accuracy >= 80 ? 'strong' : sec.accuracy >= 50 ? 'mid' : 'weak';
              return (
                <div key={sec.key} className="chart-bar-item">
                  <div className="chart-bar-meta">
                    <strong>{sec.title}</strong>
                    <span className="mono-num">
                      {sec.earned}/{sec.max}đ ({sec.accuracy}%)
                    </span>
                  </div>
                  <div className="chart-bar-track">
                    <span
                      className={`chart-bar-fill tone-${tone}`}
                      style={{ width: `${Math.max(4, sec.accuracy)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="result-panel">
          <div className="result-panel-head">
            <h2>Biểu đồ Điểm mạnh / Điểm yếu theo chuyên đề</h2>
            <small>Xếp từ chuyên đề cần củng cố nhất</small>
          </div>
          <div className="chart-bars-list">
            {grading.topicBreakdown.map((tp) => {
              const tone =
                tp.accuracy >= 80 ? 'strong' : tp.accuracy >= 50 ? 'mid' : 'weak';
              return (
                <div key={tp.topic} className="chart-bar-item">
                  <div className="chart-bar-meta">
                    <span>
                      <strong>{tp.topic}</strong>
                      <small className="topic-sub-count">
                        {' '}
                        · đúng {tp.correct}/{tp.total} câu
                      </small>
                    </span>
                    <span className={`topic-pct mono-num tone-${tone}`}>
                      {tp.accuracy}%
                    </span>
                  </div>
                  <div className="chart-bar-track">
                    <span
                      className={`chart-bar-fill tone-${tone}`}
                      style={{ width: `${Math.max(4, tp.accuracy)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Detailed Wrong Answers + 1-Click Mistake Vault */}
      <section className="result-panel">
        <div className="result-review-head">
          <div>
            <h2>Chi tiết bài làm &amp; Lưu lỗi sai</h2>
            <p>
              Lưu nhanh câu sai vào <strong>Mistake Vault</strong> để ôn lại bằng chế độ Flashcard Ôn cấp tốc.
            </p>
          </div>
          <div className="result-review-actions">
            <div className="segmented-toggle compact">
              <button
                type="button"
                className={reviewFilter === 'wrong' ? 'active' : ''}
                onClick={() => setReviewFilter('wrong')}
              >
                Câu làm sai ({grading.wrongCount})
              </button>
              <button
                type="button"
                className={reviewFilter === 'all' ? 'active' : ''}
                onClick={() => setReviewFilter('all')}
              >
                Tất cả ({grading.totalQuestions})
              </button>
            </div>
            {grading.wrongCount > 0 && (
              <button
                type="button"
                className="cta-primary btn-sm"
                onClick={handleSaveAllWrong}
              >
                + Lưu tất cả câu sai ({grading.wrongCount})
              </button>
            )}
          </div>
        </div>

        {batchSavedMsg && (
          <div className="studio-info-pill success-pill" role="status">
            <span>{batchSavedMsg}</span>
            <button type="button" className="link-inline-btn" onClick={onOpenVault}>
              Xem ngay trong Mistake Vault →
            </button>
          </div>
        )}

        {rowsToShow.length === 0 ? (
          <div className="empty">
            Xuất sắc! Bạn không mắc lỗi sai nào trong bài thi này.
          </div>
        ) : (
          <div className="review-cards-list">
            {rowsToShow.map((row) => {
              const q = row.question;
              const alreadySaved = savedQuestionIds.has(q.id);
              const statusLabel = row.isCorrect
                ? 'Đúng tuyệt đối'
                : row.partial
                  ? `Đúng ${row.correctSubCount}/4 ý (+${row.earnedPoints}đ)`
                  : 'Làm sai / Chưa làm';
              const statusClass = row.isCorrect ? 'ok' : row.partial ? 'warn' : 'err';

              return (
                <article key={q.id} className={`review-card status-${statusClass}`}>
                  <div className="review-card-head">
                    <div className="review-card-title">
                      <span className="q-index-badge mono-num">
                        Câu {String(q.number).padStart(2, '0')}
                      </span>
                      <span className="q-topic-pill">{q.topic || 'Tổng hợp'}</span>
                      <span className={`status-dot ${statusClass}`}>{statusLabel}</span>
                      <span className="mono-num pts-tag">
                        +{row.earnedPoints}/{row.maxPoints}đ
                      </span>
                    </div>

                    {!row.isCorrect && (
                      <button
                        type="button"
                        className={alreadySaved ? 'vault-saved-btn' : 'vault-save-btn'}
                        onClick={() => onSaveToVault(buildVaultPayload(row))}
                      >
                        {alreadySaved ? '✓ Đã lưu vào Mistake Vault' : '+ Lưu vào Mistake Vault'}
                      </button>
                    )}
                  </div>

                  {q.cropImage ? (
                    <div className="review-crop-wrap">
                      <img src={q.cropImage} alt={`Câu ${q.number}`} />
                    </div>
                  ) : (
                    <div className="review-stem-box">
                      <RichMathText text={q.promptText || `Câu ${q.number}`} />
                      {q.choices?.length > 0 && (
                        <div className="review-mini-choices">
                          {q.choices.map((ch, ci) => (
                            <span key={ci} className="review-mini-choice">
                              <RichMathText text={ch} />
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="answer-compare-row">
                    <div className={`answer-chip ${row.isCorrect ? 'is-ok' : 'is-wrong'}`}>
                      <span>Bạn chọn</span>
                      <strong className="mono-num">
                        {formatAnswerDisplay(q.type, row.studentAnswer)}
                      </strong>
                    </div>
                    <div className="answer-chip is-correct">
                      <span>Đáp án đúng</span>
                      <strong className="mono-num">
                        {formatAnswerDisplay(q.type, q.answer)}
                      </strong>
                    </div>
                  </div>

                  {q.type === 'true_false' && row.subResults && (
                    <div className="tf-breakdown-row">
                      {['a', 'b', 'c', 'd'].map((k) => {
                        const sr = row.subResults[k];
                        return (
                          <span
                            key={k}
                            className={`tf-sub-pill mono-num ${sr.ok ? 'ok' : 'err'}`}
                          >
                            {k}) Bạn: {sr.student === true ? 'Đ' : sr.student === false ? 'S' : '–'} · Đáp án:{' '}
                            {sr.expected ? 'Đ' : 'S'}
                          </span>
                        );
                      })}
                    </div>
                  )}

                  {q.explanation && (
                    <div className="review-explanation">
                      <strong>Lời giải nhanh:</strong>{' '}
                      <RichMathText text={q.explanation} />
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
