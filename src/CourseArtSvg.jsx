import React from 'react';

export function CourseArtSvg({ category }) {
  switch (category) {
    case '11':
      // Unit circle + sine curve + histogram bars (matches Toán 11 mockup card)
      return (
        <svg className="course-svg" viewBox="0 0 132 96" fill="none" aria-hidden="true">
          {/* Unit circle with axes */}
          <g stroke="#2563EB" strokeWidth="1.25">
            <line x1="6" y1="48" x2="66" y2="48" strokeOpacity="0.45" />
            <line x1="36" y1="16" x2="36" y2="80" strokeOpacity="0.45" />
            <circle cx="36" cy="48" r="22" fill="#DBEAFE" fillOpacity="0.55" />
            <line x1="36" y1="48" x2="52" y2="33" stroke="#1D4ED8" strokeWidth="1.6" />
            <circle cx="52" cy="33" r="2.6" fill="#2563EB" />
            <path d="M44 48 A8 8 0 0 0 42 42" stroke="#1D4ED8" strokeWidth="1.2" />
          </g>
          {/* Sine wave */}
          <g stroke="#3B82F6" strokeWidth="1.35">
            <line x1="76" y1="30" x2="126" y2="30" strokeOpacity="0.35" />
            <line x1="80" y1="14" x2="80" y2="46" strokeOpacity="0.35" />
            <path d="M80 30 Q89 14 98 30 T116 30 T126 24" strokeLinecap="round" />
          </g>
          {/* Mini statistics bars */}
          <g fill="#93C5FD" stroke="#2563EB" strokeWidth="1">
            <rect x="82" y="64" width="7" height="16" rx="1.5" fillOpacity="0.6" />
            <rect x="92" y="55" width="7" height="25" rx="1.5" fillOpacity="0.8" />
            <rect x="102" y="49" width="7" height="31" rx="1.5" />
            <rect x="112" y="60" width="7" height="20" rx="1.5" fillOpacity="0.7" />
          </g>
          <text x="39" y="15" fontSize="8" fill="#1D4ED8" fontFamily="JetBrains Mono, monospace">y</text>
          <text x="64" y="45" fontSize="8" fill="#1D4ED8" fontFamily="JetBrains Mono, monospace">x</text>
        </svg>
      );

    case '12':
      // Faceted polyhedron + Oxyz tetrahedron + integral symbol (matches Toán 12 mockup card)
      return (
        <svg className="course-svg" viewBox="0 0 132 96" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="gem12" x1="12" y1="12" x2="64" y2="64" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#34D399" stopOpacity="0.45" />
              <stop offset="55%" stopColor="#38BDF8" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#A78BFA" stopOpacity="0.4" />
            </linearGradient>
          </defs>
          {/* Faceted polyhedron */}
          <g stroke="#047857" strokeWidth="1.2" strokeLinejoin="round">
            <polygon points="38,14 60,26 60,52 38,64 16,52 16,26" fill="url(#gem12)" />
            <polyline points="38,14 38,40 60,26" strokeOpacity="0.65" />
            <polyline points="16,26 38,40 38,64" strokeOpacity="0.65" />
            <polyline points="16,52 38,40 60,52" strokeOpacity="0.5" strokeDasharray="2.5 2.5" />
          </g>
          {/* Tetrahedron / pyramid */}
          <g stroke="#059669" strokeWidth="1.2" strokeLinejoin="round">
            <polygon points="98,16 118,52 80,50" fill="#A7F3D0" fillOpacity="0.5" />
            <line x1="98" y1="16" x2="96" y2="41" strokeOpacity="0.5" />
            <line x1="80" y1="50" x2="96" y2="41" strokeDasharray="2 2" strokeOpacity="0.6" />
            <line x1="118" y1="52" x2="96" y2="41" strokeDasharray="2 2" strokeOpacity="0.6" />
          </g>
          {/* Integral label */}
          <text x="72" y="80" fontSize="13" fill="#047857" fontStyle="italic" fontFamily="Georgia, serif">∫ f(x) dx</text>
        </svg>
      );

    case '10':
      // Venn diagram + parabola + right triangle (matches Toán 10 mockup card)
      return (
        <svg className="course-svg" viewBox="0 0 132 96" fill="none" aria-hidden="true">
          {/* Venn diagram */}
          <g stroke="#6D28D9" strokeWidth="1.25">
            <circle cx="28" cy="40" r="18" fill="#DDD6FE" fillOpacity="0.55" />
            <circle cx="48" cy="40" r="18" fill="#C4B5FD" fillOpacity="0.45" />
            <text x="19" y="43" fontSize="9" fill="#5B21B6" fontWeight="700" stroke="none" fontFamily="JetBrains Mono, monospace">A</text>
            <text x="51" y="43" fontSize="9" fill="#5B21B6" fontWeight="700" stroke="none" fontFamily="JetBrains Mono, monospace">B</text>
          </g>
          {/* Parabola axes */}
          <g stroke="#7C3AED" strokeWidth="1.25">
            <line x1="76" y1="42" x2="122" y2="42" strokeOpacity="0.4" />
            <line x1="98" y1="14" x2="98" y2="52" strokeOpacity="0.4" />
            <path d="M82 18 Q98 56 114 18" strokeLinecap="round" />
          </g>
          {/* Triangle */}
          <g stroke="#6D28D9" strokeWidth="1.25" strokeLinejoin="round">
            <polygon points="82,82 118,82 82,58" fill="#EDE9FE" fillOpacity="0.7" />
            <polyline points="82,76 88,76 88,82" strokeOpacity="0.65" />
          </g>
        </svg>
      );

    case 'V-ACT':
      // Multi-disciplinary radar chart + data trend (reflecting V-ACT multi-domain nature)
      return (
        <svg className="course-svg" viewBox="0 0 132 96" fill="none" aria-hidden="true">
          <g stroke="#B45309" strokeWidth="1.15">
            <polygon points="44,14 70,29 70,59 44,74 18,59 18,29" fill="#FEF3C7" fillOpacity="0.55" />
            <polygon points="44,24 61,34 61,54 44,64 27,54 27,34" strokeOpacity="0.45" strokeDasharray="2 2" />
            <polygon points="44,18 65,33 58,57 44,66 25,53 29,31" fill="#F59E0B" fillOpacity="0.28" stroke="#D97706" strokeWidth="1.5" />
            <circle cx="44" cy="18" r="2.2" fill="#D97706" />
            <circle cx="65" cy="33" r="2.2" fill="#D97706" />
            <circle cx="58" cy="57" r="2.2" fill="#D97706" />
          </g>
          <g stroke="#D97706" strokeWidth="1.3">
            <rect x="82" y="22" width="40" height="48" rx="6" fill="#FFFBEB" />
            <polyline points="88,58 96,46 104,50 115,33" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="115" cy="33" r="2.5" fill="#D97706" />
            <line x1="88" y1="63" x2="116" y2="63" strokeOpacity="0.35" />
          </g>
        </svg>
      );

    case 'TONG-ON':
      // Connected knowledge graph & summation nodes
      return (
        <svg className="course-svg" viewBox="0 0 132 96" fill="none" aria-hidden="true">
          <g stroke="#0369A1" strokeWidth="1.3">
            <line x1="28" y1="26" x2="64" y2="48" strokeOpacity="0.5" />
            <line x1="28" y1="70" x2="64" y2="48" strokeOpacity="0.5" />
            <line x1="64" y1="48" x2="104" y2="26" strokeOpacity="0.5" />
            <line x1="64" y1="48" x2="104" y2="70" strokeOpacity="0.5" />
            <circle cx="64" cy="48" r="16" fill="#E0F2FE" />
            <circle cx="28" cy="26" r="8" fill="#BAE6FD" />
            <circle cx="28" cy="70" r="8" fill="#BAE6FD" />
            <circle cx="104" cy="26" r="8" fill="#BAE6FD" />
            <circle cx="104" cy="70" r="8" fill="#BAE6FD" />
          </g>
          <text x="58" y="54" fontSize="16" fontWeight="700" fill="#0369A1" fontFamily="JetBrains Mono, monospace">Σ</text>
        </svg>
      );

    case 'LUYEN-DE':
      // Exam sheet + checkmark badge + accuracy arc
      return (
        <svg className="course-svg" viewBox="0 0 132 96" fill="none" aria-hidden="true">
          <g stroke="#BE185D" strokeWidth="1.25">
            <rect x="20" y="14" width="54" height="68" rx="8" fill="#FCE7F3" fillOpacity="0.65" />
            <line x1="30" y1="30" x2="62" y2="30" strokeLinecap="round" />
            <line x1="30" y1="42" x2="56" y2="42" strokeLinecap="round" strokeOpacity="0.65" />
            <line x1="30" y1="54" x2="60" y2="54" strokeLinecap="round" strokeOpacity="0.65" />
            <line x1="30" y1="66" x2="48" y2="66" strokeLinecap="round" strokeOpacity="0.5" />
            <circle cx="98" cy="48" r="20" fill="#FBCFE8" fillOpacity="0.55" />
            <polyline points="89,48 95,54 108,41" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </svg>
      );

    case 'THUC-CHIEN':
      // Stopwatch + ascending trajectory
      return (
        <svg className="course-svg" viewBox="0 0 132 96" fill="none" aria-hidden="true">
          <g stroke="#C2410C" strokeWidth="1.3">
            <circle cx="44" cy="52" r="22" fill="#FFEDD5" fillOpacity="0.7" />
            <line x1="44" y1="24" x2="44" y2="30" strokeWidth="2" />
            <line x1="38" y1="24" x2="50" y2="24" strokeWidth="2" strokeLinecap="round" />
            <polyline points="44,39 44,52 54,57" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
            <path d="M78 72 L92 54 L102 60 L118 28" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
            <polyline points="110,28 118,28 118,36" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
          </g>
        </svg>
      );

    case 'LY-12':
    default:
      // Atomic orbits + electromagnetic wave (Vật lý 12)
      return (
        <svg className="course-svg" viewBox="0 0 132 96" fill="none" aria-hidden="true">
          <g stroke="#4338CA" strokeWidth="1.2">
            <ellipse cx="44" cy="48" rx="26" ry="11" transform="rotate(-28 44 48)" fill="#E0E7FF" fillOpacity="0.35" />
            <ellipse cx="44" cy="48" rx="26" ry="11" transform="rotate(28 44 48)" />
            <circle cx="44" cy="48" r="5" fill="#4F46E5" />
            <circle cx="64" cy="36" r="2.3" fill="#6366F1" />
          </g>
          <g stroke="#4F46E5" strokeWidth="1.5">
            <path d="M78 52 C84 26, 92 26, 98 52 C104 78, 112 78, 118 52 C121 39, 124 39, 126 48" strokeLinecap="round" />
            <text x="95" y="24" fontSize="11" fill="#4338CA" stroke="none" fontFamily="JetBrains Mono, monospace">λ</text>
          </g>
        </svg>
      );
  }
}
