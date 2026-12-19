# Hướng Dẫn Cài Đặt & Chạy Ứng Dụng (Installation Guide)
## Hệ Thống Quản Lý Học Tập (CNPM - QLHT)

### 1. Yêu Cầu Môi Trường
- Node.js v20.x hoặc mới hơn.
- pnpm v9.x / v11.x (cho frontend) và npm (cho backend).
- PostgreSQL / Supabase instance.

### 2. Cài Đặt & Chạy Backend
```bash
cd backend
npm install
```
Tạo file `backend/.env`:
```env
PORT=3000
NODE_ENV=development
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/cnpm_qlht"
JWT_SECRET=supersecretjwtkey12345_cnpm_qlht
JWT_REFRESH_SECRET=supersecretrefreshjwtkey67890_cnpm_qlht
ALLOWED_ORIGINS="http://localhost:5173,http://localhost:3000"
```
Chạy migration, seed và khởi động server:
```bash
npm run db:migrate
npm run db:seed
npm run dev
```

### 3. Cài Đặt & Chạy Frontend
```bash
cd frontend
pnpm install
```
Tạo file `frontend/.env`:
```env
VITE_API_URL="http://localhost:3000/api/v1"
```
Khởi chạy frontend dev server:
```bash
pnpm dev
```
Truy cập `http://localhost:5173`.
