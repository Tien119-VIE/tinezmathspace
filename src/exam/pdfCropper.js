// Client-side PDF Renderer, Smart Auto-Cropper, Vertical Stitcher & Answer-Table Extractor
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  detectQuestionCropBoxes,
  extractAnswerKeyFromPdfPages,
  extractExamMetaFromPdfPages,
} from '../../shared/examEngine.mjs';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Không thể tải ảnh từ canvas.'));
    img.src = src;
  });
}

/**
 * Vertically stitch 2 or more cropped question fragments (e.g. shared passage + question,
 * or a question split across two PDF pages) into a single crisp image.
 */
export async function stitchImagesVertically(dataUrls, gap = 14) {
  const valid = (dataUrls || []).filter(Boolean);
  if (valid.length === 0) return null;
  if (valid.length === 1) return valid[0];

  const imgs = await Promise.all(valid.map(loadImage));
  const maxW = Math.max(...imgs.map((im) => im.naturalWidth));
  const totalH =
    imgs.reduce((sum, im) => sum + im.naturalHeight, 0) + gap * (imgs.length - 1);

  const canvas = document.createElement('canvas');
  canvas.width = maxW;
  canvas.height = totalH;
  const ctx = canvas.getContext('2d', { alpha: false });
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, maxW, totalH);

  let y = 0;
  for (let i = 0; i < imgs.length; i++) {
    const im = imgs[i];
    ctx.drawImage(im, 0, y);
    if (i < imgs.length - 1) {
      // Subtle hairline divider between stitched fragments
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(24, y + im.naturalHeight + Math.floor(gap / 2), maxW - 48, 1);
    }
    y += im.naturalHeight + gap;
  }

  return canvas.toDataURL('image/jpeg', 0.92);
}

/**
 * Crop a rectangular normalized box `{ xStartRatio, yStartRatio, xEndRatio, yEndRatio }`
 * from a rendered PDF page dataUrl into a crisp standalone image dataUrl.
 */
export async function cropRegionFromPageImage(pageDataUrl, box) {
  const img = await loadImage(pageDataUrl);
  const sx = Math.max(0, Math.round(img.naturalWidth * (box.xStartRatio ?? 0.03)));
  const sy = Math.max(0, Math.round(img.naturalHeight * (box.yStartRatio ?? 0.05)));
  const ex = Math.min(img.naturalWidth, Math.round(img.naturalWidth * (box.xEndRatio ?? 0.97)));
  const ey = Math.min(img.naturalHeight, Math.round(img.naturalHeight * (box.yEndRatio ?? 0.35)));
  const sw = Math.max(40, ex - sx);
  const sh = Math.max(36, ey - sy);

  const canvas = document.createElement('canvas');
  canvas.width = sw;
  canvas.height = sh;
  const ctx = canvas.getContext('2d', { alpha: false });
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, sw, sh);
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

  return canvas.toDataURL('image/jpeg', 0.92);
}

/**
 * Render an uploaded PDF File into high-DPI page images, extract text coordinates,
 * auto-crop questions (excluding blank solution grids & auto-attaching shared context blocks),
 * and auto-extract official answers from "BẢNG ĐÁP ÁN" if present in the PDF!
 */
export async function processPdfFile(file, preset = 'thptqg', onProgress = null) {
  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;

  const pageCount = pdf.numPages;
  const renderedPages = [];
  const textPages = [];

  // Crisp scale 2.0 for sharp matrices, fractions, and Oxyz figures
  const renderScale = 2.0;

  for (let i = 1; i <= pageCount; i++) {
    onProgress?.({ current: i, total: pageCount });
    const page = await pdf.getPage(i);
    const baseViewport = page.getViewport({ scale: 1.0 });
    const hiViewport = page.getViewport({ scale: renderScale });

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(hiViewport.width);
    canvas.height = Math.round(hiViewport.height);
    const ctx = canvas.getContext('2d', { alpha: false });
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({ canvasContext: ctx, viewport: hiViewport }).promise;

    const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
    renderedPages.push({
      pageIndex: i - 1,
      dataUrl,
      width: canvas.width,
      height: canvas.height,
      logicalWidth: baseViewport.width,
      logicalHeight: baseViewport.height,
    });

    const textContent = await page.getTextContent();
    const items = textContent.items
      .filter((it) => typeof it.str === 'string' && it.str.trim().length > 0)
      .map((it) => {
        const tx = pdfjsLib.Util.transform(baseViewport.transform, it.transform);
        const fontHeight = Math.hypot(tx[2], tx[3]) || it.height || 12;
        return {
          str: it.str,
          x: tx[4],
          y: tx[5] - fontHeight,
          width: it.width || it.str.length * 5,
          height: fontHeight,
        };
      });

    textPages.push({
      pageIndex: i - 1,
      width: baseViewport.width,
      height: baseViewport.height,
      items,
    });
  }

  const rawBoxes = detectQuestionCropBoxes(textPages, preset);
  const extractedAnswers = extractAnswerKeyFromPdfPages(textPages, preset);
  const extractedMeta = extractExamMetaFromPdfPages(textPages);

  // Cache rendered context images so Q21 & Q22 reuse the exact same shared context snippet
  const contextImgCache = new Map();

  const croppedBoxes = await Promise.all(
    rawBoxes.map(async (box) => {
      const pageObj = renderedPages[box.pageIndex];
      const qImg = pageObj ? await cropRegionFromPageImage(pageObj.dataUrl, box) : null;

      if (box.contextBox && qImg) {
        const ctxKey = `${box.contextBox.pageIndex}:${box.contextBox.from}-${box.contextBox.to}`;
        let ctxImg = contextImgCache.get(ctxKey);
        if (!ctxImg) {
          const ctxPage = renderedPages[box.contextBox.pageIndex];
          if (ctxPage) {
            ctxImg = await cropRegionFromPageImage(ctxPage.dataUrl, box.contextBox);
            contextImgCache.set(ctxKey, ctxImg);
          }
        }
        if (ctxImg) {
          const stitched = await stitchImagesVertically([ctxImg, qImg], 10);
          return { ...box, cropImage: stitched, hasAttachedContext: true };
        }
      }

      return { ...box, cropImage: qImg };
    })
  );

  return {
    fileName: file.name,
    pageCount,
    pages: renderedPages,
    boxes: croppedBoxes,
    hasTextLayer: textPages.some((p) => p.items.length > 0),
    extractedAnswers,
    extractedMeta,
  };
}
