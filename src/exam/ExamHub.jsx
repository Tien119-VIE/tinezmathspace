// Exam Hub — Coordinates Exam Library, Teacher Exam Studio, Student Exam Room, and Results
import React, { useMemo, useState } from 'react';
import {
  PRESETS,
  computeExamMaxScore,
  gradeExam,
} from '../../shared/examEngine.mjs';
import { categoryLabels, starterCourses } from '../../shared/catalog.mjs';
import {
  deleteExamRecord,
  loadAttempts,
  loadExams,
  resetDemoExams,
  saveAttemptRecord,
  saveExamRecord,
} from './storage';
import { ExamStudio } from './ExamStudio';
import { ExamRoom } from './ExamRoom';
import { ExamResult } from './ExamResult';

export function ExamHub({
  vaultItems,
  courses = [],
  canCreateExam = false,
  canTakeExam = false,
  onRequireLogin,
  onSaveToVault,
  onSaveAllWrongToVault,
  onOpenVault,
}) {
  const [exams, setExams] = useState(() => loadExams());
  const [attempts, setAttempts] = useState(() => loadAttempts());
  const [mode, setMode] = useState('list'); // 'list' | 'studio' | 'room' | 'result'
  const [activeExamId, setActiveExamId] = useState(null);
  const [activeAttempt, setActiveAttempt] = useState(null);
  const [presetFilter, setPresetFilter] = useState('all'); // 'all' | 'thptqg' | 'vact'
  const [courseFilter, setCourseFilter] = useState('all');
  const [toast, setToast] = useState('');

  // Merge catalog courses + live courses so admin can assign & students can filter by any known course
  const catalogCourses = useMemo(() => {
    const map = new Map(starterCourses.map((c) => [c.id, c]));
    for (const c of courses || []) map.set(c.id, c);
    return [...map.values()];
  }, [courses]);

  const enrolledCourseIds = useMemo(
    () => new Set((courses || []).map((c) => c.id)),
    [courses]
  );

  function courseLabelFor(courseId) {
    if (!courseId) return 'Chung';
    const found = catalogCourses.find((c) => c.id === courseId);
    if (!found) return courseId;
    return categoryLabels[found.category] || found.title;
  }

  function canAccessExam(exam) {
    if (!canTakeExam) return false;
    if (canCreateExam) return true; // Admin can access all courses
    if (!exam.course_id) return true;
    return enrolledCourseIds.has(exam.course_id);
  }

  const activeExam = useMemo(
    () => exams.find((e) => e.id === activeExamId) || null,
    [exams, activeExamId]
  );

  const visibleExams = useMemo(() => {
    return exams.filter((e) => {
      if (presetFilter !== 'all' && e.preset !== presetFilter) return false;
      if (courseFilter !== 'all' && (e.course_id || 'luyen-de-thptqg') !== courseFilter) return false;
      return true;
    });
  }, [exams, presetFilter, courseFilter]);

  function handlePublishExam(examPayload) {
    const res = saveExamRecord(examPayload);
    if (!res.ok) return res;
    setExams(res.exams);
    setActiveExamId(res.exam.id);
    setMode('list');
    setToast(
      res.warning
        ? `Đã xuất bản "${res.exam.title}". ${res.warning}`
        : `Đã xuất bản đề thi "${res.exam.title}" vào khóa ${courseLabelFor(res.exam.course_id)}!`
    );
    return res;
  }

  function handleStartExam(exam) {
    if (!canTakeExam) {
      setToast('Vui lòng đăng nhập bằng tài khoản học sinh thật để vào phòng thi và lưu kết quả.');
      onRequireLogin?.();
      return;
    }
    if (!canAccessExam(exam)) {
      setToast(
        `Đề này thuộc khóa ${courseLabelFor(exam.course_id)}. Chỉ học viên đã được cấp quyền khóa học này mới mở được đề.`
      );
      return;
    }
    setActiveExamId(exam.id);
    setActiveAttempt(null);
    setMode('room');
    setToast('');
  }

  function handleSubmitExam({ answers, flaggedIds, elapsedSeconds }) {
    if (!activeExam) return;
    const grading = gradeExam(activeExam, answers);
    const { attempt, attempts: nextAttempts } = saveAttemptRecord({
      exam_id: activeExam.id,
      exam_title: activeExam.title,
      preset: activeExam.preset,
      answers,
      flagged_ids: flaggedIds,
      elapsedSeconds,
      grading,
    });
    setAttempts(nextAttempts);
    setActiveAttempt(attempt);
    setMode('result');
  }

  function handleDeleteExam(examId) {
    const next = deleteExamRecord(examId);
    setExams(next);
  }

  function handleRestoreDemo() {
    const next = resetDemoExams();
    setExams(next);
    setToast('Đã khôi phục 2 đề mẫu chuẩn THPTQG 2025+ và V-ACT ĐGNL.');
  }

  if (mode === 'studio' && canCreateExam) {
    return (
      <ExamStudio
        courses={catalogCourses}
        onPublish={handlePublishExam}
        onCancel={() => setMode('list')}
      />
    );
  }

  if (mode === 'room' && activeExam && canAccessExam(activeExam)) {
    return (
      <ExamRoom
        exam={activeExam}
        onSubmit={handleSubmitExam}
        onExit={() => setMode('list')}
      />
    );
  }

  if (mode === 'result' && activeExam && activeAttempt) {
    return (
      <ExamResult
        exam={activeExam}
        attempt={activeAttempt}
        vaultItems={vaultItems}
        onSaveToVault={onSaveToVault}
        onSaveAllWrongToVault={onSaveAllWrongToVault}
        onRetake={() => handleStartExam(activeExam)}
        onBackToList={() => setMode('list')}
        onOpenVault={onOpenVault}
      />
    );
  }

  return (
    <div className="exam-hub-shell">
      {/* Header Banner */}
      <section className="exam-hub-hero">
        <div className="exam-hub-hero-copy">
          <span className="eyebrow">CHẾ ĐỘ LUYỆN ĐỀ THỰC CHIẾN · EXAM MODE</span>
          <h1>Phòng thi Thực chiến &amp; Exam Studio</h1>
          <p>
            Luyện đề bấm giờ với phiếu OMR chuẩn 3 dạng câu hỏi (Trắc nghiệm · Đúng/Sai lũy tiến · Trả lời ngắn), hoặc tạo đề mới từ PDF + file đáp án `.txt` chỉ trong vài phút.
          </p>
          <div className="exam-hub-actions">
            {canCreateExam && (
              <button
                type="button"
                className="cta-primary"
                onClick={() => {
                  setToast('');
                  setMode('studio');
                }}
              >
                <span>+ Mở Teacher Exam Studio (PDF &amp; .txt)</span>
                <span className="cta-arrow" aria-hidden="true">→</span>
              </button>
            )}
            {!canTakeExam && (
              <button
                type="button"
                className="cta-primary"
                onClick={() => onRequireLogin?.()}
              >
                <span>Đăng nhập để làm đề thi</span>
                <span className="cta-arrow" aria-hidden="true">→</span>
              </button>
            )}
            <button type="button" className="cta-secondary" onClick={onOpenVault}>
              Sổ tay Lỗi sai ({vaultItems.length})
            </button>
          </div>
        </div>

        <div className="exam-hub-stats">
          <div className="hub-stat-tile">
            <span>Đề sẵn sàng</span>
            <strong className="mono-num">{String(exams.length).padStart(2, '0')}</strong>
            <small>THPTQG &amp; V-ACT</small>
          </div>
          <div className="hub-stat-tile">
            <span>Lượt đã nộp</span>
            <strong className="mono-num">{String(attempts.length).padStart(2, '0')}</strong>
            <small>Lưu cục bộ (localStorage)</small>
          </div>
          <div className="hub-stat-tile accent">
            <span>Thẻ Mistake Vault</span>
            <strong className="mono-num">{String(vaultItems.length).padStart(2, '0')}</strong>
            <small>Sẵn sàng ôn cấp tốc</small>
          </div>
        </div>
      </section>

      {toast && (
        <div className="studio-info-pill success-pill" role="status">
          <span>{toast}</span>
          <button type="button" className="demo-pill-close" onClick={() => setToast('')} aria-label="Đóng thông báo">
            ×
          </button>
        </div>
      )}

      {/* Filter Pills: Preset + Class / Course */}
      <div className="exam-hub-toolbar">
        <div className="filter-pills" role="group" aria-label="Lọc theo cấu trúc đề">
          <button
            type="button"
            className={`filter-pill ${presetFilter === 'all' ? 'active' : ''}`}
            onClick={() => setPresetFilter('all')}
          >
            Tất cả ({exams.length})
          </button>
          <button
            type="button"
            className={`filter-pill ${presetFilter === 'thptqg' ? 'active' : ''}`}
            onClick={() => setPresetFilter('thptqg')}
          >
            Toán THPTQG 2025+
          </button>
          <button
            type="button"
            className={`filter-pill ${presetFilter === 'vact' ? 'active' : ''}`}
            onClick={() => setPresetFilter('vact')}
          >
            ĐGNL ĐHQG TP.HCM (V-ACT)
          </button>
        </div>
        <button type="button" className="link-inline-btn" onClick={handleRestoreDemo}>
          Khôi phục đề mẫu Demo
        </button>
      </div>

      <div className="vault-pill-group" role="group" aria-label="Lọc đề theo lớp và khóa học">
        <span className="pill-group-label">Lớp / Khóa học:</span>
        <button
          type="button"
          className={`filter-pill ${courseFilter === 'all' ? 'active' : ''}`}
          onClick={() => setCourseFilter('all')}
        >
          Tất cả khóa
        </button>
        {catalogCourses.map((c) => (
          <button
            key={c.id}
            type="button"
            className={`filter-pill ${courseFilter === c.id ? 'active' : ''}`}
            onClick={() => setCourseFilter(courseFilter === c.id ? 'all' : c.id)}
          >
            {categoryLabels[c.category] || c.title}
          </button>
        ))}
      </div>

      {/* Exam Cards Grid */}
      <section className="exam-cards-grid" aria-label="Thư viện đề luyện tập">
        {visibleExams.map((exam) => {
          const presetDef = PRESETS[exam.preset] || PRESETS.thptqg;
          const maxScore = computeExamMaxScore(exam);
          const examAttempts = attempts.filter((a) => a.exam_id === exam.id);
          const bestAttempt = examAttempts.reduce(
            (best, cur) =>
              !best || (cur.grading?.totalEarned || 0) > (best.grading?.totalEarned || 0)
                ? cur
                : best,
            null
          );
          const allowed = canAccessExam(exam);
          const courseBadgeLabel = courseLabelFor(exam.course_id);

          return (
            <article key={exam.id} className={`exam-card preset-${exam.preset} ${canTakeExam && !allowed ? 'is-locked-course' : ''}`}>
              <div className="exam-card-head">
                <div className="exam-card-badges">
                  <span className={exam.preset === 'vact' ? 'pill-violet' : 'pill-blue'}>
                    {presetDef.shortLabel}
                  </span>
                  <span className="pill-emerald">{courseBadgeLabel}</span>
                  {exam.isDemo && <span className="pill-soft">Đề mẫu Demo</span>}
                  {canTakeExam && !allowed && <span className="q-lock-pill">🔒 Chưa cấp khóa</span>}
                </div>
                {!exam.isDemo && (
                  <button
                    type="button"
                    className="btn-danger-ghost"
                    onClick={() => handleDeleteExam(exam.id)}
                  >
                    Xóa
                  </button>
                )}
              </div>

              <h3>{exam.title}</h3>
              <p className="exam-card-sub">{exam.subtitle}</p>

              <div className="exam-card-specs">
                <div>
                  <span>Số câu hỏi</span>
                  <strong className="mono-num">{exam.questions?.length || 0} câu</strong>
                </div>
                <div>
                  <span>Thời gian</span>
                  <strong className="mono-num">{exam.durationMinutes} phút</strong>
                </div>
                <div>
                  <span>Thang điểm</span>
                  <strong className="mono-num">{maxScore}đ</strong>
                </div>
              </div>

              {bestAttempt && (
                <div className="exam-best-strip">
                  <span>Điểm cao nhất của bạn:</span>
                  <strong className="mono-num">
                    {bestAttempt.grading.totalEarned}/{bestAttempt.grading.totalMax}đ (
                    {bestAttempt.grading.percentScore}%)
                  </strong>
                </div>
              )}

              <div className="exam-card-footer">
                <button
                  type="button"
                  className={canTakeExam && !allowed ? 'cta-secondary' : 'cta-primary'}
                  onClick={() => handleStartExam(exam)}
                >
                  {!canTakeExam
                    ? 'Đăng nhập để thi'
                    : !allowed
                      ? `Thuộc khóa ${courseBadgeLabel}`
                      : 'Vào phòng thi ngay'}{' '}
                  <span className="cta-arrow" aria-hidden="true">{canTakeExam && !allowed ? '🔒' : '→'}</span>
                </button>
                {bestAttempt && (
                  <button
                    type="button"
                    className="cta-secondary btn-sm"
                    onClick={() => {
                      setActiveExamId(exam.id);
                      setActiveAttempt(bestAttempt);
                      setMode('result');
                    }}
                  >
                    Xem lại kết quả
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </section>

      {/* Recent Attempts Table */}
      {attempts.length > 0 && (
        <section className="result-panel recent-attempts-panel">
          <div className="result-panel-head">
            <h2>Lịch sử nộp bài gần đây</h2>
            <small>Dữ liệu tạm lưu cục bộ trên trình duyệt (JSON chuẩn hóa sẵn cho Supabase)</small>
          </div>
          <div className="attempts-list">
            {attempts.slice(0, 6).map((att) => {
              const matchedExam = exams.find((e) => e.id === att.exam_id);
              return (
                <div key={att.id} className="attempt-row">
                  <div>
                    <strong>{att.exam_title}</strong>
                    <small>
                      {new Date(att.submitted_at).toLocaleString('vi-VN', {
                        timeZone: 'Asia/Ho_Chi_Minh',
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </small>
                  </div>
                  <div className="attempt-row-right">
                    <span className="mono-num attempt-score">
                      {att.grading?.totalEarned}/{att.grading?.totalMax}đ
                    </span>
                    {matchedExam && (
                      <button
                        type="button"
                        className="cta-secondary btn-sm"
                        onClick={() => {
                          setActiveExamId(matchedExam.id);
                          setActiveAttempt(att);
                          setMode('result');
                        }}
                      >
                        Phân tích &amp; Lưu lỗi
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
