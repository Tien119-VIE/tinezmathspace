// MODULE 2: STUDENT EXAM ROOM (70/30 Split-View + Countdown Timer + OMR Sheet)
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  PRESETS,
  isQuestionAnswered,
  normalizeShortAnswer,
} from '../../shared/examEngine.mjs';
import { RichMathText } from '../vault/MathText';

function formatTimer(totalSec) {
  const s = Math.max(0, Math.floor(totalSec));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return hrs > 0 ? `${pad(hrs)}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}

export function ExamRoom({ exam, onSubmit, onExit }) {
  const totalDurationSec = (exam.durationMinutes || 90) * 60;
  const [secondsLeft, setSecondsLeft] = useState(totalDurationSec);
  const [paused, setPaused] = useState(false);
  const [answers, setAnswers] = useState({});
  const [flagged, setFlagged] = useState({});
  const [omrFilter, setOmrFilter] = useState('all'); // 'all' | 'unanswered' | 'flagged'
  const [leftView, setLeftView] = useState('cropped'); // 'cropped' | 'pdf'
  const [pdfZoom, setPdfZoom] = useState(100);
  const [activeQuestionId, setActiveQuestionId] = useState(exam.questions?.[0]?.id || null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const submittedRef = useRef(false);
  const questionRefs = useRef({});

  const presetDef = PRESETS[exam.preset] || PRESETS.thptqg;
  const questions = exam.questions || [];

  // Countdown tick
  useEffect(() => {
    if (paused || confirmOpen) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [paused, confirmOpen]);

  // Auto-submit when countdown hits 0
  useEffect(() => {
    if (secondsLeft === 0 && !submittedRef.current) {
      handleFinalizeSubmit();
    }
  }, [secondsLeft]);

  function handleFinalizeSubmit() {
    if (submittedRef.current) return;
    submittedRef.current = true;
    const elapsedSeconds = Math.max(1, totalDurationSec - secondsLeft);
    onSubmit({
      answers,
      flaggedIds: Object.keys(flagged).filter((k) => flagged[k]),
      elapsedSeconds,
    });
  }

  function setMcqAnswer(qId, opt) {
    setAnswers((prev) => ({ ...prev, [qId]: prev[qId] === opt ? '' : opt }));
    setActiveQuestionId(qId);
  }

  function setTfAnswer(qId, subKey, boolVal) {
    setAnswers((prev) => {
      const cur = prev[qId] || { a: null, b: null, c: null, d: null };
      return {
        ...prev,
        [qId]: { ...cur, [subKey]: cur[subKey] === boolVal ? null : boolVal },
      };
    });
    setActiveQuestionId(qId);
  }

  function setShortAnswer(qId, raw) {
    setAnswers((prev) => ({ ...prev, [qId]: raw }));
    setActiveQuestionId(qId);
  }

  function toggleFlag(qId) {
    setFlagged((prev) => ({ ...prev, [qId]: !prev[qId] }));
  }

  function jumpToQuestion(qId) {
    setActiveQuestionId(qId);
    if (leftView !== 'cropped') setLeftView('cropped');
    window.requestAnimationFrame(() => {
      questionRefs.current[qId]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }

  const stats = useMemo(() => {
    let answered = 0;
    let flaggedCount = 0;
    for (const q of questions) {
      if (isQuestionAnswered(q, answers[q.id])) answered++;
      if (flagged[q.id]) flaggedCount++;
    }
    return {
      total: questions.length,
      answered,
      unanswered: questions.length - answered,
      flaggedCount,
    };
  }, [questions, answers, flagged]);

  const groupedSections = useMemo(() => {
    return presetDef.sections
      .map((sec) => ({
        ...sec,
        questions: questions.filter((q) => q.sectionKey === sec.key),
      }))
      .filter((sec) => sec.questions.length > 0);
  }, [presetDef, questions]);

  const filteredOmrIds = useMemo(() => {
    return new Set(
      questions
        .filter((q) => {
          if (omrFilter === 'unanswered') return !isQuestionAnswered(q, answers[q.id]);
          if (omrFilter === 'flagged') return Boolean(flagged[q.id]);
          return true;
        })
        .map((q) => q.id)
    );
  }, [questions, answers, flagged, omrFilter]);

  const timerTone =
    secondsLeft <= 180 ? 'critical' : secondsLeft <= 600 ? 'warning' : 'normal';

  const hasPdfPages = Array.isArray(exam.pdfPages) && exam.pdfPages.length > 0;

  return (
    <div className="exam-room-shell">
      {/* Top Room Header */}
      <div className="exam-room-bar">
        <div className="exam-room-title">
          <button type="button" className="cta-secondary btn-sm" onClick={onExit}>
            ← Thoát phòng thi
          </button>
          <div>
            <div className="exam-room-badges">
              <span className="pill-blue">{presetDef.shortLabel}</span>
              {exam.isDemo && <span className="pill-soft">Đề mẫu Demo</span>}
            </div>
            <h1>{exam.title}</h1>
          </div>
        </div>

        <div className="exam-room-controls">
          <div className="segmented-toggle" role="tablist" aria-label="Chế độ hiển thị đề thi">
            <button
              type="button"
              role="tab"
              aria-selected={leftView === 'cropped'}
              className={leftView === 'cropped' ? 'active' : ''}
              onClick={() => setLeftView('cropped')}
            >
              Câu hỏi đã cắt ({questions.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={leftView === 'pdf'}
              className={leftView === 'pdf' ? 'active' : ''}
              disabled={!hasPdfPages}
              onClick={() => setLeftView('pdf')}
              title={hasPdfPages ? 'Xem nguyên trang đề PDF gốc' : 'Đề này không đính kèm trang PDF gốc'}
            >
              Xem PDF gốc
            </button>
          </div>
        </div>
      </div>

      {/* 70/30 Split-View Body */}
      <div className="exam-split-layout">
        {/* LEFT 70%: Question Plates or Full Original PDF */}
        <section className="exam-left-col" aria-label="Nội dung đề thi">
          {leftView === 'pdf' && hasPdfPages ? (
            <div className="pdf-original-pane">
              <div className="pdf-zoom-toolbar">
                <span className="mono-num">
                  Đề PDF gốc · {exam.pdfPages.length} trang
                </span>
                <div className="zoom-btns">
                  {[80, 100, 120, 140].map((z) => (
                    <button
                      key={z}
                      type="button"
                      className={`filter-pill ${pdfZoom === z ? 'active' : ''}`}
                      onClick={() => setPdfZoom(z)}
                    >
                      {z}%
                    </button>
                  ))}
                </div>
              </div>
              <div className="pdf-pages-stack">
                {exam.pdfPages.map((pg) => (
                  <figure key={pg.pageIndex} className="pdf-page-frame">
                    <img
                      src={pg.dataUrl}
                      alt={`Trang ${pg.pageIndex + 1} của đề thi`}
                      style={{ width: `${pdfZoom}%` }}
                    />
                    <figcaption className="mono-num">Trang {pg.pageIndex + 1}</figcaption>
                  </figure>
                ))}
              </div>
            </div>
          ) : (
            <div className="question-plates-list">
              {groupedSections.map((sec) => (
                <div key={sec.key} className="exam-section-block">
                  <div className="exam-section-divider">
                    <div>
                      <h2>{sec.title}</h2>
                      {exam.preset === 'thptqg' && sec.key === 'PHAN_2' && (
                        <small>Thang lũy tiến Bộ GD: 1 ý = 0.1đ · 2 ý = 0.25đ · 3 ý = 0.5đ · 4 ý = 1.0đ</small>
                      )}
                      {exam.preset === 'vact' && exam.scoring?.lockedGroups?.[sec.key] && (
                        <small>Nhóm câu hỏi khóa cố định thứ tự (bài đọc hiểu / phân tích số liệu)</small>
                      )}
                    </div>
                    <span className="mono-num section-count-tag">
                      {sec.questions.length} câu
                    </span>
                  </div>

                  {sec.questions.map((q) => {
                    const isFlag = Boolean(flagged[q.id]);
                    const isAns = isQuestionAnswered(q, answers[q.id]);
                    const isFocused = activeQuestionId === q.id;
                    return (
                      <article
                        key={q.id}
                        ref={(el) => {
                          questionRefs.current[q.id] = el;
                        }}
                        className={`question-plate ${isFocused ? 'is-active' : ''} ${isFlag ? 'is-flagged' : ''}`}
                        onClick={() => setActiveQuestionId(q.id)}
                      >
                        <div className="question-plate-head">
                          <div className="question-plate-meta">
                            <span className={`q-index-badge mono-num ${isAns ? 'answered' : ''}`}>
                              Câu {String(q.number).padStart(2, '0')}
                            </span>
                            <span className="q-topic-pill">{q.topic || sec.shortTitle}</span>
                            {q.lockedGroup && (
                              <span className="q-lock-pill" title="Nhóm câu hỏi giữ nguyên thứ tự">
                                Khóa nhóm
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            className={`flag-btn ${isFlag ? 'active' : ''}`}
                            aria-pressed={isFlag}
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleFlag(q.id);
                            }}
                          >
                            <span aria-hidden="true">{isFlag ? '⚑' : '⚐'}</span>
                            <span>{isFlag ? 'Đang phân vân' : 'Phân vân'}</span>
                          </button>
                        </div>

                        <div className="question-plate-body">
                          {/* Structured LaTeX / KaTeX Question + Optional Side Diagram */}
                          {q.cropImage ? (
                            <img
                              src={q.cropImage}
                              alt={`Đề bài Câu ${q.number}`}
                              className="question-crop-img"
                              loading="lazy"
                            />
                          ) : (
                            <div className={`question-stem-wrap ${q.diagramImage ? 'has-diagram' : ''}`}>
                              <div className="question-stem-copy">
                                <RichMathText text={q.promptText || `Câu ${q.number} (${sec.shortTitle})`} />
                              </div>
                              {q.diagramImage && (
                                <figure className="question-diagram-box">
                                  <img src={q.diagramImage} alt={`Hình minh họa Câu ${q.number}`} />
                                </figure>
                              )}
                            </div>
                          )}

                          {/* DIRECT INTERACTIVE ANSWER SELECTION RIGHT ON THE QUESTION CARD (2-way synced with OMR) */}
                          {q.type === 'mcq' && (
                            <div
                              className={q.choices?.length ? 'inline-choice-grid' : 'inline-choice-strip'}
                              role="group"
                              aria-label={`Chọn đáp án trực tiếp Câu ${q.number}`}
                            >
                              {['A', 'B', 'C', 'D'].map((opt, oi) => {
                                const rawChoice = q.choices?.[oi] || '';
                                const choiceBody = rawChoice.replace(/^[ABCD]\.\s*/i, '').trim();
                                const isSelected = answers[q.id] === opt;
                                return (
                                  <button
                                    key={opt}
                                    type="button"
                                    className={`direct-choice-btn ${isSelected ? 'selected' : ''}`}
                                    aria-pressed={isSelected}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setMcqAnswer(q.id, opt);
                                    }}
                                  >
                                    <span className="direct-choice-letter mono-num">{opt}</span>
                                    {choiceBody ? (
                                      <span className="direct-choice-content">
                                        <RichMathText text={choiceBody} />
                                      </span>
                                    ) : (
                                      <span className="direct-choice-content">Đáp án {opt}</span>
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          )}

                          {q.type === 'true_false' && (
                            <div className="inline-tf-list" role="group" aria-label={`Chọn Đúng/Sai Câu ${q.number}`}>
                              {['a', 'b', 'c', 'd'].map((sub, si) => {
                                const val = answers[q.id]?.[sub];
                                const rawSub = q.subItems?.[si] || '';
                                const subBody = rawSub.replace(/^[a-d]\)\s*/i, '').trim();
                                return (
                                  <div key={sub} className="direct-tf-row">
                                    <div className="direct-tf-copy">
                                      <span className="direct-tf-letter mono-num">{sub})</span>
                                      {subBody ? (
                                        <RichMathText text={subBody} />
                                      ) : (
                                        <span>Mệnh đề ý {sub})</span>
                                      )}
                                    </div>
                                    <div className="direct-tf-actions">
                                      <button
                                        type="button"
                                        className={val === true ? 'sel-true' : ''}
                                        aria-pressed={val === true}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setTfAnswer(q.id, sub, true);
                                        }}
                                      >
                                        Đúng
                                      </button>
                                      <button
                                        type="button"
                                        className={val === false ? 'sel-false' : ''}
                                        aria-pressed={val === false}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setTfAnswer(q.id, sub, false);
                                        }}
                                      >
                                        Sai
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {q.type === 'short_answer' && (
                            <div className="inline-short-bar" onClick={(e) => e.stopPropagation()}>
                              <label className="inline-short-label">
                                <span>Nhập đáp án trực tiếp:</span>
                                <input
                                  type="text"
                                  className="mono-num"
                                  placeholder="VD: 12,5 hoặc -3"
                                  value={answers[q.id] || ''}
                                  onFocus={() => setActiveQuestionId(q.id)}
                                  onChange={(e) => setShortAnswer(q.id, e.target.value)}
                                />
                              </label>
                              {answers[q.id] && String(answers[q.id]).includes(',') && (
                                <span className="pill-blue mono-num">
                                  Chuẩn hóa: {normalizeShortAnswer(answers[q.id])}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* RIGHT 30%: Sticky Countdown + Quick Filters + OMR Sheet */}
        <aside className="exam-right-col" aria-label="Đồng hồ và Phiếu điền đáp án OMR">
          {/* Deep Navy Countdown Card */}
          <div className={`timer-card tone-${timerTone}`}>
            <div className="timer-card-top">
              <span className="timer-label">THỜI GIAN CÒN LẠI</span>
              <button
                type="button"
                className="timer-pause-btn"
                onClick={() => setPaused((p) => !p)}
              >
                {paused ? '▶ Tiếp tục' : '❚❚ Tạm dừng'}
              </button>
            </div>
            <div className="timer-clock mono-num" aria-live="off">
              {formatTimer(secondsLeft)}
            </div>
            <div className="timer-progress-row">
              <div className="timer-progress-bar">
                <span
                  style={{
                    width: `${stats.total ? Math.round((stats.answered / stats.total) * 100) : 0}%`,
                  }}
                />
              </div>
              <span className="mono-num">
                {stats.answered}/{stats.total} câu
              </span>
            </div>
          </div>

          {/* Quick Filters */}
          <div className="omr-filters" role="group" aria-label="Lọc câu hỏi trên phiếu OMR">
            <button
              type="button"
              className={`omr-filter-btn ${omrFilter === 'all' ? 'active' : ''}`}
              onClick={() => setOmrFilter('all')}
            >
              Tất cả <span className="mono-num">{stats.total}</span>
            </button>
            <button
              type="button"
              className={`omr-filter-btn ${omrFilter === 'unanswered' ? 'active' : ''}`}
              onClick={() => setOmrFilter('unanswered')}
            >
              Chưa làm <span className="mono-num">{stats.unanswered}</span>
            </button>
            <button
              type="button"
              className={`omr-filter-btn ${omrFilter === 'flagged' ? 'active' : ''}`}
              onClick={() => setOmrFilter('flagged')}
            >
              Phân vân <span className="mono-num">{stats.flaggedCount}</span>
            </button>
          </div>

          {/* Optical OMR Answer Sheet */}
          <div className="omr-sheet">
            {groupedSections.map((sec) => {
              const visibleQs = sec.questions.filter((q) => filteredOmrIds.has(q.id));
              if (!visibleQs.length) return null;
              return (
                <div key={sec.key} className="omr-section">
                  <div className="omr-section-title">
                    <strong>{sec.shortTitle}</strong>
                    <span className="mono-num">{visibleQs.length}</span>
                  </div>

                  <div className="omr-rows">
                    {visibleQs.map((q) => {
                      const isFlag = Boolean(flagged[q.id]);
                      const ans = answers[q.id];
                      const isActive = activeQuestionId === q.id;

                      return (
                        <div
                          key={q.id}
                          className={`omr-row type-${q.type} ${isActive ? 'active' : ''} ${isFlag ? 'flagged' : ''}`}
                        >
                          <button
                            type="button"
                            className="omr-q-num mono-num"
                            onClick={() => jumpToQuestion(q.id)}
                            title={`Cuộn tới Câu ${q.number}`}
                          >
                            <span>{String(q.number).padStart(2, '0')}</span>
                            {isFlag && <em className="omr-flag-dot" aria-label="Đang phân vân" />}
                          </button>

                          {/* Format 1: MCQ 4 bubbles A, B, C, D */}
                          {q.type === 'mcq' && (
                            <div className="omr-mcq-bubbles">
                              {['A', 'B', 'C', 'D'].map((opt) => (
                                <button
                                  key={opt}
                                  type="button"
                                  className={`omr-bubble mono-num ${ans === opt ? 'selected' : ''}`}
                                  aria-pressed={ans === opt}
                                  aria-label={`Câu ${q.number} chọn ${opt}`}
                                  onClick={() => setMcqAnswer(q.id, opt)}
                                >
                                  {opt}
                                </button>
                              ))}
                            </div>
                          )}

                          {/* Format 2: True / False 4-row mini grid a, b, c, d */}
                          {q.type === 'true_false' && (
                            <div className="omr-tf-grid">
                              {['a', 'b', 'c', 'd'].map((sub) => {
                                const val = ans?.[sub];
                                return (
                                  <div key={sub} className="omr-tf-row">
                                    <span className="mono-num">{sub})</span>
                                    <div className="omr-tf-btns">
                                      <button
                                        type="button"
                                        className={val === true ? 'sel-true' : ''}
                                        aria-pressed={val === true}
                                        aria-label={`Câu ${q.number} ý ${sub} Đúng`}
                                        onClick={() => setTfAnswer(q.id, sub, true)}
                                      >
                                        Đ
                                      </button>
                                      <button
                                        type="button"
                                        className={val === false ? 'sel-false' : ''}
                                        aria-pressed={val === false}
                                        aria-label={`Câu ${q.number} ý ${sub} Sai`}
                                        onClick={() => setTfAnswer(q.id, sub, false)}
                                      >
                                        S
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {/* Format 3: Short Answer numeric input */}
                          {q.type === 'short_answer' && (
                            <div className="omr-short-wrap">
                              <input
                                type="text"
                                className="omr-short-input mono-num"
                                placeholder="VD: 12,5"
                                value={ans || ''}
                                aria-label={`Đáp án trả lời ngắn Câu ${q.number}`}
                                onFocus={() => setActiveQuestionId(q.id)}
                                onChange={(e) => setShortAnswer(q.id, e.target.value)}
                              />
                              {ans && ans.includes(',') && (
                                <small className="omr-norm-hint mono-num">
                                  = {normalizeShortAnswer(ans)}
                                </small>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {filteredOmrIds.size === 0 && (
              <p className="omr-empty">
                {omrFilter === 'flagged'
                  ? 'Chưa có câu nào được gắn cờ Phân vân.'
                  : 'Tuyệt vời! Bạn đã điền đáp án cho tất cả các câu.'}
              </p>
            )}
          </div>

          {/* Submit CTA */}
          <div className="omr-submit-footer">
            <button
              type="button"
              className="cta-primary omr-submit-btn"
              onClick={() => setConfirmOpen(true)}
            >
              Nộp bài &amp; Chấm điểm <span className="cta-arrow" aria-hidden="true">→</span>
            </button>
          </div>
        </aside>
      </div>

      {/* Confirm Submit Dialog */}
      {confirmOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="submit-modal-title">
          <div className="modal-card compact">
            <h2 id="submit-modal-title">Xác nhận nộp bài?</h2>
            <p>
              Hệ thống sẽ chấm điểm ngay lập tức theo thang chuẩn{' '}
              <strong>{presetDef.shortLabel}</strong> và phân tích điểm mạnh / yếu theo từng phần.
            </p>
            <div className="submit-summary-grid">
              <div>
                <span>Đã trả lời</span>
                <strong className="mono-num">
                  {stats.answered}/{stats.total}
                </strong>
              </div>
              <div>
                <span>Chưa làm</span>
                <strong className="mono-num">{stats.unanswered}</strong>
              </div>
              <div>
                <span>Đang phân vân</span>
                <strong className="mono-num">{stats.flaggedCount}</strong>
              </div>
            </div>
            <div className="modal-actions">
              <button
                type="button"
                className="cta-secondary"
                onClick={() => setConfirmOpen(false)}
              >
                Kiểm tra lại
              </button>
              <button
                type="button"
                className="cta-primary"
                onClick={handleFinalizeSubmit}
              >
                Nộp bài ngay
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
