-- Tài liệu dạng liên kết (FR-02, NFR-07): một tài liệu có thể là tệp tải lên hoặc một URL.
-- Tài liệu liên kết không có phiên bản tệp. Chạy lại an toàn.

ALTER TABLE tai_lieu ADD COLUMN IF NOT EXISTS lien_ket VARCHAR(2048);
