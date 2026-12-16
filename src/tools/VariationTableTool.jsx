// Tool 1: Variation Table Generator (Bảng Biến Thiên chuẩn SGK bằng SVG + Copy LaTeX TikZ + Tải PNG)
import React, { useMemo, useRef, useState } from 'react';
import {
  analyzeVariationFunction,
  generateTikzVariationCode,
} from '../../shared/mathToolsEngine.mjs';
import { MathFormula } from '../vault/MathText';

const PRESETS = [
  {
    id: 'cubic',
    label: 'Hàm bậc 3',
    hint: 'y = ax³ + bx² + cx + d',
    defaults: { a: 1, b: -3, c: 0, d: 2 },
    fields: [
      ['a', 'a (x³)'],
      ['b', 'b (x²)'],
      ['c', 'c (x)'],
      ['d', 'd'],
    ],
  },
  {
    id: 'quartic',
    label: 'Bậc 4 trùng phương',
    hint: 'y = ax⁴ + bx² + c',
    defaults: { a: 1, b: -2, c: 1 },
    fields: [
      ['a', 'a (x⁴)'],
      ['b', 'b (x²)'],
      ['c', 'c'],
    ],
  },
  {
    id: 'rational11',
    label: 'Phân thức bậc 1/1',
    hint: 'y = (ax + b)/(cx + d)',
    defaults: { a: 2, b: -1, c: 1, d: -1 },
    fields: [
      ['a', 'a (tử)'],
      ['b', 'b (tử)'],
      ['c', 'c (mẫu)'],
      ['d', 'd (mẫu)'],
    ],
  },
  {
    id: 'rational21',
    label: 'Phân thức bậc 2/1',
    hint: 'y = (ax² + bx + c)/(px + q)',
    defaults: { a: 1, b: -2, c: 2, p: 1, q: -1 },
    fields: [
      ['a', 'a (x²)'],
      ['b', 'b (x)'],
      ['c', 'c'],
      ['p', 'p (mẫu)'],
      ['q', 'q (mẫu)'],
    ],
  },
];

export function VariationTableTool() {
  const [kind, setKind] = useState('cubic');
  const [coeffs, setCoeffs] = useState(PRESETS[0].defaults);
  const [copiedTikz, setCopiedTikz] = useState(false);
  const [showTikz, setShowTikz] = useState(false);

  const svgRef = useRef(null);
  const activePreset = PRESETS.find((p) => p.id === kind) || PRESETS[0];

  const analysis = useMemo(() => analyzeVariationFunction(kind, coeffs), [kind, coeffs]);
  const tikzCode = useMemo(() => generateTikzVariationCode(analysis), [analysis]);

  function switchKind(nextKind) {
    const found = PRESETS.find((p) => p.id === nextKind);
    setKind(nextKind);
    if (found) setCoeffs({ ...found.defaults });
  }

  async function handleCopyTikz() {
    if (!tikzCode) return;
    try {
      await navigator.clipboard.writeText(tikzCode);
      setCopiedTikz(true);
      window.setTimeout(() => setCopiedTikz(false), 1800);
    } catch {
      setShowTikz(true);
    }
  }

  function handleDownloadPng() {
    const svgEl = svgRef.current;
    if (!svgEl) return;
    const serializer = new XMLSerializer();
    const svgStr = serializer.serializeToString(svgEl);
    const svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      const scale = 2;
      const w = Number(svgEl.getAttribute('width')) || 840;
      const h = Number(svgEl.getAttribute('height')) || 280;
      const canvas = document.createElement('canvas');
      canvas.width = w * scale;
      canvas.height = h * scale;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.scale(scale, scale);
      ctx.drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      const a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = `bang-bien-thien-${kind}.png`;
      a.click();
    };
    img.src = url;
  }

  // SVG Geometry constants (SGK-standard 3 rows: x, y', y)
  const svgW = 860;
  const svgH = 290;
  const leftColW = 74;
  const row1Y = 48; // bottom of x row
  const row2Y = 98; // bottom of y' row
  const row3Top = row2Y;
  const row3Bot = svgH - 12;
  const yPosMap = {
    top: row3Top + 34,
    mid: (row3Top + row3Bot) / 2,
    bottom: row3Bot - 24,
  };

  const nodeCount = analysis.ok ? analysis.nodes.length : 0;
  const usableW = svgW - leftColW - 44;
  const getNodeX = (i) =>
    leftColW + 28 + (nodeCount > 1 ? (i / (nodeCount - 1)) * usableW : usableW / 2);

  return (
    <div className="vtable-shell">
      {/* Top Controls */}
      <div className="vtable-controls-card">
        <div className="vtable-kind-row">
          <div className="segmented-toggle compact" role="tablist" aria-label="Chọn dạng hàm số">
            {PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                role="tab"
                aria-selected={kind === p.id}
                className={kind === p.id ? 'active' : ''}
                onClick={() => switchKind(p.id)}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="studio-ribbon-group">
            <button
              type="button"
              className="ribbon-btn"
              disabled={!analysis.ok}
              onClick={() => setShowTikz((v) => !v)}
            >
              {showTikz ? 'Ẩn mã TikZ' : 'Xem mã TikZ'}
            </button>
            <button
              type="button"
              className="ribbon-btn is-tinted"
              disabled={!analysis.ok}
              onClick={handleCopyTikz}
            >
              {copiedTikz ? '✓ Đã Copy LaTeX (TikZ)' : 'Copy mã LaTeX (TikZ)'}
            </button>
            <button
              type="button"
              className="cta-primary btn-sm"
              disabled={!analysis.ok}
              onClick={handleDownloadPng}
            >
              Tải ảnh PNG
            </button>
          </div>
        </div>

        {/* Coefficient Inputs */}
        <div className="vtable-coeff-row">
          <span className="vtable-form-hint mono-num">{activePreset.hint}</span>
          <div className="vtable-coeff-inputs">
            {activePreset.fields.map(([key, label]) => (
              <label key={key} className="vtable-coeff-field">
                <span>{label}</span>
                <input
                  type="number"
                  step="0.5"
                  className="mono-num"
                  value={coeffs[key] ?? 0}
                  onChange={(e) =>
                    setCoeffs((prev) => ({ ...prev, [key]: e.target.value }))
                  }
                />
              </label>
            ))}
          </div>
        </div>
      </div>

      {!analysis.ok ? (
        <div className="validator-box is-error" role="alert">
          <strong>Không thể lập bảng biến thiên:</strong> {analysis.error}
        </div>
      ) : (
        <>
          {/* Summary Formula + Derivative + Asymptotes */}
          <div className="vtable-summary-grid">
            <div className="vtable-info-card">
              <small>Hàm số đã nhập</small>
              <MathFormula latex={analysis.formulaLatex} displayMode={false} />
            </div>
            <div className="vtable-info-card">
              <small>Đạo hàm bậc nhất</small>
              <MathFormula latex={analysis.derivativeLatex} displayMode={false} />
            </div>
            <div className="vtable-info-card">
              <small>Tập xác định &amp; Tiệm cận</small>
              <strong className="mono-num">{analysis.domainText}</strong>
              {analysis.asymptoteDesc.length > 0 && (
                <div className="vtable-asym-pills">
                  {analysis.asymptoteDesc.map((t) => (
                    <span key={t} className="pill-blue mono-num">
                      {t}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* SGK-Standard SVG Variation Table */}
          <div className="vtable-svg-stage">
            <svg
              ref={svgRef}
              xmlns="http://www.w3.org/2000/svg"
              width={svgW}
              height={svgH}
              viewBox={`0 0 ${svgW} ${svgH}`}
              role="img"
              aria-label="Bảng biến thiên chuẩn SGK"
            >
              <defs>
                <marker
                  id="vt-arrow"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="7"
                  markerHeight="7"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#2563EB" />
                </marker>
              </defs>

              {/* Outer crisp border */}
              <rect
                x="1"
                y="1"
                width={svgW - 2}
                height={svgH - 2}
                rx="12"
                fill="#FFFFFF"
                stroke="#0F172A"
                strokeWidth="1.6"
              />
              {/* Header column subtle tint */}
              <rect x="2" y="2" width={leftColW - 2} height={svgH - 4} rx="10" fill="#F8FAFC" />

              {/* Row dividers */}
              <line x1={leftColW} y1="1" x2={leftColW} y2={svgH - 1} stroke="#0F172A" strokeWidth="1.4" />
              <line x1="1" y1={row1Y} x2={svgW - 1} y2={row1Y} stroke="#0F172A" strokeWidth="1.4" />
              <line x1="1" y1={row2Y} x2={svgW - 1} y2={row2Y} stroke="#0F172A" strokeWidth="1.4" />

              {/* Row Labels x, y', y */}
              <text x={leftColW / 2} y={row1Y / 2 + 6} textAnchor="middle" fontFamily="Georgia, serif" fontStyle="italic" fontSize="18" fontWeight="700" fill="#0F172A">
                x
              </text>
              <text x={leftColW / 2} y={(row1Y + row2Y) / 2 + 6} textAnchor="middle" fontFamily="Georgia, serif" fontStyle="italic" fontSize="18" fontWeight="700" fill="#0F172A">
                y&apos;
              </text>
              <text x={leftColW / 2} y={(row2Y + svgH) / 2 + 6} textAnchor="middle" fontFamily="Georgia, serif" fontStyle="italic" fontSize="18" fontWeight="700" fill="#0F172A">
                y
              </text>

              {/* Nodes on x, y' and y rows */}
              {analysis.nodes.map((nd, i) => {
                const cx = getNodeX(i);
                return (
                  <g key={`node-${i}`}>
                    {/* x value */}
                    <text
                      x={cx}
                      y={row1Y / 2 + 6}
                      textAnchor="middle"
                      fontFamily="JetBrains Mono, monospace"
                      fontSize="14.5"
                      fontWeight="700"
                      fill="#0F172A"
                    >
                      {nd.label}
                    </text>

                    {/* y' marker: 0 or || (vertical asymptote) */}
                    {nd.type === 'root' && (
                      <text
                        x={cx}
                        y={(row1Y + row2Y) / 2 + 6}
                        textAnchor="middle"
                        fontFamily="JetBrains Mono, monospace"
                        fontSize="15"
                        fontWeight="700"
                        fill="#1D4ED8"
                      >
                        0
                      </text>
                    )}

                    {nd.type === 'asymptote' && (
                      <>
                        {/* Double vertical bar || across y' and y rows */}
                        <line x1={cx - 3} y1={row1Y + 2} x2={cx - 3} y2={svgH - 2} stroke="#DC2626" strokeWidth="1.5" />
                        <line x1={cx + 3} y1={row1Y + 2} x2={cx + 3} y2={svgH - 2} stroke="#DC2626" strokeWidth="1.5" />
                        {/* Left limit & Right limit */}
                        <text
                          x={cx - 12}
                          y={yPosMap[nd.leftPos]}
                          textAnchor="end"
                          fontFamily="JetBrains Mono, monospace"
                          fontSize="13.5"
                          fontWeight="700"
                          fill="#DC2626"
                        >
                          {nd.yLeftLabel}
                        </text>
                        <text
                          x={cx + 12}
                          y={yPosMap[nd.rightPos]}
                          textAnchor="start"
                          fontFamily="JetBrains Mono, monospace"
                          fontSize="13.5"
                          fontWeight="700"
                          fill="#DC2626"
                        >
                          {nd.yRightLabel}
                        </text>
                      </>
                    )}

                    {/* y value at inf or critical root */}
                    {nd.type !== 'asymptote' && (
                      <g>
                        <text
                          x={cx}
                          y={yPosMap[nd.pos]}
                          textAnchor="middle"
                          fontFamily="JetBrains Mono, monospace"
                          fontSize="14.5"
                          fontWeight="700"
                          fill={nd.extremum ? '#1D4ED8' : '#0F172A'}
                        >
                          {nd.yLabel}
                        </text>
                        {nd.extremum && (
                          <text
                            x={cx}
                            y={nd.pos === 'top' ? yPosMap[nd.pos] - 16 : yPosMap[nd.pos] + 16}
                            textAnchor="middle"
                            fontFamily="Inter, sans-serif"
                            fontSize="10.5"
                            fontWeight="700"
                            fill="#6D28D9"
                          >
                            {nd.extremum}
                          </text>
                        )}
                      </g>
                    )}
                  </g>
                );
              })}

              {/* Interval signs (+ / -) & diagonal variation arrows */}
              {analysis.intervals.map((iv, i) => {
                const leftNode = analysis.nodes[i];
                const rightNode = analysis.nodes[i + 1];
                const x1Base = getNodeX(i);
                const x2Base = getNodeX(i + 1);
                const midX = (x1Base + x2Base) / 2;

                const startPos = leftNode.type === 'asymptote' ? leftNode.rightPos : leftNode.pos;
                const endPos = rightNode.type === 'asymptote' ? rightNode.leftPos : rightNode.pos;

                const padStart = leftNode.type === 'asymptote' ? 38 : 26;
                const padEnd = rightNode.type === 'asymptote' ? 38 : 26;
                const ax1 = x1Base + padStart;
                const ax2 = x2Base - padEnd;
                const ay1 = yPosMap[startPos] + (startPos === 'top' ? 10 : startPos === 'bottom' ? -14 : 0);
                const ay2 = yPosMap[endPos] + (endPos === 'top' ? 10 : endPos === 'bottom' ? -14 : 0);

                return (
                  <g key={`iv-${i}`}>
                    <text
                      x={midX}
                      y={(row1Y + row2Y) / 2 + 6}
                      textAnchor="middle"
                      fontFamily="JetBrains Mono, monospace"
                      fontSize="18"
                      fontWeight="700"
                      fill={iv.sign === '+' ? '#047857' : '#DC2626'}
                    >
                      {iv.sign}
                    </text>
                    {ax2 > ax1 + 16 && (
                      <line
                        x1={ax1}
                        y1={ay1}
                        x2={ax2}
                        y2={ay2}
                        stroke="#2563EB"
                        strokeWidth="2.2"
                        markerEnd="url(#vt-arrow)"
                      />
                    )}
                  </g>
                );
              })}
            </svg>
          </div>

          {showTikz && (
            <div className="canonical-diff-box">
              <div className="canonical-diff-head">
                <strong>Mã LaTeX TikZ (`tkz-tab`) chuẩn cho Overleaf / Tài liệu giảng dạy</strong>
                <button type="button" className="ribbon-btn" onClick={handleCopyTikz}>
                  {copiedTikz ? '✓ Đã sao chép' : 'Copy'}
                </button>
              </div>
              <pre className="mono-num">{tikzCode}</pre>
            </div>
          )}
        </>
      )}
    </div>
  );
}
