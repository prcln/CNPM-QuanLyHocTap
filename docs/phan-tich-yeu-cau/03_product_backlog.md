# QLHT – Product Backlog đã sắp ưu tiên

> **Hiện trạng code:** đánh giá bằng cách đọc mã nguồn nhánh `impl/backend` (commit `b75413d` cùng các thay đổi chưa commit trong thư mục làm việc, gồm công cụ dự đoán điểm đang được hoàn thiện song song) ngày 06/12/2026. Chưa chạy ứng dụng để kiểm thử. Cần rà lại sau khi các bản sửa bảo mật (làm riêng) được gộp.
>
> **Bổ sung 22/12/2026:** US28 (trợ lý học tập AI) đánh giá theo nhánh `main` và bộ test `npm run test:ai`; các story khác giữ nguyên đánh giá ngày 06/12/2026.

MoSCoW, story point và release là **đề xuất của người soạn tài liệu**, chưa được nhóm hay giảng viên xác nhận. Thứ hạng xếp theo release, rồi MoSCoW, có tôn trọng phụ thuộc. Story point là quy mô cả story, không phải phần còn lại.

| Hạng | US | Epic | Feature | Tiêu đề | MoSCoW | SP | Release | Phụ thuộc | FR | AC đạt | Trạng thái |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | US01 | EP01 | F01 | Đăng ký tài khoản | Must | 3 | R1 – Hoàn thiện lõi MVP | — | FR-01 | 3/5 | Một phần |
| 2 | US02 | EP01 | F01 | Đăng nhập | Must | 3 | R1 – Hoàn thiện lõi MVP | US01 | FR-01 | 2/4 | Một phần |
| 3 | US03 | EP01 | F01 | Đăng xuất | Must | 1 | R1 – Hoàn thiện lõi MVP | US02 | FR-01 | 1/2 | Một phần |
| 4 | US08 | EP03 | F04 | Xem bảng điểm cá nhân | Must | 3 | R1 – Hoàn thiện lõi MVP | US02 | FR-03 | 2/3 | Một phần |
| 5 | US09 | EP03 | F04 | Sinh viên tự nhập, sửa, xóa điểm | Must | 5 | R1 – Hoàn thiện lõi MVP | US08 | FR-03 | 1/4 | Một phần |
| 6 | US11 | EP04 | F05 | Tính điểm học phần | Must | 3 | R1 – Hoàn thiện lõi MVP | US08 | FR-04 | 3/5 | Một phần |
| 7 | US12 | EP04 | F05 | Xem GPA và CPA | Must | 5 | R1 – Hoàn thiện lõi MVP | US11 | FR-05 | 2/5 | Một phần |
| 8 | US13 | EP04 | F06 | Dự đoán GPA/CPA với điểm giả định | Must | 5 | R1 – Hoàn thiện lõi MVP | US12 | FR-06 | 3/3 | Đã có |
| 9 | US16 | EP05 | F08 | Xem danh sách deadline | Must | 3 | R1 – Hoàn thiện lõi MVP | US02 | FR-08 | 2/3 | Một phần |
| 10 | US17 | EP05 | F08 | Tạo, sửa, xóa deadline | Must | 5 | R1 – Hoàn thiện lõi MVP | US16 | FR-08 | 2/5 | Một phần |
| 11 | US18 | EP05 | F08 | Đánh dấu hoàn thành | Must | 2 | R1 – Hoàn thiện lõi MVP | US16 | FR-08 | 1/3 | Một phần |
| 12 | US19 | EP05 | F09 | Cảnh báo deadline khi mở ứng dụng | Must | 2 | R1 – Hoàn thiện lõi MVP | US16 | FR-09 | 2/2 | Đã có |
| 13 | US22 | EP06 | F11 | Xem và lọc hoạt động | Must | 3 | R1 – Hoàn thiện lõi MVP | — | FR-10 | 2/4 | Một phần |
| 14 | US23 | EP06 | F11 | Đăng ký, hủy đăng ký hoạt động | Must | 3 | R1 – Hoàn thiện lõi MVP | US22 | FR-10 | 1/4 | Một phần |
| 15 | US25 | EP07 | F12 | Xem và quản lý học phần | Must | 5 | R1 – Hoàn thiện lõi MVP | US02 | Ngoài FR | 2/5 | Một phần |
| 16 | US14 | EP04 | F06 | Tính điểm cuối kỳ cần đạt | Should | 2 | R1 – Hoàn thiện lõi MVP | US11 | FR-06 | 2/2 | Đã có |
| 17 | US20 | EP05 | F09 | Cấu hình và nhận nhắc nhở | Must | 8 | R2 – Bổ sung chức năng | US17, US19 | FR-09 | 0/3 | Thiếu |
| 18 | US04 | EP01 | F02 | Xem và cập nhật hồ sơ | Should | 2 | R2 – Bổ sung chức năng | US02 | Ngoài FR | 2/3 | Một phần |
| 19 | US05 | EP01 | F02 | Quản trị tài khoản, sinh viên, giảng viên | Should | 5 | R2 – Bổ sung chức năng | US02 | Ngoài FR | 2/3 | Một phần |
| 20 | US06 | EP02 | F03 | Tải lên và lưu tài liệu | Should | 8 | R2 – Bổ sung chức năng | US02, US25 | FR-02 | 2/2 | Đã có |
| 21 | US07 | EP02 | F03 | Xem, sửa, xóa tài liệu | Should | 5 | R2 – Bổ sung chức năng | US06 | FR-02 | 3/3 | Đã có |
| 22 | US24 | EP06 | F11 | Trạng thái và thông báo hoạt động | Should | 8 | R2 – Bổ sung chức năng | US23 | FR-10 | 0/2 | Thiếu |
| 23 | US26 | EP07 | F12 | Quản lý lớp học và thêm môn học | Should | 5 | R2 – Bổ sung chức năng | US25 | Ngoài FR | 2/3 | Một phần |
| 24 | US10 | EP03 | F04 | Giảng viên và quản trị viên quản lý điểm lớp | Should | 5 | R2 – Bổ sung chức năng | US02, US26 | FR-03 | 2/4 | Một phần |
| 25 | US27 | EP07 | F13 | Xem thời khóa biểu | Should | 5 | R2 – Bổ sung chức năng | US25 | Ngoài FR | 4/4 | Đã có |
| 26 | US21 | EP05 | F10 | Quản lý nhóm bài tập | Could | 5 | R2 – Bổ sung chức năng | US16 | Ngoài FR | 2/4 | Một phần |
| 27 | US15 | EP04 | F07 | Xếp hạng theo GPA/CPA | Won't | 8 | R3 – Giai đoạn sau | US12 | FR-07 | 0/2 | Thiếu |
| 28 | US28 | EP08 | F14 | Hỏi trợ lý học tập AI | Should | — | Bổ sung sau R2 | US02 | FR-11 | 6/6 | Đã có |

US28 phát sinh sau khi chốt R2 nên chưa ước lượng story point.

## Việc còn lại theo thứ tự ưu tiên

| Hạng | US | Tiêu chí chưa đạt cần làm |
|---|---|---|
| 1 | US01 | AC-US01-04: người dùng thấy cổng học tập ngay, không phải tải lại trang (hiện trạng thái đăng nhập của ứng dụng không được cập nhật)<br>AC-US01-05: hệ thống có hồ sơ sinh viên tương ứng (hiện chỉ tạo `tai_khoan`, các API `/students/me/*` trả 404) |
| 2 | US02 | AC-US02-03: hệ thống luôn từ chối (hiện mật khẩu demo vẫn được chấp nhận)<br>AC-US02-04: giao diện tự làm mới token (hiện gặp 401 là đăng xuất) |
| 3 | US03 | AC-US03-02: hệ thống từ chối (hiện `refresh` không kiểm tra `revoked_at`) |
| 4 | US08 | AC-US08-03: từng giá trị được giữ nguyên (CSDL chỉ lưu điểm quá trình và cuối kỳ) |
| 5 | US09 | AC-US09-02: đúng lớp học của học phần đó được cập nhật<br>AC-US09-03: hệ thống từ chối<br>AC-US09-04: điểm bị xóa (hiện chỉ AD xóa được qua API) |
| 6 | US11 | AC-US11-04: tỷ trọng hiển thị khớp công thức (tiêu đề cột ghi chuyên cần 10%, giữa kỳ 20%; công thức dùng 20/40/40 trong điểm QT)<br>AC-US11-05: điểm được tính lại theo trọng số mới (hiện chỉ đổi qua API lớp học dành cho AD, chưa có giao diện) |
| 7 | US12 | AC-US12-03: giao diện hiển thị đúng hai chỉ số<br>AC-US12-04: áp dụng đúng quy tắc học lại và loại học phần chưa có điểm<br>AC-US12-05: hiển thị rỗng hoặc 0 (hiện `getStats` trả số mặc định như 5 học phần, GPA 3.45) |
| 9 | US16 | AC-US16-03: chỉ thấy bài tập của lớp mình và việc của mình |
| 10 | US17 | AC-US17-03: việc gắn đúng học phần (hiện tạo mới rơi về lớp mặc định số 1)<br>AC-US17-04: các giá trị được lưu lại<br>AC-US17-05: hệ thống từ chối (hiện chỉ cần đăng nhập) |
| 11 | US18 | AC-US18-02: trạng thái vẫn được giữ<br>AC-US18-03: trạng thái của người kia không đổi |
| 13 | US22 | AC-US22-03: điểm tính từ việc tham gia đã được xác nhận theo quy định<br>AC-US22-04: hoạt động được lưu vào CSDL |
| 14 | US23 | AC-US23-02: mỗi người có danh sách riêng<br>AC-US23-03: hệ thống từ chối<br>AC-US23-04: đăng ký vẫn còn |
| 15 | US25 | AC-US25-03: các giá trị vẫn còn (hiện không được lưu)<br>AC-US25-04: hệ thống áp dụng đúng quyền đã thống nhất<br>AC-US25-05: hành vi thực tế khớp lời xác nhận (hiện chỉ đánh dấu xóa học phần) |
| 17 | US20 | AC-US20-01: hệ thống gửi thông báo qua kênh đã chọn<br>AC-US20-02: không gửi thông báo<br>AC-US20-03: không gửi thông báo |
| 18 | US04 | AC-US04-03: giao diện cho xem và sửa hồ sơ |
| 19 | US05 | AC-US05-03: có màn hình thực hiện các thao tác trên |
| 20 | US06 | AC-US06-01: tài liệu được lưu và hiện trong danh sách của sinh viên đó<br>AC-US06-02: hệ thống từ chối kèm lý do |
| 21 | US07 | AC-US07-01: xem hoặc tải được tài liệu<br>AC-US07-02: hệ thống từ chối<br>AC-US07-03: tài liệu không còn trong danh sách |
| 22 | US24 | AC-US24-01: trạng thái chuyển sang đã tham gia<br>AC-US24-02: sinh viên nhận được thông báo |
| 23 | US26 | AC-US26-03: có giao diện tương ứng |
| 24 | US10 | AC-US10-03: hệ thống từ chối (hiện chỉ kiểm tra vai trò)<br>AC-US10-04: có màn hình nhập điểm |
| 26 | US21 | AC-US21-03: hệ thống từ chối<br>AC-US21-04: máy chủ từ chối |
| 27 | US15 | AC-US15-01: thấy thứ hạng trong phạm vi được thống nhất<br>AC-US15-02: danh tính và điểm của sinh viên được bảo vệ |
