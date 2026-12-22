# QLHT – Nội dung cần nhóm thu thập và xác nhận

Dự án **chưa có** bản ghi phỏng vấn, khảo sát, workshop hay phân tích văn bản. Các tài liệu `01`–`05` được suy ra từ `docs/requirements.md`, API contract, ERD và mã nguồn. Bảng dưới là câu hỏi mở; chỉ ghi câu trả lời khi đã thu thập thật.

| # | Câu hỏi cần trả lời | Liên quan | Nguồn / phương pháp gợi ý | Trả lời |
|---|---|---|---|---|
| Q01 | Quy chế đào tạo và khóa nào làm căn cứ? Thang điểm, điểm liệt, làm tròn đang cài đặt có đúng không? | FR-04, FR-05, NFR-03 | Phân tích văn bản quy chế | |
| Q02 | Quy tắc học lại, học cải thiện, học phần không tính tín chỉ, ngưỡng xếp loại? | FR-05 | Phân tích văn bản quy chế | |
| Q03 | Điểm quá trình gồm những thành phần nào, tỷ trọng bao nhiêu, ai cấu hình? (code dùng 20/40/40, giao diện ghi 10/20/…) | FR-03, FR-04 | Phỏng vấn sinh viên, giảng viên; xem đề cương | |
| Q04 | Sinh viên được sửa, xóa điểm nào? Có phân biệt điểm tự nhập và điểm chính thức không? | FR-03, NFR-02 | Họp nhóm với giảng viên hướng dẫn | |
| Q05 | Giảng viên và quản trị viên có thuộc phạm vi MVP không, có cần giao diện không? | FR-01, FR-03 | Họp nhóm | **Có.** Giảng viên và quản trị viên thuộc phạm vi MVP; GV quản lý lớp phụ trách, thời khóa biểu và nhập điểm; AD quản lý học phần, lớp học, tài khoản và phân trang danh mục học phần. |
| Q06 | Đăng ký tự do hay theo MSSV/email trường? Tạo hồ sơ sinh viên thế nào? Có cần đổi/quên mật khẩu? | FR-01 | Khảo sát sinh viên; họp nhóm | |
| Q07 | Tài liệu gồm tệp, liên kết hay ghi chú? Định dạng, dung lượng, cách phân loại, nơi lưu? | FR-02 | Khảo sát, quan sát cách sinh viên đang lưu | |
| Q08 | Nhắc trước hạn bao lâu, qua kênh nào (trong ứng dụng, email, thông báo trình duyệt), cấu hình theo người hay theo việc? | FR-09 | Khảo sát sinh viên | |
| Q09 | Deadline là việc cá nhân, bài tập chung của lớp, hay cả hai? Ai được tạo? | FR-08 | Phỏng vấn sinh viên, giảng viên | |
| Q10 | Danh sách loại và trạng thái hoạt động? Ai tạo, ai xác nhận tham gia? Nguồn điểm rèn luyện? Cần thông báo gì? | FR-10 | Phỏng vấn cán bộ lớp/Đoàn; xem quy chế ĐRL | |
| Q11 | Công cụ dự đoán cần những kịch bản nào (đổi điểm, thêm học phần, đặt mục tiêu CPA)? | FR-06 | Thử nghiệm nguyên mẫu với sinh viên | |
| Q12 | Có triển khai xếp hạng không? Phạm vi lớp/khóa, quyền riêng tư? | FR-07 | Họp nhóm; khảo sát mức đồng thuận | |
| Q13 | Lịch học, lớp, học phần, nhóm bài tập có cần mã FR riêng không? Nguồn dữ liệu thời khóa biểu? | FR-14, FR-15, FR-16 | Họp nhóm | Đã chốt 22/12/2026: có mã riêng |
| Q14 | Số người dùng đồng thời, ngưỡng thời gian phản hồi, môi trường triển khai? | NFR-01 | Họp nhóm | |
| Q15 | Trình duyệt, phiên bản và kích thước màn hình phải hỗ trợ? | NFR-04, NFR-06 | Khảo sát thiết bị của sinh viên | |
| Q16 | Ưu tiên MoSCoW, story point, release trong backlog có được nhóm chấp nhận không? | Tất cả | Planning poker | |

## Hoạt động thu thập đề xuất (chưa thực hiện)

- Khảo sát trực tuyến sinh viên: Q06–Q09, Q11, Q12, Q15.
- Phỏng vấn ít nhất một giảng viên: Q03–Q05, Q09.
- Phỏng vấn cán bộ lớp hoặc Đoàn – Hội: Q10.
- Phân tích văn bản quy chế đào tạo và quy chế điểm rèn luyện: Q01, Q02, Q10.
- Workshop nhóm chốt phạm vi và ưu tiên: Q13, Q14, Q16.

Sau khi thu thập, lưu biên bản gốc, đánh mã yêu cầu thô và thêm cột nguồn vào ma trận truy vết.
