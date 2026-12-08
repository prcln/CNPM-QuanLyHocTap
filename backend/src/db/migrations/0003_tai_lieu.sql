-- Tài liệu học tập cá nhân (FR-02). Theo docs/erd_pseudo_code.dbml
-- File nằm ở object storage; CSDL chỉ giữ metadata.

CREATE TABLE IF NOT EXISTS tai_lieu (
  matl SERIAL PRIMARY KEY,
  matk INTEGER NOT NULL REFERENCES tai_khoan(matk) ON DELETE CASCADE,
  ten VARCHAR(255) NOT NULL,
  mo_ta TEXT NOT NULL DEFAULT '',
  malh INTEGER REFERENCES lop_hoc(malh) ON DELETE SET NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_tai_lieu_matk ON tai_lieu(matk);

CREATE TABLE IF NOT EXISTS tai_lieu_phien_ban (
  mapb SERIAL PRIMARY KEY,
  matl INTEGER NOT NULL REFERENCES tai_lieu(matl) ON DELETE CASCADE,
  so_phien_ban INTEGER NOT NULL,
  ten_file VARCHAR(255) NOT NULL,
  mime VARCHAR(100) NOT NULL,
  kich_thuoc INTEGER NOT NULL,
  storage_key VARCHAR(255) NOT NULL UNIQUE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  UNIQUE (matl, so_phien_ban)
);

-- Backend kết nối bằng chủ sở hữu bảng nên không bị ảnh hưởng; khóa anon của Supabase thì bị chặn.
ALTER TABLE tai_lieu ENABLE ROW LEVEL SECURITY;
ALTER TABLE tai_lieu_phien_ban ENABLE ROW LEVEL SECURITY;
