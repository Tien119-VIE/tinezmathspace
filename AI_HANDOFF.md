## Trạng thái mới nhất — Trung tâm Công cụ Toán (/tools), Ctrl+K, Phân quyền đề theo khóa, Admin Dashboard & Aurora Footer (17/12/2026 UTC+7)

- **Trung tâm Công cụ Toán học (`/tools`, mục `Công cụ Toán` trên Sidebar trái):**
  - Màn hình Hub Bento Grid chọn 4 công cụ (`src/tools/MathToolsHub.jsx`): **Mô phỏng Đồ thị 2D (Oxy)** (`src/tools/Graph2DSimulator.jsx` + `shared/mathEval.mjs` parser không dùng `eval`, hỗ trợ nhiều đồ thị, pan/zoom, giao điểm Ox/Oy, thanh trượt tham số `m` real-time), **Không gian 3D Oxyz** (`src/tools/Space3DSimulator.jsx`, lazy-load xoay 360°, dựng Điểm/Vector/Mặt phẳng/Mặt cầu & tính khoảng cách), **Thư viện Công thức Toán 10–12** (`src/tools/FormulaLibrary.jsx`, dùng trực tiếp `FORMULAS_DATA` chuyển format từ `src/formulasData.txt` sang `src/formulasData.js`, KaTeX, `Copy LaTeX`, `+ Lưu vào Mistake Vault`), và **Bảng nháp Toán học** (`src/tools/MathScratchpad.jsx`).
  - **Global Command Palette (`Ctrl + K` / `⌘ + K`):** `src/tools/CommandPalette.jsx` hoạt động toàn web để tra nhanh công thức `FORMULAS_DATA` kèm KaTeX/Copy/Lưu Vault và nhảy nhanh sang các công cụ.
- **Luyện đề phân theo Lớp / Khóa học & Khóa quyền chuẩn:** `ExamStudio.jsx` cho gắn `course_id` theo 8 khóa chuẩn khi tạo đề; `ExamHub.jsx` có bộ lọc Lớp/Khóa học và chỉ cho phép tài khoản thật thuộc khóa đã cấp (hoặc Admin) mở đề. Sổ tay lỗi sai (`MistakeVault`) tách lưu trữ theo `userId` (`tinez_mistake_vault_v1__u_<userId>` cho user thật, sạch dữ liệu mẫu).
- **Lột xác Admin Dashboard (`src/Admin.jsx`, `src/admin.css`):** Bento KPI, biểu đồ cột & biểu đồ vòng, bảng dữ liệu + Kanban Board 3 trạng thái, Modal chỉnh sửa/phân quyền, giữ nguyên toàn bộ API/bảo mật Supabase & Sheet.
- **Footer mới (`src/SiteFooter.jsx`):** Banner Aurora Glass ánh sáng xanh Cobalt phối trên nền trắng tinh khiết + Footer 4 cột thương hiệu TinezMathSpace với thông tin liên hệ mẫu và liên kết điều hướng nhanh.
- **Sửa LaTeX `tabular` / ma trận / `amsmath`:** Giữ nguyên `\\` trong môi trường toán, hỗ trợ render `align*`, `pmatrix`, `cases` và `tabular` (HTML table + KaTeX từng ô) trong `src/vault/MathText.jsx`.
- Kiểm thử: `node --test tests/exam.test.mjs tests/core.test.mjs` đạt **23/23 PASS**; `pnpm build` đạt 0 cảnh báo. Live Supabase RLS **SKIP** (chưa điền `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`).

---

## Trạng thái mới nhất — Exam Mode, Canonical LaTeX Studio & Mistake Vault (16/12/2026 UTC+7)

- Đã tích hợp 2 mục Sidebar mới: **Luyện đề** (`exams`) và **Sổ tay lỗi sai** (`vault`) tuân thủ `DESIGN_SYSTEM.md` (trắng tinh khiết `#FFFFFF`, canvas `#F6F8FC`, xanh học thuật `#2563EB`, `Plus Jakarta Sans` / `Inter` / `JetBrains Mono`). Dữ liệu tạm lưu qua `localStorage` (`tinez_exams_v1`, `tinez_exam_attempts_v1`, `tinez_mistake_vault_v1`) với cấu trúc JSON sẵn sàng nối Supabase sau.
- **Module 1 — Teacher Exam Studio (`src/exam/ExamStudio.jsx`, `shared/latexCanonical.mjs`, `src/exam/pdfCropper.js`):**
  - Luồng chính **Import LaTeX (.tex) → Canonical Simplified LaTeX**: tự bung `\newcommand`/`\def` (kèm macro toán VN `\R`, `\vt`, `\heva`...), gỡ preamble/màu sắc/lệnh trang trí, bóc tách tự động cả `ex_test` (`\begin{ex}`, `\choice`, `\choiceTF`, `\shortans`, `\loigiai`, `\True`) và LaTeX thường; xem trực tiếp KaTeX; sinh nhiều mã đề (`101`, `102`, `103`...) có đảo câu (tôn trọng nhóm khóa) & đảo đáp án A/B/C/D tự cập nhật key; xuất lại Canonical `.tex` sạch và `.txt` đáp án.
  - Vẫn giữ tab **Import PDF** (`pdfjs-dist` + Canvas) có nâng cấp dừng trước `→ Lời giải / Ghi chú:`, trích xuất `BẢNG ĐÁP ÁN` ngang, vẽ khung bằng chuột và ghép khung cắt; cộng bộ chia điểm 2 Preset (THPTQG 2025+ lũy tiến `0.1/0.25/0.5/1.0` & V-ACT 4 phần 1200đ) và Strict `.txt` Validator.
  - **Lưu ý phân quyền tạm thời:** Theo yêu cầu chủ dự án để tiện debug trước khi điền `.env` Supabase, hiện `src/main.jsx` đang tạm truyền `canCreateExam={true}` và `canTakeExam={true}`. Khi chủ dự án yêu cầu khóa lại, đổi về `canCreateExam={!demo && profile?.role === 'admin'}` và `canTakeExam={!demo && Boolean(session)}`.
- **Module 2 — Student Exam Room & Result (`src/exam/ExamRoom.jsx`, `src/exam/ExamResult.jsx`):** Bố cục 70/30 Split-View; cho phép **chọn đáp án trực tiếp ngay trên từng thẻ câu hỏi bên trái** (MCQ, Đúng/Sai, Trả lời ngắn) đồng bộ 2 chiều với phiếu OMR cột phải; đồng hồ `JetBrains Mono`, bộ lọc `Tất cả`/`Chưa làm`/`Phân vân`, chấm điểm tự động, biểu đồ điểm mạnh/yếu theo phần & chuyên đề, lưu 1-click vào Mistake Vault.
- **Module 3 — Mistake Vault (`src/vault/MistakeVault.jsx`, `src/vault/FormulaModal.jsx`, `src/vault/RapidReviewModal.jsx`, `src/vault/MathText.jsx`):** Lưu lỗi sai từ bài thi, thêm công thức KaTeX (live preview + dán ảnh `Ctrl+V`), lọc theo chuyên đề & mức độ (`🔴 Hay sai`, `🟡 Đang ôn`, `🟢 Đã nắm chắc`), chế độ **Ôn cấp tốc** ẩn đáp án cũ.
- **Sửa lỗi CSS Hero:** Đã bổ sung CSS cho `.hero-visual` trong `src/refresh.css` (trước đó thiếu định vị khiến SVG giãn 2300px).
- Kiểm thử: `node --test tests/exam.test.mjs tests/core.test.mjs` đạt **18/18 PASS**; `pnpm build` đạt không cảnh báo; Live Supabase RLS **SKIP** (chưa điền `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`).

---

## Trạng thái source mới nhất — UI/UX 16/12/2026 (UTC+7)

Ưu tiên mục này khi khác hồ sơ lịch sử bên dưới. Workspace G:\tinezmathspace-main không có .git; đã sửa source đang dùng ở src/, không sửa các bản main.jsx/CourseView.jsx/refresh.css trùng tên tại thư mục gốc. Người dùng yêu cầu làm đẹp, animation mượt, nút đăng nhập góc phải, bỏ ASCII Magic, sửa sidebar và hướng dẫn cần đăng nhập; sau đó gửi thêm ảnh lỗi giới thiệu khóa trên iPad.

Thay đổi:
- src/style.css: bỏ selector .nav span gây ép nhãn menu vào bề rộng icon.
- src/refresh.css: nhãn menu một dòng, sidebar có chiều cao/scroll phù hợp, nền trắng, bố cục responsive, khung khóa flex-wrap sửa iPad, tiến độ dễ đọc, hiệu ứng hover/chuyển trang và reduced-motion.
- src/HeroComposition.jsx: thay ASCII bằng thẻ tiến độ, dùng đúng phần trăm dữ liệu, bỏ fallback 92% và thanh tiến độ giả của sidebar. Xóa src/WinterAsciiLab.jsx; không còn import hoặc điều khiển ASCII.
- src/main.jsx: nút Đăng nhập ở topbar; avatar tài khoản thật mở trang tài khoản; lưu ý truy cập bài học; trạng thái thiếu cấu hình rõ ràng; hướng dẫn video chưa có link; Escape đóng popover; focus điều hướng; ngăn lưu lặp; bảo vệ response tải dữ liệu cũ sau đổi phiên; xóa dữ liệu phiên khi đăng xuất; lỗi nhật ký không biến đăng nhập thành thất bại; tái sử dụng React root khi HMR.
- src/CourseView.jsx: giữ số thứ tự gốc khi lọc bài.
- vite.config.js: tách React/Supabase để cache; giữ lazy Admin. netlify.toml: rewrite /api/* trước SPA fallback, khớp client hiện có.

Không sửa auth phía server, SQL/RLS, Sheet, domain/OG hoặc dữ liệu khóa. Không tự cấp quyền, không deploy. Chủ dự án trước đây nói đã nối GitHub/Supabase; môi trường cục bộ của phiên này không có env/tài khoản thử nên không chứng nhận dịch vụ thật.

Kết quả: build đạt; core 8/8; tổng unit 9/10. Test còn lỗi: PNG OG hiện có 1672×941 khác metadata 1731×909 (không sửa trong phạm vi UI; cần xác nhận domain trước chỉnh metadata theo AGENTS). Live RLS SKIP. Đã thao tác demo và kiểm tra responsive bằng trình duyệt, gồm sửa iPad 820/1024px. Chi tiết bằng chứng và giới hạn trong VERIFICATION.md. Đọc UI-UPDATE-2026-12-16.md để áp dụng source; không dùng dist demo thay site thật đang có cấu hình.

---

# TinezMathSpace — hồ sơ bàn giao cho AI tiếp nối

**Phiên bản source: 1.2.0. Cập nhật: 30/11/2026, múi giờ Asia/Ho_Chi_Minh (UTC+7).**

Tài liệu này mô tả trạng thái source trong gói bàn giao, không chứng nhận trạng thái website trên Internet. Đọc cùng README và VERIFICATION. Nếu thực tế code hoặc môi trường khác tài liệu, kiểm tra và cập nhật hồ sơ; không suy đoán là đã triển khai thành công.

## 1. Bối cảnh và cách làm việc với chủ dự án

Chủ dự án là Tinez, gia sư dạy Toán, ban đầu chủ yếu dạy lớp 11/12. Muốn xây một LMS nhỏ để học sinh xem bài, video, tài liệu, bài tập; giáo viên cập nhật nội dung từ Google Sheet quen thuộc và cấp quyền khóa học. Thương hiệu giữ nguyên **TinezMathSpace**, kể cả khi bổ sung Vật lý và các phần ngôn ngữ của V-ACT.

Người dùng giao quyền lựa chọn thiết kế, thích nền trắng, màu tươi sáng, bố cục đẹp, có chất toán học. Đã chê hình parabol ban đầu vừa xấu vừa không hợp logic và yêu cầu hình không gian/Oxyz phong phú hơn. Thích link tải trực tiếp, thao tác triển khai đơn giản, không muốn giải thích quá kỹ thuật. Cần file giúp AI khác nối tiếp ngay, không mất lịch sử.

Người dùng muốn tiết kiệm hạn mức: ưu tiên một lượt triển khai có chủ đích và kiểm thử thiết yếu; không mở rộng sản phẩm vô cớ. Người dùng từng nhắc mong giữ khoảng 60% hạn mức tuần, nhưng **không có khả năng đo/đảm bảo hạn mức này**. Không hứa thời gian hoặc quy đổi token thành phần trăm. Có thể bàn giao phần dùng được khi còn thiếu cấu hình nhưng phải nói rõ giới hạn.

Ngữ cảnh gốc: cuộc trò chuyện “Định vị phần nói”, ID `6b0c487b-c8ec-83ec-9382-4e2716de602b`. Bản tham chiếu đã đọc, có hai ảnh: giao diện TME dùng làm cảm hứng và ảnh Sheet A–I. Không cần truy cập cuộc trò chuyện cũ để tiếp tục nếu có hồ sơ và source hiện tại. Không sao chép thương hiệu hoặc tuyên bố nội dung thuộc TME.

## 2. Yêu cầu đã chốt

### Học sinh

- Một tài khoản có nhiều khóa, chỉ đọc khóa được cấp. Các khối Toán 10/11/12 và V-ACT; đã mở rộng thêm 4 khóa ở v1.1.
- Danh sách buổi học và trạng thái “Đã có bài”, “Đang cập nhật”, “Chưa có bài”. Trạng thái nội dung khác cờ xuất bản và khác tiến độ học cá nhân.
- Mỗi buổi nhiều record YouTube/Google Drive công khai, nhúng nếu được, luôn có link mở nguồn. Chấp nhận người học chia sẻ link public ra ngoài trong MVP.
- Handout, bài tập/đáp án, file chép tay, ghi chú giáo viên, BTVN/đáp án, ghi chú riêng và đánh dấu hoàn thành.
- Azota mở link, thử nhúng khi nguồn hỗ trợ; không hứa API/SSO/chấm điểm Azota. Google Meet mở link phòng, lịch và hạn bài tập.

### Quản trị và bảo mật

- CRUD khóa và bài/nội dung; tạo tài khoản email + mật khẩu, reset/khóa/mở khóa, cấp quyền nhiều khóa.
- Supabase Auth và RLS thật trong mã nguồn; admin role phải kiểm tra server. Không lưu plaintext password trong Sheet/app database/log. Không có admin mặc định hoặc password chung trong gói.
- Nhật ký thao tác qua website; không hứa theo dõi mọi hoạt động hoặc toàn bộ đăng nhập thất bại/đổi mật khẩu ngoài app.
- Cấp khóa trực tiếp; mã kích hoạt được hoãn. Chưa triển khai thanh toán, multi-teacher, chống tải video hoặc analytics chi tiết.

### Đồng bộ và bàn giao

- Google Sheet là nguồn chính cho các dòng nhập. Server-side sync, nhận hyperlink/rich text; cần quy tắc rõ khi admin sửa trên web.
- Source ZIP, SQL, .env.example, README, kiểm thử quan trọng; Netlify deploy-ready. Demo riêng có nhãn khi chưa cấu hình.
- Yêu cầu mới v1.2: thumbnail đẹp khi chia sẻ link Zalo/Messenger/Facebook, OG tĩnh trong HTML, hồ sơ bàn giao đầy đủ cho AI tiếp nối.

## 3. Lịch sử các phiên bản

| Phiên bản | Đã làm trong source | Giới hạn quan trọng |
|---|---|---|
| 1.0 | React/Tailwind portal, admin, Supabase schema/RLS, Functions, sync Sheet, 4 khóa/4 bài demo | Build và 8 unit tests đạt; chưa Supabase/Sheet thật; preview localhost không kết nối được |
| 1.1 | Màu riêng từng khóa, bìa khóa, màu trong bài; 3 hình SVG lập phương/Oxyz/đường tròn đơn vị; 8 khóa/29 bài demo; migration mở rộng category | Build, 8 tests và kiểm tra catalog đạt; Edge không được cấp quyền điều khiển; SQL migration chưa chạy thật |
| 1.2 | Ảnh chia sẻ, OG/Twitter/canonical HTML, SITE_URL cấu hình lúc build; AI_HANDOFF, AGENTS và hướng dẫn chia sẻ | Cần upload bản mới; domain kiểm tra trả 401; chưa kiểm tra khung chia sẻ thật trên mạng xã hội |

Các gói cũ vẫn là bản cũ; source đang làm việc và gói v1.2 là mốc tiếp nối. Tên asset thumbnail có hậu tố v1 là **phiên bản ảnh**, không phải phiên bản app.

## 4. Khóa học hiện có

| ID | Category | Nội dung/định hướng |
|---|---|---|
| toan-10 | 10 | Toán 10 nền tảng |
| toan-11 | 11 | Toán 11, lượng giác/dãy số/hình học/thống kê |
| toan-12 | 12 | Toán 12, hàm số/tích phân/Oxyz/xác suất |
| v-act | V-ACT | V-ACT · ĐGNL ĐHQG TP.HCM |
| tong-on-thptqg | TONG-ON | Tổng ôn THPTQG môn Toán |
| luyen-de-thptqg | LUYEN-DE | Luyện đề THPTQG môn Toán |
| thuc-chien-thptqg | THUC-CHIEN | Thực chiến THPTQG môn Toán |
| ly-12 | LY-12 | Vật lý 12 |

Người dùng yêu cầu V-ACT có: **Toán học, tư duy logic, suy luận khoa học, phân tích số liệu, Tiếng Anh, Tiếng Việt**. Đây là nhóm nội dung khóa theo yêu cầu, không phải tuyên bố chính thức về sáu phần thi, trọng số hoặc cấu trúc đề. Nếu cần thông tin kỳ thi thật, tra nguồn ĐHQG TP.HCM chính thức theo năm đó.

Các khóa THPTQG được triển khai thành ba khóa riêng môn Toán theo ngữ cảnh; chưa có mô-đun thi thử nội bộ/bộ đếm giờ/chấm điểm. Vật lý 12 có khung nhóm: nhiệt, khí lí tưởng, từ trường, hạt nhân. Chưa có chương trình/video thật của thầy. Demo có 29 bài minh họa, không tự đưa vào database.

## 5. Kiến trúc và bản đồ file

Node 22.12+; package manager pnpm 11; React 19, Vite 7, Tailwind 4, Supabase JS 2. Phiên bản cài cụ thể nằm trong pnpm-lock.yaml. Không thêm framework/backend mới nếu không cần.

```text
index.html                    HTML đầu vào, OG tĩnh mặc định
vite.config.js                React/Tailwind và thay OG theo SITE_URL lúc build
netlify.toml                  build/dist/functions, SPA fallback, security headers
.env.example                  tên biến và mẫu không có secrets
src/main.jsx                  App, auth, học sinh, bài học, lịch, tài khoản
src/Admin.jsx                 biểu mẫu quản trị
src/client.js                 Supabase client và gọi Functions
src/data.js                   8 khóa/29 buổi demo
src/MathArt.jsx               3 hình SVG trang đầu
src/style.css                 nền giao diện v1.0
src/refresh.css               ghi đè thiết kế v1.1, import sau style.css
shared/catalog.mjs            category/nhãn/theme/topics/khóa mẫu, dùng chung server và UI
shared/content.mjs            validation, safe URL, embed URL, effectiveLesson
shared/sheets.mjs             ánh xạ A–S, hyperlink và parse dòng
shared/social.mjs             OG title/description/ảnh/domain, render tags
public/tinezmathspace-social-v1.png  ảnh OG công khai
netlify/functions/admin.mjs    mọi thao tác quản trị, chỉ admin
netlify/functions/account.mjs  đổi mật khẩu và ghi app_login
netlify/functions/sync-sheet.mjs  nhập Sheet bằng API key server-side
netlify/functions/lib/auth.mjs   service client, getUser/role/active, errors
supabase/schema.sql           tạo DB mới, schema/RLS/default courses
supabase/migrate-v1.1.sql      nâng DB v1.0, không xóa nội dung
supabase/verify-rls.sql        fixture SQL kiểm RLS, rollback
tests/core.test.mjs            8 kiểm thử logic
tests/social.test.mjs          metadata/domain/ảnh
tests/live.mjs                 kiểm thử Supabase tùy chọn
examples/sheet-template.csv    mẫu đối chiếu, không phải cách sync production
README.md / VERIFICATION.md    vận hành và bằng chứng kiểm tra
UPDATE-v1.1.md / SHARING.md     nâng cấp và chia sẻ link
AGENTS.md / AI_HANDOFF.md       điểm vào cho AI tiếp nối
```

SPA hiện dùng state React, chưa có router/URL riêng từng khóa hoặc bài. Vì vậy v1.2 có một thẻ OG chung toàn site; chia sẻ từng khóa có bìa riêng cần thiết kế route và HTML phía server/static tương ứng, không chỉ sửa document.title sau khi tải.

## 6. Mô hình dữ liệu và quyền

- `profiles`: id tham chiếu auth.users, display_name, role student/admin, active. Trigger tạo profile khi có auth user; role ban đầu student, không tin user metadata để gán admin.
- `courses`: id text, title, category enum qua CHECK, description.
- `enrollments`: khóa chính (user_id, course_id), cấp nhiều khóa cho một tài khoản.
- `lessons`: id UUID, course_id, source manual/sheet, source_key, position, content JSONB, override JSONB nullable, updated_at. Unique(course_id,source_key).
- `progress`: (user_id,lesson_id), completed, note. Ghi chú là văn bản thuần.
- `audit_log`: actor UUID, action, target, created_at. Không ghi password.

Content JSON gồm title, status, published boolean, notes, scheduled_at/due_at ISO có timezone hoặc null, resources[] = {kind,label,url}. Kind: record, handout, exercise, handwritten, homework, answer, azota, meet. URL chỉ HTTPS, không chứa credentials; iframe chỉ nhận các hostname cụ thể. React escape text, không render HTML Sheet.

RLS: học sinh active chỉ đọc khóa được cấp và bài published theo coalesce(override,content). Admin active đọc toàn bộ. Browser không có quyền viết profile/role/enrollment/course/lesson/audit. Progress tự ghi cho chính mình và bài được phép đọc. Server service_role bypass RLS nên **mọi Function phải authorize trước**.

Admin dùng getUser(token), đọc profile role/active ở DB, không chỉ decode JWT/client flag. Helper is_active/is_admin/has_course là security definer với search_path cố định. import_lessons và set_enrollments chỉ service_role được EXECUTE. Không tự tạo policy ghi rộng để chữa lỗi UI.

Khóa tài khoản: cập nhật active=false để chặn đọc với token cũ, rồi Auth ban. Hai thao tác không cùng một transaction; lỗi bước Auth cần xử lý lại. Reset mật khẩu/đổi mật khẩu không hứa thu hồi tức thì mọi access token đã phát hành; muốn quản lý session chặt hơn cần thiết kế riêng.

Tạo admin đầu tiên thủ công trong Supabase Auth, sau đó SQL đổi role theo UUID/email (xem README). Không có secret/admin thật được cung cấp trong chat hoặc source. account.mjs dùng **client reauth riêng** để xác minh mật khẩu hiện tại; không dùng client service chính đăng nhập học sinh vì sẽ làm mất quyền service cho thao tác sau.

## 7. API hiện có

Các Function nhận POST JSON + Authorization Bearer; Cache-Control no-store.

- `/.netlify/functions/admin`: createUser, lockUser, resetPassword, enroll, saveCourse, deleteCourse, saveLesson, clearOverride, deleteLesson. Xem schema đối số trực tiếp trong Admin.jsx/admin.mjs. Password >=12 ký tự. Chặn thao tác khóa/reset admin khác qua UI/API này và chặn tự xử lý tại đây.
- `/.netlify/functions/account`: password (currentPassword,password), login. app_login là tín hiệu ứng dụng, không phải nhật ký auth chống giả mạo; người dùng đã đăng nhập có thể gọi lại.
- `/.netlify/functions/sync-sheet`: admin gửi `{}`; đọc tất cả tab được cấu hình, validate rồi gọi RPC nhập nguyên giao dịch.

Audit write sau thao tác chính có thể lỗi dù thao tác chính đã thành công. Chưa có idempotency key/concurrency version cho admin. Không tuyên bố tất cả action là atomic. set_enrollments là transaction RPC; import_lessons dùng transaction + advisory lock. Các thao tác CRUD UI có xác nhận trước xóa.

## 8. Sheet nguồn và quy tắc quan trọng

Nguồn người dùng: https://docs.google.com/spreadsheets/d/1trI2Ma4KFafsZsY-FInVGXsy-CQyetEZknIDP2EHXNU/edit

Đã xem ảnh gốc, **chưa đọc được Sheet thật, chưa có API key, chưa xác nhận tên tab**. Không viết tài khoản/mật khẩu học sinh vào Sheet công khai. API hiện dùng Google Sheets API v4 + API key, cần Sheet cho phép xem công khai; chưa có service account/OAuth cho Sheet private.

| Cột | Ánh xạ |
|---|---|
| A | Nội dung bài học/title |
| B | Trạng thái |
| C | Record live |
| D | Tài liệu/Handout |
| E | Bài tập & đáp án (không tự đổi thành file chép tay) |
| F | Ghi chú gốc, kể cả ngày trong ô |
| G/H | BTVN / Đáp án BTVN |
| I | Ghi chú thứ hai |
| J | ID ổn định bắt buộc, [A-Za-z0-9_-], tối đa 100 ký tự |
| K | ID khóa, trống hoặc đúng khóa tab cấu hình |
| L/M | Record 2 / Record 3 |
| N/O/P | File chép tay / Azota / Meet |
| Q/R | Ngày giờ học / hạn nộp, ISO có timezone |
| S | TRUE/FALSE xuất bản, trống mặc định false |

Q/R nên là plain text. Không đoán F thành ngày lịch. Đọc gridData để giữ hyperlink, rich text runs, HYPERLINK đơn giản, nhiều URL xuống dòng. Văn bản không phải URL trong các ô tài liệu được đưa vào ghi chú; không biến “Record lỗi” thành link.

Một tab ánh xạ một khóa qua SHEET_TABS_JSON. source_key = tên tab + ':' + ID. Đổi tên tab/ID hoặc chuyển khóa có thể tạo bản mới, cần migration nếu muốn giữ progress. Dòng A trống bị bỏ qua. Một dòng sai hủy cả lần nhập. Giới hạn 1999 buổi/tab; Google fetch timeout 15s. Đồng bộ bằng nút, không có cron/webhook.

Sheet cập nhật `content`, không chạm `override`. Admin sửa bài Sheet tạo bản ghi đè **toàn bộ** content. Bản ghi đè quyết định cả published; Sheet S=FALSE không ẩn được bản override đang published. Có nút clearOverride để dùng content mới nhất. Xóa dòng khỏi Sheet không xóa bài; ẩn qua S=FALSE và xử lý override nếu có. Bài thủ công CRUD bình thường. Không ghi ngược Sheet.

## 9. Cấu hình, môi trường, domain

| Biến | Nơi dùng | Trạng thái khi bàn giao |
|---|---|---|
| VITE_SUPABASE_URL | browser/build | chưa điền |
| VITE_SUPABASE_ANON_KEY | browser/build, public key | chưa điền |
| SUPABASE_URL | Functions | chưa điền |
| SUPABASE_SERVICE_ROLE_KEY | Functions secret | chưa điền; tuyệt đối không VITE_ |
| GOOGLE_SHEETS_API_KEY | Functions secret | chưa điền |
| GOOGLE_SHEET_ID | Functions | có ID Sheet nguồn |
| SHEET_TABS_JSON | Functions | chỉ mẫu, phải xác nhận tên tab |
| SITE_URL | build, public canonical root HTTPS | musical-truffle-395188.netlify.app, xem lưu ý bên dưới |

`URL` là biến chuẩn Netlify mà config dùng làm fallback khi SITE_URL trống; tiếp theo fallback defaultSiteUrl trong shared/social.mjs. Không dùng DEPLOY_PRIME_URL tự động để tránh đổi canonical theo mỗi preview. index.html source đã có OG mặc định; plugin build thay cả khối theo SITE_URL. Thay tên miền phải rebuild và deploy; bản dist tĩnh không đọc env runtime.

User đã gửi **link trang quản lý**: https://app.netlify.com/projects/musical-truffle-395188/agent-runs/new . Suy ra candidate domain https://musical-truffle-395188.netlify.app/ . Kiểm tra HTTP ngày 30/11/2026 nhận **401 Unauthorized**. Điều này xác nhận phản hồi HTTP ở domain đó, **không xác minh được nội dung TinezMathSpace đang phục vụ** và không chứng minh nguyên nhân 401. Cần người dùng xác nhận Production URL trong Netlify và kiểm tra hạn chế truy cập hosting. Không tự bỏ lớp bảo vệ website.

Một tên project Netlify khác (`zingy-khapse-8f783c`) từng xuất hiện ngẫu nhiên trong tiêu đề cửa sổ khi tìm trình duyệt; không dùng nó làm domain dự án vì không có xác nhận từ người dùng. Không suy diễn trạng thái deploy từ ảnh của một trang tham khảo.

## 10. Ảnh và Open Graph v1.2

Ảnh `public/tinezmathspace-social-v1.png`: PNG **1731×909**, xấp xỉ tỷ lệ 1200×630 (1.904:1), khoảng 1.54 MB. Đây là kích thước native của ảnh được tạo, không phải đúng 1200×630. Metadata khai báo theo bytes thực tế. Ảnh có chữ TinezMathSpace, tagline “Hiểu sâu. Vững bước. Tiến xa.”, nhãn Toán 10·11·12 / Vật lý 12 / V-ACT·ĐGNL. Tông trắng/xanh cobalt/ngọc, khối lập phương kính; đây là ảnh thương hiệu, không phải hình dùng giảng dạy định lý.

Ảnh tạo bằng công cụ image generation tích hợp; prompt nằm trong `ASSET-PROVENANCE.md`. Giữ bản gốc; nếu sửa ảnh nên tạo file version mới và cập nhật shared/social.mjs, metadata dimensions, test. Đừng dùng ảnh minh họa này để chứng minh tính đúng của hình học.

OG includes title/description/type/url/site_name/locale/image/secure_url/type/width/height/alt; Twitter summary_large_image và canonical. Các thẻ có ngay trong HTML build, không phụ thuộc login hoặc JavaScript của bot. Tài liệu chuẩn: https://ogp.me/ và https://developers.facebook.com/documentation/sharing/webmasters . Từng nền tảng quyết định layout/crop/cache; không đảm bảo luôn hiện đầy đủ mô tả/ảnh ngay lập tức.

Ảnh và HTML đầu phải trả HTTP 200 công khai cho bot để đọc được. Backend LMS vẫn giữ Auth/RLS bảo vệ nội dung; không cần công khai dữ liệu bài để có ảnh chia sẻ. Website trả 401 ở hosting thì cấu hình OG đúng cũng chưa đủ. Facebook có Sharing Debugger; Zalo/Messenger cần gửi thử, có thể cache. Chưa thử khung chia sẻ thật.

## 11. Chạy và triển khai

```sh
pnpm install
pnpm dev
pnpm test
pnpm build
pnpm test:live
```

pnpm-workspace.yaml cho phép esbuild chạy install script. Trên môi trường ban đầu pnpm sandbox bị EPERM ở store symlink; đã cài bằng quyền phù hợp. Đây là vấn đề môi trường, không nên sửa app để né bảo mật. Khi pnpm unavailable có thể dùng Node trực tiếp cho Vite/tests nếu dependencies đã có; không commit node_modules.

Vite dev chỉ frontend; Functions cần Netlify CLI netlify dev + env. Demo bật nếu thiếu một trong hai VITE_SUPABASE_*; dùng dữ liệu sample và React state, không lưu localStorage. Phải ghi rõ demo khi hiển thị. Login mode có nút xem demo nhưng không giả lập admin.

Demo nhanh: giải nén ZIP demo rồi kéo **dist/** vào Deploys của đúng site Netlify. Source ZIP đầy đủ: Git integration hoặc CLI triển khai Functions. Build `pnpm build`, publish `dist`, functions `netlify/functions`, Node 22, pnpm 11. Drag/drop dist không đủ cho admin/sync thật.

Supabase mới: chạy schema.sql, tắt signup công khai, tạo admin thủ công + set role, nhập env, rebuild frontend, tạo tài khoản thử và cấp khóa. DB v1.0: chỉ migrate-v1.1.sql, giữ dữ liệu. v1.2 không đổi schema so với v1.1. Migration chưa được chạy trên dịch vụ thật. Không dùng schema.sql như migration idempotent.

## 12. Kiểm thử, bằng chứng, rủi ro còn lại

Đối chiếu kết quả cuối cùng trong VERIFICATION.md. Trước v1.2: build đạt, 8 core tests đạt. v1.2 đã chạy 10/10 tests (8 core + 2 social), build thành công và kiểm tra ảnh/OG trong dist đạt. Các test này không xác minh khung preview thật hoặc RLS database.

Core tests dùng mock auth, không chứng minh RLS đã được PostgreSQL thực thi. Live test thiếu env sẽ SKIP. verify-rls.sql chạy trong dự án thử nghiệm và rollback fixture; kiểm các khóa được cấp, bài nháp, tự nâng quyền, progress người khác, tài khoản bị khóa. Chưa chạy SQL này trên Supabase thật.

Chưa kiểm tra end-to-end: tạo/reset/khóa tài khoản, quản trị nhiều khóa, sync Sheet thực, phát video thực, Azota/Meet, SQL/RLS thật. Browser preview v1.0 timeout; v1.1 native Edge bị từ chối quyền điều khiển. Không có xác nhận trực quan desktop/mobile cho bản mới. Không cài trình duyệt/driver hay tạo dịch vụ phụ chỉ để vượt giới hạn nếu không cần.

Các hạn chế kỹ thuật cần biết:

- Không router/deep links; OG chung toàn app. Không thi online nội bộ, upload Storage, thanh toán hoặc giáo viên riêng.
- Hai admin sửa cùng bài: lưu sau thắng; không optimistic concurrency. Source_key không tự đổi khi đổi tên tab.
- JSON validation mức MVP, hạn chế số resources; ngày dùng Date.parse + regex, không thư viện ngày nghiêm ngặt. Cần validation phía DB/giới hạn phù hợp nếu nâng độ chắc chắn production.
- Audit không bao quát hoạt động trực tiếp qua Supabase Auth, không rate-limit login/reset do app tự quản ngoài cơ chế Supabase. Cần review abuse/rate-limit trước triển khai rộng.
- Quyền truy cập bị chặn ở lần đọc tiếp theo; không xóa nội dung đã tải sẵn trên trình duyệt học sinh. Reset mật khẩu không hứa vô hiệu mọi JWT ngay lập tức.
- CSP trong netlify.toml hỗ trợ Supabase domain mặc định, YouTube-nocookie, Drive, Azota; custom domains cần cập nhật. Link ngoài công khai không chống tải hoặc chia sẻ.
- Static ZIP không tự chạy Functions; thiếu cấu hình phải báo rõ lỗi, không thay bằng thành công giả.

## 13. Hướng tiếp theo — đề xuất, chưa phải yêu cầu tự triển khai

Ưu tiên 1: người dùng upload v1.2, xác nhận Production URL, kiểm tra HTML/ảnh công khai và khung chia sẻ thật; kiểm UI desktop/mobile khi có quyền trình duyệt.

Ưu tiên 2: kết nối dự án Supabase thử nghiệm, thực thi schema/migration đúng trạng thái, chạy RLS test và luồng admin/học sinh. Xác minh bảo mật và dữ liệu trước khi đưa học sinh thật vào.

Ưu tiên 3: xác nhận tab Sheet, thêm J/S và Q/R đúng định dạng, thử sync 1–2 dòng; kiểm lặp không trùng, ghi đè/khôi phục, ẩn bài và thu hồi khóa.

Sau đó, nếu người dùng yêu cầu: responsive polish sau ảnh chụp thực tế; route và OG riêng từng khóa; tối ưu code splitting; concurrency/audit đáng tin hơn; tự sync có giám sát; uploader tài liệu. Không tự triển khai những ý này chỉ vì chúng nằm ở đây.

Những thứ đã hoãn có chủ đích: mã kích hoạt (admin cấp khóa đủ), analytics chi tiết, chống tải video/DRM, thanh toán, multi-teacher. Không hứa làm video không thể bị tải hoặc chia sẻ tuyệt đối.

## 14. Quy trình nối tiếp và cập nhật hồ sơ

1. Đọc tài liệu này, README, VERIFICATION, yêu cầu mới; kiểm tra repo/working tree để không ghi đè sửa đổi ngoài chat.
2. Xác nhận phiên bản thực tế đang chạy và env có sẵn bằng cách an toàn; không in key/token/password, không yêu cầu dán secrets vào chat.
3. Chỉ sửa phạm vi cần thiết. Chọn test theo rủi ro; UI đơn giản không cần test bám sát từng dòng implementation.
4. Build trước khi đóng gói. Kiểm ZIP chứa index + assets + ảnh OG, .env.example nhưng không .env thật, không node_modules và không secrets.
5. Báo điều đã kiểm/chưa kiểm; chỉ gọi “đã deploy/live” nếu deployment được xác minh. Cập nhật bảng phiên bản và pending list để AI kế tiếp tiếp tục chính xác.
6. Bàn giao link tải demo/source/file liên quan. Hướng dẫn rõ upload dist hay deploy cả Functions tùy mục đích.

**Không có tài liệu nào tự truyền ký ức sang mọi AI.** Với chat mới, người dùng cần gửi hồ sơ này và source mới nhất. Với coding agent đọc AGENTS.md, file đó giúp tìm hồ sơ tự động; vẫn cần yêu cầu hiện tại và quyền truy cập môi trường.

## Sự cố triển khai xác minh sau bàn giao v1.2 — 30/11/2026

Trang https://musical-truffle-395188.netlify.app/ hiện trả HTTP 200 (thay cho 401 quan sát trước đó), HTML là bản v1.1 với /assets/index-CtGX0sXF.js và /assets/index-DyzJLWDl.css. Cả hai URL asset trả HTTP 404, Content-Type text/html. Đây là nguyên nhân xác định được của màn hình trắng; chưa biết thao tác upload nào gây thiếu/sai đường dẫn. Không kết luận do Supabase hoặc do người dùng thao tác sai.

Đã cung cấp gói riêng TinezMathSpace-SUA-LOI-TRANG-TRANG.zip: demo v1.2 gộp JS/CSS vào index.html, kèm ảnh thumbnail. Kiểm cú pháp JS đạt và HTML không còn phụ thuộc /assets/. Gói này dành cho triển khai demo tĩnh; source production và dist chuẩn vẫn giữ JS/CSS tách rời, không thay security headers. Nếu CSP hosting chặn inline, dùng gói dist chuẩn đầy đủ, không tắt CSP. Chưa upload gói sửa lên site, chưa xác nhận chạy thực tế sau thay thế.

## Theme refresh từ ZIP của chủ dự án — 30/11/2026

Chủ dự án xác nhận đã kết nối GitHub/Supabase, chưa đồng bộ Sheet. Các trạng thái chưa cấu hình ở phần lịch sử không còn phản ánh đầy đủ môi trường của chủ dự án; agent chưa tự kiểm chứng đăng nhập thật.
Thay src/MathArt.jsx và src/refresh.css, thêm 5 ảnh gốc vào public/math-gallery. Ảnh thứ sáu là ảnh cụm hình cũ để chỉ vị trí cần thay, không thêm vào gallery. Giữ nguyên công thức/số đo/ký hiệu bằng cách sao chép nguyên ảnh, không dùng ảnh tạo sinh. Dialog xem lớn có nút đóng và Escape qua native dialog. Không thay main/client/Admin, Functions/SQL/shared hoặc cấu hình Netlify, package và lockfile. Xem THEME-UPDATE.md để cập nhật chỉ các file giao diện qua repository hiện tại. Không chạy lại schema.sql và không dùng dist demo ghi đè site thật.

