## Cập nhật Trung tâm Công cụ Toán (/tools), Ctrl+K, Phân quyền đề theo khóa, Admin Dashboard & Footer — 17/12/2026 (UTC+7)

- **PASS — 23/23 unit tests (`tests/core.test.mjs` 8/8 + `tests/exam.test.mjs` 15/15):** bao gồm parser toán học an toàn CSP `shared/mathEval.mjs` (tham số `m`, nhân ngầm, tìm nghiệm/giao điểm Ox/Oy, chặn mã độc), tính toàn vẹn `FORMULAS_DATA` (24 công thức từ `src/formulasData.txt`), Canonical LaTeX giữ nguyên `\\` cho `pmatrix`/`align*`/`tabular`, luật xáo đề (giữ nguyên ý a-d Đúng/Sai, xáo MCQ/TLN/ĐGNL).
- **PASS — production build (`pnpm build`):** 0 cảnh báo, 0 lỗi; lazy-load tách riêng `Space3DSimulator` (3.85 kB gzip), `MathToolsHub` (9.09 kB gzip), `Admin` (7.52 kB gzip), `MistakeVault` (5.98 kB gzip), `ExamHub` (26.61 kB gzip).
- **KNOWN UNCHANGED — `tests/social.test.mjs`:** không sửa ảnh/metadata OG.
- **SKIP — live Supabase RLS / tài khoản thật:** chưa có `VITE_SUPABASE_URL` và `VITE_SUPABASE_ANON_KEY` cục bộ; phân quyền Luyện đề & Teacher Studio đã khóa lại theo `!demo && session` / `profile.role === 'admin'`.

---

## Cập nhật Exam Mode (Canonical LaTeX Studio + Exam Room) & Mistake Vault — 16/12/2026 (UTC+7)

- **PASS — 18/18 unit tests (`tests/core.test.mjs` 8/8 + `tests/exam.test.mjs` 10/10):** xác minh Canonical Simplified LaTeX (bung `\newcommand`/`\def`, gỡ trang trí, bóc tách `\choice`/`\choiceTF`/`\shortans`), đảo mã đề & tự cập nhật key + round-trip `.tex`, strict `.txt` parser + báo lỗi đỏ đúng dòng, chuẩn hóa số thực `,`/`.`, chấm lũy tiến THPTQG `0.1/0.25/0.5/1.0`, tổng hợp V-ACT 4 phần thang 1200, auto-crop PDF dừng trước `Lời giải / Ghi chú:` và trích xuất `BẢNG ĐÁP ÁN` ngang.
- **PASS — production build (`pnpm build`):** thành công, không cảnh báo CSS/JS; tách chunk `ExamHub`, `MistakeVault`, `MathText`, `katex-vendor`, `pdf-vendor`, `pdf.worker.min.mjs`.
- **KNOWN UNCHANGED — `tests/social.test.mjs`:** không sửa ảnh/metadata OG trong đợt này (vẫn lệch 1672×941 vs 1731×909 như bản ghi trước).
- **SKIP — live Supabase / đăng nhập thật:** `.env` cục bộ chưa điền `VITE_SUPABASE_URL` và `VITE_SUPABASE_ANON_KEY`; hiện tạm mở khóa Studio & Phòng thi ở Demo theo yêu cầu debug của chủ dự án.

---

## Cập nhật UI/UX — 16/12/2026 (UTC+7)

Đây là kết quả của source cục bộ hiện tại, chưa phải xác nhận website live. Các mục lịch sử bên dưới được giữ để tham khảo.

- **PASS — production build:** Vite build thành công; tách React và Supabase thành các chunk cache riêng; trang quản trị vẫn lazy-load. Gói app khoảng 54.27 kB (16.92 kB gzip), React 221.70 kB, Supabase 227.07 kB. Đây là kích thước file, không phải số đo tốc độ tải thực tế.
- **PASS — 8/8 core tests:** validation URL/nội dung, Sheet, bản ghi đè, quyền admin phía server.
- **PARTIAL — toàn bộ unit tests 9/10:** test metadata văn bản đạt; test kích thước ảnh chia sẻ thất bại do ảnh hiện có là 1672×941 nhưng metadata khai báo 1731×909. Chưa sửa ảnh/metadata/domain trong lần chỉnh UI này. Không bỏ hoặc nới lỏng bài test.
- **SKIP — live Supabase RLS:** thiếu biến môi trường/tài khoản thử nghiệm. Không có .env cục bộ hoặc biến Supabase/Sheet phù hợp trong phiên này.
- **PASS — thao tác demo qua trình duyệt:** mở bài, ghi chú và thông báo lưu, đánh dấu hoàn thành (hero cập nhật 0% → 25% với 1/4 bài), tìm kiếm toàn cục, Escape đóng tìm kiếm, lọc bài trong khóa, lọc V-ACT đủ 6 nhóm nội dung, trả về đủ 8 khóa, thông báo lịch rỗng, chuyển đến đăng nhập và quay lại demo. Trường đăng nhập bị vô hiệu hóa kèm giải thích khi thiếu cấu hình, không tạo thành công giả.
- **PASS — kiểm tra responsive cục bộ:** trang chủ desktop 1440px; trang chủ/đăng nhập/danh sách bài ở 390px và danh sách bài ở 320px; không tràn ngang toàn trang ở các khung đã đo. Menu ngang điện thoại chủ động có vùng cuộn riêng.
- **PASS — sửa thêm theo ảnh iPad của chủ dự án:** giới thiệu khóa đổi sang flex-wrap, dành tối thiểu không gian hữu ích cho phần mô tả. Bản build ở 820px có phần mô tả rộng 475.2px và tiến độ nằm phía dưới; 1024px rộng 679.2px và cũng tách hàng. Ảnh xác nhận: artifacts/ipad-course-fixed.png. Không gọi kiểm tra trình duyệt giả lập kích thước là đã thử trên thiết bị iPad vật lý.
- **PASS — production smoke:** bản dist phục vụ tại localhost:4173 tải được các chunk và giao diện; phiên kiểm tra bản production không ghi nhận console warning/error. Trong quá trình HMR bản dev từng có lỗi tạo React root lặp; entry đã sửa tái sử dụng root khi reload module.
- **REVIEWED — reduced motion:** CSS tắt animation/transition khi prefers-reduced-motion: reduce; chưa mô phỏng tùy chọn hệ điều hành bằng trình duyệt. Animation mới dùng transform/opacity, không thêm thư viện animation hoặc vòng lặp canvas/ASCII.
- **REVIEWED, chưa chạy live — API Netlify:** thêm rewrite /api/* → /.netlify/functions/:splat trước SPA fallback, khớp đường dẫn đang dùng trong src/client.js. Không đổi logic Function, SQL/RLS hoặc quyền khóa học.
- **Chưa kiểm chứng:** đăng nhập/đăng xuất thật, đổi mật khẩu thật, admin CRUD, lưu tiến độ database, đồng bộ Sheet, phát video/Drive/Azota/Meet thật. Không triển khai công khai.

---

# Kết quả kiểm tra bàn giao

Ngày 30/11/2026 (giờ Việt Nam).

- Production frontend build: thành công (React/Vite/Tailwind).
- 8 unit tests: đạt. Bao gồm link nhúng, chặn URL không an toàn, ánh xạ Sheet, hyperlink ẩn, ID thiếu/trùng, ghi đè, kiểm tra quyền server.
- Live Supabase RLS test: SKIP vì chưa có cấu hình dự án/tài khoản thử nghiệm. Không coi là đã đạt.
- `schema.sql` và `verify-rls.sql`: có trong gói, chưa thực thi trên PostgreSQL/Supabase thật.
- Sheet nguồn: đã kiểm tra ảnh chụp; truy cập link thực tế không thành công. Chưa kết nối Google Sheets API hoặc đồng bộ dữ liệu thật.
- Preview: Vite khởi động thành công tại localhost; trình duyệt trong ứng dụng báo ERR_CONNECTION_TIMED_OUT. Chưa xác minh giao diện bằng ảnh chụp hoặc tương tác trình duyệt, kể cả bố cục mobile.
- Admin CRUD, tạo/reset/khóa tài khoản, cấp khóa, đổi mật khẩu, ghi chú thật, video thật: mã nguồn đã viết nhưng chưa kiểm thử end-to-end trên dịch vụ thật.
- Chưa đăng ký dịch vụ, chưa tạo admin thật, chưa triển khai Netlify live.

Chạy checklist và bài test RLS trong README trước khi cấp quyền cho học sinh thật. Bản demo dùng được sau khi khởi động máy chủ cục bộ; dữ liệu và ghi chú demo chỉ nằm trong phiên.

## Cập nhật v1.1

Build mới thành công; 8/8 kiểm thử logic đạt, Function admin qua kiểm tra cú pháp. Cấu hình nhóm khóa được dùng chung ở demo, admin và server. Chưa chạy SQL migration thật. Công cụ trình duyệt báo chưa được phép điều khiển Microsoft Edge; không có kiểm tra trực quan desktop/mobile mới.

## Cập nhật v1.2 — 30/11/2026

- 10/10 unit tests đạt (8 core, 2 social). Production build đạt.
- Kiểm HTML dist có OG/canonical/Twitter Card và URL ảnh HTTPS tuyệt đối đúng domain cấu hình; ảnh PNG có trong dist và bytes khớp source.
- PNG native 1731×909, metadata dimensions khớp. Đã xem ảnh sinh ra và kiểm chữ chính.
- HTTP tới https://musical-truffle-395188.netlify.app/ trả 401 Unauthorized; chưa xác minh nội dung site hoặc nguyên nhân 401.
- Chưa upload/deploy v1.2 lên Netlify, chưa thử Facebook Sharing Debugger/Zalo/Messenger thực tế; chưa kết nối Supabase/Sheet thật.

## Sự cố triển khai xác minh sau bàn giao v1.2 — 30/11/2026

Trang https://musical-truffle-395188.netlify.app/ hiện trả HTTP 200 (thay cho 401 quan sát trước đó), HTML là bản v1.1 với /assets/index-CtGX0sXF.js và /assets/index-DyzJLWDl.css. Cả hai URL asset trả HTTP 404, Content-Type text/html. Đây là nguyên nhân xác định được của màn hình trắng; chưa biết thao tác upload nào gây thiếu/sai đường dẫn. Không kết luận do Supabase hoặc do người dùng thao tác sai.

Đã cung cấp gói riêng TinezMathSpace-SUA-LOI-TRANG-TRANG.zip: demo v1.2 gộp JS/CSS vào index.html, kèm ảnh thumbnail. Kiểm cú pháp JS đạt và HTML không còn phụ thuộc /assets/. Gói này dành cho triển khai demo tĩnh; source production và dist chuẩn vẫn giữ JS/CSS tách rời, không thay security headers. Nếu CSP hosting chặn inline, dùng gói dist chuẩn đầy đủ, không tắt CSP. Chưa upload gói sửa lên site, chưa xác nhận chạy thực tế sau thay thế.

## Theme refresh từ ZIP của chủ dự án — 30/11/2026

Chủ dự án xác nhận đã kết nối GitHub/Supabase, chưa đồng bộ Sheet. Các trạng thái chưa cấu hình ở phần lịch sử không còn phản ánh đầy đủ môi trường của chủ dự án; agent chưa tự kiểm chứng đăng nhập thật.
Thay src/MathArt.jsx và src/refresh.css, thêm 5 ảnh gốc vào public/math-gallery. Ảnh thứ sáu là ảnh cụm hình cũ để chỉ vị trí cần thay, không thêm vào gallery. Giữ nguyên công thức/số đo/ký hiệu bằng cách sao chép nguyên ảnh, không dùng ảnh tạo sinh. Dialog xem lớn có nút đóng và Escape qua native dialog. Không thay main/client/Admin, Functions/SQL/shared hoặc cấu hình Netlify, package và lockfile. Xem THEME-UPDATE.md để cập nhật chỉ các file giao diện qua repository hiện tại. Không chạy lại schema.sql và không dùng dist demo ghi đè site thật.

Kết quả theme refresh: production build thành công; 10/10 unit tests đạt. So sánh SHA256 với ZIP gốc: chỉ MathArt.jsx, refresh.css và hai hồ sơ thay đổi (ngoài dist build); các file auth/client/main/Admin/Functions/SQL/config/package/shared giữ nguyên. 5 ảnh được sao chép nguyên bản. Chưa kiểm tra giao diện qua trình duyệt hoặc tài khoản thật; chưa triển khai live.

