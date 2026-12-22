# Tổng quan Đề tài & Đặc tả Yêu cầu (CNPM - QLHT)

## Đề tài

Hệ thống Quản lý Học tập dành cho Sinh viên (QLHT)

---

## Mục tiêu

Hệ thống Quản lý Học tập (QLHT) là ứng dụng web dành cho sinh viên, hỗ trợ quản lý thông tin học tập tập trung, theo dõi kết quả học tập, lưu trữ tài liệu, quản lý lịch học và các hoạt động liên quan đến học tập.

Hệ thống hướng đến các mục tiêu sau:

- Giúp sinh viên theo dõi và quản lý kết quả học tập.
- Hỗ trợ tính điểm học phần, GPA và CPA theo quy chế đào tạo của trường.
- Hỗ trợ lưu trữ và tổ chức tài liệu học tập.
- Giúp sinh viên quản lý deadline và nhận thông báo nhắc nhở.
- Hỗ trợ quản lý lịch học, bài tập, bài kiểm tra và hoạt động ngoại khóa.
- Cung cấp giao diện web dễ sử dụng, thuận tiện trên máy tính.

---

## Phạm vi

### Trong phạm vi

Hệ thống dự kiến bao gồm các phân hệ:

- Quản lý tài khoản.
- Quản lý thông tin môn học và điểm số.
- Tính toán kết quả học tập.
- Công cụ dự đoán điểm.
- Quản lý tài liệu học tập.
- Quản lý deadline và thông báo.
- Quản lý lịch học, bài tập, bài kiểm tra và hoạt động ngoại khóa.

> **Note:** Chức năng xếp hạng sinh viên được định hướng triển khai ở giai đoạn sau, không thuộc phạm vi ưu tiên của phiên bản MVP.

### Ngoài phạm vi / chưa xác định

- Đồng bộ với hệ thống quản lý đào tạo của trường.
- Tự động lấy điểm từ hệ thống của giảng viên.
- Xếp hạng sinh viên toàn trường.
- Ứng dụng di động riêng.
- Chia sẻ tài liệu và cộng tác giữa nhiều người dùng.

---

## Yêu cầu chức năng (Functional Requirements)

| Mã        | Tên yêu cầu        | Mô tả                                                                                                                  |
| :-------- | :----------------- | :--------------------------------------------------------------------------------------------------------------------- |
| **FR-01** | Quản lý tài khoản  | Người dùng có thể đăng ký, đăng nhập và đăng xuất.                                                                     |
| **FR-02** | Quản lý tài liệu   | Người dùng có thể lưu, xem và quản lý tài liệu học tập.                                                                |
| **FR-03** | Nhập điểm          | Người dùng có thể nhập, xem, sửa và xóa điểm theo quyền hạn.                                                           |
| **FR-04** | Tính điểm học phần | Hệ thống tính điểm dựa trên điểm thành phần và trọng số được cấu hình.                                                 |
| **FR-05** | Tính GPA/CPA       | Hệ thống tính kết quả theo thang điểm, số tín chỉ và quy chế đã thống nhất.                                            |
| **FR-06** | Công cụ tính điểm  | Người dùng có thể thử các mức điểm giả định để dự đoán kết quả học tập.                                                |
| **FR-07** | Xếp hạng sinh viên | Hệ thống có thể xếp hạng sinh viên theo GPA/CPA nếu được xác nhận triển khai.                                          |
| **FR-08** | Quản lý deadline   | Người dùng có thể tạo, xem, sửa và xóa thời hạn công việc.                                                             |
| **FR-09** | Nhắc nhở deadline  | Hệ thống thông báo trước thời hạn theo cấu hình được xác định.                                                         |
| **FR-10** | Quản lý hoạt động  | Người dùng có thể theo dõi các hoạt động học tập theo loại và trạng thái được xác định, nhận được thông báo hoạt động. |
| **FR-11** | Trợ lý học tập AI  | Sinh viên có thể hỏi đáp bằng tiếng Việt; câu trả lời dựa trên dữ liệu học tập của chính tài khoản đang đăng nhập.     |

---

## Yêu cầu phi chức năng (Non-Functional Requirements)

| Mã         | Thuộc tính       | Mô tả                                                                             |
| :--------- | :--------------- | :-------------------------------------------------------------------------------- |
| **NFR-01** | Hiệu năng        | Các thao tác thông thường cần phản hồi nhanh trong điều kiện sử dụng đã xác định. |
| **NFR-02** | Bảo mật          | Mỗi người dùng chỉ được truy cập dữ liệu thuộc quyền hạn của mình.                |
| **NFR-03** | Tính chính xác   | Công thức tính điểm phải nhất quán với quy chế đào tạo được chọn.                 |
| **NFR-04** | Khả dụng         | Giao diện dễ sử dụng, hỗ trợ các kích thước màn hình phổ biến.                    |
| **NFR-05** | Khả năng bảo trì | Mã nguồn có cấu trúc rõ ràng, dễ kiểm thử và mở rộng.                             |
| **NFR-06** | Tương thích      | Hệ thống hoạt động trên các trình duyệt được thống nhất trong phạm vi dự án.      |
