-- Hoạt động ngoại khóa & điểm rèn luyện. Theo docs/erd_pseudo_code.dbml

CREATE TABLE IF NOT EXISTS hoat_dong (
  mahd VARCHAR(20) PRIMARY KEY,
  ten VARCHAR(255) NOT NULL,
  don_vi_to_chuc VARCHAR(255) NOT NULL,
  phan_loai VARCHAR(20) NOT NULL CHECK (phan_loai IN ('academic', 'volunteer', 'career', 'sports_arts', 'community')),
  ngay DATE NOT NULL,
  thoi_gian VARCHAR(50) NOT NULL,
  dia_diem VARCHAR(255) NOT NULL,
  so_luong_toi_da INTEGER,
  so_luong_dang_ky INTEGER NOT NULL DEFAULT 0 CHECK (so_luong_dang_ky >= 0),
  mo_ta TEXT NOT NULL DEFAULT '',
  hinh_anh VARCHAR(500),
  tags TEXT[],
  deleted_at TIMESTAMP
);

CREATE TABLE IF NOT EXISTS hoat_dong_tieu_chi (
  mahd VARCHAR(20) NOT NULL REFERENCES hoat_dong(mahd) ON DELETE CASCADE,
  ma_tieu_chi INTEGER NOT NULL,
  PRIMARY KEY (mahd, ma_tieu_chi)
);

CREATE TABLE IF NOT EXISTS tham_gia_hoat_dong (
  mahd VARCHAR(20) NOT NULL REFERENCES hoat_dong(mahd) ON DELETE CASCADE,
  masv INTEGER NOT NULL REFERENCES sinh_vien(masv) ON DELETE CASCADE,
  trang_thai VARCHAR(20) NOT NULL DEFAULT 'DangKy' CHECK (trang_thai IN ('DangKy', 'DaThamGia')),
  ngay_dang_ky TIMESTAMP NOT NULL DEFAULT NOW(),
  ngay_xac_nhan TIMESTAMP,
  nguoi_xac_nhan INTEGER,
  PRIMARY KEY (mahd, masv)
);
CREATE INDEX IF NOT EXISTS idx_tham_gia_hoat_dong_masv ON tham_gia_hoat_dong(masv);
