-- Thư mục tài liệu cá nhân (FR-02), một cấp. Theo docs/erd_pseudo_code.dbml

CREATE TABLE IF NOT EXISTS thu_muc (
  matm SERIAL PRIMARY KEY,
  matk INTEGER NOT NULL REFERENCES tai_khoan(matk) ON DELETE CASCADE,
  ten VARCHAR(100) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_thu_muc_ten ON thu_muc(matk, LOWER(ten));

-- Xóa thư mục chỉ đưa tài liệu ra ngoài, không xóa tài liệu
ALTER TABLE tai_lieu ADD COLUMN IF NOT EXISTS matm INTEGER REFERENCES thu_muc(matm) ON DELETE SET NULL;

ALTER TABLE thu_muc ENABLE ROW LEVEL SECURITY;
