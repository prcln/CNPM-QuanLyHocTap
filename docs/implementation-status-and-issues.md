# Đánh giá tiến độ triển khai QLHT

## 1. Phạm vi và cách đánh giá

Tài liệu này đối chiếu mã nguồn hiện tại với:

- Đặc tả nghiệp vụ tại [`business_analysis.md`](./business_analysis.md).
- Hợp đồng API tại [`API_contract.md`](./API_contract.md).
- Mô hình dữ liệu tại [`erd_pseudo_code.dbml`](./erd_pseudo_code.dbml).

Đây là đánh giá tại thời điểm kiểm tra, không phải danh sách thay đổi mã nguồn. Các mã `ISSUE-*` bên dưới là mã đề xuất để tạo GitHub issue; chưa giả định chúng đã tồn tại trên GitHub.

## 2. Tổng quan tiến độ

| Khu vực | Đánh giá | Mức hoàn thành ước tính | Nhận xét |
|---|---|---:|---|
| Giao diện sinh viên | Đã có prototype chạy được | 40% | Có dashboard, học phần, bài tập, điểm, lịch và hoạt động; dữ liệu vẫn là mock/localStorage. |
| Backend/API | Mới có khung khởi động | 5% | [`backend/src/app.ts`](../backend/src/app.ts) chỉ cấu hình Express, CORS, JSON và Swagger UI; chưa gắn router hay nghiệp vụ. |
| CSDL và persistence server | Chưa triển khai | 0% | Có DBML/ERD nhưng chưa có migration, schema chạy thật, repository hoặc kết nối CSDL. |
| Xác thực và phân quyền | Chưa triển khai | 0% | Chưa có login/logout, JWT/session, middleware hoặc kiểm tra role. |
| Tính điểm/GPA/CPA | Prototype, chưa đạt đặc tả | 25% | Có tính điểm mock nhưng công thức đang cố định 4 đầu điểm, không khớp mô hình `diem_qt`, `diem_ck`, `trongso_qt`. |
| Tài liệu học tập | Chưa triển khai | 0% | Không có model, API hoặc màn hình lưu/xem/quản lý tài liệu. |
| Nhắc deadline/thông báo | Chưa triển khai | 0% | Có đếm ngược trên UI mock, chưa có notification hoặc scheduler. |
| Hoạt động ngoại khóa | Prototype mock ngoài ERD/API | 20% | Có đăng ký và DRL mock; chưa có persistence/API và cần chốt phạm vi dữ liệu. |
| Kiểm thử và NFR | Chưa có bằng chứng đủ | 10% | Frontend và backend build thành công; chưa thấy test tự động, kiểm thử API, bảo mật, hiệu năng hoặc tương thích. |

### Các phần đang hoạt động ở mức prototype

- Frontend build thành công bằng `pnpm --dir frontend build`.
- Backend TypeScript build thành công bằng `pnpm --dir backend build`.
- Có thể xem Swagger UI tại `/api/docs` khi backend chạy.
- Frontend có các luồng mock/localStorage: CRUD học phần, CRUD bài tập, sửa điểm, xem thống kê, xem lịch, đăng ký hoạt động.
- TanStack Query đã được dùng để quản lý cache và invalidation.

### Các giới hạn quan trọng của trạng thái hiện tại

- [`frontend/src/api/studentApi.ts`](../frontend/src/api/studentApi.ts) ưu tiên gọi backend nhưng bắt lỗi rồi âm thầm fallback về mock; vì vậy UI có thể trông như đã kết nối dù API thật chưa tồn tại.
- [`frontend/src/api/client.ts`](../frontend/src/api/client.ts) mặc định dùng `mock` và health check chỉ kiểm tra Swagger UI, không chứng minh các endpoint nghiệp vụ hoạt động.
- Hợp đồng API mô tả nhiều endpoint nhưng [`backend/src`](../backend/src) hiện chỉ có `app.ts` và `server.ts`.
- Schema frontend dùng ID chuỗi và mô hình rút gọn, trong khi API/ERD dùng ID integer và các quan hệ lớp học, sinh viên, giảng viên, nhóm.

## 3. Danh sách GitHub issue đề xuất

## ISSUE-01 — Dựng nền backend, CSDL và API v1

**Ưu tiên:** P0 — blocker cho việc chuyển từ prototype sang sản phẩm.

**Trạng thái hiện tại:** Chưa triển khai.

### Cần thực hiện

- Tạo kết nối CSDL, migration và seed tối thiểu theo ERD.
- Tạo router/controller/service/repository theo các module trong [`API_contract.md`](./API_contract.md).
- Mount toàn bộ route dưới `/api/v1`; thêm `GET /health`.
- Thêm validation request, chuẩn hóa response thành công và lỗi `{code, message, details}`.
- Thêm middleware `notFound`, error handler, logging request và transaction cho các thao tác liên quan nhiều bảng.
- Cập nhật Swagger để phản ánh endpoint thực sự đã chạy, không chỉ endpoint được khai báo.
- Bổ sung script chạy backend, migration và test tích hợp.

### Tiêu chí hoàn thành

- Mỗi endpoint đã công bố có route thật, status code và schema response đúng hợp đồng.
- Có thể chạy backend với CSDL mới từ đầu bằng tài liệu hướng dẫn.
- Test API bao phủ tối thiểu các luồng CRUD chính và lỗi 400/401/403/404/409.

## ISSUE-02 — Triển khai tài khoản, đăng nhập và phân quyền

**Ưu tiên:** P0.

**Đáp ứng:** FR-01, NFR-02.

**Trạng thái hiện tại:** 0%; chưa có màn hình hoặc API auth.

### Cần thực hiện

- Implement `/auth/login`, `/auth/logout`, `/accounts/me` và các API account theo hợp đồng.
- Hash password; không trả password trong response/log.
- Chọn và ghi rõ cơ chế JWT hoặc session, vòng đời token, logout/revoke và secret qua environment.
- Implement middleware xác thực và role guard cho `SV`, `GV`, `AD`.
- Giới hạn dữ liệu theo người dùng hiện tại; không tin `masv`/`matk` lấy tùy ý từ client.
- Thêm trạng thái đăng nhập, route protection, logout và xử lý 401 ở frontend.

### Tiêu chí hoàn thành

- User chưa đăng nhập không truy cập được dữ liệu cá nhân.
- SV/GV/AD chỉ gọi được endpoint đúng quyền.
- Có test cho token thiếu/hết hạn, truy cập chéo dữ liệu và password không bị lộ.

## ISSUE-03 — Đồng bộ mô hình học phần, lớp học, sinh viên và giảng viên

**Ưu tiên:** P0.

**Đáp ứng:** FR-03 và nền tảng cho FR-04–FR-05.

**Trạng thái hiện tại:** UI học phần là mock độc lập; chưa có quản lý lớp/đăng ký thật.

### Cần thực hiện

- Map `Course`/`Assignment` frontend sang `hoc_phan`, `lop_hoc`, `sv_lh`, `gv_lh`, `teacher_assistant`.
- Implement API courses/classes/students/lecturers và các quan hệ thành viên theo [`API_contract.md`](./API_contract.md).
- Phân biệt học phần (`mahp`) với lớp học cụ thể (`malh`); không dùng `courseId` chuỗi mock thay cho hai khái niệm này.
- Implement đăng ký/hủy lớp cho sinh viên nếu đây là hành vi MVP; nếu không, ghi rõ là dữ liệu do AD nhập.
- Áp dụng soft delete đúng `deleted_at`, `deleted_by`, thay vì xóa cascade trong mock.
- Bổ sung unique/FK/check constraint theo ERD, đặc biệt lớp theo học kỳ và quan hệ `malh_lt`.

### Tiêu chí hoàn thành

- Sinh viên chỉ thấy lớp mình tham gia; giảng viên chỉ thấy lớp phụ trách.
- Xóa học phần/lớp không làm mất lịch sử điểm và dữ liệu audit.
- Frontend hiển thị dữ liệu API thật với adapter type rõ ràng.

## ISSUE-04 — Chuẩn hóa nhập điểm, tính điểm học phần, GPA và CPA

**Ưu tiên:** P0.

**Đáp ứng:** FR-03, FR-04, FR-05, FR-06, NFR-03.

**Trạng thái hiện tại:** Có sửa điểm mock và tính điểm prototype; chưa đúng mô hình nghiệp vụ.

### Phát hiện cần xử lý

- [`frontend/src/lib/score.utils.ts`](../frontend/src/lib/score.utils.ts) đang cố định trọng số chuyên cần 10%, thực hành 20%, giữa kỳ 20%, cuối kỳ 50%.
- ERD chỉ có `diem_qt`, `diem_ck` và `lop_hoc.trongso_qt`; trọng số phải lấy theo lớp học hoặc cấu hình quy chế, không hard-code trong UI.
- `GradeRecord` dùng các field không tồn tại trong bảng `diem`, và các giá trị GPA/letter có thể bị tính khác quy chế.
- Chưa có API nhập/sửa/xóa điểm theo role; sinh viên hiện có thể sửa điểm trong mock dù hợp đồng chỉ cho GV/AD thao tác.
- Chưa có API GPA theo kỳ, CPA hiện tại và quy tắc học lại/bảo lưu/điểm chữ/điểm liệt.

### Cần thực hiện

- Chốt quy chế tính điểm, thang 10, thang 4, điểm chữ, làm tròn và tín chỉ dùng để tính.
- Tính điểm học phần phía server; frontend chỉ hiển thị hoặc mô phỏng theo cùng một thư viện/quy tắc.
- Implement các API grades trong hợp đồng, audit người nhập/sửa và phân quyền.
- Implement `/students/me/gpa`, `/students/me/cpa`; xác định rõ kỳ học và dữ liệu được tính.
- Thêm FR-06 bằng một chế độ dự đoán không ghi đè điểm thật.

### Tiêu chí hoàn thành

- Cùng một bộ dữ liệu cho kết quả giống nhau ở API, UI và test.
- Có test biên cho điểm 0/10, trọng số khác nhau, làm tròn, thiếu đầu điểm và học lại.

## ISSUE-05 — Hoàn thiện bài tập, deadline, chia nhóm và nhắc việc

**Ưu tiên:** P1.

**Đáp ứng:** FR-08, FR-09 và một phần FR-10.

**Trạng thái hiện tại:** CRUD bài tập/deadline và đổi trạng thái chỉ chạy trên mock; chia nhóm chưa có UI/API thật.

### Cần thực hiện

- Map assignment vào `bai_tap` theo `malh`, thay vì chỉ liên kết `courseId`.
- Implement đầy đủ API assignment/group/member trong hợp đồng.
- Chốt quyền: GV/AD tạo/sửa bài; SV xem và quản lý trạng thái cá nhân; quy tắc tham gia nhóm.
- Lưu timezone và quy ước deadline; xử lý quá hạn, hoàn thành, trạng thái `in_progress`.
- Tạo notification model/API và worker/scheduler gửi nhắc trước deadline theo cấu hình.
- Thay fallback im lặng trong `studentApi` bằng trạng thái lỗi rõ ràng khi backend mode được chọn.

### Tiêu chí hoàn thành

- Deadline hiển thị nhất quán theo timezone đã chọn.
- Nhắc việc không gửi trùng, có thể đánh dấu đã đọc/tắt theo cấu hình.
- Có test quyền truy cập assignment/group và trường hợp bài đã quá hạn.

## ISSUE-06 — Xây dựng quản lý tài liệu học tập

**Ưu tiên:** P1.

**Đáp ứng:** FR-02.

**Trạng thái hiện tại:** 0%; chưa có model, API, storage hoặc màn hình.

### Cần chốt và thực hiện

- Xác định tài liệu thuộc học phần, lớp học hay cá nhân; bổ sung bảng/model và API.
- Chọn nơi lưu file, giới hạn dung lượng/định dạng, metadata, version và soft delete.
- Phân quyền xem/tải/sửa/xóa; không cho đoán URL để truy cập tài liệu của người khác.
- Bổ sung màn hình upload, danh sách, tìm kiếm, tải xuống và xử lý lỗi upload.
- Có thể tách object storage khỏi API; không lưu file nhị phân trực tiếp trong bảng nghiệp vụ nếu không có lý do rõ ràng.

### Tiêu chí hoàn thành

- Người dùng lưu và xem lại được tài liệu sau khi reload/đăng nhập lại.
- File không hợp lệ bị từ chối, quyền truy cập được kiểm thử, metadata không mất khi đổi tên.

## ISSUE-07 — Chuẩn hóa lịch học theo ERD và tích hợp API

**Ưu tiên:** P1.

**Đáp ứng:** một phần FR-10.

**Trạng thái hiện tại:** UI lịch dùng `course.schedule` đơn giản; chưa dùng `lich_hoc`, `tiet_hoc`, `tuan_hoc`.

### Cần thực hiện

- Implement các API schedule cho sinh viên, giảng viên và lớp.
- Map ngày trong tuần, tiết bắt đầu/kết thúc, phòng và tuần học theo ERD.
- Hỗ trợ lớp lý thuyết/thực hành và lịch theo tuần; xử lý trùng lịch.
- Chốt cách biểu diễn học kỳ và timezone; validate tiết kết thúc không trước tiết bắt đầu.
- Thay dữ liệu lịch nhúng trong `Course` bằng dữ liệu từ lớp học/lịch học thật.

### Tiêu chí hoàn thành

- Lịch của SV/GV chỉ bao gồm các lớp được phép xem.
- Cùng một lớp hiển thị đúng trên chế độ lịch và chế độ danh sách.
- Có test trùng lịch, lịch nhiều tuần và phòng rỗng/không hợp lệ.

## ISSUE-08 — Đưa hoạt động ngoại khóa/ĐRL về phạm vi được chốt

**Ưu tiên:** P1 nếu giữ FR-10; P2 nếu loại khỏi MVP.

**Trạng thái hiện tại:** Có màn hình và mock `activities`, `drlSummary`, đăng ký/hủy đăng ký; không có bảng trong ERD, API trong hợp đồng hoặc backend.

### Cần chốt

- Xác nhận hoạt động ngoại khóa và ĐRL có thuộc MVP hay chỉ là prototype sau MVP.
- Nếu thuộc MVP: bổ sung mô hình hoạt động, đăng ký, tham dự, tiêu chí ĐRL, giới hạn số người và API phân quyền.
- Quy định ai tạo hoạt động, ai xác nhận tham dự và khi nào điểm ĐRL được cộng.
- Tách dữ liệu hoạt động khỏi dữ liệu học tập nếu không cùng nguồn nghiệp vụ.
- Nếu không thuộc MVP: đánh dấu UI là demo hoặc tạm ẩn để tránh cam kết chức năng chưa có.

### Tiêu chí hoàn thành

- Điểm ĐRL được tính từ bản ghi tham dự/duyệt thật, không chỉnh trực tiếp từ mock.
- Có kiểm soát đăng ký trùng, đủ chỗ, hủy đăng ký và audit người duyệt.

## ISSUE-09 — Hoàn thiện FR-06, FR-07 và quyết định phạm vi MVP

**Ưu tiên:** P2.

**Trạng thái hiện tại:** Chưa có công cụ dự đoán điểm; xếp hạng được đặc tả ghi rõ là giai đoạn sau/chưa ưu tiên.

### Cần thực hiện

- FR-06: cho nhập điểm giả định, chọn môn/kỳ, xem tác động GPA/CPA và reset mà không ghi vào điểm thật.
- FR-07: chỉ triển khai khi có quyết định chính thức; xác định phạm vi dữ liệu, quyền xem, tiêu chí đồng hạng và riêng tư.
- Cập nhật `business_analysis.md` để phân biệt rõ tính năng MVP, planned và out of scope.

### Tiêu chí hoàn thành

- Dự đoán không làm thay đổi bản ghi điểm chính thức.
- Nếu chưa làm ranking, issue được đóng bằng quyết định hoãn và không coi là thiếu sót của MVP.

## ISSUE-10 — Đồng bộ frontend với backend thật và nâng chất lượng NFR

**Ưu tiên:** P0 cho release tích hợp.

**Liên quan:** NFR-01 đến NFR-06.

**Trạng thái hiện tại:** UI prototype tốt cho demo; chưa đủ điều kiện nghiệm thu hệ thống.

### Cần thực hiện

- Đổi default/luồng lựa chọn data source sau khi backend sẵn sàng; không fallback thành công giả khi API lỗi.
- Tạo adapter từ schema API integer/snake_case sang view model frontend hoặc thống nhất một contract duy nhất.
- Hiển thị lỗi, retry, empty state và loading state nhất quán; không nuốt exception trong các request nghiệp vụ.
- Bổ sung test unit cho tính điểm và filter, test component, test API/integration và test end-to-end các luồng chính.
- Đo NFR-01 bằng tiêu chí cụ thể (ví dụ p95 endpoint và thời gian render), kiểm tra responsive/cross-browser cho NFR-04/NFR-06.
- Bổ sung logging/monitoring, rate limit, CORS theo môi trường, validation và kiểm tra dependency.
- Cập nhật README với cách chạy frontend + backend + CSDL, environment variables, migration và Swagger.

### Tiêu chí hoàn thành

- Build, lint và test chạy được trong CI.
- Luồng đăng nhập → tải dashboard → CRUD → reload vẫn dùng dữ liệu server thật.
- Có báo cáo hoặc ngưỡng đo cho hiệu năng, bảo mật, khả dụng và tương thích; không chỉ kết luận dựa trên việc build thành công.

## 4. Thứ tự thực hiện đề xuất

1. `ISSUE-01` — backend, CSDL, route và chuẩn lỗi.
2. `ISSUE-02` — auth và phân quyền.
3. `ISSUE-03` — mô hình học phần/lớp/người dùng.
4. `ISSUE-04` — điểm, GPA/CPA và công thức chuẩn.
5. `ISSUE-05` + `ISSUE-07` — bài tập/deadline và lịch.
6. `ISSUE-06` — tài liệu.
7. `ISSUE-08` + `ISSUE-09` — chốt và hoàn thiện các tính năng mở rộng.
8. `ISSUE-10` — tích hợp, kiểm thử và nghiệm thu NFR.

Kết luận: sản phẩm hiện ở mức **frontend prototype/demo**, chưa phải MVP full-stack đáp ứng đặc tả. Phần cần ưu tiên không phải thêm UI mới mà là dựng backend/CSDL, xác thực-phân quyền, thống nhất contract và chuyển các luồng mock sang dữ liệu thật.
