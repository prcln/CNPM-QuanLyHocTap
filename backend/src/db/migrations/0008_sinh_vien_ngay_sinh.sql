-- Bổ sung ngày sinh cho hồ sơ sinh viên để hiển thị tuổi và cập nhật thông tin cá nhân. Chạy lại an toàn.

ALTER TABLE sinh_vien ADD COLUMN IF NOT EXISTS ngay_sinh DATE;
