# TinezMathSpace v1.1 — Màu sắc và khóa học

## Đưa bản demo mới lên Netlify

Giải nén `TinezMathSpace-demo-v1.1.zip`. Trong dự án Netlify đang dùng, vào mục Deploys và kéo **thư mục dist mới** vào vùng tải bản triển khai thủ công. Không kéo cả thư mục source. Đây vẫn là demo, chưa kết nối tài khoản thật. Ghi chú/hoàn thành của demo chỉ tồn tại trong phiên.

## Những gì thay đổi

- Nền trắng với màu xanh chàm, xanh ngọc, tím, cam và hồng; mỗi nhóm khóa có màu riêng từ thẻ khóa đến danh sách bài và trang học.
- Cụm ba hình vector thay hình parabol cũ: lập phương có đường chéo A′C, hệ trục Oxyz và đường tròn đơn vị. Không dùng ảnh tạo sinh để vẽ công thức/hình học.
- V-ACT · ĐGNL ĐHQG TP.HCM có các nhóm nội dung theo yêu cầu: Toán học, tư duy logic, suy luận khoa học, phân tích số liệu, Tiếng Anh, Tiếng Việt. Đây là nhóm nội dung của khóa, không tuyên bố sáu phần thi chính thức hay phân bố điểm.
- Thêm ba khóa môn Toán: Tổng ôn THPTQG, Luyện đề THPTQG, Thực chiến THPTQG; thêm khóa Vật lý 12.
- Demo có 8 khóa và 29 buổi minh họa để xem màu sắc bên trong mỗi khóa. Các buổi này không tự nhập vào database thật, không có video hoặc tài liệu giả.

## Nếu đã dùng Supabase v1.0

1. Sao lưu database trước khi nâng cấp.
2. Chạy **supabase/migrate-v1.1.sql** trong SQL Editor. Không chạy lại schema.sql trên database đang dùng.
3. Migration mở rộng nhóm khóa, bổ sung các khóa mặc định còn thiếu và cập nhật tên/mô tả V-ACT. Giữ nguyên bài học, tài khoản, quyền học, ghi chú và tiến độ. Các trường của khóa cũ khác không bị ghi đè.
4. Triển khai lại toàn bộ source + Functions. Admin có thể chọn các nhóm mới và cấp quyền học tương ứng; khóa mới không tự cấp cho học sinh cũ.
5. Nếu nhập Sheet cho khóa mới, ánh xạ tab với ID: `tong-on-thptqg`, `luyen-de-thptqg`, `thuc-chien-thptqg`, `ly-12`. V-ACT giữ ID `v-act`.

Nếu tạo Supabase mới, dùng schema.sql mới; file này đã tạo đủ 8 khóa. Không cần chạy migration thêm.

## Kiểm tra thực tế

Production build thành công; 8 kiểm thử logic hiện có đều đạt. Đã kiểm tra cú pháp Function quản trị. Chưa chạy migration trên Supabase thật. Trình duyệt xem thử chưa được cấp quyền truy cập nên chưa xác minh trực quan desktop/mobile trong lần cập nhật này. Chưa thay đổi website Netlify đang online của bạn.
