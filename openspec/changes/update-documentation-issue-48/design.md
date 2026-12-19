# Design: Cập nhật và bổ sung tài liệu dự án (Issue #48)

## Architecture & Documentation Mapping
- **Phân tích yêu cầu (SRS & 92 tiêu chí)**: Cập nhật trạng thái hoàn thành của 92 tiêu chí lên 92/92 (hoặc tỷ lệ thực tế đạt được sau khi kiểm thử tích hợp & E2E).
- **Thang điểm chuẩn HUST**: Thống nhất bảng quy đổi điểm:
  - `A+` ($\ge 9.5$) $\rightarrow$ 4.0
  - `A` ($8.5 - 9.4$) $\rightarrow$ 3.7
  - `B+` ($8.0 - 8.4$) $\rightarrow$ 3.5
  - `B` ($7.0 - 7.9$) $\rightarrow$ 3.0
  - `C+` ($6.5 - 6.9$) $\rightarrow$ 2.5
  - `C` ($5.5 - 6.4$) $\rightarrow$ 2.0
  - `D+` ($5.0 - 5.4$) $\rightarrow$ 1.5
  - `D` ($4.0 - 4.9$) $\rightarrow$ 1.0
  - `F` ($< 4.0$) $\rightarrow$ 0.0
- **API Documentation**: Bổ sung `GET /lecturers/{magv}/schedule` vào `docs/api_doc_openapi.yaml`.
- **New Documentation Artifacts**:
  - `docs/thiet-ke-he-thong-sdd.md`: Kiến trúc 3 tầng, sơ đồ luồng dữ liệu, schema Drizzle ORM, bảo mật JWT & Circuit Breaker.
  - `docs/ke-hoach-va-ket-qua-kiem-thu.md`: Kế hoạch kiểm thử đơn vị (Vitest), kiểm thử tích hợp (15 kịch bản API), NFR benchmark (NFR-01 latency p95).
  - `docs/huong-dan-cai-dat.md`: Hướng dẫn cài đặt chi tiết cho Node.js, pnpm, PostgreSQL/Supabase, cấu hình `.env`, chạy migration, seed, dev, và test.
  - `docs/ke-hoach-du-an-va-rui-ro.md`: Lịch trình WBS, phân công công việc, ma trận rủi ro và biện pháp giảm thiểu.
  - `docs/bao-cao-cuoi-ky.md`: Tóm tắt kết quả đạt được, đánh giá mức độ hoàn thành các chức năng, bài học kinh nghiệm.
