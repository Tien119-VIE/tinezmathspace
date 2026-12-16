// Exam Hub — Coordinates Exam Library, Teacher Exam Studio (Create & Edit on Supabase), Student Exam Room, and Results
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  PRESETS,
  computeExamMaxScore,
  gradeExam,
} from '../../shared/examEngine.mjs';
import { categoryLabels, starterCourses } from '../../shared/catalog.mjs';
import { configured } from '../client';
import {
  deleteExamFromCloud,
  deleteExamRecord,
  fetchAttemptsFromCloud,
  fetchExamsFromCloud,
  loadAttempts,
  loadExams,
  resetDemoExams,
  saveAttemptToCloud,
  saveExamRecord,
  saveExamToCloud,
} from './storage';
import { ExamStudio } from './ExamStudio';
import { ExamRoom } from './ExamRoom';
import { ExamResult } from './ExamResult';

export function ExamHub({
  vaultItems,
  courses = [],
  userId = null,
  isDemo = true,
  canCreateExam = false,
  canTakeExam = false,
  onRequireLogin,
  onSaveToVault,
  onSaveAllWrongToVault,
  onOpenVault,
}) {
  const useCloud = configured && !isDemo && canTakeExam;
  const [exams, setExams] = useState(() => (useCloud ? [] : loadExams()));
  const [attempts, setAttempts] = useState(() => (useCloud ? [] : loadAttempts()));
  const [loadingCloud, setLoadingCloud] = useState(useCloud);
  const [cloudNotice, setCloudNotice] = useState('');
  const [storageSource, setStorageSource] = useState(useCloud ? 'supabase' : 'local');
  const [mode, setMode] = useState('list'); // 'list' | 'studio' | 'room' | 'result'
  const [activeExamId, setActiveExamId] = useState(null);
  const [editingExam, setEditingExam] = useState(null);
  const [activeAttempt, setActiveAttempt] = useState(null);
  const [presetFilter, setPresetFilter] = useState('all'); // 'all' | 'thptqg' | 'vact'
  const [courseFilter, setCourseFilter] = useState('all');
  const [toast, setToast] = useState('');

  const syncFromCloud = useCallback(async () => {
    if (!useCloud) {
      setExams(loadExams());
      setAttempts(loadAttempts());
      setStorageSource('local');
      setCloudNotice('');
      setLoadingCloud(false);
      return;
    }
    setLoadingCloud(true);
    const [examRes, attRes] = await Promise.all([
      fetchExamsFromCloud(),
      fetchAttemptsFromCloud(userId),
    ]);
    if (examRes.ok) {
      setExams(examRes.exams);
      setStorageSource('supabase');
      setCloudNotice('');
    } else {
      setExams(examRes.exams || []);
      setStorageSource('local');
      setCloudNotice(
        examRes.missingTable
          ? 'Bảng public.exams chưa có trên Supabase. Hãy chạy file supabase/migrate-v1.2-exams.sql trong SQL Editor để kích hoạt lưu trữ đám mây.'
          : `Không thể đọc bảng exams từ Supabase (${examRes.error}). Đang tạm hiển thị dữ liệu cục bộ.`
      );
    }
    if (attRes.ok) {
      setAttempts(attRes.attempts);
    } else {
      setAttempts(attRes.attempts || []);
    }
    setLoadingCloud(false);
  }, [useCloud, userId]);

  useEffect(() => {
    syncFromCloud();
  }, [syncFromCloud]);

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

  async function handlePublishExam(examPayload) {
    const isUpdate = Boolean(editingExam?.id && !editingExam?.isDemo && examPayload.id === editingExam.id);
    const res = useCloud
      ? await saveExamToCloud(examPayload)
      : saveExamRecord(examPayload);

    if (!res.ok) return res;

    const saved = res.exam;
    setExams((prev) => {
      const idx = prev.findIndex((x) => x.id === saved.id);
      return idx >= 0 ? prev.map((x, i) => (i === idx ? saved : x)) : [saved, ...prev];
    });
    setActiveExamId(saved.id);
    setEditingExam(null);
    setMode('list');
    const targetLabel = res.source === 'supabase' ? 'Supabase' : 'bộ nhớ trình duyệt';
    setToast(
      res.warning
        ? `Đã lưu "${saved.title}". ${res.warning}`
        : isUpdate
          ? `Đã cập nhật đề thi "${saved.title}" trên ${targetLabel}!`
          : `Đã lưu đề mới "${saved.title}" (${courseLabelFor(saved.course_id)}) lên ${targetLabel}!`
    );
    return res;
  }

  function handleEditExam(exam) {
    setToast('');
    setEditingExam(exam);
    setMode('studio');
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

  async function handleSubmitExam({ answers, flaggedIds, elapsedSeconds }) {
    if (!activeExam) return;
    const grading = gradeExam(activeExam, answers);
    const res = await saveAttemptToCloud(
      {
        exam_id: activeExam.id,
        exam_title: activeExam.title,
        preset: activeExam.preset,
        isDemoExam: Boolean(activeExam.isDemo),
        answers,
        flagged_ids: flaggedIds,
        elapsedSeconds,
        grading,
      },
      userId
    );
    const savedAttempt = res.attempt;
    if (res.attempts) {
      setAttempts(res.attempts);
    } else if (savedAttempt) {
      setAttempts((prev) => [savedAttempt, ...prev].slice(0, 40));
    }
    setActiveAttempt(savedAttempt);
    setMode('result');
  }

  async function handleDeleteExam(exam) {
    if (!confirm(`Xóa đề thi "${exam.title}"? Thao tác này sẽ gỡ đề khỏi danh sách.`)) return;
    if (useCloud && !exam.isDemo) {
      const res = await deleteExamFromCloud(exam.id);
      if (!res.ok) {
        setToast(res.error || 'Không thể xóa đề thi trên Supabase.');
        return;
      }
      setExams((prev) => prev.filter((x) => x.id !== exam.id));
      setToast(`Đã xóa đề thi "${exam.title}" khỏi Supabase.`);
      return;
    }
    const next = deleteExamRecord(exam.id);
    setExams(next);
    setToast(`Đã xóa đề thi "${exam.title}".`);
  }

  function handleRestoreDemo() {
    const next = resetDemoExams();
    setExams(next);
    setToast('Đã khôi phục 2 đề mẫu chuẩn THPTQG 2025+ và V-ACT ĐGNL.');
  }

  if (mode === 'studio' && canCreateExam) {
    return (
      <ExamStudio
        key={editingExam?.id || 'new-exam'}
        initialExam={editingExam}
        courses={catalogCourses}
        onPublish={handlePublishExam}
        onCancel={() => {
          setEditingExam(null);
          setMode('list');
        }}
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
                  setEditingExam(null);
                  setMode('studio');
                }}
              >
                <span>+ Mở Teacher Exam Studio</span>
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
            <small>{storageSource === 'supabase' ? 'Đồng bộ Supabase' : 'Lưu cục bộ (localStorage)'}</small>
          </div>
          <div className="hub-stat-tile accent">
            <span>Thẻ Mistake Vault</span>
            <strong className="mono-num">{String(vaultItems.length).padStart(2, '0')}</strong>
            <small>Sẵn sàng ôn cấp tốc</small>
          </div>
        </div>
      </section>

      {cloudNotice && (
        <div className="studio-info-pill warn-pill" role="status">
          <span>{cloudNotice}</span>
          <button type="button" className="ribbon-btn" onClick={syncFromCloud}>
            Thử lại
          </button>
        </div>
      )}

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
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {useCloud && (
            <button type="button" className="link-inline-btn" onClick={syncFromCloud} disabled={loadingCloud}>
              {loadingCloud ? 'Đang tải từ Supabase…' : '↻ Tải lại từ Supabase'}
            </button>
          )}
          {!useCloud && (
            <button type="button" className="link-inline-btn" onClick={handleRestoreDemo}>
              Khôi phục đề mẫu Demo
            </button>
          )}
        </div>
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
        {loadingCloud && !visibleExams.length && (
          <div className="empty">Đang tải danh sách đề thi từ Supabase…</div>
        )}
        {!loadingCloud && !visibleExams.length && (
          <div className="empty">
            {canCreateExam
              ? 'Chưa có đề thi nào trong mục này. Bấm "+ Mở Teacher Exam Studio" để tạo và lưu đề đầu tiên lên Supabase.'
              : 'Chưa có đề thi nào thuộc khóa học của bạn.'}
          </div>
        )}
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
                  {exam.storageSource === 'supabase' && <span className="pill-soft">Supabase</span>}
                  {exam.isDemo && <span className="pill-soft">Đề mẫu Demo</span>}
                  {canTakeExam && !allowed && <span className="q-lock-pill">🔒 Chưa cấp khóa</span>}
                </div>
                {canCreateExam && (
                  <div className="exam-card-admin-btns">
                    <button
                      type="button"
                      className="ribbon-btn"
                      onClick={() => handleEditExam(exam)}
                      title={exam.isDemo ? 'Mở đề mẫu vào Studio để chỉnh sửa & lưu thành đề mới' : 'Chỉnh sửa đề thi này trong Studio'}
                    >
                      ✎ {exam.isDemo ? 'Nhân bản & Sửa' : 'Chỉnh sửa'}
                    </button>
                    {!exam.isDemo && (
                      <button
                        type="button"
                        className="btn-danger-ghost"
                        onClick={() => handleDeleteExam(exam)}
                      >
                        Xóa
                      </button>
                    )}
                  </div>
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
