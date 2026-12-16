// MODULE 1: TEACHER EXAM STUDIO — Clean 2-Tier Linear/Brilliant Layout
// Canonical Simplified LaTeX (Primary) + PDF Crop/Merge (Optional) + Unlimited Exam Codes + 2 Presets + Strict .txt Validator

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_TOPICS,
  PRESETS,
  PROGRESSIVE_TF_RUBRIC,
  computeExamMaxScore,
  defaultScoringConfig,
  formatAnswerDisplay,
  getSampleAnswerTxt,
  normalizeShortAnswer,
  parseAnswerTxt,
} from '../../shared/examEngine.mjs';
import {
  exportCanonicalLatex,
  generateShuffledExamVariant,
  getSampleLatex,
  parseLatexExam,
} from '../../shared/latexCanonical.mjs';
import {
  cropRegionFromPageImage,
  processPdfFile,
  stitchImagesVertically,
} from './pdfCropper';
import { categoryLabels, starterCourses } from '../../shared/catalog.mjs';
import { RichMathText } from '../vault/MathText';
import { makeId } from './storage';

function downloadTextFile(filename, content) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function buildTxtFromQuestions(questions, preset = 'thptqg') {
  const presetDef = PRESETS[preset] || PRESETS.thptqg;
  const lines = ['# File đáp án chuẩn hóa từ TinezMathSpace Studio'];
  for (const sec of presetDef.sections) {
    const qs = questions.filter((q) => q.sectionKey === sec.key);
    if (!qs.length) continue;
    lines.push('', `[${sec.headerTag}]`);
    for (const q of qs) {
      if (q.type === 'mcq') {
        lines.push(`${q.number}. ${q.answer || 'A'}`);
      } else if (q.type === 'true_false') {
        const tf = ['a', 'b', 'c', 'd'].map((k) => (q.answer?.[k] ? 'Đ' : 'S')).join(' ');
        lines.push(`${q.number}. ${tf}`);
      } else if (q.type === 'short_answer') {
        lines.push(`${q.number}. ${q.answer ?? ''}`);
      }
    }
  }
  return lines.join('\n') + '\n';
}

export function ExamStudio({ onPublish, onCancel, initialExam = null, courses = starterCourses }) {
  const courseList = courses?.length ? courses : starterCourses;
  const isEditing = Boolean(initialExam?.id && !initialExam?.isDemo);
  const initPreset = initialExam?.preset || 'thptqg';
  const initSourceMode =
    initialExam?.sourceMode || (initialExam?.pdfPages?.length ? 'pdf' : 'latex');

  const [sourceMode, setSourceMode] = useState(initSourceMode); // 'latex' | 'pdf'
  const [step, setStep] = useState(1); // 1: Soạn & Xáo đề, 2: Thang điểm, 3: Kiểm duyệt
  const [title, setTitle] = useState(initialExam?.title || 'Đề thi thử Toán THPTQG 2025');
  const [subtitle] = useState(initialExam?.subtitle || 'Chuẩn hóa từ Canonical Simplified LaTeX');
  const [preset, setPreset] = useState(initPreset);
  const [courseId, setCourseId] = useState(
    initialExam?.course_id || (initPreset === 'vact' ? 'v-act' : 'luyen-de-thptqg')
  );
  const [durationMinutes, setDurationMinutes] = useState(
    initialExam?.durationMinutes || PRESETS[initPreset].defaultDurationMin
  );
  const [scoring, setScoring] = useState(
    initialExam?.scoring || defaultScoringConfig(initPreset)
  );

  // ---------- LATEX CANONICAL STATE ----------
  const [rawLatex, setRawLatex] = useState(() => {
    if (initialExam?.rawLatex && initialExam.rawLatex.trim()) {
      return initialExam.rawLatex;
    }
    if (initialExam?.questions?.length) {
      return exportCanonicalLatex(initialExam, { includeSolutions: true });
    }
    return getSampleLatex(initPreset);
  });
  const [showCanonicalCode, setShowCanonicalCode] = useState(false);
  const [examCode, setExamCode] = useState('');
  const [generatedCodes, setGeneratedCodes] = useState(['101', '102', '103']);
  const [shuffleQuestions, setShuffleQuestions] = useState(true);
  const [shuffleChoices, setShuffleChoices] = useState(true);
  const [latexEdits, setLatexEdits] = useState({});

  // ---------- PDF STATE ----------
  const [pdfName, setPdfName] = useState('');
  const [pdfPages, setPdfPages] = useState(initialExam?.pdfPages || []);
  const [activePageIdx, setActivePageIdx] = useState(0);
  const [pdfViewMode, setPdfViewMode] = useState('crop');
  const [cropTool, setCropTool] = useState('select');
  const [cropBoxes, setCropBoxes] = useState(() => {
    if (initSourceMode === 'pdf' && Array.isArray(initialExam?.questions) && initialExam.questions.length) {
      return initialExam.questions.map((q, idx) => ({
        id: q.id || makeId('box'),
        pageIndex: 0,
        number: q.number ?? idx + 1,
        sectionKey: q.sectionKey || PRESETS[initPreset].sections[0].key,
        type: q.type || 'mcq',
        topic: q.topic || 'Tổng hợp',
        cropImage: q.cropImage || null,
        promptText: q.promptText || '',
        rect: { x: 0.05, y: 0.05, w: 0.9, h: 0.16 },
      }));
    }
    return [];
  });
  const [selectedBoxId, setSelectedBoxId] = useState(null);
  const [mergeSelectedIds, setMergeSelectedIds] = useState([]);
  const [draftDrawRect, setDraftDrawRect] = useState(null);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfProgress, setPdfProgress] = useState({ current: 0, total: 0 });
  const [pdfNotice, setPdfNotice] = useState('');
  const [pdfNoticeTone, setPdfNoticeTone] = useState('info');
  const [dragOver, setDragOver] = useState(false);

  // ---------- .TXT ANSWER OVERRIDE STATE ----------
  const [answerText, setAnswerText] = useState(() => {
    if (initSourceMode === 'pdf' && initialExam?.questions?.length) {
      return buildTxtFromQuestions(initialExam.questions, initPreset);
    }
    return '';
  });
  const [manualEdits, setManualEdits] = useState({});
  const [publishStatus, setPublishStatus] = useState('');
  const [saving, setSaving] = useState(false);

  const overlayRef = useRef(null);
  const dragStateRef = useRef(null);
  const drawStartRef = useRef(null);

  const presetDef = PRESETS[preset];

  function handlePresetChange(nextPreset) {
    if (nextPreset === preset) return;
    setPreset(nextPreset);
    setDurationMinutes(PRESETS[nextPreset].defaultDurationMin);
    setScoring(defaultScoringConfig(nextPreset));
    setManualEdits({});
    setLatexEdits({});
    const validKeys = new Set(PRESETS[nextPreset].sections.map((s) => s.key));
    const fallbackSec = PRESETS[nextPreset].sections[0];
    setCropBoxes((prev) =>
      prev.map((b) =>
        validKeys.has(b.sectionKey)
          ? b
          : { ...b, sectionKey: fallbackSec.key, type: fallbackSec.questionType }
      )
    );
  }

  // ---------- PARSE CANONICAL LATEX LIVE ----------
  const latexParsed = useMemo(() => parseLatexExam(rawLatex, preset), [rawLatex, preset]);

  const latexQuestionsBase = useMemo(() => {
    return latexParsed.questions.map((q) => {
      const editKey = `${q.sectionKey}:${q.number}`;
      const ed = latexEdits[editKey] || {};
      return {
        ...q,
        editKey,
        answer: ed.answer !== undefined ? ed.answer : q.answer,
        topic: ed.topic !== undefined ? ed.topic : q.topic || 'Tổng hợp',
      };
    });
  }, [latexParsed.questions, latexEdits]);

  const activeLatexQuestions = useMemo(() => {
    if (!examCode.trim()) return latexQuestionsBase;
    return generateShuffledExamVariant(latexQuestionsBase, {
      seed: Number(examCode.replace(/\D/g, '')) || 101,
      shuffleQuestions,
      shuffleChoices,
      lockedSections: {},
    });
  }, [latexQuestionsBase, examCode, shuffleQuestions, shuffleChoices]);

  // ---------- PDF HANDLERS ----------
  async function handlePdfUpload(file) {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      setPdfNoticeTone('info');
      setPdfNotice('Vui lòng chọn file định dạng .pdf hợp lệ.');
      return;
    }
    setPdfLoading(true);
    setPdfNotice('');
    setPdfName(file.name);
    setMergeSelectedIds([]);
    try {
      const result = await processPdfFile(file, preset, (p) => setPdfProgress(p));
      setPdfPages(result.pages);
      setCropBoxes(result.boxes);
      setActivePageIdx(0);
      setSelectedBoxId(result.boxes[0]?.id || null);
      if (result.extractedMeta?.title) setTitle(result.extractedMeta.title);
      if (result.extractedMeta?.durationMinutes) setDurationMinutes(result.extractedMeta.durationMinutes);
      let answerMsg = '';
      if (result.extractedAnswers?.found && result.extractedAnswers.count > 0) {
        setAnswerText(result.extractedAnswers.txt);
        setManualEdits({});
        answerMsg = ` · Đã trích xuất ${result.extractedAnswers.count} đáp án từ Bảng đáp án.`;
      }
      setPdfNoticeTone(result.extractedAnswers?.found ? 'success' : 'info');
      setPdfNotice(`Đã quét ${result.pageCount} trang và cắt ${result.boxes.length} khung câu hỏi${answerMsg}`);
    } catch (err) {
      setPdfNoticeTone('info');
      setPdfNotice(`Không thể đọc file PDF: ${err?.message || 'Lỗi không xác định'}`);
    } finally {
      setPdfLoading(false);
    }
  }

  async function refreshBoxCropImage(box) {
    const pageObj = pdfPages[box.pageIndex];
    if (!pageObj) return;
    try {
      const img = await cropRegionFromPageImage(pageObj.dataUrl, box);
      setCropBoxes((prev) =>
        prev.map((item) => (item.id === box.id ? { ...item, cropImage: img } : item))
      );
    } catch {
      // ignore
    }
  }

  function updateBoxGeometry(boxId, patch, commitImage = false) {
    let updatedBox = null;
    setCropBoxes((prev) =>
      prev.map((b) => {
        if (b.id !== boxId) return b;
        const next = { ...b, ...patch };
        next.yStartRatio = Math.max(0.01, Math.min(0.92, next.yStartRatio));
        next.yEndRatio = Math.max(next.yStartRatio + 0.04, Math.min(0.99, next.yEndRatio));
        next.xStartRatio = Math.max(0.01, Math.min(0.85, next.xStartRatio));
        next.xEndRatio = Math.max(next.xStartRatio + 0.08, Math.min(0.99, next.xEndRatio));
        updatedBox = next;
        return next;
      })
    );
    if (commitImage && updatedBox) refreshBoxCropImage(updatedBox);
  }

  async function handleMergeSelectedBoxes() {
    if (mergeSelectedIds.length < 2) return;
    const ordered = cropBoxes.filter((b) => mergeSelectedIds.includes(b.id));
    const stitched = await stitchImagesVertically(ordered.map((b) => b.cropImage).filter(Boolean), 12);
    const primary = ordered[0];
    const mergedBox = { ...primary, cropImage: stitched, isMerged: true };
    const dropSet = new Set(ordered.slice(1).map((b) => b.id));
    setCropBoxes((prev) =>
      prev.filter((b) => !dropSet.has(b.id)).map((b) => (b.id === primary.id ? mergedBox : b))
    );
    setMergeSelectedIds([]);
    setSelectedBoxId(mergedBox.id);
  }

  function handleStagePointerDown(e) {
    if (cropTool !== 'draw') return;
    if (e.target.closest('.crop-handle')) return;
    const rect = overlayRef.current?.getBoundingClientRect();
    if (!rect) return;
    e.preventDefault();
    const x = Math.max(0.01, Math.min(0.99, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0.01, Math.min(0.99, (e.clientY - rect.top) / rect.height));
    drawStartRef.current = { x, y, rect };
    setDraftDrawRect({ xStartRatio: x, yStartRatio: y, xEndRatio: x, yEndRatio: y });
  }

  function startHandleDrag(e, box, edge) {
    e.preventDefault();
    e.stopPropagation();
    setSelectedBoxId(box.id);
    const rect = overlayRef.current?.getBoundingClientRect();
    if (!rect) return;
    dragStateRef.current = { boxId: box.id, edge, rect, latestBox: box };
  }

  useEffect(() => {
    function onPointerMove(e) {
      const drawStart = drawStartRef.current;
      if (drawStart) {
        const curX = Math.max(0.01, Math.min(0.99, (e.clientX - drawStart.rect.left) / drawStart.rect.width));
        const curY = Math.max(0.01, Math.min(0.99, (e.clientY - drawStart.rect.top) / drawStart.rect.height));
        setDraftDrawRect({
          xStartRatio: Number(Math.min(drawStart.x, curX).toFixed(4)),
          xEndRatio: Number(Math.max(drawStart.x, curX).toFixed(4)),
          yStartRatio: Number(Math.min(drawStart.y, curY).toFixed(4)),
          yEndRatio: Number(Math.max(drawStart.y, curY).toFixed(4)),
        });
        return;
      }
      const ds = dragStateRef.current;
      if (!ds) return;
      const rx = (e.clientX - ds.rect.left) / ds.rect.width;
      const ry = (e.clientY - ds.rect.top) / ds.rect.height;
      const patch = {};
      if (ds.edge === 'top') patch.yStartRatio = Number(ry.toFixed(4));
      if (ds.edge === 'bottom') patch.yEndRatio = Number(ry.toFixed(4));
      if (ds.edge === 'left') patch.xStartRatio = Number(rx.toFixed(4));
      if (ds.edge === 'right') patch.xEndRatio = Number(rx.toFixed(4));
      setCropBoxes((prev) =>
        prev.map((b) => {
          if (b.id !== ds.boxId) return b;
          const next = { ...b, ...patch };
          next.yStartRatio = Math.max(0.01, Math.min(next.yEndRatio - 0.04, next.yStartRatio));
          next.yEndRatio = Math.min(0.99, Math.max(next.yStartRatio + 0.04, next.yEndRatio));
          next.xStartRatio = Math.max(0.01, Math.min(next.xEndRatio - 0.08, next.xStartRatio));
          next.xEndRatio = Math.min(0.99, Math.max(next.xStartRatio + 0.08, next.xEndRatio));
          ds.latestBox = next;
          return next;
        })
      );
    }
    function onPointerUp(e) {
      const drawStart = drawStartRef.current;
      if (drawStart) {
        const curX = Math.max(0.01, Math.min(0.99, (e.clientX - drawStart.rect.left) / drawStart.rect.width));
        const curY = Math.max(0.01, Math.min(0.99, (e.clientY - drawStart.rect.top) / drawStart.rect.height));
        const x1 = Number(Math.min(drawStart.x, curX).toFixed(4));
        const x2 = Number(Math.max(drawStart.x, curX).toFixed(4));
        const y1 = Number(Math.min(drawStart.y, curY).toFixed(4));
        const y2 = Number(Math.max(drawStart.y, curY).toFixed(4));
        drawStartRef.current = null;
        setDraftDrawRect(null);
        if (x2 - x1 >= 0.06 && y2 - y1 >= 0.03) {
          setCropBoxes((prev) => {
            const nextNum = prev.length > 0 ? Math.max(...prev.map((b) => Number(b.number) || 0)) + 1 : 1;
            const firstSec = presetDef.sections[0];
            const created = {
              id: makeId('crop'),
              pageIndex: activePageIdx,
              number: nextNum,
              sectionKey: firstSec.key,
              type: firstSec.questionType,
              xStartRatio: x1,
              xEndRatio: x2,
              yStartRatio: y1,
              yEndRatio: y2,
              cropImage: null,
            };
            setSelectedBoxId(created.id);
            refreshBoxCropImage(created);
            return [...prev, created];
          });
        }
        return;
      }
      const ds = dragStateRef.current;
      if (!ds) return;
      const committed = ds.latestBox;
      dragStateRef.current = null;
      if (committed) refreshBoxCropImage(committed);
    }
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [pdfPages, activePageIdx, presetDef]);

  // ---------- .TXT PARSER (FOR PDF MODE) ----------
  const parsedTxt = useMemo(() => parseAnswerTxt(answerText, preset), [answerText, preset]);

  const pdfPreviewRows = useMemo(() => {
    return parsedTxt.items.map((item, idx) => {
      const editKey = `${item.sectionKey}:${item.number}`;
      const edit = manualEdits[editKey] || {};
      const matchedCrop =
        cropBoxes.find((b) => b.sectionKey === item.sectionKey && Number(b.number) === Number(item.number)) ||
        cropBoxes.find((b) => Number(b.number) === Number(item.number)) ||
        cropBoxes[idx] ||
        null;

      let effectiveAnswer = edit.answer !== undefined ? edit.answer : item.answer;
      let status = item.status;
      let error = item.error;
      let warning = item.warning;

      if (edit.answer !== undefined) {
        error = null;
        warning = null;
        status = 'valid';
        if (item.type === 'mcq' && !['A', 'B', 'C', 'D'].includes(String(effectiveAnswer || '').toUpperCase())) {
          status = 'error';
          error = 'Chỉ nhận A/B/C/D';
        } else if (
          item.type === 'true_false' &&
          !['a', 'b', 'c', 'd'].every((k) => effectiveAnswer?.[k] === true || effectiveAnswer?.[k] === false)
        ) {
          status = 'error';
          error = 'Bắt buộc đủ 4 ý a, b, c, d';
        } else if (item.type === 'short_answer') {
          effectiveAnswer = normalizeShortAnswer(effectiveAnswer);
          if (!effectiveAnswer) {
            status = 'error';
            error = 'Thiếu đáp án';
          } else if (effectiveAnswer.length > 4) {
            status = 'warning';
            warning = `Dài ${effectiveAnswer.length} ký tự (> 4 ký tự)`;
          }
        }
      }

      return {
        ...item,
        editKey,
        answer: effectiveAnswer,
        status,
        error,
        warning,
        topic: edit.topic || DEFAULT_TOPICS[idx % 6],
        cropImage: matchedCrop?.cropImage || null,
      };
    });
  }, [parsedTxt.items, manualEdits, cropBoxes]);

  const syntaxOnlyErrors = useMemo(() => {
    const itemLines = new Set(parsedTxt.items.map((it) => it.line));
    return parsedTxt.errors.filter((e) => !itemLines.has(e.line));
  }, [parsedTxt.errors, parsedTxt.items]);

  const activeQuestionsForPublish =
    sourceMode === 'latex' ? activeLatexQuestions : pdfPreviewRows;

  const totalBlockingErrors =
    sourceMode === 'latex'
      ? latexParsed.errors.length
      : syntaxOnlyErrors.length + pdfPreviewRows.filter((r) => r.status === 'error').length;

  const canPublish =
    activeQuestionsForPublish.length > 0 && totalBlockingErrors === 0 && Boolean(title.trim());

  const liveMaxScore = useMemo(() => {
    if (!activeQuestionsForPublish.length) return 0;
    return computeExamMaxScore({ preset, scoring, questions: activeQuestionsForPublish });
  }, [preset, scoring, activeQuestionsForPublish]);

  const part3Count = activeQuestionsForPublish.filter((r) => r.sectionKey === 'PHAN_3').length || 6;

  function handleTexFileUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setRawLatex(String(reader.result || ''));
      setLatexEdits({});
      setTitle(file.name.replace(/\.tex$/i, ''));
    };
    reader.readAsText(file, 'UTF-8');
    e.target.value = '';
  }

  function handleTxtFileUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setAnswerText(String(reader.result || ''));
      setManualEdits({});
    };
    reader.readAsText(file, 'UTF-8');
    e.target.value = '';
  }

  function handleExportCanonicalTex() {
    const tex = exportCanonicalLatex(
      {
        title: title.trim() || 'Đề thi TinezMathSpace',
        preset,
        durationMinutes,
        questions: activeLatexQuestions,
      },
      { includeSolutions: true, examCode: examCode.trim() }
    );
    const suffix = examCode.trim() ? `-ma-${examCode.trim()}` : '-canonical';
    downloadTextFile(`tinez-de-thi${suffix}.tex`, tex);
  }

  function handleExportAnswersTxt() {
    const txt = buildTxtFromQuestions(activeQuestionsForPublish, preset);
    const suffix = examCode.trim() ? `-ma-${examCode.trim()}` : '';
    downloadTextFile(`dap-an${suffix}.txt`, txt);
  }

  async function handlePublish() {
    if (!canPublish || saving) return;
    setPublishStatus('');
    setSaving(true);
    try {
      const questions = activeQuestionsForPublish.map((row) => ({
        id: row.id || makeId('q'),
        number: row.number,
        sectionKey: row.sectionKey,
        type: row.type,
        topic: row.topic || 'Tổng hợp',
        answer: row.answer,
        lockedGroup: row.lockedGroup || null,
        promptText: row.promptText || `Câu ${row.number}`,
        choices: row.choices || undefined,
        subItems: row.subItems || undefined,
        cropImage: row.cropImage || null,
        explanation: row.explanation || '',
      }));

      const fullTitle =
        sourceMode === 'latex' && examCode.trim()
          ? `${title.trim()} — Mã đề ${examCode.trim()}`
          : title.trim();

      const canonicalSource =
        sourceMode === 'latex'
          ? exportCanonicalLatex(
              {
                title: fullTitle,
                preset,
                durationMinutes: Math.max(5, Number(durationMinutes) || 90),
                questions: activeLatexQuestions,
              },
              { includeSolutions: true, examCode: examCode.trim() }
            )
          : '';

      const examPayload = {
        id: isEditing ? initialExam.id : makeId('exam'),
        title: fullTitle,
        subtitle:
          subtitle.trim() ||
          `${presetDef.shortLabel} · ${questions.length} câu · ${durationMinutes} phút`,
        preset,
        course_id: courseId || 'luyen-de-thptqg',
        durationMinutes: Math.max(5, Number(durationMinutes) || 90),
        isDemo: false,
        published: true,
        sourceMode,
        rawLatex: sourceMode === 'latex' ? canonicalSource || rawLatex : '',
        scoring,
        questions,
        pdfPages:
          sourceMode === 'pdf'
            ? pdfPages.map((p) => ({
                pageIndex: p.pageIndex,
                dataUrl: p.dataUrl,
                width: p.width,
                height: p.height,
              }))
            : [],
      };

      const res = await onPublish(examPayload);
      if (res && !res.ok) {
        setPublishStatus(res.error || 'Không thể lưu đề thi.');
      }
    } catch (err) {
      setPublishStatus(err?.message || 'Lỗi không xác định khi lưu đề thi.');
    } finally {
      setSaving(false);
    }
  }

  const pageBoxes = cropBoxes.filter((b) => b.pageIndex === activePageIdx);
  const selectedBox = cropBoxes.find((b) => b.id === selectedBoxId) || null;
  const lineNumbers = useMemo(() => {
    const count = Math.max(12, answerText.split(/\r?\n/).length);
    return Array.from({ length: count }, (_, i) => i + 1);
  }, [answerText]);

  return (
    <div className="studio-shell clean-studio">
      {/* TIER 1: COMPACT UNIFIED COMMAND BAR */}
      <header className="studio-command-bar">
        <div className="studio-cmd-left">
          <button
            type="button"
            className="studio-back-icon"
            onClick={onCancel}
            aria-label="Về danh sách đề"
            title="Về danh sách đề"
          >
            ←
          </button>
          <div className="studio-title-block">
            <input
              type="text"
              className="studio-inline-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Nhập tên đề thi…"
              aria-label="Tên đề thi"
            />
            <div className="studio-inline-meta">
              {isEditing && <span className="pill-violet">Đang chỉnh sửa</span>}
              <span className="pill-blue">{presetDef.shortLabel}</span>
              <select
                className="meta-course-select"
                aria-label="Chọn lớp hoặc khóa học cho đề thi"
                value={courseId}
                onChange={(e) => setCourseId(e.target.value)}
              >
                {courseList.map((c) => (
                  <option key={c.id} value={c.id}>
                    {categoryLabels[c.category] || c.title}
                  </option>
                ))}
              </select>
              <label className="meta-inline-input">
                <input
                  type="number"
                  min={5}
                  max={300}
                  className="mono-num"
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value) || 90)}
                />
                <span>phút</span>
              </label>
              <span className="meta-dot">·</span>
              <span className="mono-num meta-score-badge">{liveMaxScore}đ</span>
            </div>
          </div>
        </div>

        <nav className="studio-step-tabs" aria-label="Các bước tạo đề">
          <button
            type="button"
            className={step === 1 ? 'active' : ''}
            onClick={() => setStep(1)}
          >
            <span className="mono-num">1</span> Soạn &amp; Xáo đề
          </button>
          <button
            type="button"
            className={step === 2 ? 'active' : ''}
            onClick={() => setStep(2)}
          >
            <span className="mono-num">2</span> Thang điểm
          </button>
          <button
            type="button"
            className={step === 3 ? 'active' : ''}
            onClick={() => setStep(3)}
          >
            <span className="mono-num">3</span> Kiểm duyệt
            {totalBlockingErrors > 0 && <em className="tab-err-dot">{totalBlockingErrors}</em>}
          </button>
        </nav>

        <button
          type="button"
          className="cta-primary btn-sm studio-publish-cta"
          disabled={!canPublish || saving}
          onClick={handlePublish}
        >
          {saving
            ? 'Đang lưu…'
            : isEditing
              ? `Lưu thay đổi (${activeQuestionsForPublish.length} câu) →`
              : `Xuất bản (${activeQuestionsForPublish.length} câu) →`}
        </button>
      </header>

      {publishStatus && (
        <div className="studio-info-pill warn-pill" role="alert">
          <span>{publishStatus}</span>
          <button
            type="button"
            className="demo-pill-close"
            onClick={() => setPublishStatus('')}
            aria-label="Đóng thông báo lỗi"
          >
            ×
          </button>
        </div>
      )}

      {/* STEP 1: WORKSPACE (CANONICAL LATEX OR PDF) */}
      {step === 1 && (
        <section className="studio-workspace-card">
          {/* Compact Single Action Ribbon */}
          <div className="studio-ribbon">
            <div className="studio-ribbon-group">
              <div className="segmented-toggle compact" role="tablist" aria-label="Nguồn đề">
                <button
                  type="button"
                  role="tab"
                  aria-selected={sourceMode === 'latex'}
                  className={sourceMode === 'latex' ? 'active' : ''}
                  onClick={() => setSourceMode('latex')}
                >
                  LaTeX (.tex)
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={sourceMode === 'pdf'}
                  className={sourceMode === 'pdf' ? 'active' : ''}
                  onClick={() => setSourceMode('pdf')}
                >
                  PDF (Cắt ảnh)
                </button>
              </div>

              {sourceMode === 'latex' && (
                <>
                  <label className="ribbon-btn file-trigger">
                    <span>Tải .tex</span>
                    <input type="file" accept=".tex,.txt,text/plain" onChange={handleTexFileUpload} />
                  </label>
                  <button
                    type="button"
                    className={`ribbon-btn ${preset === 'thptqg' ? 'is-tinted' : ''}`}
                    onClick={() => {
                      handlePresetChange('thptqg');
                      setCourseId('luyen-de-thptqg');
                      setRawLatex(getSampleLatex('thptqg'));
                      setTitle('Đề thi thử Toán THPTQG 2025');
                      setDurationMinutes(90);
                      setLatexEdits({});
                    }}
                  >
                    Mẫu THPTQG
                  </button>
                  <button
                    type="button"
                    className={`ribbon-btn ${preset === 'vact' ? 'is-tinted' : ''}`}
                    onClick={() => {
                      handlePresetChange('vact');
                      setCourseId('v-act');
                      setRawLatex(getSampleLatex('vact'));
                      setTitle('Đề mẫu ĐGNL ĐHQG TP.HCM — V-ACT');
                      setDurationMinutes(150);
                      setLatexEdits({});
                    }}
                  >
                    Mẫu ĐGNL V-ACT
                  </button>
                </>
              )}
            </div>

            {sourceMode === 'latex' && (
              <div className="studio-ribbon-group">
                <button
                  type="button"
                  className={`ribbon-btn ${showCanonicalCode ? 'is-tinted' : ''}`}
                  onClick={() => setShowCanonicalCode((v) => !v)}
                >
                  {showCanonicalCode ? 'Ẩn Canonical' : 'Xem mã sạch'}
                </button>
                <button
                  type="button"
                  className="ribbon-btn"
                  disabled={!activeLatexQuestions.length}
                  onClick={handleExportCanonicalTex}
                >
                  Xuất .tex
                </button>
                <button
                  type="button"
                  className="ribbon-btn"
                  disabled={!activeLatexQuestions.length}
                  onClick={handleExportAnswersTxt}
                >
                  Xuất .txt
                </button>
              </div>
            )}
          </div>

          {sourceMode === 'latex' ? (
            <>
              {showCanonicalCode && (
                <div className="canonical-diff-box">
                  <div className="canonical-diff-head">
                    <strong>Canonical Simplified LaTeX (đã bung macro &amp; gỡ trang trí)</strong>
                    <span className="mono-num">
                      {latexParsed.stats.originalLength} → {latexParsed.stats.canonicalLength} ký tự
                    </span>
                  </div>
                  <pre className="mono-num">{latexParsed.canonical}</pre>
                </div>
              )}

              {/* CLEAN 2-COLUMN SPLIT WORKSPACE */}
              <div className="studio-split-pane">
                {/* LEFT: Clean LaTeX Source Editor */}
                <div className="studio-pane-col">
                  <div className="pane-subhead">
                    <strong>Mã nguồn LaTeX</strong>
                    <div className="pane-subhead-badges">
                      {latexParsed.stats.expandedMacros.length > 0 && (
                        <span className="mini-chip">
                          Bung: {latexParsed.stats.expandedMacros.join(', ')}
                        </span>
                      )}
                      <span className="mini-chip ok mono-num">
                        {activeLatexQuestions.length} câu
                      </span>
                    </div>
                  </div>
                  <textarea
                    className="txt-code-input studio-editor-area mono-num"
                    spellCheck={false}
                    value={rawLatex}
                    onChange={(e) => {
                      setRawLatex(e.target.value);
                      setLatexEdits({});
                    }}
                    placeholder="Dán mã nguồn LaTeX (\begin{ex}...\choice...\end{ex} hoặc Câu 1. ... A. B. C. D.)"
                    aria-label="Mã nguồn LaTeX đề thi"
                  />
                  {latexParsed.errors.length > 0 && (
                    <div className="validator-box is-error" role="alert">
                      <strong>Lỗi cần sửa ({latexParsed.errors.length}):</strong>
                      <ul>
                        {latexParsed.errors.map((e, i) => (
                          <li key={i}>{e.message}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {/* RIGHT: Exam Code Bar + Live KaTeX Preview */}
                <div className="studio-pane-col">
                  <div className="preview-code-bar">
                    <div className="exam-code-pills">
                      <button
                        type="button"
                        className={`code-pill ${examCode === '' ? 'active' : ''}`}
                        onClick={() => setExamCode('')}
                      >
                        Gốc
                      </button>
                      {generatedCodes.map((code) => (
                        <span key={code} className={`code-pill-wrap ${examCode === code ? 'active' : ''}`}>
                          <button
                            type="button"
                            className="code-pill-main mono-num"
                            onClick={() => setExamCode(code)}
                          >
                            {code}
                          </button>
                          <button
                            type="button"
                            className="code-pill-del"
                            aria-label={`Xóa mã đề ${code}`}
                            title={`Xóa mã ${code}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              setGeneratedCodes((prev) => prev.filter((c) => c !== code));
                              if (examCode === code) setExamCode('');
                            }}
                          >
                            ×
                          </button>
                        </span>
                      ))}
                      <button
                        type="button"
                        className="code-pill add-code"
                        onClick={() => {
                          const maxNum = generatedCodes.reduce((mx, c) => Math.max(mx, Number(c) || 100), 100);
                          const nextCode = String(maxNum + 1);
                          setGeneratedCodes((prev) => [...prev, nextCode]);
                          setExamCode(nextCode);
                        }}
                      >
                        + Mã mới
                      </button>
                      <input
                        type="text"
                        className="code-custom-input compact mono-num"
                        placeholder="Mã…"
                        value={examCode}
                        onChange={(e) => setExamCode(e.target.value)}
                      />
                    </div>

                    {examCode.trim() && (
                      <div className="shuffle-inline-checks">
                        <label>
                          <input
                            type="checkbox"
                            checked={shuffleQuestions}
                            onChange={(e) => setShuffleQuestions(e.target.checked)}
                          />
                          <span>Xáo câu (giữ ý a-d Đ/S)</span>
                        </label>
                        <label>
                          <input
                            type="checkbox"
                            checked={shuffleChoices}
                            onChange={(e) => setShuffleChoices(e.target.checked)}
                          />
                          <span>Đảo A/B/C/D</span>
                        </label>
                      </div>
                    )}
                  </div>

                  {activeLatexQuestions.length === 0 ? (
                    <div className="empty">
                      Chưa có câu hỏi nào. Hãy bấm <strong>Mẫu THPTQG</strong> hoặc <strong>Mẫu ĐGNL V-ACT</strong> phía trên để thử ngay.
                    </div>
                  ) : (
                    <div className="studio-preview-scroll">
                      {activeLatexQuestions.map((q) => (
                        <article key={`${q.sectionKey}-${q.number}`} className="latex-preview-card">
                          <div className="latex-preview-card-head">
                            <div className="review-card-title">
                              <span className="q-index-badge mono-num">
                                Câu {String(q.number).padStart(2, '0')}
                              </span>
                              <span className="pill-soft">{q.sectionKey}</span>
                              <select
                                className="inline-select"
                                value={q.topic}
                                onChange={(e) =>
                                  setLatexEdits((prev) => ({
                                    ...prev,
                                    [q.editKey]: { ...(prev[q.editKey] || {}), topic: e.target.value },
                                  }))
                                }
                              >
                                {[...new Set([...DEFAULT_TOPICS, q.topic])].map((t) => (
                                  <option key={t} value={t}>{t}</option>
                                ))}
                              </select>
                            </div>
                            <span className="status-dot ok mono-num">
                              {formatAnswerDisplay(q.type, q.answer)}
                            </span>
                          </div>

                          <RichMathText text={q.promptText} />

                          {q.type === 'mcq' && q.choices?.length > 0 && (
                            <div className="latex-preview-choices">
                              {q.choices.map((ch, ci) => {
                                const letter = ['A', 'B', 'C', 'D'][ci];
                                const isRight = q.answer === letter;
                                return (
                                  <button
                                    key={letter}
                                    type="button"
                                    className={`preview-choice-pill ${isRight ? 'is-correct' : ''}`}
                                    onClick={() => {
                                      if (!examCode.trim()) {
                                        setLatexEdits((prev) => ({
                                          ...prev,
                                          [q.editKey]: { ...(prev[q.editKey] || {}), answer: letter },
                                        }));
                                      }
                                    }}
                                    title={examCode.trim() ? 'Đang xem mã đề đã xáo' : 'Bấm để đổi đáp án đúng'}
                                  >
                                    <RichMathText text={ch} />
                                  </button>
                                );
                              })}
                            </div>
                          )}

                          {q.type === 'true_false' && q.subItems?.length > 0 && (
                            <div className="latex-preview-tf">
                              {q.subItems.map((sub, si) => {
                                const k = ['a', 'b', 'c', 'd'][si];
                                const val = q.answer?.[k];
                                return (
                                  <div key={k} className="latex-preview-tf-row">
                                    <RichMathText text={sub} />
                                    <span className={`status-dot ${val ? 'ok' : 'err'}`}>
                                      {val ? 'Đúng' : 'Sai'}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {q.explanation && (
                            <div className="latex-preview-exp">
                              <strong>Lời giải:</strong> <RichMathText text={q.explanation} />
                            </div>
                          )}
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          ) : (
            /* PDF TAB */
            <div className="pdf-tab-body">
              <div
                className={`pdf-dropzone ${dragOver ? 'is-dragover' : ''}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(false);
                  const f = e.dataTransfer.files?.[0];
                  if (f) handlePdfUpload(f);
                }}
              >
                <div className="dropzone-icon" aria-hidden="true">PDF</div>
                <div>
                  <strong>{pdfName ? `Đã chọn: ${pdfName}` : 'Kéo thả file đề thi (.pdf) vào đây'}</strong>
                  <p>
                    {pdfLoading
                      ? `Đang quét tọa độ chữ & cắt câu hỏi (trang ${pdfProgress.current}/${pdfProgress.total || '?'})…`
                      : 'Tự cắt câu hỏi, bỏ ô ly trống, hoặc vẽ/ghép khung bằng chuột.'}
                  </p>
                </div>
                <label className="cta-secondary btn-sm file-trigger">
                  <span>{pdfPages.length ? 'Đổi file PDF' : 'Chọn file .pdf'}</span>
                  <input
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handlePdfUpload(f);
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>

              {pdfNotice && (
                <div className={`studio-info-pill ${pdfNoticeTone === 'success' ? 'success-pill' : ''}`}>
                  <span>{pdfNotice}</span>
                </div>
              )}

              {pdfPages.length > 0 && (
                <>
                  <div className="pdf-page-bar">
                    <div className="pdf-page-tabs">
                      {pdfPages.map((pg) => (
                        <button
                          key={pg.pageIndex}
                          type="button"
                          className={`filter-pill ${activePageIdx === pg.pageIndex ? 'active' : ''}`}
                          onClick={() => setActivePageIdx(pg.pageIndex)}
                        >
                          Trang {pg.pageIndex + 1}
                        </button>
                      ))}
                    </div>
                    <div className="studio-inline-actions">
                      <div className="segmented-toggle compact">
                        <button type="button" className={cropTool === 'select' ? 'active' : ''} onClick={() => setCropTool('select')}>
                          Kéo viền
                        </button>
                        <button type="button" className={cropTool === 'draw' ? 'active' : ''} onClick={() => setCropTool('draw')}>
                          + Vẽ khung
                        </button>
                      </div>
                      <button
                        type="button"
                        className="ribbon-btn"
                        onClick={() => setPdfViewMode(pdfViewMode === 'crop' ? 'full_pdf' : 'crop')}
                      >
                        {pdfViewMode === 'crop' ? 'Xem PDF gốc' : 'Về khung cắt'}
                      </button>
                    </div>
                  </div>

                  {pdfViewMode === 'full_pdf' ? (
                    <div className="full-pdf-viewer">
                      <img src={pdfPages[activePageIdx]?.dataUrl} alt={`Trang ${activePageIdx + 1}`} />
                    </div>
                  ) : (
                    <div className="crop-studio-grid">
                      <div className="crop-canvas-pane">
                        <div
                          className={`crop-stage ${cropTool === 'draw' ? 'cursor-crosshair' : ''}`}
                          ref={overlayRef}
                          onPointerDown={handleStagePointerDown}
                        >
                          <img src={pdfPages[activePageIdx]?.dataUrl} alt={`Trang ${activePageIdx + 1}`} draggable={false} />
                          {pageBoxes.map((box) => {
                            const isSel = box.id === selectedBoxId;
                            return (
                              <div
                                key={box.id}
                                className={`crop-box-overlay ${isSel ? 'selected' : ''}`}
                                style={{
                                  left: `${box.xStartRatio * 100}%`,
                                  top: `${box.yStartRatio * 100}%`,
                                  width: `${(box.xEndRatio - box.xStartRatio) * 100}%`,
                                  height: `${(box.yEndRatio - box.yStartRatio) * 100}%`,
                                }}
                                onClick={(e) => {
                                  if (cropTool === 'draw') return;
                                  e.stopPropagation();
                                  setSelectedBoxId(box.id);
                                }}
                              >
                                <span className="crop-box-tag mono-num">Câu {box.number}</span>
                                {isSel && cropTool === 'select' && (
                                  <>
                                    <button type="button" className="crop-handle handle-top" onPointerDown={(e) => startHandleDrag(e, box, 'top')} />
                                    <button type="button" className="crop-handle handle-bottom" onPointerDown={(e) => startHandleDrag(e, box, 'bottom')} />
                                    <button type="button" className="crop-handle handle-left" onPointerDown={(e) => startHandleDrag(e, box, 'left')} />
                                    <button type="button" className="crop-handle handle-right" onPointerDown={(e) => startHandleDrag(e, box, 'right')} />
                                  </>
                                )}
                              </div>
                            );
                          })}
                          {draftDrawRect && (
                            <div
                              className="crop-box-draft"
                              style={{
                                left: `${draftDrawRect.xStartRatio * 100}%`,
                                top: `${draftDrawRect.yStartRatio * 100}%`,
                                width: `${(draftDrawRect.xEndRatio - draftDrawRect.xStartRatio) * 100}%`,
                                height: `${(draftDrawRect.yEndRatio - draftDrawRect.yStartRatio) * 100}%`,
                              }}
                            />
                          )}
                        </div>
                        {selectedBox && selectedBox.pageIndex === activePageIdx && (
                          <div className="crop-slider-panel">
                            <div className="crop-slider-head">
                              <strong className="mono-num">Khung Câu {selectedBox.number}</strong>
                              <button
                                type="button"
                                className="btn-danger-ghost"
                                onClick={() => {
                                  setCropBoxes((prev) => prev.filter((b) => b.id !== selectedBox.id));
                                  setSelectedBoxId(null);
                                }}
                              >
                                Xóa khung
                              </button>
                            </div>
                            <div className="crop-sliders-grid">
                              <label>
                                <span>Trên ({Math.round(selectedBox.yStartRatio * 100)}%)</span>
                                <input type="range" min={1} max={92} value={Math.round(selectedBox.yStartRatio * 100)} onChange={(e) => updateBoxGeometry(selectedBox.id, { yStartRatio: Number(e.target.value) / 100 }, true)} />
                              </label>
                              <label>
                                <span>Dưới ({Math.round(selectedBox.yEndRatio * 100)}%)</span>
                                <input type="range" min={6} max={99} value={Math.round(selectedBox.yEndRatio * 100)} onChange={(e) => updateBoxGeometry(selectedBox.id, { yEndRatio: Number(e.target.value) / 100 }, true)} />
                              </label>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="crop-list-pane">
                        <div className="crop-list-head">
                          <h3>Ảnh đã cắt ({cropBoxes.length})</h3>
                          {mergeSelectedIds.length >= 2 && (
                            <button type="button" className="cta-primary btn-sm" onClick={handleMergeSelectedBoxes}>
                              Ghép {mergeSelectedIds.length} khung
                            </button>
                          )}
                        </div>
                        <div className="crop-thumbs-list">
                          {cropBoxes.map((b) => (
                            <div
                              key={b.id}
                              className={`crop-thumb-card ${b.id === selectedBoxId ? 'selected' : ''}`}
                              onClick={() => {
                                setSelectedBoxId(b.id);
                                setActivePageIdx(b.pageIndex);
                              }}
                            >
                              <div className="crop-thumb-meta">
                                <label className="merge-check-label" onClick={(e) => e.stopPropagation()}>
                                  <input
                                    type="checkbox"
                                    checked={mergeSelectedIds.includes(b.id)}
                                    onChange={() =>
                                      setMergeSelectedIds((prev) =>
                                        prev.includes(b.id) ? prev.filter((id) => id !== b.id) : [...prev, b.id]
                                      )
                                    }
                                  />
                                  <span className="mono-num">Tr.{b.pageIndex + 1} · Câu {b.number}</span>
                                </label>
                              </div>
                              {b.cropImage && <img src={b.cropImage} alt={`Câu ${b.number}`} />}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </section>
      )}

      {/* STEP 2: SCORING PRESETS */}
      {step === 2 && (
        <section className="studio-card">
          <div className="studio-card-head">
            <div>
              <h2>Bộ Chia điểm nhanh (2 Preset chuẩn)</h2>
              <p>Chọn cấu trúc thang điểm chuẩn THPTQG 2025+ hoặc ĐGNL ĐHQG TP.HCM (V-ACT).</p>
            </div>
            <button type="button" className="cta-primary btn-sm" onClick={() => setStep(3)}>
              Tiếp: Kiểm duyệt →
            </button>
          </div>

          <div className="preset-cards-grid">
            <button
              type="button"
              className={`preset-select-card ${preset === 'thptqg' ? 'active' : ''}`}
              onClick={() => handlePresetChange('thptqg')}
            >
              <div className="preset-badge">PRESET 1 · CHUẨN 2025+</div>
              <h3>Toán THPTQG (3 phần)</h3>
              <p>Thang lũy tiến Bộ GD cho Phần II Đúng/Sai (`0.1 · 0.25 · 0.5 · 1.0đ`), chia đều Phần I và linh hoạt Phần III.</p>
            </button>
            <button
              type="button"
              className={`preset-select-card ${preset === 'vact' ? 'active' : ''}`}
              onClick={() => handlePresetChange('vact')}
            >
              <div className="preset-badge">PRESET 2 · THANG 1200</div>
              <h3>ĐGNL ĐHQG TP.HCM (V-ACT)</h3>
              <p>4 phần cố định (Tiếng Việt · Tiếng Anh · Toán học · Tư duy khoa học), tùy chỉnh tổng điểm từng phần.</p>
            </button>
          </div>

          {preset === 'thptqg' ? (
            <div className="scoring-config-grid">
              <div className="scoring-box">
                <div className="scoring-box-head">
                  <span className="pill-blue">Phần I · Trắc nghiệm</span>
                  <span className="mono-num">
                    {activeQuestionsForPublish.filter((r) => r.sectionKey === 'PHAN_1').length} câu
                  </span>
                </div>
                <label className="studio-field">
                  <span>Điểm mỗi câu</span>
                  <input
                    type="number"
                    step="0.05"
                    min="0.05"
                    max="5"
                    className="mono-num"
                    value={scoring.part1PointsPerQuestion}
                    onChange={(e) =>
                      setScoring((s) => ({
                        ...s,
                        part1PointsPerQuestion: Math.max(0.05, Number(e.target.value) || 0.25),
                      }))
                    }
                  />
                </label>
              </div>

              <div className="scoring-box">
                <div className="scoring-box-head">
                  <span className="pill-violet">Phần II · Đúng / Sai</span>
                  <span className="mono-num">
                    {activeQuestionsForPublish.filter((r) => r.sectionKey === 'PHAN_2').length} câu
                  </span>
                </div>
                <div className="rubric-pills">
                  {[1, 2, 3, 4].map((k) => (
                    <div key={k} className="rubric-pill">
                      <span>Đúng {k} ý</span>
                      <strong className="mono-num">{PROGRESSIVE_TF_RUBRIC[k]}đ</strong>
                    </div>
                  ))}
                </div>
              </div>

              <div className="scoring-box">
                <div className="scoring-box-head">
                  <span className="pill-emerald">Phần III · Trả lời ngắn</span>
                  <span className="mono-num">{part3Count} câu</span>
                </div>
                <div className="segmented-toggle compact">
                  <button
                    type="button"
                    className={scoring.part3Mode === 'per_question' ? 'active' : ''}
                    onClick={() => setScoring((s) => ({ ...s, part3Mode: 'per_question' }))}
                  >
                    Điểm/câu
                  </button>
                  <button
                    type="button"
                    className={scoring.part3Mode === 'total' ? 'active' : ''}
                    onClick={() => setScoring((s) => ({ ...s, part3Mode: 'total' }))}
                  >
                    Tổng điểm
                  </button>
                </div>
                <label className="studio-field">
                  <span>{scoring.part3Mode === 'per_question' ? 'Điểm mỗi câu Phần III' : 'Tổng điểm Phần III'}</span>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    max="10"
                    className="mono-num"
                    value={scoring.part3Mode === 'per_question' ? scoring.part3PointsPerQuestion : scoring.part3TotalPoints}
                    onChange={(e) => {
                      const val = Math.max(0.1, Number(e.target.value) || 0.5);
                      if (scoring.part3Mode === 'per_question') {
                        setScoring((s) => ({ ...s, part3PointsPerQuestion: val, part3TotalPoints: Number((val * part3Count).toFixed(2)) }));
                      } else {
                        setScoring((s) => ({ ...s, part3TotalPoints: val, part3PointsPerQuestion: Number((val / Math.max(1, part3Count)).toFixed(3)) }));
                      }
                    }}
                  />
                </label>
              </div>
            </div>
          ) : (
            <div className="vact-scoring-grid">
              {PRESETS.vact.sections.map((sec) => (
                <div key={sec.key} className="scoring-box">
                  <div className="scoring-box-head">
                    <strong>{sec.title}</strong>
                    <span className="mono-num">
                      {activeQuestionsForPublish.filter((r) => r.sectionKey === sec.key).length} câu
                    </span>
                  </div>
                  <label className="studio-field">
                    <span>Tổng điểm phần này</span>
                    <input
                      type="number"
                      step="10"
                      min="0"
                      max="1200"
                      className="mono-num"
                      value={scoring.sectionPoints?.[sec.key] ?? 300}
                      onChange={(e) =>
                        setScoring((s) => ({
                          ...s,
                          sectionPoints: { ...s.sectionPoints, [sec.key]: Math.max(0, Number(e.target.value) || 0) },
                        }))
                      }
                    />
                  </label>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* STEP 3: VERIFY & PUBLISH */}
      {step === 3 && (
        <section className="studio-card">
          {sourceMode === 'latex' ? (
            <>
              <div className="studio-card-head">
                <div>
                  <h2>Kiểm duyệt Đáp án &amp; Xuất bản</h2>
                  <p>
                    Đáp án đã tự động đồng bộ theo <strong>{examCode.trim() ? `Mã đề ${examCode.trim()}` : 'Bản gốc'}</strong>.
                  </p>
                </div>
                <div className="studio-inline-actions">
                  <button type="button" className="ribbon-btn" onClick={handleExportCanonicalTex}>
                    Tải Canonical .tex
                  </button>
                  <button type="button" className="ribbon-btn" onClick={handleExportAnswersTxt}>
                    Tải đáp án .txt
                  </button>
                </div>
              </div>

              <div className="preview-table-scroll">
                <table className="preview-table">
                  <thead>
                    <tr>
                      <th>Câu / Phần</th>
                      <th>Chuyên đề</th>
                      <th>Nội dung tóm tắt</th>
                      <th>Đáp án chính thức</th>
                      <th>Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeLatexQuestions.map((row) => (
                      <tr key={`${row.sectionKey}-${row.number}`} className={`row-${row.status || 'valid'}`}>
                        <td>
                          <div className="q-cell">
                            <strong className="mono-num">Câu {row.number}</strong>
                            <small>{row.sectionKey}</small>
                          </div>
                        </td>
                        <td>{row.topic}</td>
                        <td className="summary-math-cell">
                          <RichMathText text={(row.promptText || '').slice(0, 110)} />
                        </td>
                        <td className="mono-num">
                          <strong>{formatAnswerDisplay(row.type, row.answer)}</strong>
                        </td>
                        <td>
                          <span className={`status-dot ${row.status === 'error' ? 'err' : row.status === 'warning' ? 'warn' : 'ok'}`}>
                            {row.status === 'error' ? 'Lỗi đỏ' : row.status === 'warning' ? 'Lưu ý' : 'Hợp lệ'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="publish-footer">
                {publishStatus && <p className="error-inline">{publishStatus}</p>}
                <span className="mono-num">
                  Tổng: <strong>{activeLatexQuestions.length}</strong> câu · <strong>{liveMaxScore}đ</strong>
                </span>
                <button type="button" className="cta-primary" disabled={!canPublish || saving} onClick={handlePublish}>
                  {saving ? 'Đang lưu đề…' : isEditing ? 'Lưu thay đổi đề thi →' : 'Xuất bản đề thi vào Phòng thi →'}
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="studio-card-head">
                <div>
                  <h2>Import đáp án `.txt` (Strict Parser)</h2>
                  <p>Tải file `.txt` hoặc dán trực tiếp. Chặn xuất bản nếu còn lỗi đỏ.</p>
                </div>
                <div className="studio-inline-actions">
                  <label className="ribbon-btn file-trigger">
                    <span>Upload .txt</span>
                    <input type="file" accept=".txt,text/plain" onChange={handleTxtFileUpload} />
                  </label>
                  <button
                    type="button"
                    className="ribbon-btn"
                    onClick={() => downloadTextFile(`mau-dap-an-${preset}.txt`, getSampleAnswerTxt(preset))}
                  >
                    Tải mẫu .txt
                  </button>
                  <button
                    type="button"
                    className="ribbon-btn"
                    onClick={() => {
                      setAnswerText(getSampleAnswerTxt(preset));
                      setManualEdits({});
                    }}
                  >
                    Điền mẫu thử
                  </button>
                </div>
              </div>

              <div className="txt-parser-grid">
                <div className="txt-editor-pane">
                  <div className="code-editor-wrap">
                    <div className="line-gutter mono-num" aria-hidden="true">
                      {lineNumbers.map((n) => (
                        <span key={n}>{n}</span>
                      ))}
                    </div>
                    <textarea
                      className="txt-code-input mono-num"
                      rows={16}
                      spellCheck={false}
                      value={answerText}
                      onChange={(e) => {
                        setAnswerText(e.target.value);
                        setManualEdits({});
                      }}
                      placeholder={getSampleAnswerTxt(preset)}
                    />
                  </div>
                  {(syntaxOnlyErrors.length > 0 || pdfPreviewRows.some((r) => r.status === 'error')) && (
                    <div className="validator-box is-error" role="alert">
                      <strong>Lỗi đỏ (chặn xuất bản):</strong>
                      <ul>
                        {syntaxOnlyErrors.map((err, i) => (
                          <li key={i} className="mono-num">{err.message}</li>
                        ))}
                        {pdfPreviewRows.filter((r) => r.status === 'error').map((r) => (
                          <li key={r.editKey} className="mono-num">Dòng {r.line} (Câu {r.number}): {r.error}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                <div className="txt-preview-pane">
                  <h3>Live Preview ({pdfPreviewRows.length} câu)</h3>
                  <div className="preview-table-scroll">
                    <table className="preview-table">
                      <thead>
                        <tr>
                          <th>Dòng</th>
                          <th>Câu</th>
                          <th>Đáp án</th>
                          <th>Trạng thái</th>
                        </tr>
                      </thead>
                      <tbody>
                        {pdfPreviewRows.map((row) => (
                          <tr key={row.editKey} className={`row-${row.status}`}>
                            <td className="mono-num muted-cell">L{row.line}</td>
                            <td className="mono-num"><strong>Câu {row.number}</strong></td>
                            <td className="mono-num">{formatAnswerDisplay(row.type, row.answer)}</td>
                            <td>
                              <span className={`status-dot ${row.status === 'error' ? 'err' : row.status === 'warning' ? 'warn' : 'ok'}`}>
                                {row.status === 'error' ? 'Lỗi đỏ' : row.status === 'warning' ? '>4 ký tự' : 'Hợp lệ'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="publish-footer">
                    <span className="mono-num">Tổng: {pdfPreviewRows.length} câu · {liveMaxScore}đ</span>
                    <button type="button" className="cta-primary" disabled={!canPublish || saving} onClick={handlePublish}>
                      {saving ? 'Đang lưu đề…' : isEditing ? 'Lưu thay đổi đề thi →' : 'Xuất bản đề thi →'}
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}
        </section>
      )}
    </div>
  );
}
