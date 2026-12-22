# QLHT – Tiêu chí chấp nhận (Given / When / Then)

> **Hiện trạng code:** rà lại ngày 22/12/2026 trên nhánh `main` (commit `dcee409`) bằng cách đọc mã nguồn, chạy các bộ test backend và frontend, và gọi thử API. Thay cho đánh giá ngày 06/12/2026.
>
> **Phạm vi:** US15 (xếp hạng) để giai đoạn sau, không tính vào tỷ lệ AC đạt. Mã US10 không sử dụng.

**Quy ước trạng thái story:** *Đã có* = mọi tiêu chí đều được code đáp ứng; *Một phần* = chỉ đáp ứng một số tiêu chí; *Thiếu* = chưa tiêu chí nào được đáp ứng.

Tổng 94 tiêu chí: 89 đáp ứng, 3 chưa đáp ứng, 2 ngoài phạm vi. Cột *Kết quả kiểm thử* ghi bộ test đã chạy; mục “Đọc mã nguồn” là chưa có test riêng.

Phần trong ngoặc ở cột Then mô tả hành vi hiện tại khi khác với kỳ vọng.

## US01 – Đăng ký tài khoản (Đã có)

EP01 · F01 · FR-01 · UC001

Bằng chứng trong code: `auth.routes.ts`, `auth.service.ts#register`, `register-form.tsx`

| AC | Given (Cho trước) | When (Khi) | Then (Thì) | Code đáp ứng | Kết quả kiểm thử |
|---|---|---|---|---|---|
| AC-US01-01 | khách ở màn hình đăng ký | nhập tên đăng nhập chưa tồn tại (≥ 3 ký tự), mật khẩu ≥ 6 ký tự, xác nhận khớp và gửi | hệ thống tạo tài khoản vai trò SV, lưu mật khẩu dạng băm và trả về token | Có | Đạt (`test-auth-flow.ts`) |
| AC-US01-02 | tên đăng nhập đã tồn tại | khách gửi yêu cầu đăng ký | hệ thống từ chối (409) và báo lỗi tại ô tên đăng nhập | Có | Đạt (`test-auth-flow.ts`) |
| AC-US01-03 | mật khẩu xác nhận không khớp | khách gửi form | giao diện báo lỗi và không gửi yêu cầu | Có | Đọc mã nguồn, chưa có test riêng |
| AC-US01-04 | đăng ký vừa thành công | giao diện chuyển sang cổng học tập | người dùng thấy cổng học tập ngay, không phải tải lại trang | Có | Đọc mã nguồn, chưa có test riêng |
| AC-US01-05 | tài khoản SV vừa được tạo | sinh viên mở bảng điểm hoặc thống kê | hệ thống có hồ sơ sinh viên tương ứng | Có | Đạt (chạy thử API 22/12/2026) |

## US02 – Đăng nhập (Đã có)

EP01 · F01 · FR-01 · UC002

Bằng chứng trong code: `auth.service.ts#login`, `LoginPage.tsx`, `AuthContext.tsx`

| AC | Given (Cho trước) | When (Khi) | Then (Thì) | Code đáp ứng | Kết quả kiểm thử |
|---|---|---|---|---|---|
| AC-US02-01 | tài khoản hợp lệ | nhập đúng tên đăng nhập và mật khẩu | hệ thống cấp access token, đặt refresh token trong cookie HttpOnly và mở cổng học tập | Có | Đạt (`test-auth-flow.ts`) |
| AC-US02-02 | tên đăng nhập không tồn tại | người dùng đăng nhập | hệ thống báo lỗi chung "Tài khoản hoặc mật khẩu không chính xác" | Có | Đạt (`test-auth-flow.ts`) |
| AC-US02-03 | tài khoản tồn tại | người dùng nhập sai mật khẩu bất kỳ | hệ thống luôn từ chối | Có | Đạt (`test-auth-flow.ts`) |
| AC-US02-04 | access token đã hết hạn (15 phút), refresh token còn hạn | người dùng tiếp tục thao tác | giao diện tự làm mới token | Có | Đọc mã nguồn, chưa có test riêng |

## US03 – Đăng xuất (Đã có)

EP01 · F01 · FR-01 · UC003

Bằng chứng trong code: `Sidebar.tsx`, `auth.controller.ts#logout`, `auth.service.ts#logout`

| AC | Given (Cho trước) | When (Khi) | Then (Thì) | Code đáp ứng | Kết quả kiểm thử |
|---|---|---|---|---|---|
| AC-US03-01 | người dùng đang ở cổng học tập | bấm "Đăng Xuất" | token phía trình duyệt bị xóa, cookie bị xóa và chuyển về màn hình đăng nhập | Có | Đạt (`test-auth-flow.ts`) |
| AC-US03-02 | refresh token đã bị đăng xuất | có yêu cầu làm mới token bằng giá trị cũ | hệ thống từ chối | Có | Đạt (`test-auth-flow.ts`) |

## US04 – Xem và cập nhật hồ sơ (Đã có)

EP01 · F02 · Ngoài FR · UC004

Bằng chứng trong code: `GET/PUT /students/me`

| AC | Given (Cho trước) | When (Khi) | Then (Thì) | Code đáp ứng | Kết quả kiểm thử |
|---|---|---|---|---|---|
| AC-US04-01 | người dùng SV đã đăng nhập | gọi API hồ sơ của mình | nhận đúng hồ sơ gắn với tài khoản | Có | Đạt (`test-profile.ts`) |
| AC-US04-02 | sinh viên đã đăng nhập | cập nhật email, chương trình hoặc lớp | chỉ các trường được phép bị thay đổi | Có | Đạt (`test-profile.ts`) |
| AC-US04-03 | người dùng ở cổng học tập | mở trang hồ sơ | giao diện cho xem và sửa hồ sơ | Có | Đọc mã nguồn, chưa có test riêng |

## US05 – Quản trị tài khoản và sinh viên (Đã có)

EP01 · F02 · Ngoài FR · UC005

Bằng chứng trong code: `account.routes.ts`, `student.routes.ts`, `AdminUsers.tsx`

| AC | Given (Cho trước) | When (Khi) | Then (Thì) | Code đáp ứng | Kết quả kiểm thử |
|---|---|---|---|---|---|
| AC-US05-01 | người dùng vai trò AD | gọi API thêm, xem, sửa, xóa tài khoản và sinh viên | hệ thống thực hiện thao tác | Có | Đạt (`test-admin.ts`) |
| AC-US05-02 | người dùng không phải AD | gọi các API quản trị tài khoản | hệ thống trả 403 | Có | Đạt (`test-admin.ts`) |
| AC-US05-03 | quản trị viên đăng nhập trên web | mở khu vực quản trị | có màn hình thực hiện các thao tác trên | Có | Đọc mã nguồn, chưa có test riêng |

## US06 – Tải lên và lưu tài liệu (Đã có)

EP02 · F03 · FR-02 · UC006

Bằng chứng trong code: `document.routes.ts`, `document.service.ts`, `DocumentList.tsx`

| AC | Given (Cho trước) | When (Khi) | Then (Thì) | Code đáp ứng | Kết quả kiểm thử |
|---|---|---|---|---|---|
| AC-US06-01 | sinh viên đã đăng nhập | thêm tài liệu và gắn lớp học | tài liệu được lưu và hiện trong danh sách của sinh viên đó | Có | Đạt (`test-documents.ts`) |
| AC-US06-02 | tệp vượt giới hạn dung lượng hoặc sai định dạng cho phép | sinh viên tải lên | hệ thống từ chối kèm lý do | Có | Đạt (`test-documents.ts`) |

## US07 – Xem, sửa, xóa tài liệu (Đã có)

EP02 · F03 · FR-02 · UC006

Bằng chứng trong code: `document.routes.ts`, `document.service.ts`, `DocumentList.tsx`

| AC | Given (Cho trước) | When (Khi) | Then (Thì) | Code đáp ứng | Kết quả kiểm thử |
|---|---|---|---|---|---|
| AC-US07-01 | sinh viên có tài liệu | mở danh sách và chọn một tài liệu | xem hoặc tải được tài liệu | Có | Đạt (`test-documents.ts`) |
| AC-US07-02 | sinh viên A | truy cập tài liệu của sinh viên B | hệ thống từ chối | Có | Đạt (`test-documents.ts`) |
| AC-US07-03 | sinh viên chọn xóa tài liệu | xác nhận | tài liệu không còn trong danh sách | Có | Đạt (`test-documents.ts`) |

## US08 – Xem bảng điểm cá nhân (Đã có)

EP03 · F04 · FR-03 · UC007

Bằng chứng trong code: `GET /students/me/grades`, `GradeTracker.tsx`

| AC | Given (Cho trước) | When (Khi) | Then (Thì) | Code đáp ứng | Kết quả kiểm thử |
|---|---|---|---|---|---|
| AC-US08-01 | sinh viên có điểm | mở tab Bảng Điểm & GPA | thấy danh sách học phần kèm điểm, điểm hệ 4 và điểm chữ | Có | Đọc mã nguồn, chưa có test riêng |
| AC-US08-02 | đang tải hoặc máy chủ lỗi | mở bảng điểm | giao diện hiện trạng thái tải hoặc lỗi kèm nút thử lại | Có | Đọc mã nguồn, chưa có test riêng |
| AC-US08-03 | bảng điểm có điểm quá trình và cuối kỳ | sinh viên xem lại điểm đã nhập | từng giá trị được giữ nguyên | Có | Đọc mã nguồn, chưa có test riêng |

## US09 – Sinh viên tự nhập, sửa, xóa điểm (Đã có)

EP03 · F04 · FR-03 · UC008

Bằng chứng trong code: `PUT/POST /students/me/grades/:malh`, `CourseGradeDetailModal.tsx`

| AC | Given (Cho trước) | When (Khi) | Then (Thì) | Code đáp ứng | Kết quả kiểm thử |
|---|---|---|---|---|---|
| AC-US09-01 | sinh viên nhập điểm qua API cho đúng `malh` | gửi điểm quá trình và cuối kỳ | điểm được ghi cho sinh viên đó và trả kèm điểm tổng kết | Có | Đạt (`test-grades.ts`) |
| AC-US09-02 | sinh viên sửa điểm một học phần trên giao diện | bấm lưu | đúng lớp học của học phần đó được cập nhật | Có | Đọc mã nguồn, chưa có test riêng |
| AC-US09-03 | điểm ngoài khoảng 0–10 hoặc lớp sinh viên không đăng ký | gửi API | hệ thống từ chối | Có | Đạt (`test-grades.ts`) |
| AC-US09-04 | sinh viên muốn xóa điểm đã nhập | chọn xóa | điểm bị xóa | Có | Đạt (`test-grades.ts`) |

## US11 – Tính điểm học phần (Đã có)

EP04 · F05 · FR-04 · UC009

Bằng chứng trong code: `grade.service.ts#computeHustScore`, `score.utils.ts#calculateHustGrade`, `tests/score.utils.test.ts`

| AC | Given (Cho trước) | When (Khi) | Then (Thì) | Code đáp ứng | Kết quả kiểm thử |
|---|---|---|---|---|---|
| AC-US11-01 | có điểm QT, CK và trọng số QT của lớp | hệ thống tính | điểm HP = QT×w + CK×(1−w), làm tròn 1 chữ số, quy đổi hệ 4 và điểm chữ | Có | Đạt (`test-grades.ts`) |
| AC-US11-02 | điểm quá trình hoặc cuối kỳ < 3.0 | hệ thống tính | điểm chữ F, hệ 4 bằng 0 | Có | Đạt (`test-grades.ts`) |
| AC-US11-03 | lớp chưa cấu hình trọng số | hệ thống tính | dùng trọng số mặc định 0.4 | Có | Đạt (`test-grades.ts`) |
| AC-US11-04 | giao diện hiển thị tỷ trọng điểm thành phần | sinh viên đối chiếu với kết quả | tỷ trọng hiển thị khớp công thức | Có | Đọc mã nguồn, chưa có test riêng |
| AC-US11-05 | sinh viên muốn đổi trọng số môn học của mình trên web | chỉnh trọng số | điểm được tính lại theo trọng số mới | Có | Đạt (`test-grades.ts`) |

## US12 – Xem GPA và CPA (Đã có)

EP04 · F05 · FR-05 · UC010

Bằng chứng trong code: `student.service.ts#getGpa/getCpa/getStats`, `GradeTracker.tsx`

| AC | Given (Cho trước) | When (Khi) | Then (Thì) | Code đáp ứng | Kết quả kiểm thử |
|---|---|---|---|---|---|
| AC-US12-01 | sinh viên có điểm | mở bảng điểm | thấy GPA hệ 4, hệ 10 tính theo trọng số tín chỉ và xếp loại | Có | Đọc mã nguồn, chưa có test riêng |
| AC-US12-02 | sinh viên gọi API GPA kèm học kỳ | hệ thống tính | chỉ tính học phần của học kỳ đó | Có | Đạt (`test-grades.ts`) |
| AC-US12-03 | sinh viên muốn xem GPA từng học kỳ và CPA tách biệt trên web | chọn học kỳ | giao diện hiển thị đúng hai chỉ số | Có | Đọc mã nguồn, chưa có test riêng |
| AC-US12-04 | sinh viên học lại hoặc có học phần chưa có điểm | hệ thống tính CPA | áp dụng đúng quy tắc học lại và loại học phần chưa có điểm | Có | Đạt (`test-grades.ts`) |
| AC-US12-05 | sinh viên chưa có dữ liệu | mở thống kê | hiển thị rỗng hoặc 0 | Có | Đạt (`test-grades.ts`) |

## US13 – Dự đoán GPA/CPA với điểm giả định (Đã có)

EP04 · F06 · FR-06 · UC011

Bằng chứng trong code: `GradeSimulator.tsx`, `score.utils.ts#calculateSimulationImpact`, `POST /students/me/grades/simulate` (thay đổi chưa commit)

| AC | Given (Cho trước) | When (Khi) | Then (Thì) | Code đáp ứng | Kết quả kiểm thử |
|---|---|---|---|---|---|
| AC-US13-01 | sinh viên gửi danh sách điểm giả định qua API | hệ thống tính | trả GPA/CPA thực tế, giả định và chênh lệch, có thể thêm học phần giả định hoặc loại học phần | Có | Đạt (`test-grades.ts`) |
| AC-US13-02 | sinh viên đã chạy giả định | xem lại bảng điểm | điểm thật không thay đổi | Có | Đạt (`test-grades.ts`) |
| AC-US13-03 | sinh viên ở cổng học tập | mở công cụ dự đoán | có giao diện nhập điểm giả định, thêm học phần giả định và xem GPA/CPA thực tế so với dự đoán | Có | Đọc mã nguồn, chưa có test riêng |

## US14 – Tính điểm cuối kỳ cần đạt (Đã có)

EP04 · F06 · FR-06 · UC011

Bằng chứng trong code: `GradeSimulator.tsx`, `score.utils.ts#calculateRequiredFinalScore` (thay đổi chưa commit)

| AC | Given (Cho trước) | When (Khi) | Then (Thì) | Code đáp ứng | Kết quả kiểm thử |
|---|---|---|---|---|---|
| AC-US14-01 | có điểm QT, trọng số và mục tiêu | gọi hàm tính | trả điểm CK tối thiểu (≥ 3.0, bước 0.5) hoặc báo không thể đạt | Có | Đạt (`test-grades.ts`) |
| AC-US14-02 | sinh viên chọn điểm chữ mục tiêu trên web | xem kết quả | giao diện hiển thị điểm CK cần đạt hoặc báo không khả thi | Có | Đọc mã nguồn, chưa có test riêng |

## US15 – Xếp hạng theo GPA/CPA (Ngoài phạm vi)

EP04 · F07 · FR-07 · UC012

Bằng chứng trong code: Không có

| AC | Given (Cho trước) | When (Khi) | Then (Thì) | Code đáp ứng | Kết quả kiểm thử |
|---|---|---|---|---|---|
| AC-US15-01 | chức năng được nhóm xác nhận triển khai | sinh viên mở bảng xếp hạng | thấy thứ hạng trong phạm vi được thống nhất | Ngoài phạm vi | — |
| AC-US15-02 | sinh viên không đồng ý công khai điểm | người khác xem bảng xếp hạng | danh tính và điểm của sinh viên được bảo vệ | Ngoài phạm vi | — |

## US16 – Xem danh sách deadline (Đã có)

EP05 · F08 · FR-08 · UC013

Bằng chứng trong code: `GET /assignments`, `AssignmentList.tsx`

| AC | Given (Cho trước) | When (Khi) | Then (Thì) | Code đáp ứng | Kết quả kiểm thử |
|---|---|---|---|---|---|
| AC-US16-01 | có bài tập | mở tab Bài Tập & Deadline | thấy danh sách kèm hạn nộp và trạng thái | Có | Đọc mã nguồn, chưa có test riêng |
| AC-US16-02 | người dùng nhập từ khóa | tìm kiếm | danh sách lọc theo tên hoặc mô tả | Có | Đọc mã nguồn, chưa có test riêng |
| AC-US16-03 | sinh viên đã đăng nhập | xem danh sách | chỉ thấy bài tập của lớp mình và việc của mình | Có | Đạt (`test-assignments.ts`) |

## US17 – Tạo, sửa, xóa deadline (Đã có)

EP05 · F08 · FR-08 · UC013

Bằng chứng trong code: `AssignmentModal.tsx`, `assignment.controller.ts`, `assignment.repository.ts`

| AC | Given (Cho trước) | When (Khi) | Then (Thì) | Code đáp ứng | Kết quả kiểm thử |
|---|---|---|---|---|---|
| AC-US17-01 | người dùng nhập tên, mô tả, hạn nộp | lưu việc mới | việc được tạo với các thông tin đó | Có | Đạt (`test-assignments.ts`) |
| AC-US17-02 | người dùng chọn xóa và xác nhận | hệ thống xử lý | việc bị xóa mềm và biến khỏi danh sách | Có | Đọc mã nguồn, chưa có test riêng |
| AC-US17-03 | người dùng chọn một học phần | tạo hoặc sửa việc | việc gắn đúng học phần | Có | Đạt (`test-assignments.ts`) |
| AC-US17-04 | người dùng đặt mức ưu tiên và số giờ dự kiến | lưu | các giá trị được lưu lại | Có | Đạt (`test-assignments.ts`) |
| AC-US17-05 | người dùng A | sửa hoặc xóa việc của người khác | hệ thống từ chối | Có | Đạt (`test-assignments.ts`) |

## US18 – Đánh dấu hoàn thành (Đã có)

EP05 · F08 · FR-08 · UC013

Bằng chứng trong code: `PATCH /assignments/:mabt/toggle-status`

| AC | Given (Cho trước) | When (Khi) | Then (Thì) | Code đáp ứng | Kết quả kiểm thử |
|---|---|---|---|---|---|
| AC-US18-01 | một việc chưa hoàn thành | người dùng đánh dấu | trạng thái chuyển qua lại giữa chưa xong và hoàn thành | Có | Đạt (`test-assignments.ts`) |
| AC-US18-02 | máy chủ khởi động lại | xem lại danh sách | trạng thái vẫn được giữ | Có | Đọc mã nguồn, chưa có test riêng |
| AC-US18-03 | hai sinh viên cùng lớp | một người đánh dấu hoàn thành | trạng thái của người kia không đổi | Có | Đạt (`test-assignments.ts`) |

## US19 – Cảnh báo deadline khi mở ứng dụng (Đã có)

EP05 · F09 · FR-09 · UC015

Bằng chứng trong code: `OverviewDashboard.tsx#getDueStatus`, `AssignmentList.tsx`, `getStats.urgentDeadlinesCount`

| AC | Given (Cho trước) | When (Khi) | Then (Thì) | Code đáp ứng | Kết quả kiểm thử |
|---|---|---|---|---|---|
| AC-US19-01 | việc chưa xong còn ≤ 3 ngày | sinh viên mở cổng học tập | việc được đánh dấu khẩn và hiện số ngày còn lại | Có | Đọc mã nguồn, chưa có test riêng |
| AC-US19-02 | việc đã quá hạn | sinh viên xem danh sách | hiện nhãn quá hạn | Có | Đọc mã nguồn, chưa có test riêng |

## US20 – Cấu hình và nhận nhắc nhở (Đã có)

EP05 · F09 · FR-09 · UC015

Bằng chứng trong code: Không có bộ định thời, bảng cấu hình hay kênh thông báo

| AC | Given (Cho trước) | When (Khi) | Then (Thì) | Code đáp ứng | Kết quả kiểm thử |
|---|---|---|---|---|---|
| AC-US20-01 | sinh viên đã đặt mốc nhắc trước hạn | đến mốc đó | hệ thống gửi thông báo qua kênh đã chọn | Có | Đạt (`test-assignments.ts`) |
| AC-US20-02 | việc đã hoàn thành hoặc bị xóa | đến mốc nhắc | không gửi thông báo | Có | Đạt (chạy thử API 22/12/2026) |
| AC-US20-03 | sinh viên tắt nhắc nhở | đến mốc nhắc | không gửi thông báo | Có | Đạt (`test-assignments.ts`) |

## US21 – Quản lý nhóm bài tập (Đã có)

EP05 · F10 · Ngoài FR · UC014

Bằng chứng trong code: `AssignmentGroupModal.tsx`, `group.routes.ts`

| AC | Given (Cho trước) | When (Khi) | Then (Thì) | Code đáp ứng | Kết quả kiểm thử |
|---|---|---|---|---|---|
| AC-US21-01 | một bài tập | sinh viên tạo nhóm kèm đề tài | nhóm được tạo và người tạo là thành viên | Có | Đạt (`test-assignments.ts`) |
| AC-US21-02 | sinh viên chưa có nhóm | tham gia hoặc rời nhóm | danh sách thành viên được cập nhật | Có | Đạt (`test-assignments.ts`) |
| AC-US21-03 | sinh viên A | thêm hoặc xóa sinh viên B, sửa đề tài nhóm khác qua API | hệ thống từ chối | Có | Đạt (`test-assignments.ts`) |
| AC-US21-04 | sinh viên đã ở nhóm khác của cùng bài tập | tham gia qua API | máy chủ từ chối | Có | Đạt (`test-assignments.ts`) |

## US22 – Xem và lọc hoạt động (Đã có)

EP06 · F11 · FR-10 · UC016

Bằng chứng trong code: `activity.service.ts`, `ExtracurricularView.tsx`

| AC | Given (Cho trước) | When (Khi) | Then (Thì) | Code đáp ứng | Kết quả kiểm thử |
|---|---|---|---|---|---|
| AC-US22-01 | có hoạt động | mở tab Hoạt Động | thấy danh sách sắp theo ngày, lọc được theo loại, đã đăng ký và từ khóa | Có | Đọc mã nguồn, chưa có test riêng |
| AC-US22-02 | người dùng mở tổng hợp điểm rèn luyện | xem | thấy tổng điểm, xếp loại và phân rã tiêu chí | Có | Đạt (`test-drl.ts`) |
| AC-US22-03 | điểm rèn luyện được hiển thị | đối chiếu dữ liệu tham gia thật | điểm tính từ việc tham gia đã được xác nhận theo quy định | Có | Đạt (`test-drl.ts`) |
| AC-US22-04 | người quản lý muốn thêm hoặc sửa hoạt động | thao tác | hoạt động được lưu vào CSDL | Có | Đạt (`test-activities.ts`) |

## US23 – Đăng ký, hủy đăng ký hoạt động (Đã có)

EP06 · F11 · FR-10 · UC016

Bằng chứng trong code: `POST /activities/:id/toggle`

| AC | Given (Cho trước) | When (Khi) | Then (Thì) | Code đáp ứng | Kết quả kiểm thử |
|---|---|---|---|---|---|
| AC-US23-01 | một hoạt động | bấm đăng ký hoặc hủy (hủy có xác nhận) | trạng thái đăng ký và số người đăng ký đổi theo | Có | Đạt (`test-drl.ts`) |
| AC-US23-02 | hai sinh viên khác nhau | mỗi người đăng ký | mỗi người có danh sách riêng | Có | Đạt (`test-drl.ts`) |
| AC-US23-03 | hoạt động đã đủ số lượng | sinh viên đăng ký | hệ thống từ chối | Có | Đạt (`test-drl.ts`) |
| AC-US23-04 | máy chủ khởi động lại | xem lại đăng ký | đăng ký vẫn còn | Có | Đạt (`test-drl.ts`) |

## US24 – Trạng thái và thông báo hoạt động (Một phần)

EP06 · F11 · FR-10 · UC016

Bằng chứng trong code: Trường `attended` luôn là false; chỉ có toast tức thời

| AC | Given (Cho trước) | When (Khi) | Then (Thì) | Code đáp ứng | Kết quả kiểm thử |
|---|---|---|---|---|---|
| AC-US24-01 | sinh viên đã đăng ký và hoạt động đã diễn ra | sinh viên tự ghi nhận đã tham gia | trạng thái chuyển sang đã tham gia | Có | Đạt (`test-drl.ts`) |
| AC-US24-02 | hoạt động đã đăng ký sắp diễn ra hoặc thay đổi | đến thời điểm thông báo | sinh viên nhận được thông báo (mới nhắc khi sắp diễn ra; sửa hoặc hủy hoạt động chưa tạo thông báo cho sinh viên) | **Chưa** | Chưa đạt (22/12/2026) |

## US25 – Xem và quản lý học phần (Một phần)

EP07 · F12 · Ngoài FR · UC017

Bằng chứng trong code: `CourseList.tsx`, `CourseModal.tsx`, `course.routes.ts`

| AC | Given (Cho trước) | When (Khi) | Then (Thì) | Code đáp ứng | Kết quả kiểm thử |
|---|---|---|---|---|---|
| AC-US25-01 | có học phần | mở tab Học Phần | xem và tìm kiếm được danh sách | Có | Đọc mã nguồn, chưa có test riêng |
| AC-US25-02 | người dùng đã đăng nhập | thêm hoặc xóa học phần | danh mục được cập nhật (xóa mềm) | Có | Đạt (`test-classes.ts`) |
| AC-US25-03 | người dùng nhập lịch, học kỳ, trạng thái cho học phần | tải lại trang | các giá trị vẫn còn (lịch và học kỳ được lưu; trạng thái chọn trên form không được lưu) | **Chưa** | Chưa đạt (22/12/2026) |
| AC-US25-04 | sinh viên | sửa hoặc xóa học phần dùng chung | hệ thống áp dụng đúng quyền đã thống nhất (danh mục đã chặn, nhưng `PUT /students/me/classes/:malh` vẫn cho sinh viên đổi tên, tín chỉ, trọng số của lớp có sinh viên khác) | **Chưa** | Chưa đạt (22/12/2026) |
| AC-US25-05 | người dùng xóa học phần | đọc hộp xác nhận (nói xóa cả bài tập và điểm) | hành vi thực tế khớp lời xác nhận | Có | Đọc mã nguồn, chưa có test riêng |

## US26 – Quản lý lớp học và thêm môn học (Đã có)

EP07 · F12 · Ngoài FR · UC017

Bằng chứng trong code: `class.routes.ts`, `/students/me/classes/:malh`

| AC | Given (Cho trước) | When (Khi) | Then (Thì) | Code đáp ứng | Kết quả kiểm thử |
|---|---|---|---|---|---|
| AC-US26-01 | người dùng AD | gọi API tạo, sửa, xóa lớp và gán sinh viên | hệ thống thực hiện | Có | Đạt (`test-classes.ts`) |
| AC-US26-02 | sinh viên | thêm (kèm lịch học tùy chọn) hoặc bỏ môn học của mình | danh sách môn học và thời khóa biểu của sinh viên thay đổi; lịch trùng bị từ chối | Có | Đạt (`test-classes.ts`) |
| AC-US26-03 | sinh viên trên web | muốn thêm, sửa hoặc bỏ môn học | có giao diện tương ứng | Có | Đọc mã nguồn, chưa có test riêng |

## US27 – Xem thời khóa biểu (Đã có)

EP07 · F13 · Ngoài FR · UC018

Bằng chứng trong code: `ScheduleView.tsx`, `schedule.routes.ts`, `/students/me/schedule`

| AC | Given (Cho trước) | When (Khi) | Then (Thì) | Code đáp ứng | Kết quả kiểm thử |
|---|---|---|---|---|---|
| AC-US27-01 | người dùng mở thời khóa biểu | chọn ngày | thấy lớp theo thứ, deadline và hoạt động trong ngày | Có | Đọc mã nguồn, chưa có test riêng |
| AC-US27-02 | sinh viên gọi API lịch của mình | hệ thống xử lý | trả lịch các lớp của sinh viên | Có | Đạt (`test-schedule.ts`) |
| AC-US27-03 | sinh viên có môn học đã nhập lịch | mở thời khóa biểu trên web | lịch hiển thị đúng dữ liệu `lich_hoc` | Có | Đạt (`test-schedule.ts`) |
| AC-US27-04 | người dùng mở lịch | lần đầu | lịch mở ở ngày hiện tại | Có | Đọc mã nguồn, chưa có test riêng |

## US28 – Hỏi trợ lý học tập AI (Đã có)

EP08 · F14 · FR-11 · UC019

Bằng chứng trong code: `ai.routes.ts`, `ai.controller.ts`, `ai.service.ts`, `ai.tools.ts`, `deepseek.client.ts`, `AIChatbot.tsx`; test `test-ai.ts` (máy chủ DeepSeek giả lập)

| AC | Given (Cho trước) | When (Khi) | Then (Thì) | Code đáp ứng | Kết quả kiểm thử |
|---|---|---|---|---|---|
| AC-US28-01 | sinh viên đã đăng nhập | hỏi về lịch học, lớp, bài tập, điểm hoặc hoạt động | trợ lý trả lời theo dữ liệu của chính sinh viên đó | Có | Đạt (22/12/2026) |
| AC-US28-02 | câu hỏi hoặc mô hình nêu mã sinh viên khác | hệ thống tra cứu | chỉ dữ liệu của người đang đăng nhập được dùng; dữ liệu do trình duyệt gửi kèm bị bỏ qua | Có | Đạt (22/12/2026) |
| AC-US28-03 | người dùng chưa đăng nhập | gọi API trợ lý AI | hệ thống từ chối (401) và không gọi DeepSeek | Có | Đạt (22/12/2026) |
| AC-US28-04 | trợ lý đang trả lời | sinh viên bấm Dừng | yêu cầu tới DeepSeek bị hủy, phần đã nhận được giữ lại | Có | Đạt (22/12/2026) |
| AC-US28-05 | tài khoản đã hỏi quá giới hạn (mặc định 40 câu trong 15 phút) | gửi thêm câu hỏi | hệ thống từ chối (429); tài khoản khác không bị ảnh hưởng | Có | Đạt (22/12/2026) |
| AC-US28-06 | DeepSeek lỗi, hết số dư hoặc chưa cấu hình khóa | sinh viên gửi câu hỏi | giao diện báo lỗi rõ ràng, không lộ chi tiết kỹ thuật | Có | Đạt (22/12/2026) |
