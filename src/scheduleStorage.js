// TinezMathSpace — Schedule Storage & Unified Event Merger (localStorage-backed, Supabase-ready)

const STORAGE_KEY = 'tinez_schedule_events_v1';
export const SCHEDULE_UPDATED_EVENT = 'tinez-schedule-updated';

export const SCHEDULE_KINDS = {
  live: { label: 'Buổi học Live', color: '#2563EB', bg: '#EFF6FF' },
  exam: { label: 'Thi thử / Đề', color: '#7C3AED', bg: '#F5F3FF' },
  homework: { label: 'Hạn bài tập', color: '#D97706', bg: '#FFFBEB' },
  review: { label: 'Ôn tập', color: '#059669', bg: '#ECFDF5' },
  lesson: { label: 'Bài giảng', color: '#0F172A', bg: '#F1F5F9' },
};

function notifyScheduleUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(SCHEDULE_UPDATED_EVENT));
  }
}

export function loadScheduleEvents() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveScheduleEvents(events) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(events));
  } catch {
    // Ignore quota errors in restricted environments
  }
  notifyScheduleUpdated();
  return events;
}

export function addScheduleEvent(input) {
  const events = loadScheduleEvents();
  const next = {
    id: `sch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: String(input.title || '').trim(),
    courseId: input.courseId || '',
    courseTitle: input.courseTitle || 'Toàn hệ thống',
    kind: SCHEDULE_KINDS[input.kind] ? input.kind : 'live',
    scheduledAt: input.scheduledAt || '',
    dueAt: input.dueAt || '',
    durationMin: Math.max(15, Number(input.durationMin) || 90),
    note: String(input.note || '').trim(),
    createdAt: new Date().toISOString(),
  };
  const updated = [next, ...events];
  saveScheduleEvents(updated);
  return { item: next, list: updated };
}

export function deleteScheduleEvent(id) {
  const events = loadScheduleEvents();
  const updated = events.filter((e) => e.id !== id);
  saveScheduleEvents(updated);
  return updated;
}

export function mergeScheduleItems(customEvents = [], lessons = [], courses = []) {
  const courseMap = new Map(courses.map((c) => [c.id, c.title]));
  const items = [];

  for (const ev of customEvents) {
    if (!ev.scheduledAt && !ev.dueAt) continue;
    items.push({
      id: ev.id,
      source: 'custom',
      title: ev.title,
      courseId: ev.courseId || '',
      courseTitle: ev.courseId ? (courseMap.get(ev.courseId) || ev.courseTitle || 'Khóa học') : (ev.courseTitle || 'Toàn hệ thống'),
      kind: ev.kind || 'live',
      scheduledAt: ev.scheduledAt || ev.dueAt,
      dueAt: ev.dueAt || '',
      durationMin: ev.durationMin || 90,
      note: ev.note || '',
      status: 'Đã lên lịch',
      lesson: null,
    });
  }

  for (const l of lessons) {
    if (!l.scheduled_at && !l.due_at) continue;
    items.push({
      id: `lesson-${l.id}`,
      lessonId: l.id,
      source: 'lesson',
      title: l.title,
      courseId: l.course_id || '',
      courseTitle: courseMap.get(l.course_id) || 'Khóa học',
      kind: l.scheduled_at ? 'lesson' : 'homework',
      scheduledAt: l.scheduled_at || l.due_at,
      dueAt: l.due_at || '',
      durationMin: 90,
      note: l.notes || '',
      status: l.status || 'Chưa có bài',
      lesson: l,
    });
  }

  return items.sort((a, b) => (a.scheduledAt || '').localeCompare(b.scheduledAt || ''));
}
