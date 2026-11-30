import React from 'react';

const labels = ['Miền giữa hai cung','Vật thể khoan lỗ','Đa giác 12 đỉnh','Hình cầu và thiết diện','Sơ đồ tam giác'];
const vertices = Array.from({length:12}, (_, i) => {
  const a = i * Math.PI / 6;
  return [80 + 29 * Math.sin(a), 43 - 29 * Math.cos(a)];
});

const drawings = [
  <g><path d="M47 54Q80 17 113 54Q80 42 47 54Z" fill="#cdddf5" stroke="none"/><path d="M13 69h134m-67 8V9" stroke="#9cb0c8"/><path d="M22 69a58 25 0 0 1 116 0M43 69a37 37 0 0 1 74 0"/><text x="76" y="40">H</text></g>,
  <g><ellipse cx="43" cy="42" rx="32" ry="24" fill="#e1f1eb"/><ellipse cx="113" cy="42" rx="32" ry="24" fill="#e1f1eb"/><path d="M7 42h143" strokeDasharray="3 3"/><path d="M17 36h53m-53 12h53" strokeDasharray="2 3"/><path d="M83 36h60v12H83z" fill="#fff" strokeWidth="1"/><path d="M43 19v46m70-46v46" opacity=".55"/></g>,
  <g><polygon points={vertices.map(point => point.join(',')).join(' ')} fill="#f2eafb"/>{vertices.map(([x,y], i) => <circle key={i} cx={x} cy={y} r="2" fill="currentColor"/>)}<text x="75" y="10">A₁</text><text x="111" y="44">A₄</text><text x="75" y="83">A₇</text><text x="29" y="44">A₁₀</text></g>,
  <g><path d="m8 62 17-21h22l16 21zM25 41l11-9h23l17 18-13 12M47 41l12-9" fill="#f7ecdb"/><circle cx="114" cy="43" r="29" fill="#f7ecdb"/><ellipse cx="114" cy="43" rx="29" ry="8" strokeDasharray="3 3"/><ellipse cx="134" cy="43" rx="5" ry="20" fill="#e9cc9e"/><path d="M82 43h68m-36 34V8" strokeDasharray="3 3"/><text x="139" y="70">H</text></g>,
  <g><path d="M80 13 42 68h76Z"/>{[[80,13,'A'],[42,68,'B'],[118,68,'C'],[61,40,'M'],[99,40,'P'],[80,68,'N']].map(([x,y,label]) => <g key={label}><circle cx={x} cy={y} r="9" fill="#eff5fd"/><text x={x} y={y+3} textAnchor="middle">{label}</text></g>)}</g>
];

export function MathArt() {
  return <figure className="math-sketch exam-sketch" aria-label="Năm hình minh họa đề Toán">
    {drawings.map((drawing, i) => <svg key={labels[i]} className={'exam-figure exam-figure-'+i} viewBox="0 0 160 86" role="img" aria-label={labels[i]}><g fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">{drawing}</g></svg>)}
  </figure>;
}
