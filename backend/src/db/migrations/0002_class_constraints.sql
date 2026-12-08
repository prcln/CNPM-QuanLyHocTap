-- Issue 22 (FR-03): soft delete có người thực hiện, ràng buộc theo ERD,
-- và không cho xóa cứng làm mất lịch sử. File chạy lại nhiều lần vẫn an toàn.

ALTER TABLE hoc_phan ADD COLUMN IF NOT EXISTS deleted_by INTEGER REFERENCES tai_khoan(matk) ON DELETE SET NULL;
ALTER TABLE lop_hoc  ADD COLUMN IF NOT EXISTS deleted_by INTEGER REFERENCES tai_khoan(matk) ON DELETE SET NULL;

-- NOT VALID: không làm migration thất bại vì dữ liệu cũ, nhưng áp dụng cho mọi lần ghi mới.

-- Lớp BT/TN trỏ tới lớp lý thuyết đi kèm
ALTER TABLE lop_hoc DROP CONSTRAINT IF EXISTS lop_hoc_malh_lt_fkey;
ALTER TABLE lop_hoc ADD CONSTRAINT lop_hoc_malh_lt_fkey
  FOREIGN KEY (malh_lt) REFERENCES lop_hoc(malh) ON DELETE RESTRICT NOT VALID;
ALTER TABLE lop_hoc DROP CONSTRAINT IF EXISTS lop_hoc_malh_lt_check;
ALTER TABLE lop_hoc ADD CONSTRAINT lop_hoc_malh_lt_check
  CHECK (malh_lt IS NULL OR malh_lt <> malh) NOT VALID;

ALTER TABLE lop_hoc DROP CONSTRAINT IF EXISTS lop_hoc_hoc_ky_check;
ALTER TABLE lop_hoc ADD CONSTRAINT lop_hoc_hoc_ky_check CHECK (hoc_ky ~ '^[0-9]{5}$') NOT VALID;
ALTER TABLE lop_hoc DROP CONSTRAINT IF EXISTS lop_hoc_trongso_qt_check;
ALTER TABLE lop_hoc ADD CONSTRAINT lop_hoc_trongso_qt_check CHECK (trongso_qt BETWEEN 0 AND 1) NOT VALID;

ALTER TABLE hoc_phan DROP CONSTRAINT IF EXISTS hoc_phan_tin_chi_check;
ALTER TABLE hoc_phan ADD CONSTRAINT hoc_phan_tin_chi_check
  CHECK (tin_chi_dao_tao >= 0 AND tin_chi_hoc_phi >= 0) NOT VALID;

ALTER TABLE diem DROP CONSTRAINT IF EXISTS diem_range_check;
ALTER TABLE diem ADD CONSTRAINT diem_range_check
  CHECK ((diem_qt IS NULL OR diem_qt BETWEEN 0 AND 10) AND (diem_ck IS NULL OR diem_ck BETWEEN 0 AND 10)) NOT VALID;

-- Lịch sử (điểm, đăng ký, bài tập) không được mất theo cascade
ALTER TABLE diem DROP CONSTRAINT IF EXISTS diem_masv_fkey;
ALTER TABLE diem ADD CONSTRAINT diem_masv_fkey FOREIGN KEY (masv) REFERENCES sinh_vien(masv) ON DELETE RESTRICT;
ALTER TABLE diem DROP CONSTRAINT IF EXISTS diem_malh_fkey;
ALTER TABLE diem ADD CONSTRAINT diem_malh_fkey FOREIGN KEY (malh) REFERENCES lop_hoc(malh) ON DELETE RESTRICT;

ALTER TABLE dang_ky_lop DROP CONSTRAINT IF EXISTS dang_ky_lop_masv_fkey;
ALTER TABLE dang_ky_lop ADD CONSTRAINT dang_ky_lop_masv_fkey FOREIGN KEY (masv) REFERENCES sinh_vien(masv) ON DELETE RESTRICT;
ALTER TABLE dang_ky_lop DROP CONSTRAINT IF EXISTS dang_ky_lop_malh_fkey;
ALTER TABLE dang_ky_lop ADD CONSTRAINT dang_ky_lop_malh_fkey FOREIGN KEY (malh) REFERENCES lop_hoc(malh) ON DELETE RESTRICT;

ALTER TABLE bai_tap DROP CONSTRAINT IF EXISTS bai_tap_malh_fkey;
ALTER TABLE bai_tap ADD CONSTRAINT bai_tap_malh_fkey FOREIGN KEY (malh) REFERENCES lop_hoc(malh) ON DELETE RESTRICT;
