// Trung tâm Công cụ Toán học (/tools)
// Bento Grid Hub + 7 Interactive Academic Modules (lazy-loaded heavy simulators)

import React, { lazy, Suspense } from 'react';
import { FORMULAS_DATA } from '../formulasData';
import { Graph2DSimulator } from './Graph2DSimulator';
import { FormulaLibrary } from './FormulaLibrary';
import { MathScratchpad } from './MathScratchpad';
import { VariationTableTool } from './VariationTableTool';
import { ParametricLabTool } from './ParametricLabTool';
import { TrigStatsTool } from './TrigStatsTool';
import './tools.css';

// Lazy-load 3D Simulator chunk only when the student opens the 3D Oxyz tab
const Space3DSimulator = lazy(() =>
  import('./Space3DSimulator').then(({ Space3DSimulator }) => ({ default: Space3DSimulator }))
);

const TOOL_CARDS = [
  {
    id: 'vtable',
    kicker: 'KHẢO SÁT HÀM SỐ · SVG & TIKZ',
    title: 'Tạo Bảng Biến Thiên chuẩn SGK',
    desc: 'Nhập hàm bậc 3, bậc 4 trùng phương, phân thức 1/1 hoặc 2/1 — tự tính y\', cực trị, tiệm cận, vẽ SVG chuẩn SGK, Copy TikZ và tải PNG.',
    meta: 'SVG · Copy TikZ · PNG',
    accent: 'cobalt',
    wide: true,
  },
  {
    id: 'paramlab',
    kicker: 'THAM SỐ M · REAL-TIME',
    title: 'Đồ thị Tham số m (Slider Lab)',
    desc: 'Thanh trượt m tùy chỉnh Min/Max/Step + Play/Pause tự chạy, tự động đánh dấu Cực đại, Cực tiểu và giao điểm trục tọa độ real-time.',
    meta: 'Cực trị & Giao điểm',
    accent: 'violet',
    wide: false,
  },
  {
    id: 'trigstats',
    kicker: 'LƯỢNG GIÁC & THỐNG KÊ 12',
    title: 'Vòng tròn Lượng giác & Mẫu ghép nhóm',
    desc: 'Kéo điểm M trên vòng tròn đơn vị xem sin, cos, tan, cot trực tiếp; tính x̄, Q₁, Q₂, Q₃, ΔQ, s², s và vẽ Histogram Toán 12 mới.',
    meta: '2 tab tương tác',
    accent: 'emerald',
    wide: false,
  },
  {
    id: 'graph2d',
    kicker: 'MÔ PHỎNG 2D · OXY',
    title: 'Đồ thị Nhiều Hàm số (Oxy)',
    desc: 'Vẽ đồng thời nhiều biểu thức hàm số trên hệ trục Oxy, kéo zoom mượt và quan sát giao điểm trực quan.',
    meta: '2D Interactive Canvas',
    accent: 'cobalt',
    wide: true,
  },
  {
    id: 'space3d',
    kicker: 'HÌNH HỌC 3D · OXYZ',
    title: 'Không gian 3D Oxyz (360°)',
    desc: 'Xoay tự do 360°, dựng Điểm A(x,y,z), Vector, Mặt phẳng, Mặt cầu và tính nhanh khoảng cách, vị trí tương đối.',
    meta: 'Lazy-loaded 3D Engine',
    accent: 'violet',
    wide: false,
  },
  {
    id: 'formulas',
    kicker: 'TRA CỨU NHANH · CTRL + K',
    title: 'Thư viện Công thức Toán 10–12',
    desc: 'Hệ thống công thức trọng tâm render KaTeX sắc nét theo lớp và chuyên đề, sao chép LaTeX hoặc lưu 1-click vào Mistake Vault.',
    meta: `${FORMULAS_DATA.length} công thức chuẩn`,
    accent: 'emerald',
    wide: false,
  },
  {
    id: 'scratchpad',
    kicker: 'PHÁC THẢO · SCRATCHPAD',
    title: 'Bảng nháp Toán học',
    desc: 'Không gian giấy lưới chấm / ô ly sạch sẽ để phác thảo đồ thị, hình không gian và xuất ảnh PNG hoặc lưu vào Sổ tay.',
    meta: 'Chuột & Bút cảm ứng',
    accent: 'navy',
    wide: true,
  },
];

const TOOL_TABS = [
  ['vtable', 'Bảng biến thiên'],
  ['paramlab', 'Tham số m'],
  ['trigstats', 'Lượng giác & Thống kê'],
  ['graph2d', 'Đồ thị 2D'],
  ['space3d', '3D Oxyz'],
  ['formulas', 'Công thức'],
  ['scratchpad', 'Bảng nháp'],
];

export function MathToolsHub({
  activeTool = 'hub',
  onSelectTool,
  onSaveToVault,
  vaultItems,
  onOpenCommandPalette,
}) {
  return (
    <div className="tools-shell">
      {activeTool === 'hub' ? (
        <>
          <section className="tools-hero">
            <div>
              <span className="eyebrow">TRUNG TÂM CÔNG CỤ TOÁN HỌC · /TOOLS</span>
              <h1>Không gian Trực quan &amp; Tra cứu Toán học</h1>
              <p>
                Tập trung 100% vào tư duy toán học: lập Bảng biến thiên SGK, mô phỏng hàm chứa tham số m, Vòng tròn lượng giác, Thống kê Toán 12 mới, Không gian 3D Oxyz và tra cứu công thức (`Ctrl + K`).
              </p>
            </div>
            <div className="tools-hero-right">
              <button type="button" className="cta-primary" onClick={onOpenCommandPalette}>
                <span>Tra cứu nhanh Công thức</span>
                <kbd className="kbd-hint mono-num">Ctrl + K</kbd>
              </button>
              <button type="button" className="cta-secondary" onClick={() => onSelectTool('vtable')}>
                Tạo Bảng Biến Thiên →
              </button>
            </div>
          </section>

          <section className="tools-bento-grid" aria-label="Danh sách công cụ toán học">
            {TOOL_CARDS.map((card) => (
              <button
                key={card.id}
                type="button"
                className={`tool-bento-card accent-${card.accent} ${card.wide ? 'is-wide' : ''}`}
                onClick={() => onSelectTool(card.id)}
              >
                <div className="tool-bento-top">
                  <span className="tool-kicker mono-num">{card.kicker}</span>
                  <span className="tool-meta-pill mono-num">{card.meta}</span>
                </div>
                <h2>{card.title}</h2>
                <p>{card.desc}</p>
                <div className="tool-bento-foot">
                  <span>Mở công cụ</span>
                  <span className="cta-arrow" aria-hidden="true">→</span>
                </div>
              </button>
            ))}
          </section>
        </>
      ) : (
        <>
          <header className="tools-topbar">
            <button
              type="button"
              className="cta-secondary btn-sm"
              onClick={() => onSelectTool('hub')}
            >
              ← Hub
            </button>

            <div className="segmented-toggle compact tools-tab-strip" role="tablist" aria-label="Chuyển đổi công cụ toán học">
              {TOOL_TABS.map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={activeTool === id}
                  className={activeTool === id ? 'active' : ''}
                  onClick={() => onSelectTool(id)}
                >
                  {label}
                </button>
              ))}
            </div>

            <button
              type="button"
              className="ribbon-btn mono-num"
              onClick={onOpenCommandPalette}
            >
              Ctrl + K
            </button>
          </header>

          <section className="tools-stage-panel">
            {activeTool === 'vtable' && <VariationTableTool />}
            {activeTool === 'paramlab' && <ParametricLabTool />}
            {activeTool === 'trigstats' && <TrigStatsTool />}
            {activeTool === 'graph2d' && <Graph2DSimulator />}
            {activeTool === 'space3d' && (
              <Suspense fallback={<p role="status" className="loading-state">Đang tải mô phỏng không gian 3D Oxyz…</p>}>
                <Space3DSimulator />
              </Suspense>
            )}
            {activeTool === 'formulas' && (
              <FormulaLibrary
                onSaveToVault={onSaveToVault}
                vaultItems={vaultItems}
                onOpenCommandPalette={onOpenCommandPalette}
              />
            )}
            {activeTool === 'scratchpad' && <MathScratchpad onSaveToVault={onSaveToVault} />}
          </section>
        </>
      )}
    </div>
  );
}
