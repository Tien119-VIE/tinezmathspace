# Cập nhật giao diện — giữ kết nối hiện tại

Làm từ `tinezmathspace-main.zip` do chủ dự án cung cấp, không dùng demo cũ thay hệ thống thật. Chủ dự án cho biết GitHub/Supabase đã kết nối, chưa đồng bộ Sheet. Thông tin này mới hơn các ghi chú lịch sử trong AI_HANDOFF.

## Gói cần dùng

`TinezMathSpace-THEME-PATCH.zip` chỉ chứa file cập nhật, giữ đường dẫn:

- `src/MathArt.jsx`: thay ba hình cũ bằng năm ảnh toán được cung cấp; nhấn ảnh mở hộp xem đầy đủ, đóng bằng nút Đóng hoặc Escape.
- `src/refresh.css`: nâng giao diện, thẻ khóa, trang học, trang đăng nhập và bố cục điện thoại.
- `public/math-gallery/figure-1.png` đến `figure-5.png`: ảnh gốc, không cắt, không vẽ lại ký hiệu hay số liệu. Khung và trang trí được thêm bằng CSS. Độ nét gốc thấp ở một số ảnh được giữ nguyên, không hứa khôi phục chi tiết mất.
- Tài liệu bàn giao cập nhật.

Không sửa `src/main.jsx`, `src/client.js`, Admin, shared, Functions, SQL, package.json, lockfile, netlify.toml, vite.config.js hoặc metadata chia sẻ. Không cần cài thêm thư viện, không chạy SQL, không đổi biến môi trường.

## Cập nhật bằng GitHub web

1. Giải nén PATCH ZIP trên máy. Bên trong có `src`, `public` và các file hướng dẫn.
2. Mở **đúng repository đang được Netlify kết nối**. Không tạo project Netlify/Supabase mới, không ngắt kết nối GitHub.
3. Nên tạo nhánh `theme-refresh` từ nhánh đang chạy, để xem bản thay đổi trước. Nếu dùng nhánh này, sau khi upload hãy tạo Pull Request về nhánh chính.
4. Ở thư mục ngoài cùng repository (nơi có package.json), chọn **Add file → Upload files**. Kéo hai thư mục `src`, `public` của PATCH và các tài liệu đi kèm vào. GitHub giữ các đường dẫn; không upload chính file ZIP và không lồng thêm thư mục TinezMathSpace-THEME-PATCH.
5. Kiểm tra chỉ MathArt.jsx và refresh.css bị thay; ảnh được thêm tại public/math-gallery. Những file src khác vẫn phải còn. Không xóa src/public cũ.
6. Commit. Nếu Netlify có Deploy Preview cho Pull Request, mở link preview để kiểm tra. Nếu chưa bật preview, có thể xem sau khi merge nhưng lưu commit cũ để quay lại.
7. Merge vào đúng nhánh production mà Netlify đang theo dõi (thường main). Netlify sẽ build từ source và dùng lại cấu hình/env hiện có nếu continuous deployment đang bật. Nếu không tự chạy, vào Deploys và Trigger deploy.
8. Mở website ở tab mới, làm mới trang. Kiểm tra đăng nhập admin/học sinh, khóa đã cấp, bài học cũ, ghi chú; thử mở/đóng năm ảnh. Kiểm tra thêm trên điện thoại.

**Không tải dist/demo lên để thay deployment đang có Supabase.** Hãy cập nhật source qua repository đang liên kết. Không chạy lại schema.sql. Không xóa hoặc thay env Supabase/Google.

Nếu muốn quay lại: revert commit/merge thay theme trên GitHub; Netlify build lại. Dữ liệu Supabase không bị đổi bởi gói giao diện này.

## Kiểm tra và giới hạn

Kết quả build/tests ghi trong VERIFICATION. Chưa đăng nhập tài khoản thật của chủ dự án hoặc triển khai bản cập nhật lên Netlify. Không có kiểm tra trực quan trình duyệt mới trong lần bàn giao này; cần kiểm tra preview trước merge. Khả năng kết nối hiện có được giữ bằng việc không đổi code/config liên quan, không phải cam kết mọi môi trường đang chạy đều đã được kiểm chứng.
