# Kế Hoạch & Kết Quả Kiểm Thử (Test Plan & Results)
## Hệ Thống Quản Lý Học Tập (CNPM - QLHT)

### 1. Kế Hoạch Kiểm Thử
- **Unit & Component Testing (Frontend)**: Sử dụng Vitest & React Testing Library (18 test cases kiểm tra state, adapters, score calculation, UI loading/error/empty states).
- **Integration Testing (Backend)**: Sử dụng Vitest/TSX (15 kịch bản tích hợp API RESTful cho Auth, Students, Lecturers, Courses, Classes, Grades, Schedules, Assignments).
- **Non-Functional Testing (NFR)**: Đo lường độ trễ API (NFR-01 latency percentiles p50, p90, p95, p99 trên 150 requests) và bundle size frontend.

### 2. Kết Quả Kiểm Thử Thực Tế
- **Frontend Test Suite**: 18/18 test cases **ĐẠT** (100%).
- **Backend Integration Test Suite**: 15/15 kịch bản tích hợp **ĐẠT** (100%).
- **NFR-01 Latency Benchmark**: $p95 = 3.08\text{ ms}$ (Mục tiêu $< 200\text{ ms}$, đạt yêu cầu vượt mức $> 60\times$).
- **Bundle Frontend**: Gzip $209\text{ kB}$ (Mục tiêu $< 1.5\text{ MB}$, đạt).
