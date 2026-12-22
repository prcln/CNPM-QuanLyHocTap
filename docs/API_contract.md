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
   - Tất cả các endpoint cá nhân (`/students/me/*`, `/lecturers/me/*`, `/accounts/me`) bắt buộc định danh dựa trên `req.user.matk` lấy từ token đã xác thực; **không tin tưởng** và không cho phép can thiệp `masv`/`matk` gửi từ client.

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
| GET    | `/students/me`               | SV    | Thông tin sinh viên hiện tại     |
| PUT    | `/students/me`               | SV    | Cập nhật thông tin được phép sửa |
| GET    | `/students/me/grades`        | SV    | Xem toàn bộ điểm                 |
| POST   | `/students/me/grades/simulate` | SV  | Dự đoán điểm giả định & tác động GPA/CPA (FR-06, không lưu DB) |
| GET    | `/students/me/grades/{malh}` | SV    | Xem điểm một lớp                 |
| PUT    | `/students/me/grades/{malh}` | SV    | Cập nhật điểm một lớp (tự tính tổng kết, chữ, hệ 4) |
| GET    | `/students/me/gpa`           | SV    | GPA theo học kỳ                  |
| GET    | `/students/me/cpa`           | SV    | CPA hiện tại                     |
| GET    | `/students/me/stats`         | SV    | Thống kê tổng quan học tập sinh viên |
| GET    | `/students/me/schedule`      | SV    | Thời khóa biểu                   |
| GET    | `/students/me/classes`       | SV    | Các lớp đang tham gia            |
| GET    | `/students`                  | GV/AD | Danh sách sinh viên              |
| GET    | `/students/{masv}`           | GV/AD | Chi tiết sinh viên               |
| POST   | `/students`                  | AD    | Tạo sinh viên                    |
| PUT    | `/students/{masv}`           | AD    | Cập nhật sinh viên               |
| DELETE | `/students/{masv}`           | AD    | Xóa/disable sinh viên            |


### 3. Module giảng viên

| Method | Endpoint                 | Role | Description                      |
| ------ | ------------------------ | ---- | -------------------------------- |
| GET    | `/lecturers/me`          | GV   | Thông tin giảng viên hiện tại    |
| PUT    | `/lecturers/me`          | GV   | Cập nhật thông tin được phép sửa |
| GET    | `/lecturers/me/classes`  | GV   | Các lớp đang phụ trách           |
| GET    | `/lecturers/me/schedule` | GV   | Thời khóa biểu                   |
| GET    | `/lecturers`             | AD   | Danh sách giảng viên             |
| GET    | `/lecturers/{magv}`      | AD   | Chi tiết giảng viên              |
| POST   | `/lecturers`             | AD   | Tạo giảng viên                   |
| PUT    | `/lecturers/{magv}`      | AD   | Cập nhật giảng viên              |
| DELETE | `/lecturers/{magv}`      | AD   | Xóa/disable giảng viên           |


### 4. Module học phần

| Method | Endpoint          | Role     | Description        |
| ------ | ----------------- | -------- | ------------------ |
| GET    | `/courses`        | SV/GV/AD | Danh sách học phần |
| GET    | `/courses/{mahp}` | SV/GV/AD | Chi tiết học phần  |
| POST   | `/courses`        | AD       | Tạo học phần       |
| PUT    | `/courses/{mahp}` | AD       | Cập nhật học phần  |
| DELETE | `/courses/{mahp}` | AD       | Xóa học phần       |


### 5. Module lớp học

| Method | Endpoint                                     | Role     | Description         |
| ------ | -------------------------------------------- | -------- | ------------------- |
| GET    | `/classes`                                   | SV/GV/AD | Lớp của người gọi (xem Phạm vi lớp) |
| GET    | `/classes/open`                              | SV/GV/AD | Danh mục lớp đang mở để đăng ký |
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
- `GET /classes/open` chỉ trả thông tin lớp (không có thành viên, điểm) để sinh viên đăng ký.
- Danh sách sinh viên, trợ giảng: AD và GV phụ trách lớp (quy tắc trong `canViewRoster`).
- Điểm và bài tập của lớp: GV chỉ thao tác trên lớp mình phụ trách.

#### Đăng ký / hủy lớp (MVP)

Sinh viên tự đăng ký bằng `POST /students/me/classes/{malh}`, hủy bằng `DELETE`. AD cũng thêm/bớt được qua `/classes/{malh}/students/{masv}`. `sv_lh` là thành viên hiện tại, `dang_ky_lop` giữ lịch sử (`DangHoc` / `DaHuy`). Lỗi: `404` lớp không tồn tại hoặc không tham gia, `409` đã ở trong lớp hoặc đã đăng ký lớp khác cùng học phần, cùng loại, cùng học kỳ.

#### Ràng buộc và soft delete

- `UNIQUE(malop, hoc_ky)`, tính cả lớp đã xóa mềm (`409`).
- `malhLt` phải là lớp khác, cùng học phần và học kỳ; `trongsoQt` trong khoảng 0..1 (`400`).
- Không đổi được `mahp` của lớp đã tạo.
- Xóa học phần/lớp chỉ ghi `deleted_at`, `deleted_by`. Điểm, đăng ký, bài tập giữ nguyên; AD vẫn đọc được `/classes/{malh}/grades` của lớp đã xóa.

### 6. Module điểm

| Method | Endpoint                        | Role  | Description               |
| ------ | ------------------------------- | ----- | ------------------------- |
| GET    | `/students/me/grades`           | SV    | Điểm của bản thân         |
| POST   | `/students/me/grades/simulate`  | SV    | Tính thử điểm giả định GPA/CPA (không ghi vào điểm thật) |
| PUT    | `/students/me/grades/{malh}`    | SV    | Cập nhật điểm của bản thân theo lớp (HUST) |
| GET    | `/students/{masv}/grades`       | GV/AD | Điểm của sinh viên        |
| GET    | `/classes/{malh}/grades`        | GV/AD | Bảng điểm của lớp         |
| GET    | `/classes/{malh}/grades/{masv}` | GV/AD | Điểm của một SV trong lớp |
| POST   | `/classes/{malh}/grades`        | GV/AD | Nhập điểm                 |
| PUT    | `/classes/{malh}/grades/{masv}` | GV/AD | Cập nhật điểm             |
| DELETE | `/classes/{malh}/grades/{masv}` | AD    | Xóa điểm                  |


### 7. Module lịch học

| Method | Endpoint                     | Role     | Description     |
| ------ | ---------------------------- | -------- | --------------- |
| GET    | `/students/me/schedule`      | SV       | Lịch học        |
| GET    | `/students/{masv}/schedule`  | GV/AD    | Lịch học của SV |
| GET    | `/lecturers/me/schedule`     | GV       | Lịch giảng dạy  |
| GET    | `/lecturers/{magv}/schedule` | AD       | Lịch giảng dạy  |
| GET    | `/classes/{malh}/schedule`   | SV/GV/AD | Lịch của lớp    |
| POST   | `/classes/{malh}/schedule`   | AD       | Tạo lịch        |
| PUT    | `/schedule/{malichhoc}`      | AD       | Cập nhật lịch   |
| DELETE | `/schedule/{malichhoc}`      | AD       | Xóa lịch        |


### 8. Module bài tập và chia nhóm

| Method | Endpoint                          | Role     | Description                                           |
| ------ | --------------------------------- | -------- | ----------------------------------------------------- |
| GET    | `/assignments`                    | SV/GV/AD | Danh sách tất cả bài tập (hỗ trợ filter malh, search) |
| POST   | `/assignments`                    | SV/GV/AD | Tạo bài tập trực tiếp (kèm malh trong body)           |
| GET    | `/classes/{malh}/assignments`     | SV/GV/AD | Danh sách bài tập theo lớp                            |
| GET    | `/assignments/{mabt}`             | SV/GV/AD | Chi tiết bài tập                                      |
| POST   | `/classes/{malh}/assignments`     | GV/AD    | Tạo bài tập theo lớp                                  |
| PUT    | `/assignments/{mabt}`             | SV/GV/AD | Cập nhật bài tập                                      |
| PATCH  | `/assignments/{mabt}/toggle-status` | SV/GV/AD | Đảo trạng thái hoàn thành bài tập (completed / pending) |
| DELETE | `/assignments/{mabt}`             | SV/GV/AD | Xóa bài tập                                           |
| GET    | `/assignments/{mabt}/groups`      | SV/GV/AD | Danh sách nhóm                                        |
| GET    | `/groups/{manhom}`                | SV/GV/AD | Chi tiết nhóm     |
| POST   | `/assignments/{mabt}/groups`      | SV/GV/AD | Tạo nhóm          |
| PUT    | `/groups/{manhom}`                | SV/GV/AD | Cập nhật nhóm     |
| DELETE | `/groups/{manhom}`                | GV/AD    | Xóa nhóm          |
| GET    | `/groups/{manhom}/members`        | SV/GV/AD | Thành viên nhóm   |
| POST   | `/groups/{manhom}/members/{masv}` | SV/GV/AD | Thêm SV vào nhóm  |
| DELETE | `/groups/{manhom}/members/{masv}` | SV/GV/AD | Xóa SV khỏi nhóm  |


### 9. Module hoạt động ngoại khóa & điểm rèn luyện (DRL)

| Method | Endpoint                           | Role     | Description                                                     |
| ------ | ---------------------------------- | -------- | --------------------------------------------------------------- |
| GET    | `/activities`                      | SV/GV/AD | Danh sách hoạt động (`category`, `registeredOnly`, `missingOnly`) |
| POST   | `/activities/{id}/toggle`          | SV       | Đăng ký / Hủy đăng ký (không hủy được khi đã xác nhận tham gia) |
| POST   | `/activities/{id}/attendance/{masv}` | GV/AD  | Xác nhận sinh viên đã tham gia                                  |
| GET    | `/activities/drl-summary`          | SV       | Điểm rèn luyện hiện tại, dự kiến và trạng thái từng tiêu chí    |

Hoạt động và trạng thái tham gia lưu ở các bảng `hoat_dong`, `hoat_dong_tieu_chi`, `tham_gia_hoat_dong` (cài đặt: `npm run db:migrate`, dữ liệu mẫu: `npm run db:seed:activities`). Khi chưa có CSDL hoặc chưa migrate, backend dùng bộ nhớ tạm.

Quy tắc tính điểm (khung tiêu chí từ học kỳ 2026-1, `backend/src/data/drlCriteria.ts`):

- Chỉ hoạt động **đã được xác nhận tham gia** mới tính vào `totalDrl`; hoạt động mới đăng ký chỉ tính vào `projectedDrl`.
- Mỗi tiêu chí tính một lần, áp điểm trần theo nhóm, theo phần và tổng 100.
- `gain` là số điểm tăng thêm nếu đăng ký hoạt động đó; `missingOnly=true` chỉ trả hoạt động có `gain > 0`.

### 10. Module tài liệu học tập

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

### 11. Module trợ lý học tập AI

Dùng DeepSeek API, cấu hình bằng `DEEPSEEK_API_KEY`, `DEEPSEEK_BASE_URL`, `DEEPSEEK_MODEL`, `AI_RATE_LIMIT_MAX` trong `backend/.env`. Yêu cầu Bearer token với mọi vai trò.

| Method | Endpoint | Mô tả |
| --- | --- | --- |
| POST | `/ai/chat` | Trả lời một lần: `{ "reply": "..." }` |
| POST | `/ai/chat/stream` | Trả lời dạng SSE: `{ "content" }` nhiều lần, kết thúc bằng `{ "done": true }` hoặc `{ "error" }` |

Body: `{ "message": string (tối đa 2000 ký tự), "history"?: [{ "role": "user" | "assistant", "content": string }] (tối đa 10) }`.

Backend tự lấy lịch học, lớp, bài tập, điểm, ngoại khóa theo tài khoản trong token; mọi dữ liệu cá nhân do client gửi kèm đều bị bỏ qua. Mã lỗi: 400 (đầu vào sai), 401, 429 (quá giới hạn câu hỏi), 502/503 (DeepSeek lỗi hoặc chưa cấu hình).
