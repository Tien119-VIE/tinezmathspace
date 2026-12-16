# TinezMathSpace — Design System & UI/UX Specification

## 1. Visual Direction & Core Philosophy
- **Style:** Premium EdTech Dashboard (kết hợp sự sắc nét của Linear, tư duy học thuật của Brilliant.org và chiều sâu nổi khối/floating elements hiện đại).
- **Anti-AI-Slop Rules:**
  - Cấm dùng banner cảnh báo màu vàng/đỏ kiểu debug cắt ngang đầu trang.
  - Cấm dùng màu xanh pastel nhạt nhòa cho nút CTA chính.
  - Cấm trộn font Serif vào các tiêu đề UI nhỏ (`Mục lục`, `Khóa học của tôi`).
  - Mọi card phải có phân cấp độ sâu rõ ràng (viền mảnh + đổ bóng đa lớp mịn), không phẳng lì.

## 2. Color Palette (CSS Tokens)
```css
:root {
  /* Surfaces */
  --bg-canvas: #F6F8FC;          /* Nền tổng thể xám xanh cực nhẹ */
  --bg-surface: #FFFFFF;         /* Nền card & sidebar */
  --bg-surface-subtle: #F1F5F9;  /* Nền tag phụ, input */
  --bg-glass: rgba(255, 255, 255, 0.78);

  /* Brand & Accent (Premium Academic Blue) */
  --brand-primary: #2563EB;      /* Cobalt Blue — CTA chính, active tab */
  --brand-primary-hover: #1D4ED8;
  --brand-deep: #1E293B;         /* Deep Slate — Heading chính */
  --brand-navy: #0F172A;         /* Dark terminal / ASCII widget bg */

  /* Course Category Accents (Soft Tints + Crisp Text) */
  --course-blue-bg: #EFF6FF;     --course-blue-text: #1D4ED8;
  --course-emerald-bg: #ECFDF5;  --course-emerald-text: #047857;
  --course-violet-bg: #F5F3FF;   --course-violet-text: #6D28D9;

  /* Text Hierarchy */
  --text-primary: #0F172A;
  --text-secondary: #475569;
  --text-muted: #94A3B8;

  /* Borders & Shadows */
  --border-subtle: rgba(15, 23, 42, 0.08);
  --border-highlight: rgba(37, 99, 235, 0.25);
  --shadow-card: 0 1px 2px rgba(15, 23, 42, 0.04), 0 8px 24px -4px rgba(15, 23, 42, 0.06);
  --shadow-floating: 0 20px 40px -12px rgba(37, 99, 235, 0.16), 0 4px 12px rgba(15, 23, 42, 0.06);
  --shadow-cta: 0 4px 14px -2px rgba(37, 99, 235, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.25);
}
```

## 3. Typography

* **Display / Headings:** `Plus Jakarta Sans` (Weight 700–800, `letter-spacing: -0.025em`, `line-height: 1.15`).
* **UI Body & Controls:** `Inter` (Weight 400–600, `line-height: 1.5`).
* **Numbers, Progress & ASCII:** `JetBrains Mono` (dùng `font-variant-numeric: tabular-nums` cho mọi số liệu `08`, `29`, `92%`).

## 4. Component Standards

* **Border Radius:** Card lớn `24px`, Card khóa học `20px`, Nút bấm & Input `12px`–`9999px` (pill cho filter tabs).
* **Tactile Primary CTA:** Gradient nhẹ (`linear-gradient(180deg, #3B82F6 0%, #2563EB 100%)`), viền sáng trên cùng (`inset 0 1px 0 rgba(255,255,255,0.25)`), hiệu ứng `translateY(-1px)` khi hover và `scale(0.98)` khi active.
* **Secondary CTA:** Nền trắng `#FFFFFF`, viền `1px solid var(--border-subtle)`, chữ `#0F172A`, hover chuyển nền `#F8FAFC`.
* **Demo Mode Badge:** Pill nhỏ gọn ở góc phải Topbar (`✨ Bản minh họa · Dữ liệu mẫu`), nền vàng kem `#FEFCE8`, viền `#FEF08A`, chữ `#854D0E`, có thể ẩn/đóng.

## 5. Motion & Performance Rules

* Chỉ animate các thuộc tính GPU-accelerated (`transform`, `opacity`).
* Hiệu ứng nổi (floating) trên Hero chỉ dao động nhẹ (`4px–6px`, chu kỳ `4s–6s`, `ease-in-out`).
* **Winter ASCII Animation:** Render bằng `requestAnimationFrame` hoặc interval được throttle (12–15 FPS là đủ mượt cho ASCII), tự động tạm dừng (`document.hidden`) khi chuyển tab để tiết kiệm CPU, và tôn trọng `@media (prefers-reduced-motion: reduce)`.
