// TinezMathSpace — Luminous Aurora Glass Footer

import React, { useState } from 'react';

export function SiteFooter({
  showCta = false,
  onNavigate,
  onOpenCommandPalette
}) {
  const [infoModal, setInfoModal] = useState(null);

  return (
    <footer
      className={`tinez-footer ${showCta ? 'has-cta' : 'is-compact'}`}
      aria-label="Chân trang TinezMathSpace"
    >
      {/* HOME-ONLY ACADEMIC CTA */}
      {showCta && (
        <div className="aurora-stage">
          <div className="aurora-beam" aria-hidden="true" />

          <div className="aurora-card">
            <div className="aurora-grid-bg" aria-hidden="true" />

            <div className="aurora-content">
              <div className="aurora-badge-row">
                <span className="aurora-pill">
                  TINEZMATHSPACE · TOÁN THPT &amp; V-ACT
                </span>
              </div>

              <h2>Sẵn sàng hiểu sâu hơn và bứt phá điểm số?</h2>

              <p>
                Trực quan hóa mọi dạng hàm số, hình học Oxyz
                và luyện đề chuẩn cấu trúc ngay trên một
                không gian duy nhất.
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

              <div
                className="aurora-feature-strip"
                aria-label="Tính năng nổi bật"
              >
                <span>Bảng biến thiên SGK</span>
                <span>Đồ thị 2D &amp; 3D Oxyz</span>
                <span>Luyện đề &amp; Mistake Vault</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* COMPACT WHITE FOOTER */}
      <div className="footer-compact-card">
        <div className="footer-compact-top">
          <div className="footer-brand-mark">
            <span
              className="footer-logo-sq"
              aria-hidden="true"
            >
              Σ
            </span>

            <div>
              <strong>
                Tinez<span>MathSpace</span>
              </strong>

              <small>
                HIỂU SÂU · VỮNG BƯỚC · TIẾN XA
              </small>
            </div>
          </div>

          <nav
            className="footer-inline-links"
            aria-label="Liên kết nhanh"
          >
            <button
              type="button"
              onClick={() => onNavigate('tools:hub')}
            >
              Công cụ Toán
            </button>

            <button
              type="button"
              onClick={() => onNavigate('tools:formulas')}
            >
              Công thức
            </button>

            <button
              type="button"
              onClick={() => onNavigate('page:exams')}
            >
              Luyện đề
            </button>

            <button
              type="button"
              onClick={() => onNavigate('page:vault')}
            >
              Sổ tay
            </button>

            <button
              type="button"
              onClick={() => onNavigate('page:calendar')}
            >
              Lịch học
            </button>

            <button
              type="button"
              onClick={() => setInfoModal('guide')}
            >
              Hướng dẫn
            </button>

            <button
              type="button"
              onClick={() => setInfoModal('policy')}
            >
              Quy định
            </button>
          </nav>
        </div>

        {/* COPYRIGHT & CONTACT INFORMATION */}
        <div className="footer-compact-bottom">
          <span className="footer-copyright">
            © 2026 TinezMathSpace · Toán THPT &amp; ĐGNL V-ACT
          </span>

          <div className="footer-contact-inline">
            <strong>Thông tin liên hệ học tập</strong>

            <div>
              <b>Zalo:</b> Tiến Trần
            </div>

            <div>
              <b>Facebook:</b> Cố gắng lên / Trần Tiến
            </div>

            <div>
              <b>Email:</b>{' '}
              <a href="mailto:tptgaminga@gmail.com">
                tptgaminga@gmail.com
              </a>
            </div>

            <div>
              <b>Tra cứu nhanh:</b>{' '}
              <kbd>Ctrl</kbd> + <kbd>K</kbd>
            </div>
          </div>
        </div>
      </div>

      {/* INFORMATION MODAL */}
      {infoModal && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setInfoModal(null);
            }
          }}
        >
          <div className="modal-card">
            <div className="modal-head">
              <div>
                <span className="eyebrow">
                  TINEZMATHSPACE
                </span>

                <h2>
                  {infoModal === 'guide'
                    ? 'Hướng dẫn sử dụng nhanh'
                    : 'Quy định & Bản quyền'}
                </h2>
              </div>

              <button
                type="button"
                className="icon-close-btn"
                onClick={() => setInfoModal(null)}
              >
                ×
              </button>
            </div>

            {infoModal === 'guide' ? (
              <div className="footer-modal-copy">
                <p>
                  • <strong>Phím tắt Ctrl + K:</strong> Mở bảng
                  tra cứu nhanh toàn bộ công thức Toán 10–12
                  và nhảy thẳng sang Đồ thị 2D, Không gian
                  3D Oxyz hoặc Bảng nháp ở bất kỳ trang nào.
                </p>

                <p>
                  • <strong>Phòng Luyện đề:</strong> Đăng nhập
                  tài khoản được thầy cấp để làm đề thuộc
                  các khóa học của bạn, chọn đáp án trực tiếp
                  ngay trên đề hoặc phiếu OMR, sau đó lưu
                  1-click câu sai vào Mistake Vault.
                </p>

                <p>
                  • <strong>Sổ tay Lỗi sai:</strong> Dữ liệu
                  lưu tách riêng theo từng tài khoản,
                  hỗ trợ ôn lại bằng Flashcard Ôn cấp tốc.
                </p>
              </div>
            ) : (
              <div className="footer-modal-copy">
                <p>
                  Tài liệu bài giảng, hệ thống đề luyện tập
                  và giao diện học tập thuộc quyền sử dụng
                  nội bộ của lớp học{' '}
                  <strong>TinezMathSpace</strong>.
                </p>

                <p>
                  Tài khoản học viên được cấp cá nhân theo
                  từng khóa học; vui lòng không chia sẻ
                  mật khẩu hoặc tài khoản dùng chung.
                </p>
              </div>
            )}

            <div className="modal-actions">
              <button
                type="button"
                className="cta-primary btn-sm"
                onClick={() => setInfoModal(null)}
              >
                Đã hiểu
              </button>
            </div>
          </div>
        </div>
      )}
    </footer>
  );
}
