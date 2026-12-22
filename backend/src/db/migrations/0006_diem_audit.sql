-- Bổ sung mốc thời gian tạo/cập nhật cho bảng điểm cá nhân (FR-03..FR-05). Chạy lại an toàn.

ALTER TABLE diem ADD COLUMN IF NOT EXISTS created_at TIMESTAMP NOT NULL DEFAULT NOW();
ALTER TABLE diem ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP NOT NULL DEFAULT NOW();
