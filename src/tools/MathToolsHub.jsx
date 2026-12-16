// Trung tâm Công cụ Toán học (/tools)
// Clean Icon-First Uniform Grid Hub + Compact Single-Row Workspace Switcher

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

function ToolIcon({ id }) {
  switch (id) {
    case 'vtable':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="4" width="18" height="16" rx="3" />
          <path d="M3 9.5h18M8.5 4v16" />
          <path d="M11 16.5l3-4 2.5 2.5 2.5-3.5" />
        </svg>
      );
    case 'paramlab':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 16c2.5-7 5-7 7.5 0s5 7 8.5-4" />
          <path d="M4 20h16" />
          <circle cx="11.5" cy="20" r="2.2" fill="currentColor" />
        </svg>
      );
    case 'graph2d':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 19h16M5 20V4" />
          <path d="M6 16c3-8 6-8 9 0s4-6 5-10" />
        </svg>
      );
    case 'space3d':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z" />
          <path d="M12 12l8-4.5M12 12v9M12 12L4 7.5" />
        </svg>
      );
    case 'trigstats':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="8" />
          <path d="M3 12h18M12 3v18" />
          <path d="M12 12l5.6-5.6" />
          <circle cx="17.6" cy="6.4" r="1.8" fill="currentColor" />
        </svg>
      );
    case 'formulas':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M18 5H7l6.5 7L7 19h11" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 20h9" />
          <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
        </svg>
      );
  }
}

const TOOL_CARDS = [
  {
    id: 'vtable',
    title: 'Bảng Biến Thiên',
    tag: 'SVG · TikZ · PNG',
    accent: 'cobalt',
  },
  {
    id: 'paramlab',
    title: 'Tham số m',
    tag: 'Trượt m · Cực trị',
    accent: 'violet',
  },
  {
    id: 'graph2d',
    title: 'Đồ thị 2D Oxy',
    tag: 'Đa hàm · Giao điểm',
    accent: 'cobalt',
  },
  {
    id: 'space3d',
    title: 'Không gian 3D Oxyz',
    tag: 'Xoay 360° · Layer',
    accent: 'violet',
  },
  {
    id: 'trigstats',
    title: 'Lượng giác & Thống kê',
    tag: 'Vòng tròn · Mẫu 12',
    accent: 'emerald',
  },
  {
    id: 'formulas',
    title: 'Thư viện Công thức',
    tag: `${FORMULAS_DATA.length} mục · KaTeX`,
    accent: 'emerald',
  },
  {
    id: 'scratchpad',
    title: 'Bảng nháp Toán',
    tag: 'Phác thảo · PNG',
    accent: 'slate',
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
          <header className="tools-hub-bar">
            <div className="tools-hub-title">
              <h1>Công cụ Toán học</h1>
              <span className="mini-chip mono-num">{TOOL_CARDS.length} công cụ</span>
            </div>
            <button type="button" className="tools-cmdk-btn" onClick={onOpenCommandPalette}>
              <span>Tra cứu công thức</span>
              <kbd className="mono-num">Ctrl + K</kbd>
            </button>
          </header>

          <section className="tools-clean-grid" aria-label="Danh sách công cụ toán học">
            {TOOL_CARDS.map((card) => (
              <button
                key={card.id}
                type="button"
                className={`tool-tile accent-${card.accent}`}
                onClick={() => onSelectTool(card.id)}
              >
                <div className="tool-tile-head">
                  <span className="tool-tile-icon">
                    <ToolIcon id={card.id} />
                  </span>
                  <span className="tool-tile-arrow" aria-hidden="true">→</span>
                </div>
                <div className="tool-tile-copy">
                  <strong>{card.title}</strong>
                  <span className="mono-num">{card.tag}</span>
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
              className="tools-back-btn"
              onClick={() => onSelectTool('hub')}
              title="Quay lại danh sách công cụ"
            >
              ← Tất cả
            </button>

            <div className="tools-pill-nav" role="tablist" aria-label="Chuyển đổi công cụ toán học">
              {TOOL_CARDS.map((card) => (
                <button
                  key={card.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTool === card.id}
                  className={`tools-pill-item ${activeTool === card.id ? 'active' : ''}`}
                  onClick={() => onSelectTool(card.id)}
                >
                  <span className="tools-pill-ico">
                    <ToolIcon id={card.id} />
                  </span>
                  <span>{card.title}</span>
                </button>
              ))}
            </div>

            <button
              type="button"
              className="ribbon-btn mono-num tools-topbar-cmdk"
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
              <Suspense fallback={<p role="status" className="loading-state">Đang tải không gian 3D Oxyz…</p>}>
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
