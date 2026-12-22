# Kế Hoạch Dự Án & Quản Lý Rủi Ro (Project Plan & Risk Management)
## Hệ Thống Quản Lý Học Tập (CNPM - QLHT)

### 1. Lịch Trình & WBS (Work Breakdown Structure)
- **Giai đoạn 1**: Phân tích yêu cầu, thiết kế CSDL (27 bảng) và đặc tả API (OpenAPI).
- **Giai đoạn 2**: Xây dựng Backend Core (Express 5, Drizzle ORM, Auth, RBAC, Circuit Breaker).
- **Giai đoạn 3**: Xây dựng Frontend UI (React 19, Tailwind v4, shadcn/ui, TanStack Query & Table).
- **Giai đoạn 4**: Kiểm thử toàn diện (Unit tests, Integration tests, NFR benchmarking) và hoàn thiện tài liệu.

### 2. Quản Lý Rủi Ro & Biện Pháp Giảm Thiểu
- **Rủi ro mất kết nối CSDL**: Áp dụng cơ chế Circuit Breaker và High-Fidelity Fallback Store cho các tác vụ đọc.
- **Rủi ro lệch pha tài liệu và mã nguồn**: Áp dụng chuẩn quy trình kiểm tra tự động và đồng bộ hóa thông qua OpenSpec.
