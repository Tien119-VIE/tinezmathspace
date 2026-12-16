// Trung tâm Công cụ Toán học (/tools)
// Bento Grid Hub + 4 Interactive Modules: Đồ thị 2D (Oxy), Không gian 3D (Oxyz - lazy), Thư viện Công thức, Bảng nháp Toán học

import React, { lazy, Suspense } from 'react';
import { FORMULAS_DATA } from '../formulasData';
import { Graph2DSimulator } from './Graph2DSimulator';
import { FormulaLibrary } from './FormulaLibrary';
import { MathScratchpad } from './MathScratchpad';
import './tools.css';

// Lazy-load 3D Simulator chunk only when the student opens the 3D Oxyz tab
const Space3DSimulator = lazy(() =>
  import('./Space3DSimulator').then(({ Space3DSimulator }) => ({ default: Space3DSimulator }))
);

const TOOL_CARDS = [
  {
    id: 'graph2d',
    kicker: 'MÔ PHỎNG 2D · OXY',
    title: 'Đồ thị Hàm số & Tham số m',
    desc: 'Vẽ nhiều đồ thị cùng lúc, kéo zoom mượt, tự bắt giao điểm trục Ox/Oy và chạy thanh trượt tham số m real-time.',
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
    meta: 'Hỗ trợ Chuột & Bút cảm ứng',
    accent: 'navy',
    wide: true,
  },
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
                Tập trung 100% vào tư duy toán học: mô phỏng hàm số 2D/3D, tra cứu nhanh công thức bằng KaTeX (`Ctrl + K`) và phác thảo lời giải trên bảng nháp.
              </p>
            </div>
            <div className="tools-hero-right">
              <button type="button" className="cta-primary" onClick={onOpenCommandPalette}>
                <span>Tra cứu nhanh Công thức</span>
                <kbd className="kbd-hint mono-num">Ctrl + K</kbd>
              </button>
              <button type="button" className="cta-secondary" onClick={() => onSelectTool('graph2d')}>
                Mở Đồ thị 2D ngay →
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
          {/* Compact Tool Switcher Bar */}
          <header className="tools-topbar">
            <button
              type="button"
              className="cta-secondary btn-sm"
              onClick={() => onSelectTool('hub')}
            >
              ← Hub Công cụ
            </button>

            <div className="segmented-toggle" role="tablist" aria-label="Chuyển đổi công cụ toán học">
              <button
                type="button"
                role="tab"
                aria-selected={activeTool === 'graph2d'}
                className={activeTool === 'graph2d' ? 'active' : ''}
                onClick={() => onSelectTool('graph2d')}
              >
                Đồ thị 2D (Oxy)
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTool === 'space3d'}
                className={activeTool === 'space3d' ? 'active' : ''}
                onClick={() => onSelectTool('space3d')}
              >
                Không gian 3D (Oxyz)
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTool === 'formulas'}
                className={activeTool === 'formulas' ? 'active' : ''}
                onClick={() => onSelectTool('formulas')}
              >
                Thư viện Công thức
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTool === 'scratchpad'}
                className={activeTool === 'scratchpad' ? 'active' : ''}
                onClick={() => onSelectTool('scratchpad')}
              >
                Bảng nháp
              </button>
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
