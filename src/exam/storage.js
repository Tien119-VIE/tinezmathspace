// Persistence Layer — Supabase Cloud Primary (when configured & authenticated) + LocalStorage Fallback (Demo/Offline)
// Maps 1:1 -> public.exams, public.exam_attempts, public.mistake_vault_items

import { api, configured, db } from '../client';
import { createDemoExams, createStarterVaultItems } from './demoExams';

const KEYS = {
  exams: 'tinez_exams_v1',
  attempts: 'tinez_exam_attempts_v1',
  vault: 'tinez_mistake_vault_v1',
};

function scopedKey(baseKey, userId) {
  return userId ? `${baseKey}__u_${userId}` : `${baseKey}__demo`;
}

function safeRead(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function safeWrite(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return { ok: true };
  } catch (err) {
    // Handle QuotaExceededError cleanly by stripping heavy full-page PDF previews if needed
    return {
      ok: false,
      error:
        err?.name === 'QuotaExceededError'
          ? 'Bộ nhớ trình duyệt (localStorage) đã đầy. Hãy giảm số trang PDF hoặc xóa bớt đề cũ.'
          : 'Không thể lưu dữ liệu vào trình duyệt.',
    };
  }
}

export function makeId(prefix = 'id') {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

// ---------- EXAMS ----------

const DEMO_SCHEMA_VERSION = 3;

export function loadExams() {
  const existing = safeRead(KEYS.exams, null);
  if (Array.isArray(existing) && existing.length > 0) {
    // Auto-upgrade built-in demo exams to latest interactive KaTeX version while keeping all custom exams intact
    const needsDemoUpgrade = existing.some(
      (e) => e.isDemo && (e.demoVersion || 1) < DEMO_SCHEMA_VERSION
    );
    if (needsDemoUpgrade) {
      const freshDemos = createDemoExams().map((d) => ({ ...d, demoVersion: DEMO_SCHEMA_VERSION }));
      const custom = existing.filter((e) => !e.isDemo);
      const merged = [...freshDemos, ...custom];
      safeWrite(KEYS.exams, merged);
      return merged;
    }
    return existing;
  }
  const seeded = createDemoExams().map((d) => ({ ...d, demoVersion: DEMO_SCHEMA_VERSION }));
  safeWrite(KEYS.exams, seeded);
  return seeded;
}

export function saveExamRecord(exam) {
  const list = loadExams();
  const now = new Date().toISOString();
  const next = {
    ...exam,
    id: exam.id || makeId('exam'),
    created_at: exam.created_at || now,
    updated_at: now,
  };
  const idx = list.findIndex((x) => x.id === next.id);
  const updated = idx >= 0 ? list.map((x, i) => (i === idx ? next : x)) : [next, ...list];
  let res = safeWrite(KEYS.exams, updated);

  // If QuotaExceeded because full pdfPages are huge, retry keeping cropped question images only
  if (!res.ok && next.pdfPages?.length) {
    const compactNext = { ...next, pdfPages: next.pdfPages.slice(0, 2), pdfPagesTrimmed: true };
    const compactUpdated =
      idx >= 0 ? list.map((x, i) => (i === idx ? compactNext : x)) : [compactNext, ...list];
    res = safeWrite(KEYS.exams, compactUpdated);
    if (res.ok) {
      return { ok: true, exam: compactNext, exams: compactUpdated, warning: 'Đã tối ưu dung lượng lưu trữ trang PDF gốc để vừa localStorage.' };
    }
  }
  return { ...res, exam: next, exams: res.ok ? updated : list };
}

export function deleteExamRecord(examId) {
  const list = loadExams().filter((x) => x.id !== examId);
  safeWrite(KEYS.exams, list);
  return list;
}

export function resetDemoExams() {
  const demos = createDemoExams();
  const custom = loadExams().filter((e) => !e.isDemo);
  const merged = [...demos, ...custom];
  safeWrite(KEYS.exams, merged);
  return merged;
}

// ---------- SUPABASE CLOUD EXAMS & ATTEMPTS ----------

export function rowToExam(row) {
  if (!row) return null;
  return {
    id: row.id,
    course_id: row.course_id,
    title: row.title,
    subtitle: row.subtitle || '',
    preset: row.preset || 'thptqg',
    durationMinutes: row.duration_minutes ?? row.durationMinutes ?? 90,
    scoring: row.scoring || {},
    questions: Array.isArray(row.questions) ? row.questions : [],
    pdfPages: Array.isArray(row.pdf_pages ?? row.pdfPages) ? (row.pdf_pages ?? row.pdfPages) : [],
    sourceMode: row.source_mode || row.sourceMode || 'latex',
    rawLatex: row.raw_latex ?? row.rawLatex ?? '',
    published: row.published !== false,
    isDemo: false,
    storageSource: 'supabase',
    created_by: row.created_by || null,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export function rowToAttempt(row) {
  if (!row) return null;
  return {
    id: row.id,
    user_id: row.user_id,
    exam_id: row.exam_id,
    exam_title: row.exam_title,
    preset: row.preset,
    answers: row.answers || {},
    flagged_ids: Array.isArray(row.flagged_ids) ? row.flagged_ids : [],
    elapsedSeconds: row.elapsed_seconds ?? row.elapsedSeconds ?? 0,
    grading: row.grading || {},
    submitted_at: row.submitted_at,
  };
}

function isMissingTableError(error) {
  const code = String(error?.code || '');
  const msg = String(error?.message || '').toLowerCase();
  return code === '42P01' || code === 'PGRST205' || msg.includes('could not find the table') || msg.includes('does not exist');
}

export async function fetchExamsFromCloud() {
  if (!configured || !db) {
    return { ok: false, source: 'local', exams: loadExams(), reason: 'not_configured' };
  }
  const { data, error } = await db
    .from('exams')
    .select('*')
    .order('updated_at', { ascending: false });

  if (error) {
    return {
      ok: false,
      source: 'local',
      missingTable: isMissingTableError(error),
      error: error.message || 'Không thể tải danh sách đề thi từ Supabase.',
      exams: loadExams(),
    };
  }

  return {
    ok: true,
    source: 'supabase',
    exams: (data || []).map(rowToExam).filter(Boolean),
  };
}

export async function saveExamToCloud(exam) {
  if (!configured || !db) {
    const localRes = saveExamRecord(exam);
    return { ...localRes, source: 'local' };
  }
  try {
    const res = await api('admin', { action: 'saveExam', exam });
    const saved = rowToExam(res.exam) || { ...exam, id: res.id || exam.id, storageSource: 'supabase' };
    return { ok: true, exam: saved, source: 'supabase' };
  } catch (err) {
    return {
      ok: false,
      source: 'supabase',
      error: err?.message || 'Không thể lưu đề thi lên Supabase.',
    };
  }
}

export async function deleteExamFromCloud(examId) {
  if (!configured || !db) {
    const exams = deleteExamRecord(examId);
    return { ok: true, source: 'local', exams };
  }
  try {
    await api('admin', { action: 'deleteExam', id: examId });
    return { ok: true, source: 'supabase', id: examId };
  } catch (err) {
    return {
      ok: false,
      source: 'supabase',
      error: err?.message || 'Không thể xóa đề thi trên Supabase.',
    };
  }
}

export async function fetchAttemptsFromCloud(userId) {
  if (!configured || !db || !userId) {
    return { ok: false, source: 'local', attempts: loadAttempts() };
  }
  const { data, error } = await db
    .from('exam_attempts')
    .select('*')
    .eq('user_id', userId)
    .order('submitted_at', { ascending: false })
    .limit(40);

  if (error) {
    return { ok: false, source: 'local', attempts: loadAttempts(), error: error.message };
  }
  return {
    ok: true,
    source: 'supabase',
    attempts: (data || []).map(rowToAttempt).filter(Boolean),
  };
}

export async function saveAttemptToCloud(attempt, userId) {
  if (!configured || !db || !userId || attempt.isDemoExam) {
    return { ...saveAttemptRecord(attempt), source: 'local' };
  }
  const id = attempt.id || makeId('attempt');
  const submitted_at = attempt.submitted_at || new Date().toISOString();
  const row = {
    id,
    user_id: userId,
    exam_id: attempt.exam_id,
    exam_title: attempt.exam_title,
    preset: attempt.preset || 'thptqg',
    answers: attempt.answers || {},
    flagged_ids: attempt.flagged_ids || [],
    elapsed_seconds: Math.round(Number(attempt.elapsedSeconds) || 0),
    grading: attempt.grading || {},
    submitted_at,
  };
  const { data, error } = await db
    .from('exam_attempts')
    .insert(row)
    .select()
    .single();
  if (error) {
    // Graceful fallback to localStorage if exam_attempts migration hasn't been applied yet
    return { ...saveAttemptRecord(attempt), source: 'local', warning: error.message };
  }
  return {
    ok: true,
    source: 'supabase',
    attempt: rowToAttempt(data),
  };
}

// ---------- ATTEMPTS ----------

export function loadAttempts() {
  const existing = safeRead(KEYS.attempts, []);
  return Array.isArray(existing) ? existing : [];
}

export function saveAttemptRecord(attempt) {
  const list = loadAttempts();
  const next = {
    ...attempt,
    id: attempt.id || makeId('attempt'),
    submitted_at: attempt.submitted_at || new Date().toISOString(),
  };
  const updated = [next, ...list].slice(0, 40); // Keep recent 40 attempts
  safeWrite(KEYS.attempts, updated);
  return { attempt: next, attempts: updated };
}

// ---------- MISTAKE VAULT (Scoped per userId; starter demo items ONLY in demo mode) ----------

export function loadVaultItems(userId = null) {
  const key = scopedKey(KEYS.vault, userId);
  const existing = safeRead(key, null);
  if (Array.isArray(existing)) {
    return existing;
  }
  // Real authenticated users start with a clean personal Mistake Vault (no demo items mixed in)
  const initial = userId ? [] : createStarterVaultItems();
  safeWrite(key, initial);
  return initial;
}

export function addVaultItem(item, userId = null) {
  const effectiveUserId = userId ?? item.user_id ?? null;
  const key = scopedKey(KEYS.vault, effectiveUserId);
  const list = loadVaultItems(effectiveUserId);
  const now = new Date().toISOString();
  const next = {
    id: item.id || makeId('vault'),
    kind: item.kind || 'mistake', // 'mistake' | 'formula'
    title: item.title || 'Ghi chú ôn tập',
    topic: item.topic || 'Tổng hợp',
    mastery: item.mastery || 'frequent_error', // 'frequent_error' | 'reviewing' | 'mastered'
    latex: item.latex || '',
    note: item.note || '',
    cropImage: item.cropImage || null,
    wrongAnswer: item.wrongAnswer ?? null,
    correctAnswer: item.correctAnswer ?? null,
    sourceExamId: item.sourceExamId || null,
    sourceQuestionId: item.sourceQuestionId || null,
    sourceExamTitle: item.sourceExamTitle || null,
    created_at: item.created_at || now,
    updated_at: now,
    user_id: effectiveUserId,
  };

  const dupIdx =
    next.sourceExamId && next.sourceQuestionId
      ? list.findIndex(
          (x) =>
            x.sourceExamId === next.sourceExamId &&
            x.sourceQuestionId === next.sourceQuestionId
        )
      : -1;

  const updated =
    dupIdx >= 0
      ? list.map((x, i) => (i === dupIdx ? { ...x, ...next, id: x.id, created_at: x.created_at } : x))
      : [next, ...list];

  const res = safeWrite(key, updated);
  return { ...res, item: next, items: res.ok ? updated : list };
}

export function addVaultItemsBatch(newItems, userId = null) {
  const effectiveUserId = userId ?? newItems[0]?.user_id ?? null;
  const key = scopedKey(KEYS.vault, effectiveUserId);
  let list = loadVaultItems(effectiveUserId);
  const now = new Date().toISOString();
  let addedCount = 0;

  for (const raw of newItems) {
    const dupIdx =
      raw.sourceExamId && raw.sourceQuestionId
        ? list.findIndex(
            (x) =>
              x.sourceExamId === raw.sourceExamId &&
              x.sourceQuestionId === raw.sourceQuestionId
          )
        : -1;

    const item = {
      id: makeId('vault'),
      kind: raw.kind || 'mistake',
      title: raw.title || 'Câu hỏi làm sai',
      topic: raw.topic || 'Tổng hợp',
      mastery: raw.mastery || 'frequent_error',
      latex: raw.latex || '',
      note: raw.note || '',
      cropImage: raw.cropImage || null,
      wrongAnswer: raw.wrongAnswer ?? null,
      correctAnswer: raw.correctAnswer ?? null,
      sourceExamId: raw.sourceExamId || null,
      sourceQuestionId: raw.sourceQuestionId || null,
      sourceExamTitle: raw.sourceExamTitle || null,
      created_at: now,
      updated_at: now,
      user_id: effectiveUserId,
    };

    if (dupIdx >= 0) {
      list = list.map((x, i) =>
        i === dupIdx
          ? {
              ...x,
              wrongAnswer: item.wrongAnswer,
              correctAnswer: item.correctAnswer,
              cropImage: item.cropImage || x.cropImage,
              mastery: 'frequent_error',
              updated_at: now,
            }
          : x
      );
    } else {
      list = [item, ...list];
      addedCount++;
    }
  }

  const res = safeWrite(key, list);
  return { ...res, items: res.ok ? list : loadVaultItems(effectiveUserId), addedCount };
}

export function updateVaultItemRecord(id, patch, userId = null) {
  const key = scopedKey(KEYS.vault, userId);
  const list = loadVaultItems(userId);
  const now = new Date().toISOString();
  const updated = list.map((x) => (x.id === id ? { ...x, ...patch, updated_at: now } : x));
  const res = safeWrite(key, updated);
  return { ...res, items: res.ok ? updated : list };
}

export function deleteVaultItemRecord(id, userId = null) {
  const key = scopedKey(KEYS.vault, userId);
  const updated = loadVaultItems(userId).filter((x) => x.id !== id);
  safeWrite(key, updated);
  return updated;
}
