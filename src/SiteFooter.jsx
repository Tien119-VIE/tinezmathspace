// TinezMathSpace — Luminous Aurora Glass Footer (Adapted to Pure White Academic Canvas)
// Strictly TinezMathSpace branding with clearly marked placeholder contact info & working quick navigation links.

import React, { useState } from 'react';

export function SiteFooter({ showCta = false, onNavigate, onOpenCommandPalette }) {
  const [infoModal, setInfoModal] = useState(null); // null | 'guide' | 'policy'

  return (
    <footer className={`tinez-footer ${showCta ? 'has-cta' : 'is-compact'}`} aria-label="Chân trang TinezMathSpace">
      {/* HOME-ONLY UPGRADED LUMINOUS ACADEMIC CTA */}
      {showCta && (
        <div className="aurora-stage">
          <div className="aurora-beam" aria-hidden="true" />
          <div className="aurora-card">
            <div className="aurora-grid-bg" aria-hidden="true" />
            <div className="aurora-content">
              <div className="aurora-badge-row">
                <span className="aurora-pill">TINEZMATHSPACE · TOÁN THPT &amp; V-ACT</span>
              </div>
              <h2>Sẵn sàng hiểu sâu hơn và bứt phá điểm số?</h2>
              <p>
                Trực quan hóa mọi dạng hàm số, hình học Oxyz và luyện đề chuẩn cấu trúc ngay trên một không gian duy nhất.
              </p>
              <div className="aurora-actions">
                <button
                  type="button"
                  className="aurora-cta-primary"
                  onClick={() => onNavigate('tools:hub')}
                >
                  Khám phá Công cụ Toán →
                </button>
                <button
                  type="button"
                  className="aurora-cta-glass"
                  onClick={onOpenCommandPalette}
                >
                  <span>Tra cứu nhanh</span>
                  <kbd className="mono-num">Ctrl + K</kbd>
                </button>
              </div>
              <div className="aurora-feature-strip" aria-label="Tính năng nổi bật">
                <span>Bảng biến thiên SGK</span>
                <span>Đồ thị 2D &amp; 3D Oxyz</span>
                <span>Luyện đề &amp; Mistake Vault</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* BOTTOM CLEAN 4-COLUMN WHITE FOOTER */}
      <div className="footer-grid">
        <div className="footer-brand-col">
          <div className="footer-brand-mark">
            <span className="footer-logo-sq" aria-hidden="true">Σ</span>
            <div>
              <strong>
                Tinez<span>MathSpace</span>
              </strong>
              <small>HIỂU SÂU · VỮNG BƯỚC · TIẾN XA</small>
            </div>
          </div>
          <p>
            Không gian học tập &amp; luyện đề Toán THPT 10–12, Vật lý 12 và Đánh giá năng lực (V-ACT ĐHQG TP.HCM) trực quan, rõ lộ trình và tối ưu theo từng học viên.
          </p>
          <span className="footer-copyright">
            © 2026 TinezMathSpace — Không gian học Toán trực tuyến cùng Tinez.
          </span>
        </div>

        <div className="footer-col">
          <h3>Liên hệ chính thức (Mẫu)</h3>
          <ul>
            <li>
              <span className="footer-contact-lbl">Hotline:</span>
              <strong className="mono-num">09xx xxx xxx</strong>
            </li>
            <li>
              <span className="footer-contact-lbl">Zalo hỗ trợ:</span>
              <strong className="mono-num">09xx xxx xxx (Tinez)</strong>
            </li>
            <li>
              <span className="footer-contact-lbl">Fanpage:</span>
              <strong>TinezMathSpace · Học Toán cùng Tinez</strong>
            </li>
            <li>
              <small>Thông tin liên hệ mẫu — cập nhật số thật khi triển khai chính thức.</small>
            </li>
          </ul>
        </div>

        <div className="footer-col">
          <h3>Liên kết nhanh</h3>
          <ul>
            <li>
              <button type="button" onClick={() => onNavigate('tools:hub')}>
                Trung tâm Công cụ Toán học
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('tools:formulas')}>
                Thư viện Công thức Toán 10–12
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('page:exams')}>
                Phòng Luyện đề Thực chiến
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('page:vault')}>
                Sổ tay Công thức &amp; Lỗi sai
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('page:courses')}>
                Khóa học &amp; Lộ trình của tôi
              </button>
            </li>
          </ul>
        </div>

        <div className="footer-col">
          <h3>Hỗ trợ &amp; Quy định</h3>
          <ul>
            <li>
              <button type="button" onClick={onOpenCommandPalette}>
                Tra cứu nhanh bằng phím tắt (Ctrl + K)
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('page:calendar')}>
                Lịch học &amp; Hạn bài tập (UTC+7)
              </button>
            </li>
            <li>
              <button type="button" onClick={() => setInfoModal('guide')}>
                Hướng dẫn sử dụng
              </button>
            </li>
            <li>
              <button type="button" onClick={() => setInfoModal('policy')}>
                Quy định &amp; Bản quyền
              </button>
            </li>
          </ul>
        </div>
      </div>

      {infoModal && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setInfoModal(null);
          }}
        >
          <div className="modal-card">
            <div className="modal-head">
              <div>
                <span className="eyebrow">TINEZMATHSPACE</span>
                <h2>{infoModal === 'guide' ? 'Hướng dẫn sử dụng nhanh' : 'Quy định & Bản quyền'}</h2>
              </div>
              <button type="button" className="icon-close-btn" onClick={() => setInfoModal(null)}>
                ×
              </button>
            </div>
            {infoModal === 'guide' ? (
              <div className="footer-modal-copy">
                <p>• <strong>Phím tắt Ctrl + K:</strong> Mở bảng tra cứu nhanh toàn bộ công thức Toán 10–12 và nhảy thẳng sang Đồ thị 2D, Không gian 3D Oxyz hoặc Bảng nháp ở bất kỳ trang nào.</p>
                <p>• <strong>Phòng Luyện đề:</strong> Đăng nhập tài khoản được thầy cấp để làm đề thuộc các khóa học của bạn, chọn đáp án trực tiếp ngay trên đề hoặc phiếu OMR, sau đó lưu 1-click câu sai vào Mistake Vault.</p>
                <p>• <strong>Sổ tay Lỗi sai:</strong> Dữ liệu lưu tách riêng theo từng tài khoản, hỗ trợ ôn lại bằng Flashcard Ôn cấp tốc.</p>
              </div>
            ) : (
              <div className="footer-modal-copy">
                <p>Tài liệu bài giảng, hệ thống đề luyện tập và giao diện học tập thuộc quyền sử dụng nội bộ của lớp học <strong>TinezMathSpace</strong>.</p>
                <p>Tài khoản học viên được cấp cá nhân theo từng khóa học; vui lòng không chia sẻ mật khẩu hoặc tài khoản dùng chung.</p>
              </div>
            )}
            <div className="modal-actions">
              <button type="button" className="cta-primary btn-sm" onClick={() => setInfoModal(null)}>
                Đã hiểu
              </button>
            </div>
          </div>
        </div>
      )}
    </footer>
  );
}
