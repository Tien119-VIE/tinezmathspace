> **Cập nhật UI/UX 16/12/2026:** xem [hướng dẫn cập nhật](UI-UPDATE-2026-12-16.md) và kết quả mới nhất trong [VERIFICATION.md](VERIFICATION.md). Bản cục bộ đã kiểm giao diện, chưa xác minh dịch vụ thật hoặc deploy. Các mô tả v1.2 bên dưới là hồ sơ lịch sử.

# TinezMathSpace MVP v1.2

**AI tiếp nối:** đọc `AGENTS.md` và `AI_HANDOFF.md`. Cách gửi cho AI khác có trong `START-HERE.txt`.

**Ảnh chia sẻ v1.2:** xem `SHARING.md`; cấu hình SITE_URL trước build. Domain kiểm tra hiện trả 401, chưa xác nhận khung preview thật.

**Cập nhật giao diện và khóa học:** xem `UPDATE-v1.1.md`. Database đang chạy v1.0 dùng `supabase/migrate-v1.1.sql`; database mới dùng `schema.sql`.

Website học toán bằng tiếng Việt: React + Tailwind CSS + Supabase Auth/Postgres/RLS + Netlify Functions. Nền trắng, xanh sáng, hỗ trợ điện thoại. **Bản source bàn giao, chưa triển khai live. Chưa kết nối Supabase hoặc Sheet thật.**

## Chạy bản demo

Cài Node.js 22.12+ và pnpm 11. Sau khi giải nén:

```sh
pnpm install
pnpm dev
```

Mở địa chỉ Vite in ra (thường http://127.0.0.1:5173). Khi chưa có hai biến `VITE_SUPABASE_*`, giao diện hiển thị nhãn **BẢN MINH HỌA**, 8 khóa và 29 bài mẫu. Ghi chú/hoàn thành trong demo chỉ lưu trong bộ nhớ, tải lại sẽ mất. Không giả lập đăng nhập/admin thật. Video mẫu không gắn nội dung ngẫu nhiên: vùng xem video hiện trạng thái chưa có record.

`dist/` là bản frontend đã build để xem thử bằng máy chủ tĩnh; **không mở index.html trực tiếp bằng file://**. Để dùng hệ thống thật phải triển khai cả Functions, không chỉ kéo thả dist lên Netlify.

## Kết nối Supabase thật

1. Tạo dự án Supabase mới; chạy `supabase/schema.sql` một lần trong SQL Editor. SQL tạo bảng, RLS, quyền truy cập, chức năng đồng bộ và 8 khóa mặc định.
2. Trong Authentication, tắt đăng ký công khai (Allow new users to sign up). MVP dùng email + mật khẩu do admin cấp. Không dùng bảng Sheet làm kho mật khẩu.
3. Tạo tài khoản admin đầu tiên trong Supabase Authentication > Users. Sau đó chạy SQL, thay email bằng email vừa tạo:

```sql
update public.profiles set role='admin'
where id=(select id from auth.users where email='YOUR_ADMIN_EMAIL');
```

4. Sao chép `.env.example` thành `.env`. Điền URL + anon/publishable key vào hai biến `VITE_*`; URL + service_role key vào hai biến server. **Không đưa service_role key vào biến VITE_, frontend, Sheet hoặc Git.**
5. Cấu hình Site URL trong Supabase theo URL Netlify thực tế. MVP không có đăng ký công khai hoặc luồng tự khôi phục email; admin đặt lại mật khẩu bằng trang quản trị. Học sinh đổi mật khẩu trong Tài khoản, cần mật khẩu hiện tại.
6. Đăng nhập admin, tạo học sinh, rồi đánh dấu các khóa được cấp và chọn **Lưu quyền khóa học**. Email được nhập lúc cấp tài khoản; giao diện danh sách dùng tên + ID. Không có tài khoản/mật khẩu admin mặc định trong source.

RLS kiểm tra hồ sơ đang hoạt động và quyền vào từng khóa ở mỗi truy vấn. Client chỉ được đọc nội dung được cấp và ghi tiến độ/ghi chú của chính mình. Mọi thao tác quản trị gọi Function, xác minh access token bằng `getUser`, rồi đọc role/active từ database. Không tin role gửi từ trình duyệt hoặc user metadata. Khóa tài khoản chặn truy cập dữ liệu cả với access token cũ; lệnh khóa Auth bổ sung cũng được gọi. Nếu Auth gặp lỗi sau khi cập nhật hồ sơ, UI báo lỗi và admin cần thử lại; quyền đọc đã bị chặn khi `active=false`.

## Google Sheet: ánh xạ từ ảnh gốc

Nguồn dự kiến: https://docs.google.com/spreadsheets/d/1trI2Ma4KFafsZsY-FInVGXsy-CQyetEZknIDP2EHXNU/edit

Đã xem ảnh gốc và giữ các vị trí A–I. **Chưa đọc được nội dung Sheet thực tế, chưa xác nhận tên các tab và chưa thử đồng bộ thật.** `examples/sheet-template.csv` là mẫu nhập để đối chiếu; không tự thay thế Sheet của bạn. Việc đọc CSV không được dùng ở server vì có thể làm mất hyperlink ẩn dưới chữ.

| Cột | Nội dung | Quy tắc |
|---|---|---|
| A | Nội dung bài học | Bỏ qua dòng có A trống |
| B | Trạng thái | Đã có bài / Đang cập nhật / Chưa có bài |
| C | Record live lớp | Link trực tiếp, hyperlink hoặc nhiều link xuống dòng |
| D | Tài liệu / Handout | Liên kết tài liệu |
| E | Bài tập & đáp án | Giữ đúng mục trên ảnh, không tự phân loại thành file chép tay |
| F | Ghi chú | Giữ nguyên văn bản/ngày từ ảnh, không đoán thành ngày học |
| G | Bài tập về nhà | Link hoặc văn bản; văn bản được đưa vào ghi chú |
| H | Đáp án BTVN | Link hoặc văn bản |
| I | Ghi chú bổ sung | Ghép cùng ghi chú F |
| J | ID | Bắt buộc, ổn định, không trùng trong một tab; ví dụ b001 |
| K | ID khóa học | Trống hoặc khớp course trong cấu hình tab |
| L, M | Record 2, Record 3 | Có thể thêm nhiều link trong một ô |
| N | File chép tay | Link riêng |
| O | BTVN Azota | Link HTTPS; không nhận HTML/script nhúng |
| P | Google Meet | Link phòng học |
| Q | Ngày giờ học | ISO có múi giờ, ví dụ 2026-12-01T19:30:00+07:00 |
| R | Hạn nộp | ISO có múi giờ, có thể trống |
| S | Xuất bản | TRUE/FALSE; trống mặc định không xuất bản |

Giữ Q/R ở định dạng văn bản thuần trong Sheet để Google không tự đổi thành ngày địa phương. Dữ liệu ghi chú, tiêu đề là văn bản thuần (React escape); không hỗ trợ HTML. Rich text links và công thức HYPERLINK đơn giản được đọc bằng Google Sheets API gridData. Các ô “Record lỗi”, “Không có”, “Phía sau file BTVN” không thành link giả; văn bản được giữ vào ghi chú.

### Thiết lập đồng bộ

1. Bật Google Sheets API trong Google Cloud; tạo API key và giới hạn key chỉ dùng Sheets API. Sheet phải được chia sẻ **bất kỳ ai có link đều được xem**. Không đưa thông tin tài khoản học sinh vào Sheet công khai.
2. Điền `GOOGLE_SHEETS_API_KEY`, `GOOGLE_SHEET_ID` và `SHEET_TABS_JSON` trong biến môi trường Functions của Netlify. Ví dụ:

```json
[{"title":"Toán 11","course":"toan-11"},{"title":"Toán 12","course":"toan-12"}]
```

3. Tên tab phải đúng với Sheet; khóa phải tồn tại trong database. Không đổi tên tab hoặc ID sau lần nhập đầu tiên (khóa nguồn là tên tab + ID). Nếu cần đổi, cần di chuyển source_key trong database có kiểm soát để tránh bài trùng.
4. Thêm ID và cột xuất bản cho các dòng cũ. Đăng nhập admin > **Đồng bộ Google Sheet**. Chỉ admin đang hoạt động có thể gọi endpoint này; key Google không gửi về trình duyệt.

MVP đồng bộ **bằng nút bấm**, không tự động theo lịch. Toàn bộ dòng được kiểm tra trước khi gọi một giao dịch database; lỗi ở một dòng hủy toàn bộ lần nhập. Giới hạn 1999 dòng/tab, thời gian gọi Google tối đa 15 giây. Đồng bộ lặp không tạo trùng. Dòng biến mất khỏi Sheet **không bị xóa tự động**: đặt S=FALSE để ẩn. Không có ghi ngược vào Sheet.

### Quy tắc chỉnh sửa admin

- Bài tạo trên web: CRUD trực tiếp, không ảnh hưởng Sheet.
- Bài nhập từ Sheet: Sheet cập nhật bản nguồn; admin sửa tạo **bản ghi đè toàn bộ nội dung**. Lần đồng bộ kế tiếp giữ bản ghi đè, gồm trạng thái xuất bản. UI có nhãn “Có ghi đè” và nút **Khôi phục Sheet**.
- Trong lúc có ghi đè, thay đổi S trên Sheet không thay đổi việc hiển thị bản ghi đè. Muốn ẩn ngay: tắt Xuất bản trong bản ghi đè hoặc khôi phục bản Sheet đã có S=FALSE.
- Không chuyển khóa/thứ tự hoặc xóa bài Sheet từ web; đổi thứ tự dòng tại Sheet. Nếu đổi khóa, cần di chuyển dữ liệu có chủ đích, không chỉ sửa K.
- Xóa khóa trên admin sẽ xóa các bài, quyền học và tiến độ thuộc khóa. UI yêu cầu xác nhận; hãy xóa cấu hình tab tương ứng trước lần sync tiếp theo.

## Video và tài nguyên

YouTube được nhúng qua youtube-nocookie.com; Drive `/file/d/ID` hoặc `?id=ID` chuyển thành `/preview`. Có nút mở nguồn luôn sẵn để xử lý video không cho nhúng, yêu cầu đăng nhập, cookie hoặc hạn mức Drive. Không khẳng định mọi video public đều phát được. Các link HTTPS khác dùng fallback. Học sinh có thể chia sẻ link video công khai ra ngoài trong MVP.

Azota: liên kết mở tab mới là mặc định; nút thử nhúng chỉ dành cho azota.vn và subdomain của Azota, tùy chính sách nguồn. Không có API/SSO Azota hoặc tự thu điểm. Meet mở phòng ở tab mới. File lưu tại nguồn ngoài (Drive...), không có upload tệp lên Supabase trong MVP.

## Netlify deploy-ready

1. Đưa source vào repository riêng, kết nối repository với Netlify. Base directory là thư mục chứa package.json. Dùng Node 22, pnpm 11; lockfile đã kèm.
2. Build `pnpm build`, publish `dist`, functions `netlify/functions` (đã có trong netlify.toml).
3. Thêm các biến `.env.example` trong Netlify. `VITE_*` phải có trong build; các biến không có VITE_ phải có trong Functions. `.env` không được commit. Khi thay VITE_* cần rebuild.
4. Deploy bằng Netlify Git integration hoặc Netlify CLI có hỗ trợ Functions; không dùng static drag-and-drop nếu cần đăng nhập/admin/sync.
5. Kiểm tra đăng nhập admin/học sinh, cấp nhiều khóa, bài nháp, thu hồi khóa và khóa tài khoản theo checklist bên dưới.

`pnpm dev` chỉ phục vụ frontend. Để kiểm tra Functions cục bộ, dùng Netlify CLI (`netlify dev`) với `.env` đã điền. Khi chưa cấu hình server, Functions trả lỗi rõ ràng, không giả thành công. Header bảo mật trong netlify.toml cho phép iframe YouTube/Drive/Azota và Supabase tiêu chuẩn; nếu dùng Supabase custom domain, cập nhật connect-src.

## Kiểm thử

```sh
pnpm test
pnpm build
```

Unit test kiểm tra URL độc hại, hostname nhúng, rich text/hyperlink Sheet, ánh xạ ảnh, ID trùng/thiếu, ghi đè, auth admin và tài khoản bị khóa. Đây là kiểm thử logic, không thay thế kiểm tra RLS thật.

`supabase/verify-rls.sql`: chạy trong **dự án thử nghiệm** sau schema.sql để xác minh đa khóa, bài nháp, chặn tự nâng quyền, ghi tiến độ của người khác, khóa tài khoản; fixtures được rollback. Chưa chạy file này trên Supabase khi bàn giao.

`pnpm test:live`: kiểm tra RLS qua Supabase thật khi có các biến TEST_SUPABASE_URL, TEST_SUPABASE_ANON_KEY, TEST_STUDENT_EMAIL, TEST_STUDENT_PASSWORD, TEST_ALLOWED_LESSON, TEST_DENIED_LESSON. Dùng học sinh thử nghiệm, một bài đã xuất bản thuộc khóa được cấp và một bài thuộc khóa chưa cấp. Nếu thiếu biến, test được đánh dấu **SKIP**, không coi là pass tích hợp.

Checklist trước dùng thật:

- Hai học sinh chỉ xem các khóa được cấp; bài chưa xuất bản không đọc được kể cả gọi API trực tiếp.
- Học sinh không gọi được admin/sync; anon không đọc được nội dung; không tự đổi role/active.
- Thu hồi khóa/khóa tài khoản khi học sinh vẫn đang đăng nhập: lần đọc tiếp theo bị từ chối.
- Thêm/sửa/xóa bài thủ công; Sheet sync hai lần không trùng; ghi đè giữ nguyên và khôi phục được.
- Tạo/reset tài khoản, đổi mật khẩu có xác minh mật khẩu cũ; xem audit logs; thử link video/tài liệu thật.
- Điện thoại: mở bài, chọn record, ghi chú, đánh dấu hoàn thành, mở Azota/Meet.

## Phạm vi và giới hạn bàn giao

Có mã nguồn cho portal học sinh, CRUD admin, cấp/reset/khóa tài khoản, quyền đa khóa, ghi chú/hoàn thành, lịch, nhiều record, tài liệu, Azota/Meet, đồng bộ server-side và RLS. Nhật ký trong app ghi login/đổi mật khẩu/quản trị/sync qua app; không tuyên bố ghi mọi hoạt động hoặc xác thực thất bại. Xem Auth Audit Logs của Supabase cho hoạt động Auth; event app_login là tín hiệu ứng dụng, có thể được client gọi lại. Không ghi mật khẩu vào nhật ký.

Hoãn mã kích hoạt, analytics chi tiết, chống tải/chia sẻ video, thanh toán, multi-teacher, tự đồng bộ theo lịch. Chưa có optimistic concurrency cho hai admin sửa cùng bài; lượt lưu sau cùng thắng. Bản ghi đè là toàn bộ nội dung, không phải từng trường. Chưa cấu hình dịch vụ thật nên không coi các luồng tài khoản, database và Sheet là đã xác minh end-to-end. Xem `VERIFICATION.md` cho kết quả thực tế.

Tài liệu nền tảng đã đối chiếu: [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security), [Supabase createUser](https://supabase.com/docs/reference/javascript/auth-admin-createuser), [Netlify Functions](https://docs.netlify.com/build/functions/get-started/).

