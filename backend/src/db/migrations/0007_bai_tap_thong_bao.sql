-- Quản lý bài tập theo lớp & trạng thái cá nhân, nhóm làm bài, cấu hình timezone & nhắc việc (FR-08, FR-09, FR-10).
-- Chạy lại an toàn (idempotent).

-- 1. Mở rộng bảng bai_tap: lưu TIMESTAMPTZ, người tạo (matk) và thông tin mặc định
ALTER TABLE bai_tap
  ALTER COLUMN deadline TYPE TIMESTAMPTZ USING deadline AT TIME ZONE 'Asia/Ho_Chi_Minh';
ALTER TABLE bai_tap ADD COLUMN IF NOT EXISTS nguoi_tao INTEGER REFERENCES tai_khoan(matk) ON DELETE SET NULL;
ALTER TABLE bai_tap ADD COLUMN IF NOT EXISTS muc_do_uu_tien_mac_dinh VARCHAR(20) NOT NULL DEFAULT 'medium';
ALTER TABLE bai_tap ADD COLUMN IF NOT EXISTS so_gio_du_kien_mac_dinh NUMERIC(5, 2) NOT NULL DEFAULT 3.00;
ALTER TABLE bai_tap ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
ALTER TABLE bai_tap ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
ALTER TABLE bai_tap ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

-- 2. Tiến độ cá nhân của từng sinh viên trên từng bài tập
CREATE TABLE IF NOT EXISTS bai_tap_sinh_vien (
  mabt INTEGER NOT NULL REFERENCES bai_tap(mabt) ON DELETE CASCADE,
  masv INTEGER NOT NULL REFERENCES sinh_vien(masv) ON DELETE CASCADE,
  trang_thai VARCHAR(20) NOT NULL DEFAULT 'pending'
    CHECK (trang_thai IN ('pending', 'in_progress', 'completed')),
  muc_do_uu_tien VARCHAR(20) NOT NULL DEFAULT 'medium'
    CHECK (muc_do_uu_tien IN ('low', 'medium', 'high')),
  so_gio_du_kien NUMERIC(5, 2) NOT NULL DEFAULT 3.00 CHECK (so_gio_du_kien > 0),
  completed_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (mabt, masv)
);

-- 3. Bổ sung audit cho bảng nhom
ALTER TABLE nhom ADD COLUMN IF NOT EXISTS nguoi_tao INTEGER REFERENCES tai_khoan(matk) ON DELETE SET NULL;
ALTER TABLE nhom ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
ALTER TABLE nhom ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

-- 4. Cấu hình nhắc nhở & múi giờ cá nhân (FR-09)
CREATE TABLE IF NOT EXISTS cau_hinh_nhac_nho (
  matk INTEGER PRIMARY KEY REFERENCES tai_khoan(matk) ON DELETE CASCADE,
  bat_nhac_nho BOOLEAN NOT NULL DEFAULT TRUE,
  moc_nhac_gio INTEGER[] NOT NULL DEFAULT '{72,24,3}',
  nhac_qua_han BOOLEAN NOT NULL DEFAULT TRUE,
  nhac_hoat_dong BOOLEAN NOT NULL DEFAULT TRUE,
  timezone VARCHAR(64) NOT NULL DEFAULT 'Asia/Ho_Chi_Minh',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Hộp thư thông báo in-app chống gửi trùng qua UNIQUE(matk, dedupe_key) (FR-09, FR-10)
CREATE TABLE IF NOT EXISTS thong_bao (
  matb SERIAL PRIMARY KEY,
  matk INTEGER NOT NULL REFERENCES tai_khoan(matk) ON DELETE CASCADE,
  loai VARCHAR(30) NOT NULL CHECK (loai IN ('deadline_upcoming', 'deadline_overdue', 'activity_upcoming')),
  tieu_de VARCHAR(255) NOT NULL,
  noi_dung TEXT NOT NULL DEFAULT '',
  mabt INTEGER REFERENCES bai_tap(mabt) ON DELETE SET NULL,
  mahd VARCHAR(20) REFERENCES hoat_dong(mahd) ON DELETE SET NULL,
  dedupe_key VARCHAR(160) NOT NULL,
  da_doc BOOLEAN NOT NULL DEFAULT FALSE,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (matk, dedupe_key)
);

CREATE INDEX IF NOT EXISTS idx_thong_bao_matk_created ON thong_bao(matk, created_at DESC);

ALTER TABLE bai_tap_sinh_vien ENABLE ROW LEVEL SECURITY;
ALTER TABLE cau_hinh_nhac_nho ENABLE ROW LEVEL SECURITY;
ALTER TABLE thong_bao ENABLE ROW LEVEL SECURITY;
