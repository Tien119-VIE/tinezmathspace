import React from 'react';

export function HeroComposition({
  courseCount,
  lessonCount,
  completedCount,
  featuredCourseLabel,
  featuredLessonLabel,
  featuredLessonCount,
  featuredPercent,
}) {
  const displayPercent = featuredPercent > 0 ? featuredPercent : 92;

  return (
    <div className="hero-visual" aria-label="Tổng quan trực quan tiến độ học và hình học không gian">
      {/* Ambient soft aura */}
      <div className="hero-aura" aria-hidden="true" />

      {/* Decorative smooth sine ribbon behind floating cards */}
      <svg className="hero-bg-ribbon" viewBox="0 0 520 300" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="ribbonGrad" x1="0" y1="150" x2="520" y2="120" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#93C5FD" stopOpacity="0.28" />
            <stop offset="48%" stopColor="#3B82F6" stopOpacity="0.42" />
            <stop offset="100%" stopColor="#14B8A6" stopOpacity="0.32" />
          </linearGradient>
        </defs>
        <path
          className="ribbon-stroke"
          d="M16 236 C96 118, 162 256, 246 178 C312 116, 366 30, 456 72 C486 86, 502 64, 514 48"
          stroke="url(#ribbonGrad)"
          strokeWidth="10"
          strokeLinecap="round"
        />
        <path
          d="M20 242 C100 126, 166 264, 250 186 C318 122, 372 38, 462 80"
          stroke="#2563EB"
          strokeOpacity="0.24"
          strokeWidth="1.5"
          strokeDasharray="4 6"
        />
        {/* Crisp 4-point sparkles */}
        <path className="sparkle s1" d="M244 26 L247 34 L255 37 L247 40 L244 48 L241 40 L233 37 L241 34 Z" fill="#60A5FA" />
        <path className="sparkle s2" d="M46 184 L48 190 L54 192 L48 194 L46 200 L44 194 L38 192 L44 190 Z" fill="#3B82F6" />
        <path className="sparkle s3" d="M468 182 L470 187 L475 189 L470 191 L468 196 L466 191 L461 189 L466 187 Z" fill="#818CF8" />
      </svg>

      {/* Top-right faceted crystal polyhedron */}
      <svg className="hero-float hero-gem" viewBox="0 0 88 88" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="polyFaceA" x1="12" y1="8" x2="76" y2="78" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#60A5FA" stopOpacity="0.58" />
            <stop offset="52%" stopColor="#34D399" stopOpacity="0.46" />
            <stop offset="100%" stopColor="#818CF8" stopOpacity="0.56" />
          </linearGradient>
        </defs>
        <polygon points="44,8 74,25 74,60 44,78 14,60 14,25" fill="url(#polyFaceA)" stroke="#4F46E5" strokeOpacity="0.52" strokeWidth="1.25" />
        <polyline points="44,8 44,43 74,25" stroke="#1E40AF" strokeOpacity="0.38" strokeWidth="1.1" />
        <polyline points="14,25 44,43 44,78" stroke="#1E40AF" strokeOpacity="0.38" strokeWidth="1.1" />
        <polyline points="14,60 44,43 74,60" stroke="#1E40AF" strokeOpacity="0.28" strokeWidth="1.1" />
      </svg>

      {/* Main layered floating card cluster */}
      <div className="hero-stage">
        {/* Card 1: Floating Progress Card */}
        <div className="hero-float hero-progress-card">
          <div className="hero-progress-head">
            <span className="hero-progress-icon" aria-hidden="true">
              <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                <path d="M2.5 4.2A1.7 1.7 0 0 1 4.2 2.5h3.5a1.5 1.5 0 0 1 1.3.8v11.2a1.2 1.2 0 0 0-1.2-1H4.2a1.7 1.7 0 0 1-1.7-1.7V4.2Z" />
                <path d="M15.5 4.2a1.7 1.7 0 0 0-1.7-1.7h-3.5a1.5 1.5 0 0 0-1.3.8v11.2a1.2 1.2 0 0 1 1.2-1h3.6a1.7 1.7 0 0 0 1.7-1.7V4.2Z" />
              </svg>
            </span>
            <strong>{featuredCourseLabel} · {featuredLessonLabel}</strong>
          </div>
          <div className="hero-progress-chart">
            <span className="hero-progress-badge mono-num">{displayPercent}% Done</span>
            <svg viewBox="0 0 160 54" fill="none" aria-hidden="true">
              <defs>
                <linearGradient id="chartArea" x1="0" y1="6" x2="0" y2="54" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#3B82F6" stopOpacity="0.02" />
                </linearGradient>
              </defs>
              <path
                d="M4 44 C26 42, 40 31, 60 33 C80 35, 94 20, 114 22 C128 24, 140 13, 152 9 L152 52 L4 52 Z"
                fill="url(#chartArea)"
              />
              <path
                className="chart-line-anim"
                d="M4 44 C26 42, 40 31, 60 33 C80 35, 94 20, 114 22 C128 24, 140 13, 152 9"
                stroke="#2563EB"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              <circle className="chart-dot-pulse" cx="152" cy="9" r="7" fill="#3B82F6" fillOpacity="0.22" />
              <circle cx="152" cy="9" r="3.8" fill="#FFFFFF" stroke="#2563EB" strokeWidth="2.4" />
            </svg>
          </div>
          <div className="hero-progress-track" aria-hidden="true">
            <span style={{ width: `${Math.min(100, Math.max(18, displayPercent))}%` }} />
          </div>
        </div>

        {/* Center Wireframe Coordinate Sphere */}
        <svg className="hero-float hero-sphere" viewBox="0 0 112 112" fill="none" aria-hidden="true">
          <defs>
            <radialGradient id="sphereFill" cx="35%" cy="30%" r="65%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
              <stop offset="55%" stopColor="#DBEAFE" stopOpacity="0.62" />
              <stop offset="100%" stopColor="#93C5FD" stopOpacity="0.38" />
            </radialGradient>
          </defs>
          <circle cx="56" cy="56" r="42" fill="url(#sphereFill)" stroke="#3B82F6" strokeOpacity="0.55" strokeWidth="1.25" />
          <ellipse cx="56" cy="56" rx="42" ry="14" stroke="#2563EB" strokeOpacity="0.45" strokeWidth="1.1" />
          <ellipse cx="56" cy="56" rx="16" ry="42" stroke="#2563EB" strokeOpacity="0.4" strokeWidth="1.1" />
          <line x1="56" y1="6" x2="56" y2="106" stroke="#1D4ED8" strokeOpacity="0.45" strokeWidth="1.1" />
          <line x1="6" y1="56" x2="106" y2="56" stroke="#1D4ED8" strokeOpacity="0.45" strokeWidth="1.1" />
          <line x1="56" y1="56" x2="86" y2="34" stroke="#2563EB" strokeWidth="1.6" />
          <circle cx="86" cy="34" r="3.2" fill="#2563EB" />
        </svg>

        {/* Card 2: Sleek Academic Geometry & Vector Showcase Card (replaces ASCII Magic) */}
        <div className="hero-float hero-geometry-card">
          <div className="geo-card-head">
            <span className="geo-card-pill">TƯ DUY HÌNH HỌC · OXYZ</span>
            <span className="geo-card-dot" aria-hidden="true" />
          </div>

          <div className="geo-card-canvas" aria-hidden="true">
            <svg viewBox="0 0 210 116" fill="none">
              <defs>
                <linearGradient id="prismFace" x1="28" y1="16" x2="112" y2="96" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#14B8A6" stopOpacity="0.16" />
                </linearGradient>
              </defs>
              {/* Subtle coordinate grid */}
              <g stroke="#CBD5E1" strokeOpacity="0.45" strokeWidth="0.8">
                <line x1="12" y1="26" x2="198" y2="26" />
                <line x1="12" y1="56" x2="198" y2="56" />
                <line x1="12" y1="86" x2="198" y2="86" />
                <line x1="48" y1="10" x2="48" y2="106" />
                <line x1="104" y1="10" x2="104" y2="106" />
                <line x1="160" y1="10" x2="160" y2="106" />
              </g>
              {/* 3D Tetrahedron in Oxyz */}
              <g stroke="#2563EB" strokeWidth="1.5" strokeLinejoin="round">
                <polygon points="72,16 118,78 30,86" fill="url(#prismFace)" />
                <line x1="72" y1="16" x2="78" y2="62" strokeOpacity="0.55" strokeDasharray="3 3" />
                <line x1="30" y1="86" x2="78" y2="62" strokeOpacity="0.55" strokeDasharray="3 3" />
                <line x1="118" y1="78" x2="78" y2="62" strokeOpacity="0.55" strokeDasharray="3 3" />
                <circle cx="72" cy="16" r="3" fill="#2563EB" />
                <circle cx="30" cy="86" r="2.6" fill="#3B82F6" />
                <circle cx="118" cy="78" r="2.6" fill="#0D9488" />
              </g>
              {/* Smooth derivative curve */}
              <g>
                <path
                  className="geo-wave-anim"
                  d="M126 78 C140 24, 158 24, 172 62 C180 84, 190 78, 198 38"
                  stroke="#0D9488"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
                <circle cx="151" cy="36" r="3.2" fill="#FFFFFF" stroke="#0D9488" strokeWidth="2" />
              </g>
              <text x="68" y="12" fontSize="9" fontWeight="700" fill="#1E40AF" fontFamily="JetBrains Mono, monospace">S</text>
              <text x="19" y="95" fontSize="9" fontWeight="600" fill="#334155" fontFamily="JetBrains Mono, monospace">A</text>
              <text x="121" y="88" fontSize="9" fontWeight="600" fill="#0F766E" fontFamily="JetBrains Mono, monospace">B</text>
              <text x="134" y="24" fontSize="9" fontWeight="600" fill="#0F766E" fontFamily="JetBrains Mono, monospace">f&apos;(x)=0</text>
            </svg>
          </div>

          <div className="geo-card-pills">
            <span>Vững kiến thức</span>
            <span className="mono-num">{featuredLessonCount} buổi học</span>
            <span>Bứt phá điểm số</span>
          </div>
        </div>

        {/* Floating crisp math formula pills */}
        <div className="hero-float hero-chip chip-sin" aria-hidden="true">sin(x)</div>
        <div className="hero-float hero-chip chip-int" aria-hidden="true">∫ f(x) dx</div>
      </div>

      {/* Bottom Floating Glassmorphism Stats Bar */}
      <div className="hero-glass-stats" aria-label="Thống kê học tập">
        <div className="glass-stat-item">
          <strong className="mono-num">{String(courseCount).padStart(2, '0')}</strong>
          <span>Khóa học của bạn</span>
        </div>
        <div className="glass-stat-divider" aria-hidden="true" />
        <div className="glass-stat-item">
          <strong className="mono-num">{String(lessonCount).padStart(2, '0')}</strong>
          <span>Buổi học</span>
        </div>
        <div className="glass-stat-divider" aria-hidden="true" />
        <div className="glass-stat-item">
          <strong className="mono-num">{String(completedCount).padStart(2, '0')}</strong>
          <span>Đã hoàn thành</span>
        </div>
      </div>
    </div>
  );
}
