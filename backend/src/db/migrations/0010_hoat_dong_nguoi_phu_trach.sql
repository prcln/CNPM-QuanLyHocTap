-- Người phụ trách hoạt động (matk). schema.ts đã dùng cột này nhưng chưa có migration tạo cột.
ALTER TABLE hoat_dong ADD COLUMN IF NOT EXISTS nguoi_phu_trach INTEGER;
