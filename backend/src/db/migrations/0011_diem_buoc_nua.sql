-- Điểm thành phần từ 0 đến 10, bước 0.5 (BR-03) ở tầng CSDL. Chạy lại an toàn.
-- NOT VALID: chỉ áp dụng cho dòng ghi mới hoặc sửa, không làm hỏng dữ liệu cũ (ví dụ 8.2).
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'ck_diem_buoc_nua' AND conrelid = 'diem'::regclass
  ) THEN
    ALTER TABLE diem ADD CONSTRAINT ck_diem_buoc_nua CHECK (
      (diem_qt IS NULL OR (diem_qt BETWEEN 0 AND 10 AND MOD(diem_qt * 2, 1) = 0))
      AND (diem_ck IS NULL OR (diem_ck BETWEEN 0 AND 10 AND MOD(diem_ck * 2, 1) = 0))
    ) NOT VALID;
  END IF;
END $$;
