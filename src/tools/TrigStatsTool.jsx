// Tool 3: Trigonometry & Grouped Statistics (2 sub-tabs: Interactive Unit Circle + Grouped Statistics Toán 12 mới)
import React, { useMemo, useRef, useState } from 'react';
import { computeGroupedStats } from '../../shared/mathToolsEngine.mjs';

const SPECIAL_ANGLES = [
  { deg: 0, radLabel: '0' },
  { deg: 30, radLabel: 'π/6' },
  { deg: 45, radLabel: 'π/4' },
  { deg: 60, radLabel: 'π/3' },
  { deg: 90, radLabel: 'π/2' },
  { deg: 120, radLabel: '2π/3' },
  { deg: 135, radLabel: '3π/4' },
  { deg: 150, radLabel: '5π/6' },
  { deg: 180, radLabel: 'π' },
  { deg: 210, radLabel: '7π/6' },
  { deg: 225, radLabel: '5π/4' },
  { deg: 240, radLabel: '4π/3' },
  { deg: 270, radLabel: '3π/2' },
  { deg: 300, radLabel: '5π/3' },
  { deg: 315, radLabel: '7π/4' },
  { deg: 330, radLabel: '11π/6' },
];

const SAMPLE_GROUPED_ROWS = [
  { id: 'g1', from: 20, to: 25, freq: 5 },
  { id: 'g2', from: 25, to: 30, freq: 12 },
  { id: 'g3', from: 30, to: 35, freq: 18 },
  { id: 'g4', from: 35, to: 40, freq: 10 },
  { id: 'g5', from: 40, to: 45, freq: 5 },
];

export function TrigStatsTool() {
  const [subTab, setSubTab] = useState('trig'); // 'trig' | 'stats'

  // ---------- TAB 1: UNIT CIRCLE STATE ----------
  const [deg, setDeg] = useState(60);
  const svgRef = useRef(null);
  const draggingRef = useRef(false);

  const rad = (deg * Math.PI) / 180;
  const cosVal = Math.cos(rad);
  const sinVal = Math.sin(rad);
  const tanUndef = Math.abs(cosVal) < 1e-6;
  const cotUndef = Math.abs(sinVal) < 1e-6;
  const tanVal = tanUndef ? null : sinVal / cosVal;
  const cotVal = cotUndef ? null : cosVal / sinVal;
  const exactSpecial = SPECIAL_ANGLES.find((a) => Math.abs(a.deg - deg) < 0.6);

  // SVG Unit Circle geometry
  const size = 400;
  const cx = size / 2;
  const cy = size / 2;
  const R = 142;
  const mx = cx + R * cosVal;
  const my = cy - R * sinVal;

  function updateAngleFromPointer(e) {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * size;
    const py = ((e.clientY - rect.top) / rect.height) * size;
    let angleDeg = (Math.atan2(cy - py, px - cx) * 180) / Math.PI;
    if (angleDeg < 0) angleDeg += 360;
    // Soft magnetic snap within 2.2° of special textbook angles
    const snap = SPECIAL_ANGLES.find((a) => Math.abs(a.deg - angleDeg) < 2.2);
    setDeg(snap ? snap.deg : Math.round(angleDeg));
  }

  // Arc path for angle sector
  const arcR = 36;
  const arcEndX = cx + arcR * cosVal;
  const arcEndY = cy - arcR * sinVal;
  const largeArc = deg > 180 ? 1 : 0;

  // ---------- TAB 2: GROUPED STATS STATE ----------
  const [rows, setRows] = useState(SAMPLE_GROUPED_ROWS);
  const stats = useMemo(() => computeGroupedStats(rows), [rows]);
  const maxFreq = stats.ok ? Math.max(1, ...stats.rows.map((r) => r.freq)) : 1;

  function addRow() {
    const last = rows[rows.length - 1];
    const width = last ? Math.max(1, Number(last.to) - Number(last.from)) : 5;
    const nextFrom = last ? Number(last.to) : 0;
    setRows((prev) => [
      ...prev,
      { id: `g-${Date.now()}`, from: nextFrom, to: nextFrom + width, freq: 6 },
    ]);
  }

  return (
    <div className="trigstats-shell">
      <div className="trigstats-subbar">
        <div className="segmented-toggle" role="tablist" aria-label="Công cụ Lượng giác & Thống kê">
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'trig'}
            className={subTab === 'trig' ? 'active' : ''}
            onClick={() => setSubTab('trig')}
          >
            Vòng tròn Lượng giác
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'stats'}
            className={subTab === 'stats' ? 'active' : ''}
            onClick={() => setSubTab('stats')}
          >
            Thống kê Mẫu ghép nhóm (Toán 12 mới)
          </button>
        </div>
      </div>

      {subTab === 'trig' ? (
        <div className="trig-layout">
          {/* Interactive SVG Unit Circle */}
          <div className="trig-circle-stage">
            <svg
              ref={svgRef}
              viewBox={`0 0 ${size} ${size}`}
              className="trig-svg"
              role="img"
              aria-label="Vòng tròn lượng giác đơn vị tương tác"
              onPointerDown={(e) => {
                draggingRef.current = true;
                e.currentTarget.setPointerCapture(e.pointerId);
                updateAngleFromPointer(e);
              }}
              onPointerMove={(e) => {
                if (draggingRef.current) updateAngleFromPointer(e);
              }}
              onPointerUp={() => {
                draggingRef.current = false;
              }}
            >
              {/* Soft background grid */}
              <circle cx={cx} cy={cy} r={R} fill="#FAFCFF" stroke="#CBD5E1" strokeWidth="1.8" />
              <line x1="24" y1={cy} x2={size - 24} y2={cy} stroke="#64748B" strokeWidth="1.5" />
              <line x1={cx} y1="24" x2={cx} y2={size - 24} stroke="#64748B" strokeWidth="1.5" />

              {/* Axis labels */}
              <text x={size - 16} y={cy - 8} textAnchor="end" fontFamily="JetBrains Mono, monospace" fontSize="11.5" fontWeight="700" fill="#2563EB">
                cos (x)
              </text>
              <text x={cx + 8} y="30" fontFamily="JetBrains Mono, monospace" fontSize="11.5" fontWeight="700" fill="#059669">
                sin (y)
              </text>
              <text x={cx + R + 8} y={cy + 15} fontFamily="JetBrains Mono, monospace" fontSize="11" fill="#64748B">1</text>
              <text x={cx - R - 18} y={cy + 15} fontFamily="JetBrains Mono, monospace" fontSize="11" fill="#64748B">-1</text>
              <text x={cx + 8} y={cy - R - 6} fontFamily="JetBrains Mono, monospace" fontSize="11" fill="#64748B">1</text>
              <text x={cx + 8} y={cy + R + 14} fontFamily="JetBrains Mono, monospace" fontSize="11" fill="#64748B">-1</text>

              {/* Angle sector */}
              {deg > 0 && deg < 360 && (
                <path
                  d={`M ${cx} ${cy} L ${cx + arcR} ${cy} A ${arcR} ${arcR} 0 ${largeArc} 0 ${arcEndX} ${arcEndY} Z`}
                  fill="rgba(37, 99, 235, 0.14)"
                  stroke="#2563EB"
                  strokeWidth="1.4"
                />
              )}

              {/* Orthogonal projections onto cos (Ox) and sin (Oy) */}
              <line x1={mx} y1={my} x2={mx} y2={cy} stroke="#059669" strokeWidth="1.8" strokeDasharray="5 4" />
              <line x1={mx} y1={my} x2={cx} y2={my} stroke="#2563EB" strokeWidth="1.8" strokeDasharray="5 4" />

              {/* Highlighted cos & sin segments along the axes */}
              <line x1={cx} y1={cy} x2={mx} y2={cy} stroke="#2563EB" strokeWidth="4" strokeLinecap="round" />
              <line x1={cx} y1={cy} x2={cx} y2={my} stroke="#059669" strokeWidth="4" strokeLinecap="round" />

              {/* Radius vector OM */}
              <line x1={cx} y1={cy} x2={mx} y2={my} stroke="#0F172A" strokeWidth="2.4" />

              {/* Projection dots */}
              <circle cx={mx} cy={cy} r="4.5" fill="#2563EB" />
              <circle cx={cx} cy={my} r="4.5" fill="#059669" />

              {/* Draggable Point M */}
              <circle cx={mx} cy={my} r="10" fill="rgba(37, 99, 235, 0.2)" />
              <circle cx={mx} cy={my} r="6.5" fill="#2563EB" stroke="#FFFFFF" strokeWidth="2.2" />
              <text
                x={mx + (cosVal >= 0 ? 13 : -36)}
                y={my + (sinVal >= 0 ? -10 : 18)}
                fontFamily="JetBrains Mono, monospace"
                fontSize="12.5"
                fontWeight="700"
                fill="#0F172A"
              >
                M
              </text>
            </svg>
            <small className="trig-drag-hint">Kéo điểm M trực tiếp trên vòng tròn đơn vị để thay đổi góc α</small>
          </div>

          {/* Right: Live Angle & Trig Telemetry */}
          <div className="trig-info-col">
            <div className="param-hero-badge">
              <div className="param-hero-top">
                <span>GÓC LƯỢNG GIÁC α</span>
                {exactSpecial && <span className="adm-delta dark-pill mono-num">{exactSpecial.radLabel}</span>}
              </div>
              <div className="trig-angle-readout mono-num">
                <strong>{deg}°</strong>
                <span>{rad.toFixed(4)} rad</span>
              </div>
              <input
                type="range"
                min={0}
                max={360}
                step={1}
                value={deg}
                onChange={(e) => setDeg(Number(e.target.value))}
              />
            </div>

            <div className="trig-values-grid">
              <div className="trig-val-card tone-emerald">
                <span>sin α (trục Oy)</span>
                <strong className="mono-num">{sinVal.toFixed(4)}</strong>
              </div>
              <div className="trig-val-card tone-blue">
                <span>cos α (trục Ox)</span>
                <strong className="mono-num">{cosVal.toFixed(4)}</strong>
              </div>
              <div className="trig-val-card tone-violet">
                <span>tan α = sin / cos</span>
                <strong className="mono-num">{tanUndef ? 'Không XĐ' : tanVal.toFixed(4)}</strong>
              </div>
              <div className="trig-val-card tone-slate">
                <span>cot α = cos / sin</span>
                <strong className="mono-num">{cotUndef ? 'Không XĐ' : cotVal.toFixed(4)}</strong>
              </div>
            </div>

            <div className="sim-presets-box">
              <span>Chọn nhanh góc đặc biệt:</span>
              <div className="sim-preset-chips">
                {SPECIAL_ANGLES.filter((a) => a.deg <= 270).map((a) => (
                  <button
                    key={a.deg}
                    type="button"
                    className={`snippet-chip mono-num ${deg === a.deg ? 'is-active-chip' : ''}`}
                    onClick={() => setDeg(a.deg)}
                  >
                    {a.deg}° ({a.radLabel})
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* TAB 2: GROUPED STATISTICS (TOÁN 12 MỚI) */
        <div className="stats-layout">
          <div className="stats-input-col">
            <div className="sim-panel-head">
              <strong>Bảng tần số ghép nhóm [a; b)</strong>
              <div className="studio-ribbon-group">
                <button
                  type="button"
                  className="ribbon-btn"
                  onClick={() => setRows(SAMPLE_GROUPED_ROWS)}
                >
                  Mẫu SGK
                </button>
                <button type="button" className="ribbon-btn is-tinted" onClick={addRow}>
                  + Thêm nhóm
                </button>
              </div>
            </div>

            <div className="adm-table-wrap">
              <table className="adm-table stats-input-table">
                <thead>
                  <tr>
                    <th>Từ (a)</th>
                    <th>Đến (b)</th>
                    <th>Tần số (nᵢ)</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id}>
                      <td>
                        <input
                          type="number"
                          className="stats-cell-input mono-num"
                          value={r.from}
                          onChange={(e) =>
                            setRows((prev) =>
                              prev.map((x) => (x.id === r.id ? { ...x, from: e.target.value } : x))
                            )
                          }
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          className="stats-cell-input mono-num"
                          value={r.to}
                          onChange={(e) =>
                            setRows((prev) =>
                              prev.map((x) => (x.id === r.id ? { ...x, to: e.target.value } : x))
                            )
                          }
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          min={0}
                          className="stats-cell-input mono-num"
                          value={r.freq}
                          onChange={(e) =>
                            setRows((prev) =>
                              prev.map((x) => (x.id === r.id ? { ...x, freq: e.target.value } : x))
                            )
                          }
                        />
                      </td>
                      <td>
                        {rows.length > 1 && (
                          <button
                            type="button"
                            className="sim-del-btn"
                            aria-label="Xóa nhóm"
                            onClick={() => setRows((prev) => prev.filter((x) => x.id !== r.id))}
                          >
                            ×
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="stats-output-col">
            {!stats.ok ? (
              <div className="validator-box is-error">{stats.error}</div>
            ) : (
              <>
                {/* 6 Statistical Metric Cards */}
                <div className="stats-kpi-grid">
                  <div className="stats-kpi-tile primary">
                    <span>Số trung bình (x̄)</span>
                    <strong className="mono-num">{stats.mean}</strong>
                    <small className="mono-num">Cỡ mẫu n = {stats.n}</small>
                  </div>
                  <div className="stats-kpi-tile">
                    <span>Tứ phân vị Q₁</span>
                    <strong className="mono-num">{stats.q1}</strong>
                    <small>25% mẫu số liệu</small>
                  </div>
                  <div className="stats-kpi-tile">
                    <span>Trung vị Q₂ (Mₑ)</span>
                    <strong className="mono-num">{stats.q2}</strong>
                    <small>50% mẫu số liệu</small>
                  </div>
                  <div className="stats-kpi-tile">
                    <span>Tứ phân vị Q₃</span>
                    <strong className="mono-num">{stats.q3}</strong>
                    <small>75% mẫu số liệu</small>
                  </div>
                  <div className="stats-kpi-tile accent">
                    <span>Khoảng tứ phân vị ΔQ</span>
                    <strong className="mono-num">{stats.iqr}</strong>
                    <small>ΔQ = Q₃ − Q₁</small>
                  </div>
                  <div className="stats-kpi-tile">
                    <span>Phương sai s² · Độ lệch s</span>
                    <strong className="mono-num">{stats.variance}</strong>
                    <small className="mono-num">s = {stats.stdDev}</small>
                  </div>
                </div>

                {/* Histogram Chart */}
                <div className="stats-histogram-card">
                  <div className="adm-panel-head">
                    <div>
                      <strong>Biểu đồ tần số ghép nhóm (Histogram)</strong>
                      <small>Cột xanh Cobalt nổi bật nhóm có tần số lớn nhất</small>
                    </div>
                    <span className="pill-blue mono-num">x̄ = {stats.mean}</span>
                  </div>

                  <div className="adm-bar-chart stats-hist-bars" role="img" aria-label="Biểu đồ Histogram mẫu số liệu ghép nhóm">
                    {stats.rows.map((r, i) => {
                      const pct = Math.max(8, Math.round((r.freq / maxFreq) * 100));
                      const isPeak = r.freq === maxFreq;
                      return (
                        <div key={i} className="adm-bar-col" title={`[${r.from}; ${r.to}): n = ${r.freq}, đại diện c = ${r.mid}`}>
                          <span className="adm-bar-val mono-num">{r.freq}</span>
                          <div className="adm-bar-track">
                            <div
                              className={`adm-bar-fill ${isPeak ? 'is-peak' : ''}`}
                              style={{ height: `${pct}%` }}
                            />
                          </div>
                          <span className="adm-bar-label mono-num">
                            [{r.from}; {r.to})
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
