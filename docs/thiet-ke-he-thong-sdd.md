# Tài Liệu Thiết Kế Hệ Thống (System Design Document - SDD)
## Hệ Thống Quản Lý Học Tập (CNPM - QLHT)

### 1. Tổng Quan Kiến Trúc
Hệ thống được thiết kế theo mô hình 3 tầng (3-Tier Architecture):
- **Presentation Layer (Frontend)**: React 19, TypeScript, Vite, Tailwind CSS v4, shadcn/ui, TanStack Query v5 & Table v9.
- **Business Logic Layer (Backend)**: Express 5, TypeScript, Drizzle ORM, Service & Controller pattern.
- **Data Access Layer (Database)**: PostgreSQL (Supabase) với Drizzle ORM quản lý DDL 27 bảng quan hệ chuẩn hóa.

### 2. Sơ Đồ Cơ Sở Dữ Liệu & Ràng Buộc (ERD)
Hệ thống bao gồm 27 bảng chính quản lý tài khoản, sinh viên, giảng viên, học phần, lớp học, điểm số, thời khóa biểu, bài tập, nhóm, và phân quyền.
- Khóa chính định danh rõ ràng.
- Khóa ngoại thiết lập đầy đủ ràng buộc toàn vẹn tham chiếu (`ON DELETE CASCADE` hoặc `RESTRICT` tùy nghiệp vụ).

### 3. Cơ Chế Bảo Mật & An Toàn Dữ Liệu
- **Authentication**: JWT Access Token (ngắn hạn) kết hợp HttpOnly Refresh Token.
- **Authorization**: Phân quyền theo vai trò (Role-Based Access Control - RBAC: `SV`, `GV`, `AD`) kèm middleware kiểm soát quyền truy cập lớp học (`requireClassAccess`).
- **Circuit Breaker**: Tự động ngắt kết nối và phục vụ High-Fidelity Fallback Store khi CSDL từ xa offline, đảm bảo không sập ứng dụng và phản hồi các tác vụ đọc trong < 2ms.
- **Rate Limiter**: Chống brute-force / DDoS (`express-rate-limit`: 300 requests / 15 phút).
