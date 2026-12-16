// TinezMathSpace — Premium Admin Dashboard (Analytics Bento + Precision Tables + Kanban Board + Modals)
// Preserves 100% of existing server-side admin/sync-sheet APIs and security checks.

import React, { useEffect, useMemo, useState } from 'react';
import { api, db, check } from './client';
import { categoryLabels, categories } from '../shared/catalog.mjs';
import { effectiveLesson, kinds } from '../shared/content.mjs';
import {
  addScheduleEvent,
  deleteScheduleEvent,
  loadScheduleEvents,
  mergeScheduleItems,
  SCHEDULE_KINDS,
} from './scheduleStorage';
import './admin.css';

const emptyLesson = {
  title: '',
  status: 'Chưa có bài',
  published: false,
  notes: '',
  scheduled_at: '',
  due_at: '',
  resources: [],
};

const resourceName = (kind) =>
  kind === 'record' ? 'Record' : kind === 'handout' ? 'Tài liệu Handout' : kinds[kind];

const numberedName = (label, kind) =>
  new RegExp(`^${resourceName(kind).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} \\d+$`).test(label);

const autoName = (label, kind) =>
  label === resourceName(kind) || label === kinds[kind] || numberedName(label, kind);

function nextName(resources, kind, skip = -1) {
  const used = new Set(
    resources.flatMap((r, i) =>
      i !== skip && r.kind === kind && numberedName(r.label, kind)
        ? [Number(r.label.match(/\d+$/)[0])]
        : []
    )
  );
  let n = 1;
  while (used.has(n)) n++;
  return `${resourceName(kind)} ${n}`;
}

function Field({ label, ...props }) {
  return (
    <label className="studio-field">
      <span>{label}</span>
      <input {...props} />
    </label>
  );
}

export function Admin({ courses, lessons, refresh, run }) {
  const [tab, setTab] = useState('overview'); // 'overview' | 'lessons' | 'courses' | 'users' | 'logs'
  const [users, setUsers] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [logs, setLogs] = useState([]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  // Modals / Drawers
  const [lessonEdit, setLessonEdit] = useState(null);
  const [courseEdit, setCourseEdit] = useState(null);
  const [createUserOpen, setCreateUserOpen] = useState(false);
  const [manageUser, setManageUser] = useState(null);

  // Filters & Views
  const [lessonSearch, setLessonSearch] = useState('');
  const [lessonCourseFilter, setLessonCourseFilter] = useState('all');
  const [lessonView, setLessonView] = useState('table'); // 'table' | 'board'
  const [customSchedules, setCustomSchedules] = useState(() => loadScheduleEvents());
  const [scheduleForm, setScheduleForm] = useState({
    title: '',
    courseId: '',
    kind: 'live',
    scheduledAt: '',
    dueAt: '',
    durationMin: 90,
    note: '',
  });
  const [userSearch, setUserSearch] = useState('');
  const [userStatusFilter, setUserStatusFilter] = useState('all'); // 'all' | 'active' | 'locked'
  const [logSearch, setLogSearch] = useState('');

  async function load() {
    const [u, e, l] = await Promise.all([
      db.from('profiles').select('*').order('display_name'),
      db.from('enrollments').select('*'),
      db.from('audit_log').select('*').order('created_at', { ascending: false }).limit(100),
    ]);
    setUsers(check(u));
    setEnrollments(check(e));
    setLogs(check(l));
  }

  useEffect(() => {
    run(load);
  }, []);

  async function act(body, endpoint = 'admin') {
    if (busy) return;
    setBusy(true);
    setMessage('');
    try {
      const result = await api(endpoint, body);
      setMessage(result.message || 'Đã lưu thay đổi thành công.');
      await refresh();
      await load();
      return result;
    } finally {
      setBusy(false);
    }
  }

  // Computed Analytics
  const normalizedLessons = useMemo(
    () => lessons.map((raw) => ({ raw, eff: effectiveLesson(raw) })),
    [lessons]
  );

  const stats = useMemo(() => {
    const totalLessons = normalizedLessons.length;
    const publishedLessons = normalizedLessons.filter((x) => x.eff.published).length;
    const readyCount = normalizedLessons.filter((x) => x.eff.status === 'Đã có bài').length;
    const updatingCount = normalizedLessons.filter((x) => x.eff.status === 'Đang cập nhật').length;
    const pendingCount = totalLessons - readyCount - updatingCount;
    const activeStudents = users.filter((u) => u.role !== 'admin' && u.active).length;
    const lockedStudents = users.filter((u) => u.role !== 'admin' && !u.active).length;

    const perCourse = courses.map((c) => {
      const count = normalizedLessons.filter((x) => x.eff.course_id === c.id).length;
      const pub = normalizedLessons.filter((x) => x.eff.course_id === c.id && x.eff.published).length;
      const enrolledCount = enrollments.filter((e) => e.course_id === c.id).length;
      return {
        id: c.id,
        short: categoryLabels[c.category] || c.title.split('·')[0].trim(),
        title: c.title,
        count,
        pub,
        enrolledCount,
      };
    });
    const maxCourseCount = Math.max(1, ...perCourse.map((c) => c.count));

    return {
      totalLessons,
      publishedLessons,
      readyCount,
      updatingCount,
      pendingCount,
      activeStudents,
      lockedStudents,
      totalEnrollments: enrollments.length,
      perCourse,
      maxCourseCount,
    };
  }, [normalizedLessons, users, courses, enrollments]);

  // Filtered lists
  const filteredLessons = useMemo(() => {
    const q = lessonSearch.trim().toLowerCase();
    return normalizedLessons.filter(({ eff }) => {
      if (lessonCourseFilter !== 'all' && eff.course_id !== lessonCourseFilter) return false;
      if (!q) return true;
      return (eff.title || '').toLowerCase().includes(q);
    });
  }, [normalizedLessons, lessonSearch, lessonCourseFilter]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return users.filter((u) => {
      if (userStatusFilter === 'active' && !u.active) return false;
      if (userStatusFilter === 'locked' && u.active) return false;
      if (!q) return true;
      return (
        (u.display_name || '').toLowerCase().includes(q) ||
        (u.id || '').toLowerCase().includes(q)
      );
    });
  }, [users, userSearch, userStatusFilter]);

  const filteredLogs = useMemo(() => {
    const q = logSearch.trim().toLowerCase();
    if (!q) return logs;
    return logs.filter((l) => {
      const actorName = users.find((u) => u.id === l.actor)?.display_name || l.actor || '';
      return (
        actorName.toLowerCase().includes(q) ||
        (l.action || '').toLowerCase().includes(q) ||
        (l.target || '').toLowerCase().includes(q)
      );
    });
  }, [logs, users, logSearch]);

  const mergedSchedules = useMemo(
    () => mergeScheduleItems(customSchedules, lessons.map(effectiveLesson), courses),
    [customSchedules, lessons, courses]
  );

  function handleAddSchedule(e) {
    e.preventDefault();
    if (!scheduleForm.title.trim() || !scheduleForm.scheduledAt) {
      setMessage('Vui lòng nhập tên lịch học và thời gian bắt đầu.');
      return;
    }
    const courseObj = courses.find((c) => c.id === scheduleForm.courseId);
    const { list } = addScheduleEvent({
      title: scheduleForm.title,
      courseId: scheduleForm.courseId,
      courseTitle: courseObj?.title || 'Toàn hệ thống',
      kind: scheduleForm.kind,
      scheduledAt: new Date(scheduleForm.scheduledAt).toISOString(),
      dueAt: scheduleForm.dueAt ? new Date(scheduleForm.dueAt).toISOString() : '',
      durationMin: Number(scheduleForm.durationMin) || 90,
      note: scheduleForm.note,
    });
    setCustomSchedules(list);
    setScheduleForm({
      title: '',
      courseId: scheduleForm.courseId,
      kind: scheduleForm.kind,
      scheduledAt: '',
      dueAt: '',
      durationMin: 90,
      note: '',
    });
    setMessage('Đã thêm lịch học mới.');
  }

  async function handleDeleteSchedule(item) {
    if (item.source === 'custom') {
      setCustomSchedules(deleteScheduleEvent(item.id));
      setMessage('Đã xóa lịch học.');
      return;
    }
    if (item.source === 'lesson' && item.lessonId) {
      if (!db) {
        setMessage('Lịch gắn từ bài học mẫu không thể sửa khi chưa kết nối database.');
        return;
      }
      const nextContent = {
        ...(item.lesson?.content || {}),
        scheduled_at: '',
        due_at: '',
      };
      await run(async () => {
        check(
          await db
            .from('lessons')
            .update({ content: nextContent })
            .eq('id', item.lessonId)
        );
        await refresh();
        setMessage('Đã gỡ lịch học khỏi buổi học.');
      });
    }
  }

  // Donut Ring math
  const ringTotal = Math.max(1, stats.totalLessons);
  const readyPct = Math.round((stats.readyCount / ringTotal) * 100);
  const updatingPct = Math.round((stats.updatingCount / ringTotal) * 100);
  const pendingPct = Math.max(0, 100 - readyPct - updatingPct);

  return (
    <div className="adm-shell">
      {/* TOP HEADER BAR */}
      <header className="adm-header">
        <div>
          <span className="eyebrow">TINEZMATHSPACE · ADMIN CONSOLE</span>
          <h1>Bảng điều khiển Quản trị</h1>
        </div>

        <div className="adm-header-actions">
          <button
            type="button"
            className="cta-secondary btn-sm"
            disabled={busy}
            onClick={() => run(() => act({}, 'sync-sheet'))}
          >
            ↻ Đồng bộ Sheet
          </button>
          <button
            type="button"
            className="cta-primary btn-sm"
            disabled={!courses.length}
            onClick={() =>
              setLessonEdit({
                course_id: courses[0]?.id,
                position: lessons.length,
                content: { ...emptyLesson, resources: [] },
              })
            }
          >
            + Thêm buổi học
          </button>
        </div>
      </header>

      {/* CLEAN PILL SUB-NAVIGATION */}
      <nav className="adm-tabs" aria-label="Điều hướng quản trị">
        {[
          ['overview', 'Tổng quan'],
          ['lessons', `Buổi học (${lessons.length})`],
          ['schedule', `Lịch học (${mergedSchedules.length})`],
          ['courses', `Khóa học (${courses.length})`],
          ['users', `Học sinh (${users.length})`],
          ['logs', 'Nhật ký'],
        ].map(([key, label]) => (
          <button
            key={key}
            type="button"
            className={`adm-tab ${tab === key ? 'active' : ''}`}
            onClick={() => setTab(key)}
          >
            {label}
          </button>
        ))}
      </nav>

      {message && (
        <div role="status" className="studio-info-pill success-pill">
          <span>{message}</span>
          <button
            type="button"
            className="demo-pill-close"
            aria-label="Đóng thông báo"
            onClick={() => setMessage('')}
          >
            ×
          </button>
        </div>
      )}

      {/* ==================== TAB 1: OVERVIEW (ANALYTICS BENTO) ==================== */}
      {tab === 'overview' && (
        <div className="adm-overview">
          {/* 4 KPI Cards */}
          <section className="adm-kpi-grid" aria-label="Chỉ số tổng quan">
            <article className="adm-kpi-card">
              <div className="adm-kpi-top">
                <span>Tổng buổi học</span>
                <span className="adm-delta ok mono-num">{stats.publishedLessons} xuất bản</span>
              </div>
              <strong className="mono-num">{String(stats.totalLessons).padStart(2, '0')}</strong>
              <small>{stats.readyCount} đã có bài · {stats.updatingCount} đang cập nhật</small>
            </article>

            <article className="adm-kpi-card">
              <div className="adm-kpi-top">
                <span>Khóa học đang mở</span>
                <span className="adm-delta blue mono-num">8 nhóm chuẩn</span>
              </div>
              <strong className="mono-num">{String(courses.length).padStart(2, '0')}</strong>
              <small>Toán 10–12, Vật lý 12, THPTQG &amp; V-ACT</small>
            </article>

            <article className="adm-kpi-card">
              <div className="adm-kpi-top">
                <span>Học sinh hoạt động</span>
                {stats.lockedStudents > 0 ? (
                  <span className="adm-delta warn mono-num">{stats.lockedStudents} bị khóa</span>
                ) : (
                  <span className="adm-delta ok mono-num">Ổn định</span>
                )}
              </div>
              <strong className="mono-num">{String(stats.activeStudents).padStart(2, '0')}</strong>
              <small>Tổng {users.length} tài khoản trong hệ thống</small>
            </article>

            <article className="adm-kpi-card dark">
              <div className="adm-kpi-top">
                <span>Lượt cấp quyền khóa</span>
                <span className="adm-delta dark-pill mono-num">RLS Active</span>
              </div>
              <strong className="mono-num">{String(stats.totalEnrollments).padStart(2, '0')}</strong>
              <small>Kiểm soát quyền đọc theo từng khóa học</small>
            </article>
          </section>

          {/* Charts Row: Bar Chart (65%) + Donut Status (35%) */}
          <section className="adm-charts-row">
            <div className="adm-panel">
              <div className="adm-panel-head">
                <div>
                  <h2>Phân bổ buổi học theo khóa</h2>
                  <small>Cột màu xanh Cobalt đánh dấu khóa có nhiều buổi học nhất</small>
                </div>
                <button type="button" className="link-inline-btn" onClick={() => setTab('courses')}>
                  Quản lý khóa →
                </button>
              </div>

              <div className="adm-bar-chart" role="img" aria-label="Biểu đồ số buổi học theo khóa">
                {stats.perCourse.map((c) => {
                  const pct = Math.max(10, Math.round((c.count / stats.maxCourseCount) * 100));
                  const isPeak = c.count === stats.maxCourseCount && c.count > 0;
                  return (
                    <div key={c.id} className="adm-bar-col" title={`${c.title}: ${c.count} buổi (${c.pub} xuất bản)`}>
                      <span className="adm-bar-val mono-num">{c.count}</span>
                      <div className="adm-bar-track">
                        <div
                          className={`adm-bar-fill ${isPeak ? 'is-peak' : ''}`}
                          style={{ height: `${pct}%` }}
                        />
                      </div>
                      <span className="adm-bar-label">{c.short}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="adm-panel">
              <div className="adm-panel-head">
                <div>
                  <h2>Trạng thái nội dung</h2>
                  <small>Tỉ lệ hoàn thiện buổi học toàn hệ thống</small>
                </div>
              </div>

              <div className="adm-donut-wrap">
                <div
                  className="adm-donut-ring"
                  style={{
                    background: `conic-gradient(#2563EB 0% ${readyPct}%, #F59E0B ${readyPct}% ${readyPct + updatingPct}%, #E2E8F0 ${readyPct + updatingPct}% 100%)`,
                  }}
                >
                  <div className="adm-donut-hole">
                    <strong className="mono-num">{readyPct}%</strong>
                    <span>Đã có bài</span>
                  </div>
                </div>

                <div className="adm-donut-legend">
                  <div>
                    <i className="dot-blue" />
                    <span>Đã có bài</span>
                    <strong className="mono-num">{stats.readyCount}</strong>
                  </div>
                  <div>
                    <i className="dot-amber" />
                    <span>Đang cập nhật</span>
                    <strong className="mono-num">{stats.updatingCount}</strong>
                  </div>
                  <div>
                    <i className="dot-slate" />
                    <span>Chưa có bài</span>
                    <strong className="mono-num">{stats.pendingCount}</strong>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Recent Audit Activity Table */}
          <section className="adm-panel">
            <div className="adm-panel-head">
              <div>
                <h2>Hoạt động quản trị gần đây</h2>
                <small>5 thao tác mới nhất được ghi nhận qua hệ thống</small>
              </div>
              <button type="button" className="link-inline-btn" onClick={() => setTab('logs')}>
                Xem tất cả ({logs.length}) →
              </button>
            </div>

            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Thời điểm (VN)</th>
                    <th>Người thao tác</th>
                    <th>Hành động</th>
                    <th>Đối tượng</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.slice(0, 5).map((l) => (
                    <tr key={l.id}>
                      <td className="mono-num muted-cell">
                        {new Date(l.created_at).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}
                      </td>
                      <td>
                        <strong>{users.find((u) => u.id === l.actor)?.display_name || l.actor}</strong>
                      </td>
                      <td>
                        <span className="adm-pill blue mono-num">{l.action}</span>
                      </td>
                      <td className="mono-num">{l.target}</td>
                    </tr>
                  ))}
                  {!logs.length && (
                    <tr>
                      <td colSpan={4} className="adm-empty-cell">Chưa có nhật ký hoạt động nào.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* ==================== TAB 2: LESSONS (TABLE + KANBAN BOARD) ==================== */}
      {tab === 'lessons' && (
        <section className="adm-panel">
          <div className="adm-toolbar">
            <div className="adm-toolbar-left">
              <input
                type="search"
                className="adm-search"
                value={lessonSearch}
                onChange={(e) => setLessonSearch(e.target.value)}
                placeholder="Tìm tên buổi học…"
              />
              <select
                className="adm-select"
                value={lessonCourseFilter}
                onChange={(e) => setLessonCourseFilter(e.target.value)}
              >
                <option value="all">Tất cả khóa học</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="adm-toolbar-right">
              <div className="segmented-toggle compact">
                <button
                  type="button"
                  className={lessonView === 'table' ? 'active' : ''}
                  onClick={() => setLessonView('table')}
                >
                  Bảng (Table)
                </button>
                <button
                  type="button"
                  className={lessonView === 'board' ? 'active' : ''}
                  onClick={() => setLessonView('board')}
                >
                  Kanban Board
                </button>
              </div>
              <button
                type="button"
                className="cta-primary btn-sm"
                disabled={!courses.length}
                onClick={() =>
                  setLessonEdit({
                    course_id: courses[0]?.id,
                    position: lessons.length,
                    content: { ...emptyLesson, resources: [] },
                  })
                }
              >
                + Thêm buổi học
              </button>
            </div>
          </div>

          {lessonView === 'table' ? (
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>STT</th>
                    <th>Nội dung buổi học</th>
                    <th>Khóa học</th>
                    <th>Trạng thái</th>
                    <th>Hiển thị</th>
                    <th className="text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLessons.map(({ raw, eff }, idx) => {
                    const courseObj = courses.find((c) => c.id === eff.course_id);
                    const hasOverride = raw.source === 'sheet' && Boolean(raw.override);
                    const statusTone =
                      eff.status === 'Đã có bài'
                        ? 'ok'
                        : eff.status === 'Đang cập nhật'
                          ? 'warn'
                          : 'neutral';
                    return (
                      <tr key={eff.id}>
                        <td>
                          <span className="adm-id-chip mono-num">
                            #{String((eff.position ?? idx) + 1).padStart(2, '0')}
                          </span>
                        </td>
                        <td>
                          <div className="adm-cell-title">
                            <strong>{eff.title}</strong>
                            <div className="adm-cell-sub">
                              <span>{eff.resources?.length || 0} tài nguyên</span>
                              {raw.source === 'sheet' && <span className="adm-mini-tag">Sheet</span>}
                              {hasOverride && <span className="adm-mini-tag warn">Có ghi đè</span>}
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className="adm-pill blue">
                            {courseObj ? categoryLabels[courseObj.category] || courseObj.title : eff.course_id}
                          </span>
                        </td>
                        <td>
                          <span className={`adm-pill ${statusTone}`}>{eff.status}</span>
                        </td>
                        <td>
                          <span className={`adm-pill ${eff.published ? 'ok' : 'neutral'}`}>
                            {eff.published ? 'Đã xuất bản' : 'Bản nháp'}
                          </span>
                        </td>
                        <td className="text-right">
                          <div className="adm-row-actions">
                            <button
                              type="button"
                              className="ribbon-btn"
                              onClick={() => setLessonEdit(raw)}
                            >
                              Sửa
                            </button>
                            {hasOverride && (
                              <button
                                type="button"
                                className="ribbon-btn"
                                disabled={busy}
                                onClick={() =>
                                  run(() => act({ action: 'clearOverride', id: raw.id }))
                                }
                              >
                                Khôi phục Sheet
                              </button>
                            )}
                            {raw.source === 'manual' && (
                              <button
                                type="button"
                                className="btn-danger-ghost"
                                disabled={busy}
                                onClick={() => {
                                  if (
                                    confirm(
                                      'Xóa buổi học này? Ghi chú và tiến độ liên quan cũng bị xóa.'
                                    )
                                  ) {
                                    run(() => act({ action: 'deleteLesson', id: raw.id }));
                                  }
                                }}
                              >
                                Xóa
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {!filteredLessons.length && (
                    <tr>
                      <td colSpan={6} className="adm-empty-cell">
                        Không có buổi học nào khớp bộ lọc.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            /* KANBAN BOARD VIEW (Inspired by Reference Image 1) */
            <div className="adm-kanban-grid">
              {[
                { key: 'Chưa có bài', dot: 'dot-slate' },
                { key: 'Đang cập nhật', dot: 'dot-amber' },
                { key: 'Đã có bài', dot: 'dot-blue' },
              ].map((col) => {
                const colItems = filteredLessons.filter((x) => x.eff.status === col.key);
                return (
                  <div key={col.key} className="adm-kanban-col">
                    <div className="adm-kanban-head">
                      <span className="adm-kanban-title">
                        <i className={col.dot} />
                        <strong>{col.key}</strong>
                      </span>
                      <span className="mono-num adm-kanban-count">{colItems.length}</span>
                    </div>
                    <div className="adm-kanban-cards">
                      {colItems.map(({ raw, eff }) => {
                        const courseObj = courses.find((c) => c.id === eff.course_id);
                        return (
                          <article
                            key={eff.id}
                            className="adm-kanban-card"
                            onClick={() => setLessonEdit(raw)}
                          >
                            <div className="adm-kanban-tags">
                              <span className="adm-pill blue">
                                {courseObj ? categoryLabels[courseObj.category] || courseObj.title : eff.course_id}
                              </span>
                              <span className={`adm-pill ${eff.published ? 'ok' : 'neutral'}`}>
                                {eff.published ? 'Xuất bản' : 'Nháp'}
                              </span>
                            </div>
                            <h4>{eff.title}</h4>
                            <div className="adm-kanban-foot">
                              <span className="mono-num">{eff.resources?.length || 0} tài nguyên</span>
                              <span className="link-inline-btn">Chỉnh sửa →</span>
                            </div>
                          </article>
                        );
                      })}
                      {!colItems.length && <p className="adm-kanban-empty">Trống</p>}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* ==================== TAB 3: COURSES ==================== */}
      {tab === 'courses' && (
        <section className="adm-panel">
          <div className="adm-toolbar">
            <div>
              <h2>Danh sách Khóa học ({courses.length})</h2>
              <small>Mỗi khóa có nhóm màu và danh sách buổi học riêng biệt</small>
            </div>
            <button
              type="button"
              className="cta-primary btn-sm"
              onClick={() => setCourseEdit({ id: '', title: '', category: '11', description: '' })}
            >
              + Thêm khóa học
            </button>
          </div>

          <div className="adm-courses-grid">
            {courses.map((c) => {
              const cStats = stats.perCourse.find((x) => x.id === c.id) || {
                count: 0,
                pub: 0,
                enrolledCount: 0,
              };
              const pct = cStats.count ? Math.round((cStats.pub / cStats.count) * 100) : 0;
              return (
                <article key={c.id} className="adm-course-card">
                  <div className="adm-course-head">
                    <span className="adm-pill blue">{categoryLabels[c.category] || c.category}</span>
                    <span className="adm-id-chip mono-num">{c.id}</span>
                  </div>
                  <h3>{c.title}</h3>
                  <p>{c.description || 'Chưa có mô tả cho khóa học này.'}</p>

                  <div className="adm-course-progress">
                    <div>
                      <span>Tỉ lệ xuất bản</span>
                      <strong className="mono-num">{pct}%</strong>
                    </div>
                    <div className="adm-progress-track">
                      <span style={{ width: `${pct}%` }} />
                    </div>
                  </div>

                  <div className="adm-course-foot">
                    <small className="mono-num">
                      {cStats.count} buổi · {cStats.enrolledCount} học sinh
                    </small>
                    <div className="adm-row-actions">
                      <button type="button" className="ribbon-btn" onClick={() => setCourseEdit(c)}>
                        Sửa
                      </button>
                      <button
                        type="button"
                        className="btn-danger-ghost"
                        disabled={busy}
                        onClick={() => {
                          if (
                            confirm(
                              `Xóa ${c.title}? TẤT CẢ buổi học, quyền học và tiến độ thuộc khóa này sẽ bị xóa.`
                            )
                          ) {
                            run(() => act({ action: 'deleteCourse', id: c.id }));
                          }
                        }}
                      >
                        Xóa
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* ==================== TAB: SCHEDULE MANAGER ==================== */}
      {tab === 'schedule' && (
        <section className="adm-panel">
          <div className="adm-panel-head">
            <div>
              <strong>Quản lý Lịch học &amp; Hạn bài tập</strong>
              <small>Thêm hoặc xóa lịch học Live, lịch thi thử và hạn bài tập hiển thị ở tab Lịch học.</small>
            </div>
            <span className="mini-chip mono-num">{mergedSchedules.length} lịch</span>
          </div>

          <form className="adm-schedule-form" onSubmit={handleAddSchedule}>
            <div className="adm-schedule-grid">
              <Field
                label="Tên buổi học / Sự kiện *"
                placeholder="VD: Live Chữa Đề Hàm Số — Ca 19h30"
                value={scheduleForm.title}
                onChange={(e) => setScheduleForm({ ...scheduleForm, title: e.target.value })}
              />
              <label className="studio-field">
                <span>Khóa học</span>
                <select
                  value={scheduleForm.courseId}
                  onChange={(e) => setScheduleForm({ ...scheduleForm, courseId: e.target.value })}
                >
                  <option value="">Toàn hệ thống</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </label>
              <label className="studio-field">
                <span>Phân loại</span>
                <select
                  value={scheduleForm.kind}
                  onChange={(e) => setScheduleForm({ ...scheduleForm, kind: e.target.value })}
                >
                  <option value="live">Buổi học Live</option>
                  <option value="exam">Thi thử / Đề</option>
                  <option value="homework">Hạn bài tập</option>
                  <option value="review">Ôn tập</option>
                </select>
              </label>
              <Field
                label="Thời gian bắt đầu *"
                type="datetime-local"
                value={scheduleForm.scheduledAt}
                onChange={(e) => setScheduleForm({ ...scheduleForm, scheduledAt: e.target.value })}
              />
              <Field
                label="Thời lượng (phút)"
                type="number"
                min="15"
                step="15"
                value={scheduleForm.durationMin}
                onChange={(e) => setScheduleForm({ ...scheduleForm, durationMin: e.target.value })}
              />
              <Field
                label="Ghi chú / Link phòng học"
                placeholder="VD: Zoom ID 812... hoặc Chuẩn bị trước đề số 3"
                value={scheduleForm.note}
                onChange={(e) => setScheduleForm({ ...scheduleForm, note: e.target.value })}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '12px' }}>
              <button type="submit" className="cta-primary btn-sm">
                + Thêm vào lịch học
              </button>
            </div>
          </form>

          <div className="adm-table-wrap" style={{ marginTop: '16px' }}>
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Thời gian</th>
                  <th>Sự kiện</th>
                  <th>Khóa học</th>
                  <th>Phân loại</th>
                  <th className="text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {mergedSchedules.map((item) => {
                  const meta = SCHEDULE_KINDS[item.kind] || SCHEDULE_KINDS.lesson;
                  return (
                    <tr key={item.id}>
                      <td className="mono-num">
                        {item.scheduledAt
                          ? new Date(item.scheduledAt).toLocaleString('vi-VN', {
                              timeZone: 'Asia/Ho_Chi_Minh',
                              dateStyle: 'short',
                              timeStyle: 'short',
                            })
                          : '—'}
                      </td>
                      <td>
                        <strong>{item.title}</strong>
                        {item.note && (
                          <div style={{ fontSize: '0.78rem', color: '#64748B', marginTop: '2px' }}>
                            {item.note}
                          </div>
                        )}
                      </td>
                      <td>{item.courseTitle}</td>
                      <td>
                        <span
                          className="sch-kind-pill"
                          style={{ color: meta.color, background: meta.bg }}
                        >
                          {meta.label}
                        </span>
                      </td>
                      <td className="text-right">
                        <button
                          type="button"
                          className="btn-danger-ghost"
                          onClick={() => handleDeleteSchedule(item)}
                        >
                          Xóa
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {!mergedSchedules.length && (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', color: '#64748B', padding: '24px' }}>
                      Chưa có lịch học nào. Hãy thêm lịch ở biểu mẫu phía trên.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ==================== TAB 4: USERS ==================== */}
      {tab === 'users' && (
        <section className="adm-panel">
          <div className="adm-toolbar">
            <div className="adm-toolbar-left">
              <input
                type="search"
                className="adm-search"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Tìm tên học sinh hoặc ID…"
              />
              <div className="segmented-toggle compact">
                {[
                  ['all', 'Tất cả'],
                  ['active', 'Hoạt động'],
                  ['locked', 'Đã khóa'],
                ].map(([k, lbl]) => (
                  <button
                    key={k}
                    type="button"
                    className={userStatusFilter === k ? 'active' : ''}
                    onClick={() => setUserStatusFilter(k)}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              className="cta-primary btn-sm"
              onClick={() => setCreateUserOpen(true)}
            >
              + Cấp tài khoản mới
            </button>
          </div>

          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Học sinh</th>
                  <th>Vai trò</th>
                  <th>Khóa học được cấp</th>
                  <th>Trạng thái</th>
                  <th className="text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((u) => {
                  const userCourses = enrollments
                    .filter((e) => e.user_id === u.id)
                    .map((e) => courses.find((c) => c.id === e.course_id))
                    .filter(Boolean);
                  const initial = (u.display_name || 'U').trim()[0].toUpperCase();
                  return (
                    <tr key={u.id}>
                      <td>
                        <div className="adm-user-cell">
                          <span className="adm-avatar">{initial}</span>
                          <div>
                            <strong>{u.display_name || 'Chưa đặt tên'}</strong>
                            <small className="mono-num">{u.id.slice(0, 12)}…</small>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className={`adm-pill ${u.role === 'admin' ? 'violet' : 'neutral'}`}>
                          {u.role === 'admin' ? 'Admin' : 'Học sinh'}
                        </span>
                      </td>
                      <td>
                        <div className="adm-course-chips">
                          {userCourses.length ? (
                            userCourses.map((c) => (
                              <span key={c.id} className="adm-pill blue">
                                {categoryLabels[c.category] || c.id}
                              </span>
                            ))
                          ) : (
                            <small>Chưa cấp khóa</small>
                          )}
                        </div>
                      </td>
                      <td>
                        <span className={`adm-pill ${u.active ? 'ok' : 'err'}`}>
                          {u.active ? 'Đang hoạt động' : 'Đã khóa'}
                        </span>
                      </td>
                      <td className="text-right">
                        <button
                          type="button"
                          className="ribbon-btn"
                          onClick={() => setManageUser(u)}
                        >
                          Phân quyền &amp; Mật khẩu
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {!filteredUsers.length && (
                  <tr>
                    <td colSpan={5} className="adm-empty-cell">
                      Không tìm thấy tài khoản nào.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ==================== TAB 5: AUDIT LOGS ==================== */}
      {tab === 'logs' && (
        <section className="adm-panel">
          <div className="adm-toolbar">
            <div>
              <h2>100 hoạt động gần nhất</h2>
              <small>
                Ghi nhận thao tác qua website. Xem thêm Auth Audit Logs trong Supabase để kiểm tra đăng nhập thất bại.
              </small>
            </div>
            <input
              type="search"
              className="adm-search"
              value={logSearch}
              onChange={(e) => setLogSearch(e.target.value)}
              placeholder="Lọc theo tên, hành động, đối tượng…"
            />
          </div>

          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Thời điểm (VN)</th>
                  <th>Người thao tác</th>
                  <th>Hành động</th>
                  <th>Đối tượng</th>
                </tr>
              </thead>
              <tbody>
                {filteredLogs.map((l) => (
                  <tr key={l.id}>
                    <td className="mono-num muted-cell">
                      {new Date(l.created_at).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}
                    </td>
                    <td>
                      <strong>{users.find((u) => u.id === l.actor)?.display_name || l.actor}</strong>
                    </td>
                    <td>
                      <span className="adm-pill blue mono-num">{l.action}</span>
                    </td>
                    <td className="mono-num">{l.target}</td>
                  </tr>
                ))}
                {!filteredLogs.length && (
                  <tr>
                    <td colSpan={4} className="adm-empty-cell">Chưa có hoạt động nào.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ==================== MODAL: LESSON EDITOR ==================== */}
      {lessonEdit && (
        <LessonModal
          key={lessonEdit.id || 'new'}
          lesson={lessonEdit}
          courses={courses}
          busy={busy}
          close={() => setLessonEdit(null)}
          save={(body) =>
            run(async () => {
              await act(body);
              setLessonEdit(null);
            })
          }
        />
      )}

      {/* ==================== MODAL: COURSE EDITOR ==================== */}
      {courseEdit && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div className="modal-head">
              <div>
                <span className="eyebrow">KHÓA HỌC</span>
                <h2>{courses.some((c) => c.id === courseEdit.id) ? 'Chỉnh sửa khóa học' : 'Thêm khóa học mới'}</h2>
              </div>
              <button type="button" className="icon-close-btn" onClick={() => setCourseEdit(null)}>×</button>
            </div>
            <form
              className="formula-form"
              onSubmit={(e) => {
                e.preventDefault();
                run(async () => {
                  await act({ action: 'saveCourse', ...courseEdit });
                  setCourseEdit(null);
                });
              }}
            >
              <Field
                label="ID khóa (chữ thường, số, dấu gạch ngang)"
                value={courseEdit.id}
                disabled={courses.some((c) => c.id === courseEdit.id)}
                required
                onChange={(e) => setCourseEdit({ ...courseEdit, id: e.target.value })}
              />
              <Field
                label="Tên khóa học"
                value={courseEdit.title}
                required
                onChange={(e) => setCourseEdit({ ...courseEdit, title: e.target.value })}
              />
              <label className="studio-field">
                <span>Nhóm khóa học</span>
                <select
                  value={courseEdit.category}
                  onChange={(e) => setCourseEdit({ ...courseEdit, category: e.target.value })}
                >
                  {categories.map((x) => (
                    <option key={x} value={x}>
                      {categoryLabels[x]}
                    </option>
                  ))}
                </select>
              </label>
              <Field
                label="Mô tả ngắn"
                value={courseEdit.description || ''}
                onChange={(e) => setCourseEdit({ ...courseEdit, description: e.target.value })}
              />
              <div className="modal-actions">
                <button type="button" className="cta-secondary" onClick={() => setCourseEdit(null)}>
                  Hủy
                </button>
                <button className="cta-primary" disabled={busy}>
                  {busy ? 'Đang lưu…' : 'Lưu khóa học'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL: CREATE USER ==================== */}
      {createUserOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div className="modal-head">
              <div>
                <span className="eyebrow">CẤP TÀI KHOẢN</span>
                <h2>Tạo tài khoản học sinh mới</h2>
              </div>
              <button type="button" className="icon-close-btn" onClick={() => setCreateUserOpen(false)}>×</button>
            </div>
            <form
              className="formula-form"
              onSubmit={(e) => {
                e.preventDefault();
                const form = e.currentTarget;
                const f = new FormData(form);
                run(async () => {
                  await act({
                    action: 'createUser',
                    name: f.get('name'),
                    email: f.get('email'),
                    password: f.get('password'),
                  });
                  form.reset();
                  setCreateUserOpen(false);
                });
              }}
            >
              <Field name="name" label="Tên học sinh" required />
              <Field name="email" label="Email đăng nhập" type="email" required />
              <Field
                name="password"
                label="Mật khẩu ban đầu (từ 12 ký tự cho production)"
                type="password"
                autoComplete="new-password"
                minLength={6}
                required
              />
              <small>
                Mật khẩu không được lưu trong hồ sơ hoặc nhật ký. Gửi riêng cho học sinh, rồi yêu cầu đổi mật khẩu.
              </small>
              <div className="modal-actions">
                <button type="button" className="cta-secondary" onClick={() => setCreateUserOpen(false)}>
                  Hủy
                </button>
                <button className="cta-primary" disabled={busy}>
                  {busy ? 'Đang tạo…' : 'Tạo tài khoản'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL: MANAGE USER (ENROLL + LOCK + RESET PASSWORD) ==================== */}
      {manageUser && (
        <UserManageModal
          key={manageUser.id}
          user={users.find((x) => x.id === manageUser.id) || manageUser}
          courses={courses}
          enrolled={enrollments.filter((e) => e.user_id === manageUser.id).map((e) => e.course_id)}
          busy={busy}
          act={(b) => run(() => act(b))}
          close={() => setManageUser(null)}
        />
      )}
    </div>
  );
}

function UserManageModal({ user: u, courses, enrolled, busy, act, close }) {
  const [selected, setSelected] = useState(enrolled);
  const [password, setPassword] = useState('');

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-card wide">
        <div className="modal-head">
          <div>
            <span className="eyebrow">QUẢN LÝ HỌC SINH</span>
            <h2>{u.display_name || 'Học sinh chưa có tên'}</h2>
            <small className="mono-num">
              {u.id} · {u.role} · {u.active ? 'Đang hoạt động' : 'Đã khóa'}
            </small>
          </div>
          <button type="button" className="icon-close-btn" onClick={close}>×</button>
        </div>

        <div className="adm-modal-section">
          <strong>Quyền truy cập khóa học</strong>
          <div className="adm-enroll-grid">
            {courses.map((c) => (
              <label key={c.id} className={`adm-enroll-check ${selected.includes(c.id) ? 'checked' : ''}`}>
                <input
                  type="checkbox"
                  checked={selected.includes(c.id)}
                  onChange={(e) =>
                    setSelected(
                      e.target.checked ? [...selected, c.id] : selected.filter((x) => x !== c.id)
                    )
                  }
                />
                <span>{c.title}</span>
              </label>
            ))}
          </div>
          <div className="modal-actions">
            {u.role !== 'admin' && (
              <button
                type="button"
                className="btn-danger-ghost"
                disabled={busy}
                onClick={() => act({ action: 'lockUser', id: u.id, active: !u.active })}
              >
                {u.active ? 'Khóa tài khoản' : 'Mở khóa tài khoản'}
              </button>
            )}
            <button
              type="button"
              className="cta-primary btn-sm"
              disabled={busy}
              onClick={() => act({ action: 'enroll', id: u.id, courses: selected })}
            >
              Lưu quyền khóa học
            </button>
          </div>
        </div>

        {u.role !== 'admin' && (
          <form
            className="adm-modal-section"
            onSubmit={(e) => {
              e.preventDefault();
              if (confirm('Đặt mật khẩu mới cho học sinh này?')) {
                act({ action: 'resetPassword', id: u.id, password });
                setPassword('');
              }
            }}
          >
            <strong>Đặt lại mật khẩu</strong>
            <div className="adm-reset-row">
              <input
                type="password"
                autoComplete="new-password"
                minLength={6}
                required
                placeholder="Nhập mật khẩu mới…"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button className="cta-secondary btn-sm" disabled={busy}>
                Đặt lại mật khẩu
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

function LessonModal({ lesson, courses, busy, save, close }) {
  const [content, setContent] = useState(() => {
    const l = effectiveLesson(lesson);
    return { ...emptyLesson, ...(lesson.override || lesson.content), title: l.title };
  });
  const [course, setCourse] = useState(lesson.course_id);
  const [position, setPosition] = useState(lesson.position || 0);
  const update = (k, v) => setContent({ ...content, [k]: v });

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-card wide">
        <div className="modal-head">
          <div>
            <span className="eyebrow">BUỔI HỌC</span>
            <h2>{lesson.id ? 'Chỉnh sửa buổi học' : 'Thêm buổi học mới'}</h2>
          </div>
          <button type="button" className="icon-close-btn" onClick={close}>×</button>
        </div>

        <form
          className="formula-form"
          onSubmit={(e) => {
            e.preventDefault();
            save({ action: 'saveLesson', id: lesson.id, course_id: course, position, content });
          }}
        >
          <div className="formula-form-grid">
            <label className="studio-field grow">
              <span>Khóa học</span>
              <select
                value={course}
                disabled={lesson.source === 'sheet'}
                onChange={(e) => setCourse(e.target.value)}
              >
                {courses.map((c) => (
                  <option value={c.id} key={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </label>
            <Field
              label="Thứ tự"
              type="number"
              disabled={lesson.source === 'sheet'}
              value={position}
              onChange={(e) => setPosition(Number(e.target.value))}
            />
          </div>

          <Field
            label="Nội dung bài học"
            value={content.title}
            required
            onChange={(e) => update('title', e.target.value)}
          />

          <div className="formula-form-grid">
            <label className="studio-field">
              <span>Trạng thái</span>
              <select value={content.status} onChange={(e) => update('status', e.target.value)}>
                {['Đã có bài', 'Đang cập nhật', 'Chưa có bài'].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <Field
              label="Ngày học (ISO, VD: 2026-12-01T19:30:00+07:00)"
              value={content.scheduled_at || ''}
              onChange={(e) => update('scheduled_at', e.target.value)}
            />
            <Field
              label="Hạn nộp (ISO có múi giờ)"
              value={content.due_at || ''}
              onChange={(e) => update('due_at', e.target.value)}
            />
          </div>

          <label className="studio-field">
            <span>Ghi chú giáo viên</span>
            <textarea
              rows={3}
              value={content.notes || ''}
              onChange={(e) => update('notes', e.target.value)}
            />
          </label>

          <div className="adm-modal-section">
            <div className="adm-res-head">
              <strong>Video, tài liệu &amp; liên kết ({content.resources.length})</strong>
              <button
                type="button"
                className="ribbon-btn"
                onClick={() =>
                  update('resources', [
                    ...content.resources,
                    { kind: 'record', label: nextName(content.resources, 'record'), url: '' },
                  ])
                }
              >
                + Thêm tài nguyên
              </button>
            </div>

            {content.resources.map((r, i) => (
              <div className="adm-res-row" key={i}>
                <select
                  aria-label={`Loại tài nguyên ${i + 1}`}
                  value={r.kind}
                  onChange={(e) =>
                    update(
                      'resources',
                      content.resources.map((x, j) =>
                        j === i
                          ? {
                              ...x,
                              kind: e.target.value,
                              label:
                                !x.label || autoName(x.label, x.kind)
                                  ? nextName(content.resources, e.target.value, i)
                                  : x.label,
                            }
                          : x
                      )
                    )
                  }
                >
                  {Object.entries(kinds).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
                <input
                  aria-label={`Tên tài nguyên ${i + 1}`}
                  value={r.label}
                  placeholder="Tên hiển thị"
                  required
                  onChange={(e) =>
                    update(
                      'resources',
                      content.resources.map((x, j) => (j === i ? { ...x, label: e.target.value } : x))
                    )
                  }
                />
                <input
                  aria-label={`Link tài nguyên ${i + 1}`}
                  type="url"
                  value={r.url}
                  placeholder="https://…"
                  required
                  onChange={(e) =>
                    update(
                      'resources',
                      content.resources.map((x, j) => (j === i ? { ...x, url: e.target.value } : x))
                    )
                  }
                />
                <button
                  type="button"
                  className="btn-danger-ghost"
                  onClick={() => update('resources', content.resources.filter((_, j) => j !== i))}
                >
                  ×
                </button>
              </div>
            ))}
          </div>

          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={Boolean(content.published)}
              onChange={(e) => update('published', e.target.checked)}
            />
            <span>Xuất bản cho học sinh đã được cấp khóa</span>
          </label>

          <div className="modal-actions">
            <button type="button" className="cta-secondary" onClick={close}>
              Hủy
            </button>
            <button className="cta-primary" disabled={busy}>
              {busy ? 'Đang lưu…' : 'Lưu buổi học'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
