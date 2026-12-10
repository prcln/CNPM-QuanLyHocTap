-- Thời khóa biểu (FR-10): mốc ngày của học kỳ và ràng buộc buổi học. Chạy lại an toàn.

-- ngay_bat_dau là Thứ Hai của tuần 1, theo giờ Việt Nam
CREATE TABLE IF NOT EXISTS hoc_ky (
  hoc_ky CHAR(5) PRIMARY KEY CHECK (hoc_ky ~ '^[0-9]{5}$'),
  ngay_bat_dau DATE NOT NULL CHECK (EXTRACT(ISODOW FROM ngay_bat_dau) = 1),
  so_tuan INTEGER NOT NULL DEFAULT 20 CHECK (so_tuan BETWEEN 1 AND 30)
);
INSERT INTO hoc_ky (hoc_ky, ngay_bat_dau, so_tuan) VALUES ('20261', '2026-09-07', 20)
ON CONFLICT (hoc_ky) DO NOTHING;

-- NOT VALID: không làm migration thất bại vì dữ liệu cũ, nhưng áp dụng cho mọi lần ghi mới.
ALTER TABLE lich_hoc DROP CONSTRAINT IF EXISTS lich_hoc_ngay_check;
ALTER TABLE lich_hoc ADD CONSTRAINT lich_hoc_ngay_check CHECK (ngay_trong_tuan BETWEEN 2 AND 8) NOT VALID;
ALTER TABLE lich_hoc DROP CONSTRAINT IF EXISTS lich_hoc_tiet_check;
ALTER TABLE lich_hoc ADD CONSTRAINT lich_hoc_tiet_check CHECK (tiet_ket_thuc >= tiet_bat_dau) NOT VALID;
ALTER TABLE tuan_hoc DROP CONSTRAINT IF EXISTS tuan_hoc_so_check;
ALTER TABLE tuan_hoc ADD CONSTRAINT tuan_hoc_so_check CHECK (tuan_so BETWEEN 1 AND 30) NOT VALID;

ALTER TABLE hoc_ky ENABLE ROW LEVEL SECURITY;
