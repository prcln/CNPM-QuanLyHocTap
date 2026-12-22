## Quy uoc

| Thành phần     | Quy ước                                           |
| -------------- | ------------------------------------------------- |
| Base URL       | `/api/v1`                                         |
| Content-Type   | `application/json`                                |
| Authentication | `Authorization: Bearer <token>`                   |
| Role           | `SV` (Sinh viên), `GV` (Giảng viên), `AD` (Admin) |
| ID             | integer                                           |
| Timestamp      | ISO 8601                                          |
| Delete         | Soft delete (update `deleted_at`, `deleted_by`)   |
| Error          | HTTP status + `{code, message, details}`          |


### Kiến trúc Xác thực & Phân quyền (Authentication & Authorization)

Hệ thống đã triển khai đầy đủ cơ chế **JWT Dual-Token** (Access Token + Refresh Token Cookie) kết hợp RBAC và Scoping:

1. **Cơ chế xác thực (JWT vs Session):**
   - Lựa chọn **JWT** dạng kép để duy trì trạng thái phi tập trung (stateless API), tối ưu cho Single Page Application (React) và REST backend.
   - **Access Token:** Vòng đời ngắn (**15 phút**), truyền qua Header `Authorization: Bearer <access_token>`. Chứa payload tối thiểu `{ matk, username, role }`.
   - **Refresh Token:** Vòng đời dài (**7 ngày**), được băm SHA-256 lưu trong bảng `refresh_tokens`, gửi qua cookie bảo mật `refreshToken` (`httpOnly: true`, `sameSite: "lax"`, `secure: isProduction`).

2. **Vòng đời Token, Xoay vòng (Rotation) & Thu hồi (Revocation):**
   - **Đăng nhập (`/auth/login`):** Băm kiểm tra mật khẩu qua bcrypt (10 rounds), sinh cặp token mới và thiết lập HttpOnly cookie.
   - **Xoay vòng Token (`/auth/refresh` - Refresh Token Rotation):** Mỗi lần làm mới token, refresh token cũ bị đánh dấu đã dùng/thu hồi và một cặp token mới được cấp phát. Nếu phát hiện token cũ được gửi lại, hệ thống cảnh báo đánh cắp token và trả về `403 Forbidden`.
   - **Đăng xuất (`/auth/logout`):** Đánh dấu thu hồi token trong DB (`revoked_at = NOW()`) và hủy cookie trên trình duyệt (`res.clearCookie`).

3. **Bảo mật Mật khẩu (Password Security):**
   - Mật khẩu lưu trữ luôn được băm bằng `bcrypt` (10 salt rounds).
   - Tuyệt đối **không trả password** (kể cả dạng hash) trong bất kỳ phản hồi API nào (`/auth/*`, `/accounts/*`, `/students/*`).
   - Logger hệ thống không log mật khẩu thô hoặc thông tin nhạy cảm.

4. **Biến môi trường (Environment Configuration):**
   - `JWT_ACCESS_SECRET`: Secret key ký và giải mã Access Token.
   - `JWT_REFRESH_SECRET`: Secret key ký và giải mã Refresh Token.
   - `JWT_ACCESS_EXPIRES_IN`: Thời hạn sống của Access Token (mặc định `15m`).
   - `JWT_REFRESH_EXPIRES_IN`: Thời hạn sống của Refresh Token (mặc định `7d`).
   - `JWT_REFRESH_COOKIE_NAME`: Tên cookie lưu refresh token (mặc định `refreshToken`).

5. **Role Guard & Giới hạn dữ liệu theo người dùng (Data Scoping):**
   - Role Guard: `SV`, `GV`, `AD`.
   - Middleware `authenticateToken` kiểm tra tính hợp lệ và hạn dùng của JWT (thiếu/hết hạn trả `401`).
   - Middleware `requireRole(...)` chặn các role không hợp lệ (trả `403`).
   - Tất cả các endpoint cá nhân (`/students/me/*`, `/accounts/me`) bắt buộc định danh dựa trên `req.user.matk` lấy từ token đã xác thực; **không tin tưởng** và không cho phép can thiệp `masv`/`matk` gửi từ client.

Note 2: Có thể xem format request / response trong Swagger rồi định nghĩa type tương ứng cho request / response trong frontend

Note 3: Method `DELETE` hiện tại là Soft Delete, tức là thay vì xóa cứng (thực tế khi phát triển phần mềm, không ai xóa cứng dữ liệu cả), thì ae xóa mềm bằng cách update 2 trường `deleted_at` (timestamp - xóa lúc nào) và `deleted_by` (giá trị là ID của người xóa, trong database tôi đang định nghĩa là trường `matk` của bảng `tai_khoan`, tức là xóa bởi ai). Khi trả kết quả query về cho frontend thì sẽ chỉ lấy các record mà 2 trường deleted kia là `null`.

Note 4: Ae để ý phần phân quyền, trong bảng `tai_khoan` có field là `role`, với 3 giá trị tôi đã viết ở bảng trên. Trong các API bên dưới tôi cũng sẽ liệt kê các Role được quyền gọi API tương ứng.

Note 5: 2000 dòng của cái file định nghĩa API cho Swagger (file `docs/api_doc_openapi.yaml`) là do AI gen (đương nhiên tôi viết hết thế quái nào được 2k dòng), nên nếu có sai sót hay lấn cấn thì báo lại cho tôi (Huy)


## Swagger UI (OpenAPI)
+ URL: `{backend_url}/api/docs`



## APIs

Mỗi module tương ứng với từng Table trong [ERD](./ERD.png)

### 1. Module tài khoản

| Method | Endpoint           | Role     | Description                                               |
| ------ | ------------------ | -------- | --------------------------------------------------------- |
| POST   | `/auth/register`   | Public   | Đăng ký tài khoản SV kèm hồ sơ (`username`, `password`, `masv` 8 chữ số, `hoten`, `email?`) |
| POST   | `/auth/login`      | Public   | Đăng nhập (nhận access token & refresh token cookie)      |
| POST   | `/auth/refresh`    | Public   | Làm mới Access Token (xoay vòng Refresh Token qua Cookie) |
| POST   | `/auth/logout`     | SV/GV/AD | Đăng xuất (thu hồi refresh token và xóa cookie)           |
| POST   | `/auth/change-password` | SV/GV/AD | Đổi mật khẩu (`currentPassword`, `newPassword`); thu hồi mọi phiên cũ |
| GET    | `/auth/me`         | SV/GV/AD | Lấy tài khoản hiện tại                                    |
| GET    | `/accounts/me`     | SV/GV/AD | Lấy tài khoản hiện tại                                    |
| GET    | `/accounts`        | AD       | Danh sách tài khoản                                       |
| GET    | `/accounts/{matk}` | AD       | Chi tiết tài khoản                                        |
| POST   | `/accounts`        | AD       | Tạo tài khoản                                             |
| PUT    | `/accounts/{matk}` | AD       | Cập nhật tài khoản                                        |
| DELETE | `/accounts/{matk}` | AD       | Soft delete tài khoản                                     |


### 2. Module sinh viên

| Method | Endpoint                     | Role  | Description                      |
| ------ | ---------------------------- | ----- | -------------------------------- |
| GET    | `/students/me`               | SV    | Hồ sơ sinh viên hiện tại kèm CPA, điểm TB hệ 10, tín chỉ tích lũy, xếp loại |
| PUT    | `/students/me`               | SV    | Cập nhật hồ sơ cá nhân (`hoten`, `ngay_sinh`, `gioi_tinh`, `email`, `khoa`, `lop`, `chuong_trinh`, `truong`, `trang_thai`; giữ cố định `masv`, `username`, `cpa`) |
| GET    | `/students/me/grades`        | SV    | Xem toàn bộ điểm                 |
| POST   | `/students/me/grades/simulate` | SV  | Dự đoán điểm giả định & tác động GPA/CPA (FR-06, không lưu DB) |
| GET    | `/students/me/grades/{malh}` | SV    | Xem điểm một lớp                 |
| PUT    | `/students/me/grades/{malh}` | SV    | Tự ghi điểm QT/CK của lớp mình học |
| DELETE | `/students/me/grades/{malh}` | SV    | Xóa điểm của bản thân            |
| GET    | `/students/me/gpa`           | SV    | GPA theo học kỳ                  |
| GET    | `/students/me/cpa`           | SV    | CPA hiện tại                     |
| GET    | `/students/me/stats`         | SV    | Thống kê tổng quan học tập sinh viên |
| GET    | `/students/me/schedule`      | SV    | Thời khóa biểu                   |
| GET    | `/students/me/classes`       | SV    | Các lớp đang tham gia            |
| POST   | `/students/me/classes`       | SV    | Tự tạo và ghi danh lớp học phần (kèm `trongso_qt`, tín chỉ, học kỳ, `lichHoc`) |
| PUT    | `/students/me/classes/{malh}` | SV   | Cập nhật lớp mình đang học (`trongso_qt`, học kỳ, tín chỉ, tên môn, `lichHoc`) |
| DELETE | `/students/me/classes/{malh}` | SV   | Bỏ môn học khỏi danh sách (giữ điểm) |
| GET    | `/students`                  | GV/AD | Danh sách sinh viên              |
| GET    | `/students/{masv}`           | GV/AD | Chi tiết sinh viên               |
| POST   | `/students`                  | AD    | Tạo sinh viên                    |
| PUT    | `/students/{masv}`           | AD    | Cập nhật sinh viên               |
| DELETE | `/students/{masv}`           | AD    | Xóa/disable sinh viên            |


### 3. Module học phần

| Method | Endpoint          | Role     | Description        |
| ------ | ----------------- | -------- | ------------------ |
| GET    | `/courses`        | SV/GV/AD | Danh sách học phần |
| GET    | `/courses/{mahp}` | SV/GV/AD | Chi tiết học phần  |
| POST   | `/courses`        | AD       | Tạo học phần       |
| PUT    | `/courses/{mahp}` | AD       | Cập nhật học phần  |
| DELETE | `/courses/{mahp}` | AD       | Xóa học phần       |


### 4. Module lớp học

| Method | Endpoint                                     | Role     | Description         |
| ------ | -------------------------------------------- | -------- | ------------------- |
| GET    | `/classes`                                   | SV/GV/AD | Lớp của người gọi (xem Phạm vi lớp) |
| GET    | `/classes/{malh}`                            | SV/GV/AD | Chi tiết lớp        |
| POST   | `/classes`                                   | AD       | Tạo lớp             |
| PUT    | `/classes/{malh}`                            | AD       | Cập nhật lớp        |
| DELETE | `/classes/{malh}`                            | AD       | Xóa lớp             |
| GET    | `/classes/{malh}/students`                   | Theo lớp | Danh sách sinh viên |
| POST   | `/classes/{malh}/students/{masv}`            | AD       | Thêm SV vào lớp     |
| DELETE | `/classes/{malh}/students/{masv}`            | AD       | Xóa SV khỏi lớp     |
| GET    | `/classes/{malh}/lecturers`                  | SV/GV/AD | Danh sách GV        |
| POST   | `/classes/{malh}/lecturers/{magv}`           | AD       | Gán GV vào lớp      |
| DELETE | `/classes/{malh}/lecturers/{magv}`           | AD       | Bỏ GV khỏi lớp      |
| GET    | `/classes/{malh}/teaching-assistants`        | Theo lớp | Danh sách trợ giảng |
| POST   | `/classes/{malh}/teaching-assistants/{masv}` | AD       | Gán trợ giảng       |
| DELETE | `/classes/{malh}/teaching-assistants/{masv}` | AD       | Bỏ trợ giảng        |


#### Phạm vi lớp (FR-03)

- `mahp` là **học phần** (môn trong chương trình); `malh` là **một lớp** của học phần đó trong một học kỳ. `malop` chỉ duy nhất trong một `hoc_ky`.
- Mọi endpoint lớp và học phần yêu cầu Access Token.
- `GET /classes`: SV thấy lớp mình học hoặc làm trợ giảng, GV thấy lớp phụ trách, AD thấy tất cả. `/classes/{malh}/...` ngoài phạm vi trả `403`.
- Danh sách sinh viên, trợ giảng: AD và GV phụ trách lớp (quy tắc trong `canViewRoster`).
- Điểm và bài tập của lớp: GV chỉ thao tác trên lớp mình phụ trách.

#### Thêm, cập nhật và bỏ môn học (FR-03)

- Sinh viên tự thêm môn học bằng `POST /students/me/classes` (tự tạo `hoc_phan` nếu mã chưa có, mở `lop_hoc` với `trongso_qt` 0..1, học kỳ, số tín chỉ và ghi danh ngay), bỏ bằng `DELETE /students/me/classes/{malh}`. Không có đăng ký vào lớp có sẵn; chỉ AD thêm được sinh viên vào lớp qua `POST /classes/{malh}/students/{masv}`.
- Sinh viên đang học lớp `:malh` có thể cập nhật `trongso_qt`, học kỳ, loại lớp và thông tin môn qua `PUT /students/me/classes/{malh}` (không đổi `mahp` của lớp đã tạo).
- `lichHoc` (tùy chọn, tối đa 10 buổi) dùng cùng định dạng với `POST /classes/{malh}/schedule`. Khi `PUT`: không gửi = giữ lịch cũ, mảng rỗng = xóa lịch, có phần tử = thay toàn bộ. Trùng lịch môn khác của chính sinh viên trả `409`; không so trùng phòng. Lớp có sinh viên khác thì không sửa được lịch (`403`).
- `sv_lh` là thành viên hiện tại, `dang_ky_lop` giữ lịch sử (`DangHoc` / `DaHuy`). Lỗi: `404` lớp không tồn tại hoặc không tham gia, `403` sửa lớp mình không tham gia, `409` đã ở trong lớp hoặc đã đăng ký lớp khác cùng học phần, cùng loại, cùng học kỳ.

#### Ràng buộc và soft delete

- `UNIQUE(malop, hoc_ky)`, tính cả lớp đã xóa mềm (`409`).
- `malhLt` phải là lớp khác, cùng học phần và học kỳ; `trongsoQt` trong khoảng 0..1 (`400`).
- Không đổi được `mahp` của lớp đã tạo.
- Xóa học phần/lớp chỉ ghi `deleted_at`, `deleted_by`. Điểm, đăng ký, bài tập giữ nguyên.

### 5. Module điểm

> **Quyết định phạm vi**: Hệ thống quản lý điểm học tập cá nhân cho sinh viên (`SV`). Đã loại bỏ các API chấm/xem/xóa điểm của vai trò `GV` và `AD`; chỉ chính sinh viên sở hữu tài khoản (`req.user.matk`) được đọc, ghi, xóa và mô phỏng điểm của mình.

| Method | Endpoint                        | Role  | Description               |
| ------ | ------------------------------- | ----- | ------------------------- |
| GET    | `/students/me/grades`           | SV    | Điểm của bản thân         |
| POST   | `/students/me/grades/simulate`  | SV    | Tính thử điểm giả định GPA/CPA (không ghi vào điểm thật) |
| GET    | `/students/me/grades/{malh}`    | SV    | Điểm của bản thân ở một lớp |
| PUT    | `/students/me/grades/{malh}`    | SV    | Tự ghi điểm QT/CK (`POST` tương đương) |
| DELETE | `/students/me/grades/{malh}`    | SV    | Xóa điểm của bản thân     |
| GET    | `/students/me/gpa?semester=`    | SV    | GPA một kỳ và GPA từng kỳ |
| GET    | `/students/me/cpa`              | SV    | CPA tích lũy              |

#### Quy tắc tính điểm

Theo Quy chế đào tạo ĐHBK Hà Nội, QĐ 4600/QĐ-ĐHBK (2023), Điều 5, 7, 12. Mã nguồn duy nhất: `backend/src/shared/grading.ts`, dùng chung cho server và web.

- Điểm HP = QT × `trongso_qt` + CK × (1 − `trongso_qt`), làm tròn nửa lên 1 chữ số.
- Một đầu điểm dưới 3 (điểm liệt) thì điểm HP là F. Đạt từ D trở lên.
- Thiếu đầu điểm có trọng số lớn hơn 0: điểm chữ `X`, `diemHpSo`/`diemHp4` là `null`, không tính GPA/CPA.

| Thang 10 | 9,5–10 | 8,5–9,4 | 8,0–8,4 | 7,0–7,9 | 6,5–6,9 | 5,5–6,4 | 5,0–5,4 | 4,0–4,9 | < 4,0 |
| -------- | ------ | ------- | ------- | ------- | ------- | ------- | ------- | ------- | ----- |
| Chữ      | A+     | A       | B+      | B       | C+      | C       | D+      | D       | F     |
| Thang 4  | 4      | 4       | 3,5     | 3       | 2,5     | 2       | 1,5     | 1       | 0     |

- GPA/CPA = trung bình thang 4 theo tín chỉ, làm tròn 2 chữ số. Học phần F tính 0 điểm.
- Học lại / học cải thiện: chỉ tính lần cao nhất của mỗi mã học phần.
- Kỳ hè (mã kết thúc bằng `3`) được tính vào kỳ chính kế tiếp (`20253` → `20261`).
- Không tính: mã học phần bắt đầu bằng `PE`, `MIL`, `FL1` (thể chất, quốc phòng, ngoại ngữ cơ bản).
- `gpa10` chỉ để tham khảo. Xếp loại theo thang 4: Kém < 1,0 ≤ Yếu < 2,0 ≤ Trung bình < 2,5 ≤ Khá < 3,2 ≤ Giỏi < 3,6 ≤ Xuất sắc.
- Chưa hỗ trợ: các điểm I, R, P, W, K; ngưỡng riêng của học phần tốt nghiệp (liệt < 5, đạt từ C); phân biệt học phần ngoài chương trình đào tạo.

#### Ghi điểm, audit và phân quyền

- Body: `{ "diemQt": 8.5, "diemCk": null }` (chấp nhận `diem_qt`/`diem_ck`). Số từ 0 đến 10, bước 0,5; `null` xóa trắng đầu điểm; trường không gửi được giữ nguyên; phải có ít nhất một trường (`400`).
- Chỉ ghi được cho lớp mà sinh viên đang tham gia, hoặc sửa dòng điểm đã có (`403`). Xóa dòng không tồn tại trả `404`.
- Mọi endpoint điểm yêu cầu role `SV` và luôn định danh `masv` từ `req.user.matk` trong Access Token (không nhận `masv` từ client, không có API GV/AD truy cập bảng điểm).
- Audit thời gian trên bảng `diem`: lưu `created_at` khi tạo dòng điểm lần đầu và tự động cập nhật `updated_at` mỗi lần sửa điểm; trả về dưới dạng ISO 8601 (`createdAt`, `updatedAt`). Không lưu `updated_by` vì chỉ chính SV sở hữu mới được thao tác.

#### GPA, CPA và mô phỏng

- `GET /students/me/gpa`: `semester` là mã 5 chữ số; bỏ trống = kỳ gần nhất có điểm. Trả `{ semester, gpa4, gpa10, totalCredits, passedCredits, failedCredits, standing, semesters[] }`.
- `GET /students/me/cpa`: `{ masv, cpa, gpa10, totalCredits, totalAccumulatedCredits, failedCredits, standing }`; tính trực tiếp từ bảng `diem`, không dùng cột `sinh_vien.cpa`.
- `POST /students/me/grades/simulate`: chỉ đọc, không ghi; điểm giả định 0..10 (không bắt buộc bước 0,5).


### 6. Module lịch học

| Method | Endpoint                     | Role     | Description                         |
| ------ | ---------------------------- | -------- | ----------------------------------- |
| GET    | `/students/me/schedule`      | SV       | Lịch học                            |
| GET    | `/students/{masv}/schedule`  | AD       | Lịch học của SV                     |
| GET    | `/classes/{malh}/schedule`   | Theo lớp | Lịch của lớp                        |
| POST   | `/classes/{malh}/schedule`   | AD       | Tạo lịch                            |
| GET    | `/schedules`                 | SV/GV/AD | Lịch các lớp người gọi được thấy    |
| GET    | `/schedules/{malichhoc}`     | SV/GV/AD | Một buổi học (ngoài phạm vi: `404`) |
| PUT    | `/schedules/{malichhoc}`     | AD       | Cập nhật lịch (gửi một phần được)   |
| DELETE | `/schedules/{malichhoc}`     | AD       | Xóa lịch                            |
| GET    | `/semesters`                 | SV/GV/AD | Ngày bắt đầu và số tuần mỗi học kỳ  |
| PUT    | `/semesters/{hocKy}`         | AD       | Tạo/sửa học kỳ                      |

`/schedule` là bí danh của `/schedules`. Mọi endpoint yêu cầu Access Token. Giảng viên không xem được thời khóa biểu của sinh viên. Các API danh sách nhận `?semester=20261`.

#### Cách biểu diễn lịch

- `ngayTrongTuan`: 2 (Thứ Hai) đến 8 (Chủ nhật). `tietBatDau`, `tietKetThuc`: 1..12, tiết kết thúc không trước tiết bắt đầu.
- `diaDiem` bắt buộc (tối đa 20 ký tự); `phongHoc` tùy chọn (tối đa 50). Cả hai chỉ gồm chữ, số, khoảng trắng và `. - _ / ( )`.
- `tuanHoc`: mảng số tuần của học kỳ; mảng rỗng = học mọi tuần.
- Học kỳ: `ngayBatDau` là Thứ Hai của tuần 1, `soTuan` từ 1 đến 30. Ngày giờ tính theo `Asia/Ho_Chi_Minh` (UTC+7).

#### Trùng lịch (`409`)

Hai buổi trùng khi cùng học kỳ, cùng thứ, giao nhau về tiết và về tuần. Hệ thống từ chối khi:

- tạo/sửa buổi học (hoặc đổi học kỳ của lớp) làm trùng trong cùng lớp, trùng phòng, trùng giảng viên hoặc trùng sinh viên;
- thêm sinh viên (kể cả tự đăng ký) hoặc giảng viên vào lớp có buổi trùng với lịch hiện có của họ;
- giảm `soTuan` thấp hơn tuần đã có lịch.

Buổi chưa xếp phòng hoặc học trực tuyến (`ONLINE`, `TEAMS`, `ZOOM`) không tính trùng phòng. Trợ giảng chưa được xét.

### 7. Module bài tập và chia nhóm (FR-08)

> **Quyết định phạm vi**: Gỡ quyền `GV`/`AD` ở module này; mọi endpoint yêu cầu Access Token role `SV` và giới hạn chặt trong các lớp sinh viên đang học (`sv_lh`).

| Method | Endpoint                            | Role | Description                                                             |
| ------ | ----------------------------------- | ---- | ----------------------------------------------------------------------- |
| GET    | `/assignments`                      | SV   | Danh sách bài tập thuộc các lớp SV đang học (`malh`, `status`, `priority`, `overdue`, `search`) |
| POST   | `/assignments`                      | SV   | Tạo bài tập gắn theo `malh` bắt buộc (lưu `nguoi_tao = matk`)           |
| GET    | `/classes/{malh}/assignments`       | SV   | Danh sách bài tập của một lớp SV đang học (`403` nếu ngoài lớp)         |
| POST   | `/classes/{malh}/assignments`       | SV   | Tạo bài tập trực tiếp trên lớp `:malh` SV đang học                      |
| GET    | `/assignments/{mabt}`               | SV   | Chi tiết bài tập kèm tiến độ cá nhân                                    |
| PUT    | `/assignments/{mabt}`               | SV   | Cập nhật nội dung & hạn nộp (chỉ `nguoi_tao === matk`, ngược lại `403`) |
| PATCH  | `/assignments/{mabt}/status`        | SV   | Cập nhật tiến độ cá nhân (`status`: `pending`/`in_progress`/`completed`, `priority`, `estimatedHours`) |
| PATCH  | `/assignments/{mabt}/toggle-status` | SV   | Đảo nhanh trạng thái cá nhân `completed` ↔ `pending`                    |
| DELETE | `/assignments/{mabt}`               | SV   | Xóa mềm bài tập (chỉ `nguoi_tao === matk`, ngược lại `403`)             |
| GET    | `/assignments/{mabt}/groups`        | SV   | Danh sách nhóm của bài tập (`403` nếu ngoài lớp)                        |
| POST   | `/assignments/{mabt}/groups`        | SV   | Tạo nhóm mới kèm `deTai`, tự động thêm người gọi làm thành viên đầu tiên |
| GET    | `/groups/{manhom}`                  | SV   | Chi tiết nhóm và danh sách thành viên                                   |
| PUT    | `/groups/{manhom}`                  | SV   | Sửa đề tài nhóm (chỉ thành viên hiện tại của nhóm, ngược lại `403`)     |
| DELETE | `/groups/{manhom}`                  | SV   | Xóa mềm nhóm khi người gọi là thành viên duy nhất còn lại (`409` nếu còn TV khác) |
| GET    | `/groups/{manhom}/members`          | SV   | Danh sách thành viên nhóm                                               |
| POST   | `/groups/{manhom}/members/{masv}`   | SV   | Tự tham gia nhóm (`:masv` bắt buộc khớp token, chặn thêm SV khác `403`, chặn 2 nhóm/bài tập `409`) |
| DELETE | `/groups/{manhom}/members/{masv}`   | SV   | Tự rời nhóm (`:masv` khớp token; nếu nhóm trống thành viên sẽ tự xóa mềm) |

#### Quy ước Deadline, Timezone & Tiến độ cá nhân

- `bai_tap.deadline` lưu chuẩn `TIMESTAMPTZ` (UTC, trả về dạng ISO 8601). Nếu client gửi chuỗi cục bộ `YYYY-MM-DDTHH:mm` không kèm offset, server diễn giải theo `cau_hinh_nhac_nho.timezone` của tài khoản (mặc định `Asia/Ho_Chi_Minh`).
- Tiến độ `trang_thai` (`pending`, `in_progress`, `completed`), `muc_do_uu_tien` (`low`, `medium`, `high`) và `so_gio_du_kien` lưu riêng từng sinh viên ở bảng `bai_tap_sinh_vien`: hai sinh viên cùng lớp đánh dấu hoàn thành hoàn toàn độc lập.
- Bài tập có `now > deadline` và `status !== 'completed'` được gắn cờ `isOverdue: true` mà vẫn giữ nguyên `pending` / `in_progress`.


### 8. Module hoạt động ngoại khóa & điểm rèn luyện (DRL)

| Method | Endpoint                           | Role     | Description                                                     |
| ------ | ---------------------------------- | -------- | --------------------------------------------------------------- |
| GET    | `/activities`                      | SV/GV/AD | Danh sách hoạt động (`category`, `registeredOnly`, `missingOnly`) |
| POST   | `/activities/{id}/toggle`          | SV       | Đăng ký / Hủy đăng ký (không hủy được khi đã xác nhận tham gia) |
| POST   | `/activities/{id}/attendance/{masv}` | GV/AD  | Xác nhận sinh viên đã tham gia                                  |
| GET    | `/activities/drl-summary`          | SV       | Điểm rèn luyện hiện tại, dự kiến và trạng thái từng tiêu chí (`semester`, vd `20261`) |

Hoạt động và trạng thái tham gia lưu ở các bảng `hoat_dong`, `hoat_dong_tieu_chi`, `tham_gia_hoat_dong` (cài đặt: `npm run db:migrate`, dữ liệu mẫu: `npm run db:seed:activities`, hoạt động thật đang diễn ra từ CTSV: `npm run db:import:ctsv -- --env <file .env chứa token CTSV>`; thêm `--recent 20` để lấy 20 hoạt động mới nhất, kể cả đã kết thúc; chạy lại không tạo bản trùng, nội dung nhập từ CTSV ghi đè chỉnh sửa tay). Khi chưa có CSDL hoặc chưa migrate, backend dùng bộ nhớ tạm.

Quy tắc tính điểm (khung tiêu chí từ học kỳ 2026-1, `backend/src/data/drlCriteria.ts`):

- Chỉ hoạt động **đã được xác nhận tham gia** mới tính vào `totalDrl`; hoạt động mới đăng ký chỉ tính vào `projectedDrl`.
- Mỗi tiêu chí tính một lần, áp điểm trần theo nhóm, theo phần và tổng 100.
- `gain` là số điểm tăng thêm nếu đăng ký hoạt động đó; `missingOnly=true` chỉ trả hoạt động có `gain > 0`.

### 9. Module tài liệu học tập

| Method | Endpoint | Role | Description |
| ------ | -------- | ---- | ----------- |
| GET | `/documents` | Chủ sở hữu | Danh sách (`search`, `malh`, `matm`; `matm=none` là chưa phân loại) |
| GET | `/documents/folders` | Chủ sở hữu | Thư mục kèm số tài liệu |
| POST | `/documents/folders` | Đã đăng nhập | Tạo thư mục `{ ten }` (409 nếu trùng tên) |
| PATCH | `/documents/folders/{matm}` | Chủ sở hữu | Đổi tên thư mục |
| DELETE | `/documents/folders/{matm}` | Chủ sở hữu | Xóa thư mục; tài liệu bên trong được giữ lại |
| POST | `/documents?filename=&ten=&moTa=&malh=&matm=` | Đã đăng nhập | Tải lên; body là nội dung file, `Content-Type: application/octet-stream` |
| GET | `/documents/{matl}` | Chủ sở hữu | Thông tin và lịch sử phiên bản |
| PATCH | `/documents/{matl}` | Chủ sở hữu | Đổi `ten`, `moTa`, `malh`, `matm` (chỉ trường được gửi) |
| DELETE | `/documents/{matl}` | Chủ sở hữu | Xóa mềm |
| POST | `/documents/{matl}/versions?filename=` | Chủ sở hữu | Thêm phiên bản mới |
| GET | `/documents/{matl}/download?version=` | Chủ sở hữu | Tải file (mặc định bản mới nhất) |

- Tài liệu là của riêng người tải lên. Người khác, kể cả AD, nhận 404.
- Chấp nhận pdf, doc(x), xls(x), ppt(x), txt, md, png, jpg, tối đa 10 MB. Máy chủ kiểm tra nội dung file, không chỉ đuôi file. Lỗi: 400, 413, 415.
- `malh` chỉ được là lớp mà người dùng tham gia (AD không bị giới hạn).
- File lưu ở Supabase Storage (bucket private, biến `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_BUCKET`); bảng `thu_muc`, `tai_lieu`, `tai_lieu_phien_ban` chỉ giữ metadata (cài đặt: `npm run db:migrate`).
- Thư mục chỉ có một cấp. Giao diện xem trước PDF, ảnh, txt, md qua `/download`; file Office chỉ tải xuống.
- Thiếu CSDL hoặc chưa cấu hình kho file thì trả 503, không lưu tạm vào bộ nhớ.

### 10. Module thông báo, nhắc hạn & cấu hình múi giờ (FR-09, một phần FR-10)

| Method | Endpoint                  | Role | Description                                                                 |
| ------ | ------------------------- | ---- | --------------------------------------------------------------------------- |
| GET    | `/notifications`          | SV   | Danh sách thông báo kèm `unreadCount` (`?unreadOnly=true&limit=50`)         |
| PATCH  | `/notifications/read-all` | SV   | Đánh dấu toàn bộ thông báo của bản thân là đã đọc                           |
| PATCH  | `/notifications/{matb}/read` | SV | Đánh dấu một thông báo là đã đọc (`404` nếu không thuộc tài khoản)         |
| GET    | `/notifications/settings` | SV   | Đọc cấu hình nhắc việc & múi giờ (`remindersEnabled`, `leadHours`, `remindOverdue`, `remindActivities`, `timezone`) |
| PUT    | `/notifications/settings` | SV   | Cập nhật bật/tắt nhắc việc, các mốc giờ trước hạn (`1..720`) và múi giờ IANA |

- Bộ định thời (`backend/src/services/reminder.scheduler.ts`) chạy định kỳ trên máy chủ và đồng bộ khi mở hộp thư:
  - Nhắc trước hạn theo các mốc `leadHours` (mặc định `[72, 24, 3]`) và cảnh báo `deadline_overdue` cho bài tập chưa `completed` thuộc lớp sinh viên đang học (FR-09).
  - Nhắc các hoạt động ngoại khóa đã đăng ký (`DangKy`) sắp diễn ra (`activity_upcoming`, một phần FR-10).
  - Bỏ qua bài tập đã hoàn thành, đã xóa mềm hoặc khi sinh viên tắt `remindersEnabled = false`.
  - Chống gửi trùng tuyệt đối qua ràng buộc `UNIQUE (matk, dedupe_key)` trên bảng `thong_bao`.

### 11. Module trợ lý học tập AI

Dùng DeepSeek API, cấu hình bằng `DEEPSEEK_API_KEY`, `DEEPSEEK_BASE_URL`, `DEEPSEEK_MODEL`, `AI_RATE_LIMIT_MAX` trong `backend/.env`. Yêu cầu Bearer token với mọi vai trò.

| Method | Endpoint | Mô tả |
| --- | --- | --- |
| POST | `/ai/chat` | Trả lời một lần: `{ "reply": "..." }` |
| POST | `/ai/chat/stream` | Trả lời dạng SSE: `{ "content" }` nhiều lần, kết thúc bằng `{ "done": true }` hoặc `{ "error" }` |

Body: `{ "message": string (tối đa 2000 ký tự), "history"?: [{ "role": "user" | "assistant", "content": string }] (tối đa 10) }`.

Backend tự lấy lịch học, lớp, bài tập, điểm, ngoại khóa theo tài khoản trong token; mọi dữ liệu cá nhân do client gửi kèm đều bị bỏ qua. Mã lỗi: 400 (đầu vào sai), 401, 429 (quá giới hạn câu hỏi), 502/503 (DeepSeek lỗi hoặc chưa cấu hình).
