# QLHT – Bản đồ Epic / Feature / User Story

> **Hiện trạng code:** rà lại ngày 22/12/2026 trên nhánh `main` (commit `dcee409`) bằng cách đọc mã nguồn, chạy các bộ test backend và frontend, và gọi thử API. Thay cho đánh giá ngày 06/12/2026.
>
> **Phạm vi:** US15 (xếp hạng) để giai đoạn sau, không tính vào tỷ lệ AC đạt. Mã US10 không sử dụng.

**Quy ước trạng thái story:** *Đã có* = mọi tiêu chí đều được code đáp ứng; *Một phần* = chỉ đáp ứng một số tiêu chí; *Thiếu* = chưa tiêu chí nào được đáp ứng.

Tổng: 8 epic, 14 feature, 27 user story (Đã có 24, Một phần 2, Ngoài phạm vi 1).

Story ghi *Ngoài FR* xuất phát từ mục Phạm vi của `requirements.md` hoặc từ code, chưa có mã FR. Nhóm cần quyết định bổ sung FR hay loại bỏ.

## EP01 – Tài khoản và hồ sơ

Xác thực người dùng, phân quyền và quản lý hồ sơ.

### F01 – Đăng ký, đăng nhập, đăng xuất

| US | Tiêu đề | User story | FR | Ưu tiên | Phụ thuộc | Trạng thái | Ghi chú |
|---|---|---|---|---|---|---|---|
| US01 | Đăng ký tài khoản | Là khách, tôi muốn đăng ký tài khoản bằng tên đăng nhập và mật khẩu để có quyền sử dụng hệ thống. | FR-01 | Must | — | **Đã có** | — |
| US02 | Đăng nhập | Là người dùng đã có tài khoản, tôi muốn đăng nhập để truy cập dữ liệu học tập của mình. | FR-01 | Must | US01 | **Đã có** | — |
| US03 | Đăng xuất | Là người dùng đã đăng nhập, tôi muốn đăng xuất để người khác không dùng được phiên của tôi. | FR-01 | Must | US02 | **Đã có** | — |

### F02 – Hồ sơ và quản trị tài khoản

| US | Tiêu đề | User story | FR | Ưu tiên | Phụ thuộc | Trạng thái | Ghi chú |
|---|---|---|---|---|---|---|---|
| US04 | Xem và cập nhật hồ sơ | Là sinh viên, tôi muốn xem và cập nhật thông tin cá nhân để thông tin của tôi chính xác. | Ngoài FR | Should | US02 | **Đã có** | — |
| US05 | Quản trị tài khoản và sinh viên | Là quản trị viên, tôi muốn quản lý tài khoản và hồ sơ người dùng để vận hành hệ thống. | Ngoài FR | Should | US02 | **Đã có** | — |

## EP02 – Tài liệu học tập

Lưu trữ và tổ chức tài liệu học tập cá nhân.

### F03 – Kho tài liệu

| US | Tiêu đề | User story | FR | Ưu tiên | Phụ thuộc | Trạng thái | Ghi chú |
|---|---|---|---|---|---|---|---|
| US06 | Tải lên và lưu tài liệu | Là sinh viên, tôi muốn lưu tài liệu học tập (tệp hoặc liên kết) theo học phần để tìm lại khi cần. | FR-02 | Should | US02, US25 | **Đã có** | — |
| US07 | Xem, sửa, xóa tài liệu | Là sinh viên, tôi muốn xem, đổi thông tin và xóa tài liệu của mình để giữ kho tài liệu gọn gàng. | FR-02 | Should | US06 | **Đã có** | — |

## EP03 – Điểm số

Ghi nhận, xem, sửa, xóa điểm thành phần.

### F04 – Bảng điểm

| US | Tiêu đề | User story | FR | Ưu tiên | Phụ thuộc | Trạng thái | Ghi chú |
|---|---|---|---|---|---|---|---|
| US08 | Xem bảng điểm cá nhân | Là sinh viên, tôi muốn xem điểm quá trình, cuối kỳ và điểm chữ của từng học phần để theo dõi kết quả. | FR-03 | Must | US02 | **Đã có** | — |
| US09 | Sinh viên tự nhập, sửa, xóa điểm | Là sinh viên, tôi muốn nhập, sửa và xóa điểm của mình để tự theo dõi kết quả. | FR-03 | Must | US08 | **Đã có** | — |

## EP04 – Kết quả học tập

Tính điểm học phần, GPA/CPA, dự đoán và xếp hạng.

### F05 – Tính điểm và GPA/CPA

| US | Tiêu đề | User story | FR | Ưu tiên | Phụ thuộc | Trạng thái | Ghi chú |
|---|---|---|---|---|---|---|---|
| US11 | Tính điểm học phần | Là sinh viên, tôi muốn hệ thống tự tính điểm học phần từ điểm thành phần và trọng số lớp để không phải tính tay. | FR-04 | Must | US08 | **Đã có** | — |
| US12 | Xem GPA và CPA | Là sinh viên, tôi muốn xem GPA học kỳ và CPA tích lũy kèm xếp loại để đánh giá tiến độ học tập. | FR-05 | Must | US11 | **Đã có** | — |

### F06 – Dự đoán điểm

| US | Tiêu đề | User story | FR | Ưu tiên | Phụ thuộc | Trạng thái | Ghi chú |
|---|---|---|---|---|---|---|---|
| US13 | Dự đoán GPA/CPA với điểm giả định | Là sinh viên, tôi muốn thử các mức điểm giả định để dự đoán kết quả mà không đổi điểm thật. | FR-06 | Must | US12 | **Đã có** | — |
| US14 | Tính điểm cuối kỳ cần đạt | Là sinh viên, tôi muốn biết điểm cuối kỳ tối thiểu để đạt điểm chữ mục tiêu để lập kế hoạch ôn thi. | FR-06 | Should | US11 | **Đã có** | — |

### F07 – Xếp hạng

| US | Tiêu đề | User story | FR | Ưu tiên | Phụ thuộc | Trạng thái | Ghi chú |
|---|---|---|---|---|---|---|---|
| US15 | Xếp hạng theo GPA/CPA | Là sinh viên, tôi muốn xem thứ hạng theo GPA/CPA để biết vị trí của mình. | FR-07 | Won't | US12 | **Ngoài phạm vi** | Để giai đoạn sau. |

## EP05 – Deadline và bài tập

Quản lý thời hạn công việc, nhắc nhở và nhóm bài tập.

### F08 – Quản lý deadline

| US | Tiêu đề | User story | FR | Ưu tiên | Phụ thuộc | Trạng thái | Ghi chú |
|---|---|---|---|---|---|---|---|
| US16 | Xem danh sách deadline | Là sinh viên, tôi muốn xem, tìm và lọc các việc có thời hạn để biết việc nào cần làm. | FR-08 | Must | US02 | **Đã có** | — |
| US17 | Tạo, sửa, xóa deadline | Là sinh viên, tôi muốn tạo, sửa và xóa việc có thời hạn để quản lý công việc của mình. | FR-08 | Must | US16 | **Đã có** | — |
| US18 | Đánh dấu hoàn thành | Là sinh viên, tôi muốn đổi trạng thái hoàn thành của việc để theo dõi tiến độ. | FR-08 | Must | US16 | **Đã có** | — |

### F09 – Nhắc nhở

| US | Tiêu đề | User story | FR | Ưu tiên | Phụ thuộc | Trạng thái | Ghi chú |
|---|---|---|---|---|---|---|---|
| US19 | Cảnh báo deadline khi mở ứng dụng | Là sinh viên, tôi muốn thấy việc sắp đến hạn và quá hạn được làm nổi bật để không bỏ lỡ. | FR-09 | Must | US16 | **Đã có** | — |
| US20 | Cấu hình và nhận nhắc nhở | Là sinh viên, tôi muốn chọn thời điểm được nhắc và nhận thông báo để chủ động hoàn thành trước hạn. | FR-09 | Must | US17, US19 | **Đã có** | — |

### F10 – Nhóm bài tập

| US | Tiêu đề | User story | FR | Ưu tiên | Phụ thuộc | Trạng thái | Ghi chú |
|---|---|---|---|---|---|---|---|
| US21 | Quản lý nhóm bài tập | Là sinh viên, tôi muốn tạo nhóm, đặt đề tài, tham gia và rời nhóm để làm bài tập nhóm. | Ngoài FR | Could | US16 | **Đã có** | — |

## EP06 – Hoạt động

Theo dõi và đăng ký hoạt động học tập, ngoại khóa.

### F11 – Hoạt động và điểm rèn luyện

| US | Tiêu đề | User story | FR | Ưu tiên | Phụ thuộc | Trạng thái | Ghi chú |
|---|---|---|---|---|---|---|---|
| US22 | Xem và lọc hoạt động | Là sinh viên, tôi muốn xem hoạt động theo loại, tìm kiếm và xem điểm rèn luyện để chọn hoạt động phù hợp. | FR-10 | Must | — | **Đã có** | Quản trị viên thêm, sửa hoạt động qua API; giao diện chưa có. |
| US23 | Đăng ký, hủy đăng ký hoạt động | Là sinh viên, tôi muốn đăng ký hoặc hủy đăng ký hoạt động để tham gia và theo dõi. | FR-10 | Must | US22 | **Đã có** | — |
| US24 | Trạng thái và thông báo hoạt động | Là sinh viên, tôi muốn theo dõi trạng thái tham gia và nhận thông báo về hoạt động để không bỏ lỡ hoạt động đã đăng ký. | FR-10 | Should | US23 | **Một phần** | Đã nhắc khi sắp diễn ra; sửa hoặc hủy hoạt động chưa tạo thông báo. |

## EP07 – Học phần, lớp và lịch học

Dữ liệu học phần, lớp học và thời khóa biểu.

### F12 – Học phần và lớp học

| US | Tiêu đề | User story | FR | Ưu tiên | Phụ thuộc | Trạng thái | Ghi chú |
|---|---|---|---|---|---|---|---|
| US25 | Xem và quản lý học phần | Là sinh viên, tôi muốn xem, tìm, thêm, sửa, xóa học phần trong danh sách để tổ chức việc học. | Ngoài FR | Must | US02 | **Một phần** | Trạng thái môn học không được lưu; sinh viên còn sửa được thông tin của lớp dùng chung. |
| US26 | Quản lý lớp học và thêm môn học | Là quản trị viên, tôi muốn quản lý lớp và phân công thành viên; là sinh viên, tôi muốn tự thêm môn học để có dữ liệu cho điểm, lịch, bài tập. | Ngoài FR | Should | US25 | **Đã có** | — |

### F13 – Thời khóa biểu

| US | Tiêu đề | User story | FR | Ưu tiên | Phụ thuộc | Trạng thái | Ghi chú |
|---|---|---|---|---|---|---|---|
| US27 | Xem thời khóa biểu | Là sinh viên, tôi muốn xem lịch học theo lịch tháng/tuần kèm deadline và hoạt động để sắp xếp thời gian. | Ngoài FR | Should | US25 | **Đã có** | Lịch lấy từ `lich_hoc`, theo tuần của học kỳ. |

## EP08 – Trợ lý học tập AI

Hỏi đáp bằng tiếng Việt dựa trên dữ liệu học tập của sinh viên.

### F14 – Hỏi đáp với trợ lý AI

| US | Tiêu đề | User story | FR | Ưu tiên | Phụ thuộc | Trạng thái | Ghi chú |
|---|---|---|---|---|---|---|---|
| US28 | Hỏi trợ lý học tập AI | Là sinh viên, tôi muốn hỏi bằng tiếng Việt về lịch học, bài tập, điểm và cách dùng hệ thống để có câu trả lời nhanh mà không phải mở từng mục. | FR-11 | Should | US02 | **Đã có** | Dùng DeepSeek API; cần `DEEPSEEK_API_KEY` trong `backend/.env`. |
