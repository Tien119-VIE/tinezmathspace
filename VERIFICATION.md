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
