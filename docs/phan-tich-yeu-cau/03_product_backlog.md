# QLHT – Product Backlog đã sắp ưu tiên

> **Hiện trạng code:** rà lại ngày 22/12/2026 trên nhánh `main` (commit `dcee409`) bằng cách đọc mã nguồn, chạy các bộ test backend và frontend, và gọi thử API. Thay cho đánh giá ngày 06/12/2026.
>
> **Phạm vi:** US15 (xếp hạng) để giai đoạn sau, không tính vào tỷ lệ AC đạt. Mã US10 không sử dụng.

MoSCoW, story point và release là **đề xuất của người soạn tài liệu**, chưa được nhóm xác nhận. Thứ hạng xếp theo release, rồi MoSCoW, có tôn trọng phụ thuộc. Story point là quy mô cả story, không phải phần còn lại.

| Hạng | US | Epic | Feature | Tiêu đề | MoSCoW | SP | Release | Phụ thuộc | FR | AC đạt | Trạng thái |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | US01 | EP01 | F01 | Đăng ký tài khoản | Must | 3 | R1 – Hoàn thiện lõi MVP | — | FR-01 | 5/5 | Đã có |
| 2 | US02 | EP01 | F01 | Đăng nhập | Must | 3 | R1 – Hoàn thiện lõi MVP | US01 | FR-01 | 4/4 | Đã có |
| 3 | US03 | EP01 | F01 | Đăng xuất | Must | 1 | R1 – Hoàn thiện lõi MVP | US02 | FR-01 | 2/2 | Đã có |
| 4 | US08 | EP03 | F04 | Xem bảng điểm cá nhân | Must | 3 | R1 – Hoàn thiện lõi MVP | US02 | FR-03 | 3/3 | Đã có |
| 5 | US09 | EP03 | F04 | Sinh viên tự nhập, sửa, xóa điểm | Must | 5 | R1 – Hoàn thiện lõi MVP | US08 | FR-03 | 4/4 | Đã có |
| 6 | US11 | EP04 | F05 | Tính điểm học phần | Must | 3 | R1 – Hoàn thiện lõi MVP | US08 | FR-04 | 5/5 | Đã có |
| 7 | US12 | EP04 | F05 | Xem GPA và CPA | Must | 5 | R1 – Hoàn thiện lõi MVP | US11 | FR-05 | 5/5 | Đã có |
| 8 | US13 | EP04 | F06 | Dự đoán GPA/CPA với điểm giả định | Must | 5 | R1 – Hoàn thiện lõi MVP | US12 | FR-06 | 3/3 | Đã có |
| 9 | US16 | EP05 | F08 | Xem danh sách deadline | Must | 3 | R1 – Hoàn thiện lõi MVP | US02 | FR-08 | 3/3 | Đã có |
| 10 | US17 | EP05 | F08 | Tạo, sửa, xóa deadline | Must | 5 | R1 – Hoàn thiện lõi MVP | US16 | FR-08 | 5/5 | Đã có |
| 11 | US18 | EP05 | F08 | Đánh dấu hoàn thành | Must | 2 | R1 – Hoàn thiện lõi MVP | US16 | FR-08 | 3/3 | Đã có |
| 12 | US19 | EP05 | F09 | Cảnh báo deadline khi mở ứng dụng | Must | 2 | R1 – Hoàn thiện lõi MVP | US16 | FR-09 | 2/2 | Đã có |
| 13 | US22 | EP06 | F11 | Xem và lọc hoạt động | Must | 3 | R1 – Hoàn thiện lõi MVP | — | FR-10 | 4/4 | Đã có |
| 14 | US23 | EP06 | F11 | Đăng ký, hủy đăng ký hoạt động | Must | 3 | R1 – Hoàn thiện lõi MVP | US22 | FR-10 | 4/4 | Đã có |
| 15 | US25 | EP07 | F12 | Xem và quản lý học phần | Must | 5 | R1 – Hoàn thiện lõi MVP | US02 | Ngoài FR | 3/5 | Một phần |
| 16 | US14 | EP04 | F06 | Tính điểm cuối kỳ cần đạt | Should | 2 | R1 – Hoàn thiện lõi MVP | US11 | FR-06 | 2/2 | Đã có |
| 17 | US20 | EP05 | F09 | Cấu hình và nhận nhắc nhở | Must | 8 | R2 – Bổ sung chức năng | US17, US19 | FR-09 | 3/3 | Đã có |
| 18 | US04 | EP01 | F02 | Xem và cập nhật hồ sơ | Should | 2 | R2 – Bổ sung chức năng | US02 | Ngoài FR | 3/3 | Đã có |
| 19 | US05 | EP01 | F02 | Quản trị tài khoản và sinh viên | Should | 5 | R2 – Bổ sung chức năng | US02 | Ngoài FR | 3/3 | Đã có |
| 20 | US06 | EP02 | F03 | Tải lên và lưu tài liệu | Should | 8 | R2 – Bổ sung chức năng | US02, US25 | FR-02 | 2/2 | Đã có |
| 21 | US07 | EP02 | F03 | Xem, sửa, xóa tài liệu | Should | 5 | R2 – Bổ sung chức năng | US06 | FR-02 | 3/3 | Đã có |
| 22 | US24 | EP06 | F11 | Trạng thái và thông báo hoạt động | Should | 8 | R2 – Bổ sung chức năng | US23 | FR-10 | 1/2 | Một phần |
| 23 | US26 | EP07 | F12 | Quản lý lớp học và thêm môn học | Should | 5 | R2 – Bổ sung chức năng | US25 | Ngoài FR | 3/3 | Đã có |
| 25 | US27 | EP07 | F13 | Xem thời khóa biểu | Should | 5 | R2 – Bổ sung chức năng | US25 | Ngoài FR | 4/4 | Đã có |
| 26 | US21 | EP05 | F10 | Quản lý nhóm bài tập | Could | 5 | R2 – Bổ sung chức năng | US16 | Ngoài FR | 4/4 | Đã có |
| 27 | US15 | EP04 | F07 | Xếp hạng theo GPA/CPA | Won't | 8 | R3 – Giai đoạn sau | US12 | FR-07 | — | Ngoài phạm vi |
| 28 | US28 | EP08 | F14 | Hỏi trợ lý học tập AI | Should | — | Bổ sung sau R2 | US02 | FR-11 | 6/6 | Đã có |

US28 phát sinh sau khi chốt R2 nên chưa ước lượng story point.

## Việc còn lại theo thứ tự ưu tiên

| Hạng | US | Tiêu chí chưa đạt cần làm |
|---|---|---|
| 15 | US25 | AC-US25-03: lịch và học kỳ được lưu; trạng thái chọn trên form không được lưu<br>AC-US25-04: danh mục đã chặn, nhưng `PUT /students/me/classes/:malh` vẫn cho sinh viên đổi tên, tín chỉ, trọng số của lớp có sinh viên khác |
| 22 | US24 | AC-US24-02: mới nhắc khi sắp diễn ra; sửa hoặc hủy hoạt động chưa tạo thông báo cho sinh viên |
