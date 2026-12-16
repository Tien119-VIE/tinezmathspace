// LocalStorage Persistence Layer — Structured for seamless future Supabase migration.
// Tables ready to map 1:1 -> public.exams, public.exam_attempts, public.mistake_vault_items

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

const DEMO_SCHEMA_VERSION = 2;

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
