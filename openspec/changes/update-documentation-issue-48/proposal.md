# Proposal: Cập nhật tài liệu khớp mã nguồn và bổ sung tài liệu còn thiếu (Issue #48)

## Why
Hiện tại hệ thống tài liệu trong thư mục `docs/` và `README.md` có nhiều điểm chưa đồng bộ với mã nguồn hiện tại (cập nhật đến tháng 12/2026):
- `docs/phan-tich-yeu-cau/` mới ghi 45/92 tiêu chí đạt theo mã nguồn cũ ngày 06/12/2026, trong khi nhiều chức năng đã hoàn thành.
- Thang điểm chữ và quy đổi điểm chưa hoàn toàn thống nhất giữa README/SRS và mã nguồn (`backend/src/shared/grading.ts` / frontend score utils: A+ từ 9.5, A từ 8.5/9.0, v.v.).
- README mô tả 16 bảng CSDL (thực tế là 27 bảng) và biến môi trường cũ.
- OpenAPI thiếu endpoint `GET /lecturers/{magv}/schedule`.
- Thiếu một số tài liệu quan trọng theo chuẩn đồ án môn học Công nghệ Phần mềm: Tài liệu thiết kế hệ thống (SDD), Kế hoạch & kết quả kiểm thử, Hướng dẫn cài đặt chi tiết, Kế hoạch dự án & theo dõi rủi ro, Báo cáo cuối kỳ.

## What
1. Cập nhật và đồng bộ hóa toàn bộ tài liệu phân tích yêu cầu, 92 tiêu chí đánh giá, bảng quy đổi điểm chuẩn HUST.
2. Cập nhật `README.md`, `docs/api_doc_openapi.yaml` (bổ sung `GET /lecturers/{magv}/schedule`), và kiểm tra sơ đồ CSDL.
3. Bổ sung các tài liệu còn thiếu:
   - `docs/thiet-ke-he-thong-sdd.md` (SDD)
   - `docs/ke-hoach-va-ket-qua-kiem-thu.md` (Test Plan & Results)
   - `docs/huong-dan-cai-dat.md` (Installation Guide)
   - `docs/ke-hoach-du-an-va-rui-ro.md` (Project Plan & Risk Management)
   - `docs/bao-cao-cuoi-ky.md` (Final Report)
4. Rà soát đảm bảo không còn mâu thuẫn giữa tài liệu và mã nguồn, mỗi FR truy vết được tới tiêu chí và kết quả kiểm thử.
