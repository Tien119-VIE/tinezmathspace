# Ảnh chia sẻ TinezMathSpace

- Tạo bằng công cụ image generation tích hợp trong cuộc trò chuyện, không dùng API key của người dùng.
- Ảnh dùng trong project: `public/tinezmathspace-social-v1.png`.
- Native PNG: 1731 × 909, khoảng 1.54 MB; không chỉnh sửa hình hoặc resize sau tạo.
- Đã xem ảnh kết quả: tên thương hiệu, tagline và ba nhóm khóa hiển thị rõ. Hình khối là minh họa thương hiệu, không dùng như sơ đồ chứng minh toán học.
- Prompt chính xác ở phần dưới. Khi thay ảnh nên lưu tên mới, kiểm tra chữ tiếng Việt và dimensions, cập nhật shared/social.mjs, build và kiểm HTML xuất ra.

## Prompt

Create a polished Open Graph social sharing thumbnail for Vietnamese learning platform TinezMathSpace. Landscape exactly 1200 x 630 pixels if possible, ratio 1.9048:1. Premium education brand editorial banner, bright white and icy blue background, rich cobalt blue and teal with restrained violet and amber accents. Left 60% typography with generous 70px safe margins: small uppercase text 'HỌC CÙNG TINEZ'; large exceptionally crisp bold sans serif brand text exactly 'TinezMathSpace' (keep full word intact, may use two visually cohesive lines Tinez and MathSpace if needed); below exact Vietnamese tagline 'Hiểu sâu. Vững bước. Tiến xa.'; bottom three elegant pill labels exactly 'TOÁN 10 · 11 · 12', 'VẬT LÝ 12', 'V-ACT · ĐGNL'. Right 40%: stunning tasteful 3D translucent glass cube with cobalt edges, elegant teal coordinate axes and a violet circular geometric sculpture floating above a white plinth, subtle grid on ground, physically coherent geometry, studio lighting and soft shadows. The graphics are abstract geometric brand illustration, no mathematical equations or false axis labels. Sophisticated and expansive, strong composition readable at small preview size, no busy clutter, no people, no third party logos, no website screenshot, no watermark. All Vietnamese diacritics must be accurate. Maintain the entire composition inside the image; no frame around the banner.
