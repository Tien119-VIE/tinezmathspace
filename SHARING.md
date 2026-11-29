# Ảnh xem trước khi chia sẻ link — v1.2

Đã thêm thumbnail và các thẻ Open Graph, Twitter Card, canonical vào HTML ban đầu. Ảnh nằm trong `public/tinezmathspace-social-v1.png`; Vite sao chép vào `dist/` khi build.

Ảnh native **1731×909 px**, cùng tỷ lệ ngang khoảng **1,91:1** như 1200×630; không phải file chính xác 1200×630. OG ghi đúng kích thước thật. Không cần API key Facebook/Zalo để thêm các thẻ này.

## Đưa bản demo lên site hiện tại

1. Giải nén `TinezMathSpace-demo-v1.2.zip`.
2. Vào đúng project Netlify của bạn → Deploys → kéo thư mục **dist mới** vào vùng tải lên.
3. Mở URL Production thật trong Netlify. Địa chỉ cấu hình hiện tại là **https://musical-truffle-395188.netlify.app/**, suy ra từ link quản lý bạn cung cấp.
4. Mở thêm **https://musical-truffle-395188.netlify.app/tinezmathspace-social-v1.png** để xác nhận ảnh tải được. Sau deploy cần cả trang chủ và ảnh truy cập công khai, không yêu cầu login ở lớp hosting.
5. Vào [Facebook Sharing Debugger](https://developers.facebook.com/tools/debug/), dán URL công khai và yêu cầu đọc lại. Sau đó thử gửi link trong Zalo/Messenger. Nền tảng có thể cache/cắt ảnh hoặc không hiện mô tả; không thể ép khung hiển thị giống nhau ở mọi nơi.

**Điểm còn chặn:** kiểm tra ngày 30/11/2026 nhận HTTP 401 ở domain trên. Chưa xác nhận nguyên nhân, chưa đọc được nội dung site. Nếu sau upload vẫn 401, kiểm tra Production URL và giới hạn truy cập trong Netlify. Không chia sẻ URL `app.netlify.com/...` vì đó là trang quản lý. Việc public trang đầu/ảnh không đồng nghĩa bỏ Supabase Auth/RLS cho dữ liệu học.

## Nếu tên miền khác

Trong Netlify, đặt biến môi trường build `SITE_URL` thành URL HTTPS gốc đúng, ví dụ `https://ten-moi.netlify.app/`, rồi build/deploy lại từ **source**. Config đọc SITE_URL, rồi URL do Netlify cung cấp, rồi defaultSiteUrl. Không chứa đường dẫn /admin, query hoặc hash.

Nếu chỉ dùng drag-and-drop, bản `dist` đã đóng gói có URL cố định của lần build này. Cần build lại với SITE_URL mới hoặc sửa các URL canonical/OG/Twitter trong dist/index.html và bảo đảm ảnh nằm cùng site. Cách bền vững là sửa source/config rồi build lại.

Hiện SPA dùng một trang HTML nên tất cả link có thẻ chung TinezMathSpace. Chưa có ảnh riêng theo từng khóa/bài; muốn làm cần route và metadata server/static phù hợp.

Tham khảo: [Open Graph protocol](https://ogp.me/), [hướng dẫn chia sẻ của Meta](https://developers.facebook.com/documentation/sharing/webmasters).
