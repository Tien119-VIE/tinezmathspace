// TinezMathSpace — Interactive Schedule & Calendar View (Monthly Grid + Chronological Timeline)
import React, { useMemo, useState } from 'react';
import { SCHEDULE_KINDS } from './scheduleStorage';

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

function toLocalDateKey(isoOrDate) {
  const d = isoOrDate instanceof Date ? isoOrDate : new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatTimeVN(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatDayVN(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
  });
}

export function ScheduleView({ items = [], courses = [], onOpenLesson, isAdmin, onGoAdminSchedule }) {
  const today = new Date();
  const todayKey = toLocalDateKey(today);

  const [cursor, setCursor] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [selectedDay, setSelectedDay] = useState('');
  const [kindFilter, setKindFilter] = useState('all');
  const [courseFilter, setCourseFilter] = useState('all');

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (kindFilter !== 'all' && item.kind !== kindFilter) return false;
      if (courseFilter !== 'all' && item.courseId !== courseFilter) return false;
      return true;
    });
  }, [items, kindFilter, courseFilter]);

  const itemsByDay = useMemo(() => {
    const map = new Map();
    for (const item of filteredItems) {
      const k = toLocalDateKey(item.scheduledAt || item.dueAt);
      if (!k) continue;
      if (!map.has(k)) map.set(k, []);
      map.get(k).push(item);
    }
    return map;
  }, [filteredItems]);

  const stats = useMemo(() => {
    const nowMs = Date.now();
    let upcoming = 0;
    let todayCount = 0;
    for (const item of filteredItems) {
      const k = toLocalDateKey(item.scheduledAt);
      if (k === todayKey) todayCount++;
      const t = new Date(item.scheduledAt).getTime();
      if (!Number.isNaN(t) && t >= nowMs - 3600 * 1000) upcoming++;
    }
    return { total: filteredItems.length, upcoming, todayCount };
  }, [filteredItems, todayKey]);

  const calendarCells = useMemo(() => {
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const firstDay = new Date(year, month, 1);
    const startOffset = (firstDay.getDay() + 6) % 7; // Monday = 0
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells = [];

    for (let i = 0; i < startOffset; i++) {
      cells.push({ empty: true, key: `pad-${i}` });
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const d = new Date(year, month, day);
      const dateKey = toLocalDateKey(d);
      cells.push({
        empty: false,
        day,
        dateKey,
        isToday: dateKey === todayKey,
        events: itemsByDay.get(dateKey) || [],
      });
    }
    return cells;
  }, [cursor, itemsByDay, todayKey]);

  const timelineGroups = useMemo(() => {
    const visible = selectedDay
      ? filteredItems.filter((item) => toLocalDateKey(item.scheduledAt) === selectedDay)
      : filteredItems;

    const nowMs = Date.now();
    const todayList = [];
    const upcomingList = [];
    const pastList = [];

    for (const item of visible) {
      const key = toLocalDateKey(item.scheduledAt);
      const ms = new Date(item.scheduledAt).getTime();
      if (key === todayKey) todayList.push(item);
      else if (!Number.isNaN(ms) && ms >= nowMs) upcomingList.push(item);
      else pastList.push(item);
    }

    return { todayList, upcomingList, pastList: pastList.slice(-6).reverse() };
  }, [filteredItems, selectedDay, todayKey]);

  const monthLabel = `Tháng ${cursor.getMonth() + 1}, ${cursor.getFullYear()}`;

  return (
    <div className="sch-shell">
      {/* Top KPI & Filter Strip */}
      <div className="sch-top-bar">
        <div className="sch-kpi-pills">
          <div className="sch-kpi-pill is-primary">
            <span className="mono-num">{stats.upcoming}</span>
            <small>Sắp diễn ra</small>
          </div>
          <div className="sch-kpi-pill">
            <span className="mono-num">{stats.todayCount}</span>
            <small>Hôm nay</small>
          </div>
          <div className="sch-kpi-pill">
            <span className="mono-num">{stats.total}</span>
            <small>Tổng lịch</small>
          </div>
        </div>

        <div className="sch-filters">
          <div className="sch-kind-pills" role="group" aria-label="Lọc theo loại lịch">
            {[
              ['all', 'Tất cả'],
              ['live', 'Buổi học Live'],
              ['exam', 'Thi thử'],
              ['homework', 'Hạn bài tập'],
              ['lesson', 'Bài giảng'],
            ].map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                className={`sch-filter-chip ${kindFilter === k ? 'active' : ''}`}
                onClick={() => setKindFilter(k)}
              >
                {lbl}
              </button>
            ))}
          </div>

          <select
            className="sch-course-select"
            aria-label="Lọc theo khóa học"
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
          >
            <option value="all">Tất cả khóa học</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>

          {isAdmin && onGoAdminSchedule && (
            <button type="button" className="cta-primary btn-sm" onClick={onGoAdminSchedule}>
              + Quản lý lịch học
            </button>
          )}
        </div>
      </div>

      {/* Main Bento Split: Calendar Grid + Timeline Cards */}
      <div className="sch-bento-grid">
        {/* Left: Monthly Calendar */}
        <section className="sch-calendar-card" aria-label="Lịch tháng">
          <div className="sch-cal-header">
            <div className="sch-cal-title">
              <h3>{monthLabel}</h3>
              <span className="sch-tz-pill">UTC+7</span>
            </div>
            <div className="sch-cal-nav">
              <button
                type="button"
                className="ribbon-btn"
                onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}
                aria-label="Tháng trước"
              >
                ←
              </button>
              <button
                type="button"
                className="ribbon-btn"
                onClick={() => {
                  setCursor(new Date(today.getFullYear(), today.getMonth(), 1));
                  setSelectedDay('');
                }}
              >
                Hôm nay
              </button>
              <button
                type="button"
                className="ribbon-btn"
                onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}
                aria-label="Tháng sau"
              >
                →
              </button>
            </div>
          </div>

          <div className="sch-cal-weekdays">
            {WEEKDAYS.map((w) => (
              <span key={w}>{w}</span>
            ))}
          </div>

          <div className="sch-cal-days">
            {calendarCells.map((cell) => {
              if (cell.empty) return <div key={cell.key} className="sch-cal-cell is-empty" />;
              const isSelected = selectedDay === cell.dateKey;
              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  className={`sch-cal-cell ${cell.isToday ? 'is-today' : ''} ${isSelected ? 'is-selected' : ''} ${cell.events.length ? 'has-events' : ''}`}
                  onClick={() => setSelectedDay(isSelected ? '' : cell.dateKey)}
                >
                  <span className="sch-day-num mono-num">{cell.day}</span>
                  {cell.events.length > 0 && (
                    <div className="sch-day-dots">
                      {cell.events.slice(0, 3).map((ev) => {
                        const meta = SCHEDULE_KINDS[ev.kind] || SCHEDULE_KINDS.lesson;
                        return (
                          <span
                            key={ev.id}
                            className="sch-day-dot"
                            style={{ background: meta.color }}
                            title={ev.title}
                          />
                        );
                      })}
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          <div className="sch-cal-legend">
            {Object.entries(SCHEDULE_KINDS).map(([k, meta]) => (
              <span key={k} className="sch-legend-item">
                <i style={{ background: meta.color }} />
                {meta.label}
              </span>
            ))}
          </div>
        </section>

        {/* Right: Chronological Timeline */}
        <section className="sch-timeline-col" aria-label="Danh sách lịch học">
          <div className="sch-timeline-head">
            <div>
              <strong>
                {selectedDay
                  ? `Lịch ngày ${selectedDay.split('-').reverse().join('/')}`
                  : 'Dòng thời gian học tập'}
              </strong>
              <small>Nhấn vào ngày trên lịch để lọc hoặc vào thẳng bài học</small>
            </div>
            {selectedDay && (
              <button type="button" className="ribbon-btn" onClick={() => setSelectedDay('')}>
                Xem tất cả
              </button>
            )}
          </div>

          {!timelineGroups.todayList.length &&
            !timelineGroups.upcomingList.length &&
            !timelineGroups.pastList.length && (
              <div className="empty">
                {selectedDay
                  ? 'Không có lịch học nào trong ngày đã chọn.'
                  : 'Chưa có lịch học nào. Giáo viên có thể thêm lịch trong mục Quản trị → Lịch học.'}
              </div>
            )}

          {timelineGroups.todayList.length > 0 && (
            <TimelineSection
              title="Hôm nay"
              accent="#2563EB"
              items={timelineGroups.todayList}
              onOpenLesson={onOpenLesson}
            />
          )}

          {timelineGroups.upcomingList.length > 0 && (
            <TimelineSection
              title="Sắp tới"
              accent="#059669"
              items={timelineGroups.upcomingList}
              onOpenLesson={onOpenLesson}
            />
          )}

          {timelineGroups.pastList.length > 0 && (
            <TimelineSection
              title="Đã diễn ra gần đây"
              accent="#64748B"
              items={timelineGroups.pastList}
              onOpenLesson={onOpenLesson}
              muted
            />
          )}
        </section>
      </div>
    </div>
  );
}

function TimelineSection({ title, accent, items, onOpenLesson, muted }) {
  return (
    <div className={`sch-group ${muted ? 'is-muted' : ''}`}>
      <div className="sch-group-label">
        <span className="sch-group-dot" style={{ background: accent }} />
        <strong>{title}</strong>
        <span className="mono-num">({items.length})</span>
      </div>
      <div className="sch-cards-stack">
        {items.map((item) => {
          const meta = SCHEDULE_KINDS[item.kind] || SCHEDULE_KINDS.lesson;
          return (
            <article key={item.id} className="sch-event-card">
              <div className="sch-event-time mono-num">
                <strong>{formatTimeVN(item.scheduledAt) || '--:--'}</strong>
                <span>{formatDayVN(item.scheduledAt)}</span>
              </div>
              <div className="sch-event-body">
                <div className="sch-event-badges">
                  <span
                    className="sch-kind-pill"
                    style={{ color: meta.color, background: meta.bg }}
                  >
                    {meta.label}
                  </span>
                  <span className="sch-course-pill">{item.courseTitle}</span>
                  {item.durationMin ? (
                    <span className="sch-dur-pill mono-num">{item.durationMin} phút</span>
                  ) : null}
                </div>
                <h4>{item.title}</h4>
                {item.note && <p className="sch-event-note">{item.note}</p>}
                {item.dueAt && item.dueAt !== item.scheduledAt && (
                  <small className="sch-due-line mono-num">
                    Hạn nộp: {formatTimeVN(item.dueAt)} · {formatDayVN(item.dueAt)}
                  </small>
                )}
              </div>
              {item.lesson && onOpenLesson && (
                <button
                  type="button"
                  className="sch-enter-btn"
                  onClick={() => onOpenLesson(item.lesson)}
                >
                  Vào bài →
                </button>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
