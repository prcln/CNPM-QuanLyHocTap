# Tài liệu đặc tả yêu cầu phần mềm (Software Requirement Specification – SRS)

**Phiên bản:** 0.1 (bản nháp)

**Đề tài:** Hệ thống Quản lý Học tập dành cho Sinh viên (QLHT)

**Môn:** Công nghệ Phần mềm

**Số nhóm:** _(nhóm điền)_ **Danh sách sinh viên:** _(nhóm điền)_

_Hà Nội, ngày … tháng … năm …_

> **Hiện trạng code:** đánh giá bằng cách đọc mã nguồn nhánh `impl/backend` (commit `b75413d` cùng các thay đổi chưa commit trong thư mục làm việc, gồm công cụ dự đoán điểm đang được hoàn thiện song song) ngày 06/12/2026. Chưa chạy ứng dụng để kiểm thử. Cần rà lại sau khi các bản sửa bảo mật (làm riêng) được gộp.

# 1. Giới thiệu

## 1.1 Mục đích

Tài liệu mô tả tác nhân, use case, quy trình nghiệp vụ và yêu cầu của QLHT. Đối tượng đọc: giảng viên hướng dẫn, thành viên phát triển và kiểm thử. Tài liệu phân biệt rõ hành vi **đã cài đặt** với hành vi **đề xuất, chưa cài đặt**.

## 1.2 Phạm vi

QLHT là ứng dụng web (React + Express, CSDL PostgreSQL) giúp sinh viên quản lý tập trung việc học: tài khoản, học phần và điểm số, tính kết quả học tập, dự đoán điểm, tài liệu, deadline và nhắc nhở, lịch học, bài tập và hoạt động ngoại khóa.

Ngoài phạm vi hoặc chưa xác định: đồng bộ với hệ thống quản lý đào tạo của trường; tự động lấy điểm từ giảng viên; xếp hạng toàn trường; ứng dụng di động riêng; chia sẻ tài liệu và cộng tác. Xếp hạng sinh viên (FR-07) để giai đoạn sau.

## 1.3 Từ điển thuật ngữ

| Thuật ngữ                    | Giải thích                                                             |
| ---------------------------- | ---------------------------------------------------------------------- |
| Học phần                     | Môn học trong chương trình, có mã (vd IT3040) và số tín chỉ.           |
| Lớp học                      | Một lần mở học phần trong một học kỳ, có mã lớp và trọng số quá trình. |
| Tín chỉ                      | Đơn vị khối lượng học tập, dùng làm trọng số khi tính GPA/CPA.         |
| Điểm quá trình (QT)          | Điểm thành phần trong kỳ, thang 10.                                    |
| Điểm cuối kỳ (CK)            | Điểm thi kết thúc học phần, thang 10.                                  |
| Trọng số quá trình           | Tỷ lệ w của điểm QT trong điểm học phần; CK có trọng số 1−w.           |
| GPA                          | Điểm trung bình tín chỉ của một học kỳ.                                |
| CPA                          | Điểm trung bình tín chỉ tích lũy toàn khóa.                            |
| Điểm rèn luyện (ĐRL)         | Điểm đánh giá rèn luyện, gắn với việc tham gia hoạt động.              |
| Deadline                     | Thời hạn hoàn thành một bài tập hoặc công việc.                        |
| SV / GV / AD                 | Mã vai trò: sinh viên, giảng viên, quản trị viên.                      |
| Access token / Refresh token | Chuỗi xác thực ngắn hạn / dài hạn cấp sau khi đăng nhập.               |
| MoSCoW                       | Phân loại ưu tiên Must, Should, Could, Won't.                          |

## 1.4 Tài liệu tham khảo

- `docs/requirements.md` – danh sách FR-01…FR-11, NFR-01…NFR-06.
- `docs/API_contract.md`, `docs/api_doc_openapi.yaml` – hợp đồng API.
- `docs/erd_pseudo_code.dbml` – mô hình dữ liệu.
- Mã nguồn `backend/src`, `frontend/src`.
- Các tài liệu cùng thư mục: `01`–`04`, `06`.
- Mẫu SRS của học phần (chỉ dùng cấu trúc đề mục).
- Văn bản quy chế đào tạo làm căn cứ tính điểm: **chưa có trong dự án, nhóm cần bổ sung**.

# 2. Mô tả tổng quan

## 2.1 Các tác nhân

| Tác nhân                         | Mô tả                                                           | Hiện trạng                                      |
| -------------------------------- | --------------------------------------------------------------- | ----------------------------------------------- |
| Khách                            | Người chưa đăng nhập; xem trang giới thiệu, đăng ký, đăng nhập. | Có giao diện.                                   |
| Sinh viên (SV)                   | Người dùng chính: điểm, học phần, deadline, lịch, hoạt động.    | Có cổng học tập.                                |
| Giảng viên (GV)                  | Xem sinh viên, nhập điểm lớp, giao bài.                         | Chủ yếu qua API; cổng web được thiết kế cho SV. |
| Quản trị viên (AD)               | Quản lý tài khoản, người dùng, lớp, lịch, xóa điểm.             | Qua API; chưa có giao diện quản trị.            |
| Bộ định thời (tác nhân hệ thống) | Kích hoạt nhắc nhở deadline.                                    | **Chưa tồn tại.**                               |
| DeepSeek API (hệ thống ngoài)    | Xử lý ngôn ngữ cho trợ lý học tập AI.                           | Đã tích hợp; backend gọi qua HTTPS.             |

Mô hình dữ liệu còn có vai trò **trợ giảng** (`teacher_assistant`); hiện không có quyền riêng. Một người dùng chỉ có một vai trò.

## 2.2 Biểu đồ use case tổng quan

Ký hiệu: hình bầu là use case, đường nét đứt là chức năng chưa cài đặt hoặc mới có một phần nhỏ (xem trạng thái ở mục 3).

```mermaid
flowchart LR
  G["👤 Khách"]
  SV["👤 Sinh viên"]
  GV["👤 Giảng viên"]
  AD["👤 Quản trị viên"]
  T["⏱ Bộ định thời"]
  DS["🤖 DeepSeek API"]
  subgraph QLHT
    UC1(["UC001 Đăng ký"])
    UC2(["UC002 Đăng nhập"])
    UC3(["UC003 Đăng xuất"])
    UC4(["UC004 Hồ sơ cá nhân"])
    UC5(["UC005 Quản trị người dùng"])
    UC6(["UC006 Quản lý tài liệu"])
    UC7(["UC007 Xem bảng điểm"])
    UC8(["UC008 Nhập/sửa/xóa điểm"])
    UC10(["UC010 Xem GPA/CPA"])
    UC11(["UC011 Dự đoán điểm"])
    UC12(["UC012 Xếp hạng"])
    UC13(["UC013 Quản lý deadline"])
    UC14(["UC014 Nhóm bài tập"])
    UC15(["UC015 Nhắc nhở deadline"])
    UC16(["UC016 Hoạt động"])
    UC17(["UC017 Học phần và lớp"])
    UC18(["UC018 Thời khóa biểu"])
    UC19(["UC019 Trợ lý học tập AI"])
  end
  G --- UC1 & UC2
  SV --- UC3 & UC4 & UC7 & UC8 & UC10 & UC11 & UC13 & UC14 & UC16 & UC17 & UC18 & UC19
  SV -.- UC6 & UC12 & UC15
  GV --- UC3 & UC4 & UC8 & UC13 & UC18
  AD --- UC3 & UC5 & UC8 & UC17
  T -.- UC15
  DS --- UC19
```

## 2.3 Biểu đồ use case phân rã

### 2.3.1 Phân rã “Quản lý tài khoản” (FR-01)

```mermaid
flowchart LR
  G["👤 Khách"] --- R(["UC001 Đăng ký"])
  G --- L(["UC002 Đăng nhập"])
  U["👤 Người dùng"] --- O(["UC003 Đăng xuất"])
  U --- P(["UC004 Hồ sơ cá nhân"])
  AD["👤 Quản trị viên"] --- M(["UC005 Quản trị người dùng"])
```

### 2.3.2 Phân rã “Quản lý kết quả học tập” (FR-03…FR-07)

```mermaid
flowchart LR
  SV["👤 Sinh viên"] --- V(["UC007 Xem bảng điểm"])
  SV --- E(["UC008 Nhập/sửa/xóa điểm"])
  GV["👤 Giảng viên / AD"] --- E
  V -. include .-> C(["UC009 Tính điểm học phần"])
  E -. include .-> C
  SV --- A(["UC010 Xem GPA/CPA"])
  A -. include .-> C
  SV --- S(["UC011 Dự đoán điểm"])
  S -. include .-> C
  SV -.- K(["UC012 Xếp hạng"])
```

### 2.3.3 Phân rã “Quản lý công việc và hoạt động” (FR-02, FR-08…FR-10)

```mermaid
flowchart LR
  SV["👤 Sinh viên"] --- D(["UC013 Quản lý deadline"])
  SV --- N(["UC014 Nhóm bài tập"])
  N -. extend .-> D
  SV -.- R(["UC015 Nhắc nhở deadline"])
  T["⏱ Bộ định thời"] -.- R
  SV --- H(["UC016 Hoạt động"])
  SV -.- F(["UC006 Tài liệu"])
```

### 2.3.4 Phân rã “Học phần và lịch học” (ngoài FR)

```mermaid
flowchart LR
  SV["👤 Sinh viên"] --- C(["UC017 Học phần và lớp"])
  AD["👤 Quản trị viên"] --- C
  SV --- S(["UC018 Thời khóa biểu"])
  GV["👤 Giảng viên"] --- S
```

## 2.4 Quy trình nghiệp vụ

Nét đứt là bước chưa cài đặt.

### 2.4.1 Quy trình sử dụng phần mềm

```mermaid
flowchart TD
  A([Bắt đầu]) --> B{Có tài khoản?}
  B -- Không --> C[Đăng ký] --> D
  B -- Có --> D[Đăng nhập]
  D --> E{Hợp lệ?}
  E -- Không --> D
  E -- Có --> F[Vào cổng học tập]
  F --> G[Chọn chức năng]
  G --> H{Token còn hạn?}
  H -- Có --> G
  H -- Không --> D
  G --> I[Đăng xuất] --> Z([Kết thúc])
```

### 2.4.2 Quy trình cập nhật điểm và xem kết quả

```mermaid
flowchart TD
  A([SV hoặc GV/AD]) --> B[Chọn học phần/lớp]
  B --> C[Nhập điểm thành phần]
  C --> D[Lưu điểm quá trình và cuối kỳ]
  D -.-> V[Kiểm tra khoảng điểm, đăng ký lớp, phân công giảng viên]
  D --> E[Tính điểm học phần]
  E --> F{"CK < 3.0?"}
  F -- Có --> G[Điểm F]
  F -- Không --> H[Quy đổi điểm chữ và hệ 4]
  G --> I[Cập nhật GPA/CPA]
  H --> I
```

### 2.4.3 Quy trình dự đoán kết quả

```mermaid
flowchart TD
  A([Sinh viên]) --> B[Mở công cụ dự đoán]
  B --> C[Nhập điểm giả định, thêm hoặc bỏ học phần]
  C --> D[Trình duyệt tính trên bản sao điểm thật]
  D --> E[Hiện GPA/CPA thực tế, giả định, chênh lệch]
  E --> F{Thử tiếp?}
  F -- Có --> C
  F -- Không --> G[Đặt lại, điểm thật không đổi]
```

### 2.4.4 Quy trình quản lý deadline

```mermaid
flowchart TD
  A([Sinh viên]) --> B[Tạo việc có hạn nộp]
  B --> C[Xem danh sách, cổng học tập làm nổi việc còn ≤ 3 ngày]
  C -.-> R[Hệ thống gửi nhắc nhở theo cấu hình]
  C --> D{Đã xong?}
  D -- Có --> E[Đánh dấu hoàn thành]
  D -- Không --> F[Sửa hoặc xóa] --> C
```

### 2.4.5 Quy trình tham gia hoạt động

```mermaid
flowchart TD
  A([Sinh viên]) --> B[Xem và lọc hoạt động]
  B --> C[Đăng ký]
  C --> D{Muốn hủy?}
  D -- Có --> E[Xác nhận hủy] --> B
  D -. Không .-> F[Tham gia, ban tổ chức xác nhận]
  F -.-> G[Cộng điểm rèn luyện chính thức]
```

# 3. Đặc tả các chức năng

Với use case _Một phần_ hoặc _Chưa cài đặt_, bảng luồng ghi rõ bước nào là đề xuất bằng nhãn **[Đề xuất]**.

## Đặc tả use case UC001 “Đăng ký”

| Mục            | Nội dung          |
| -------------- | ----------------- |
| Mã use case    | UC001             |
| Tên            | Đăng ký           |
| Tác nhân       | Khách             |
| FR             | FR-01             |
| User story     | US01              |
| Trạng thái     | Một phần          |
| Tiền điều kiện | Chưa đăng nhập.   |
| Hậu điều kiện  | Có tài khoản mới. |

**Luồng sự kiện chính (thành công)**

| STT | Thực hiện bởi | Hành động                                                                            |
| --- | ------------- | ------------------------------------------------------------------------------------ |
| 1   | Khách         | chọn Đăng ký                                                                         |
| 2   | Hệ thống      | hiển thị form đăng ký                                                                |
| 3   | Khách         | nhập thông tin và gửi                                                                |
| 4   | Hệ thống      | kiểm tra dữ liệu, kiểm tra trùng tên đăng nhập                                       |
| 5   | Hệ thống      | băm mật khẩu, tạo tài khoản vai trò SV, cấp token                                    |
| 6   | Hệ thống      | chuyển vào cổng học tập **[Đề xuất: hiện phải tải lại trang mới thấy đã đăng nhập]** |
| 7   | Hệ thống      | **[Đề xuất]** tạo hoặc liên kết hồ sơ sinh viên                                      |

**Luồng sự kiện thay thế**

| Bước | Thực hiện bởi | Hành động                                                           |
| ---- | ------------- | ------------------------------------------------------------------- |
| 4a   | Hệ thống      | báo lỗi tại ô nếu thiếu, quá ngắn hoặc mật khẩu xác nhận không khớp |
| 4b   | Hệ thống      | báo "Tên đăng nhập đã tồn tại" (409)                                |

**Dữ liệu vào/ra**

| Trường            | Bắt buộc?    | Điều kiện hợp lệ               | Ví dụ              |
| ----------------- | ------------ | ------------------------------ | ------------------ |
| Tên đăng nhập     | Có           | ≥ 3 ký tự, duy nhất            | sinhvien01         |
| Email             | Có trên form | Đúng định dạng; không được lưu | sv01@school.edu.vn |
| Mật khẩu          | Có           | ≥ 6 ký tự                      | (chuỗi bí mật)     |
| Xác nhận mật khẩu | Có           | Trùng mật khẩu                 | (chuỗi bí mật)     |

## Đặc tả use case UC002 “Đăng nhập”

| Mục            | Nội dung                       |
| -------------- | ------------------------------ |
| Mã use case    | UC002                          |
| Tên            | Đăng nhập                      |
| Tác nhân       | Khách                          |
| FR             | FR-01                          |
| User story     | US02                           |
| Trạng thái     | Một phần                       |
| Tiền điều kiện | Có tài khoản.                  |
| Hậu điều kiện  | Người dùng có phiên đăng nhập. |

**Luồng sự kiện chính (thành công)**

| STT | Thực hiện bởi | Hành động                                                             |
| --- | ------------- | --------------------------------------------------------------------- |
| 1   | Khách         | chọn Đăng nhập                                                        |
| 2   | Hệ thống      | hiển thị form                                                         |
| 3   | Khách         | nhập tên đăng nhập, mật khẩu và gửi                                   |
| 4   | Hệ thống      | đối chiếu thông tin                                                   |
| 5   | Hệ thống      | cấp access token (15 phút) và refresh token (cookie HttpOnly, 7 ngày) |
| 6   | Hệ thống      | mở cổng học tập                                                       |

**Luồng sự kiện thay thế**

| Bước | Thực hiện bởi | Hành động                                                              |
| ---- | ------------- | ---------------------------------------------------------------------- |
| 3a   | Hệ thống      | yêu cầu nhập đủ trường                                                 |
| 4a   | Hệ thống      | báo lỗi chung khi sai thông tin **(hiện còn chấp nhận mật khẩu demo)** |
| 4b   | Hệ thống      | báo không kết nối được máy chủ                                         |
| 6a   | Hệ thống      | **[Đề xuất]** tự làm mới token khi hết hạn; hiện chuyển về đăng nhập   |

**Dữ liệu vào/ra**

| Trường        | Bắt buộc? | Điều kiện hợp lệ | Ví dụ          |
| ------------- | --------- | ---------------- | -------------- |
| Tên đăng nhập | Có        | Chuỗi            | sv_20210001    |
| Mật khẩu      | Có        | Chuỗi            | (chuỗi bí mật) |

**Khác biệt hiện trạng:** Chế độ Mock (chỉ bật khi người dùng chủ động chọn trong cấu hình) kiểm tra tài khoản mẫu ở trình duyệt, không gọi máy chủ.

## Đặc tả use case UC003 “Đăng xuất”

| Mục            | Nội dung                             |
| -------------- | ------------------------------------ |
| Mã use case    | UC003                                |
| Tên            | Đăng xuất                            |
| Tác nhân       | Sinh viên, Giảng viên, Quản trị viên |
| FR             | FR-01                                |
| User story     | US03                                 |
| Trạng thái     | Một phần                             |
| Tiền điều kiện | Đã đăng nhập.                        |
| Hậu điều kiện  | Phiên trên trình duyệt kết thúc.     |

**Luồng sự kiện chính (thành công)**

| STT | Thực hiện bởi | Hành động                                    |
| --- | ------------- | -------------------------------------------- |
| 1   | Người dùng    | bấm Đăng Xuất                                |
| 2   | Hệ thống      | đánh dấu thu hồi refresh token và xóa cookie |
| 3   | Hệ thống      | xóa thông tin phiên ở trình duyệt            |
| 4   | Hệ thống      | chuyển về màn hình đăng nhập                 |

**Luồng sự kiện thay thế**

| Bước | Thực hiện bởi | Hành động                                           |
| ---- | ------------- | --------------------------------------------------- |
| 2a   | Hệ thống      | nếu máy chủ lỗi vẫn xóa phiên phía trình duyệt      |
| 2b   | Hệ thống      | **[Đề xuất]** từ chối làm mới bằng token đã thu hồi |

## Đặc tả use case UC004 “Quản lý hồ sơ cá nhân”

| Mục            | Nội dung                |
| -------------- | ----------------------- |
| Mã use case    | UC004                   |
| Tên            | Quản lý hồ sơ cá nhân   |
| Tác nhân       | Sinh viên, Giảng viên   |
| FR             | Ngoài FR                |
| User story     | US04                    |
| Trạng thái     | Một phần                |
| Tiền điều kiện | Đã đăng nhập, có hồ sơ. |
| Hậu điều kiện  | Hồ sơ được cập nhật.    |

**Luồng sự kiện chính (thành công)**

| STT | Thực hiện bởi | Hành động                    |
| --- | ------------- | ---------------------------- |
| 1   | Người dùng    | **[Đề xuất]** mở trang hồ sơ |
| 2   | Hệ thống      | trả hồ sơ qua API            |
| 3   | Người dùng    | sửa thông tin được phép      |
| 4   | Hệ thống      | lưu và trả hồ sơ mới         |

**Luồng sự kiện thay thế**

| Bước | Thực hiện bởi | Hành động                           |
| ---- | ------------- | ----------------------------------- |
| 2a   | Hệ thống      | báo 404 nếu tài khoản chưa có hồ sơ |

**Dữ liệu vào/ra**

| Trường            | Bắt buộc? | Điều kiện hợp lệ | Ví dụ              |
| ----------------- | --------- | ---------------- | ------------------ |
| Email             | Không     | SV và GV         | an@sis.example.edu |
| Chương trình, lớp | Không     | Chỉ SV           | K66 - CNPM 01      |
| Trường            | Không     | Chỉ GV           | SOICT              |

## Đặc tả use case UC005 “Quản trị tài khoản và người dùng”

| Mục            | Nội dung                          |
| -------------- | --------------------------------- |
| Mã use case    | UC005                             |
| Tên            | Quản trị tài khoản và người dùng  |
| Tác nhân       | Quản trị viên                     |
| FR             | Ngoài FR                          |
| User story     | US05                              |
| Trạng thái     | Một phần                          |
| Tiền điều kiện | Đăng nhập vai trò AD.             |
| Hậu điều kiện  | Dữ liệu người dùng được cập nhật. |

**Luồng sự kiện chính (thành công)**

| STT | Thực hiện bởi | Hành động                                              |
| --- | ------------- | ------------------------------------------------------ |
| 1   | Quản trị viên | gọi API danh sách tài khoản, sinh viên hoặc giảng viên |
| 2   | Hệ thống      | kiểm tra vai trò, trả danh sách                        |
| 3   | Quản trị viên | thêm, sửa hoặc xóa                                     |
| 4   | Hệ thống      | thực hiện và trả kết quả                               |
| 5   | Quản trị viên | **[Đề xuất]** thao tác trên giao diện quản trị         |

**Luồng sự kiện thay thế**

| Bước | Thực hiện bởi | Hành động                        |
| ---- | ------------- | -------------------------------- |
| 2a   | Hệ thống      | trả 403 nếu không phải AD        |
| 4a   | Hệ thống      | báo lỗi nếu dữ liệu không hợp lệ |

## Đặc tả use case UC006 “Quản lý tài liệu học tập”

| Mục            | Nội dung                    |
| -------------- | --------------------------- |
| Mã use case    | UC006                       |
| Tên            | Quản lý tài liệu học tập    |
| Tác nhân       | Sinh viên                   |
| FR             | FR-02                       |
| User story     | US06, US07                  |
| Trạng thái     | Đã cài đặt                  |
| Tiền điều kiện | Đã đăng nhập.               |
| Hậu điều kiện  | Kho tài liệu được cập nhật. |

Binhdeptrai

**Luồng sự kiện chính (thành công)**

| STT | Thực hiện bởi | Hành động                                                                        |
| --- | ------------- | -------------------------------------------------------------------------------- |
| 1   | Sinh viên     | mở kho tài liệu                                                                  |
| 2   | Hệ thống      | hiển thị tài liệu của sinh viên                                                  |
| 3   | Sinh viên     | tải tệp lên, có thể chọn thư mục và gắn một lớp đang học                         |
| 4   | Hệ thống      | kiểm tra và lưu                                                                  |
| 5   | Sinh viên     | xem trước, tải xuống, đổi thông tin, chuyển thư mục, thêm phiên bản mới hoặc xóa |

**Luồng sự kiện thay thế**

| Bước | Thực hiện bởi | Hành động                                     |
| ---- | ------------- | --------------------------------------------- |
| 4a   | Hệ thống      | từ chối tệp quá dung lượng hoặc sai định dạng |
| 5a   | Hệ thống      | yêu cầu xác nhận trước khi xóa                |

**Dữ liệu vào/ra**

| Trường            | Bắt buộc? | Điều kiện hợp lệ                 | Ví dụ          |
| ----------------- | --------- | -------------------------------- | -------------- |
| Tên tài liệu      | Có        | Cần chốt                         | Slide chương 1 |
| Tệp hoặc liên kết | Có        | Loại và dung lượng: cần khảo sát | chuong1.pdf    |
| Học phần          | Không     | Học phần tồn tại                 | IT3040         |

**Khác biệt hiện trạng:** Toàn bộ use case chưa cài đặt; ERD chưa có bảng tài liệu.

## Đặc tả use case UC007 “Xem bảng điểm”

| Mục            | Nội dung                       |
| -------------- | ------------------------------ |
| Mã use case    | UC007                          |
| Tên            | Xem bảng điểm                  |
| Tác nhân       | Sinh viên                      |
| FR             | FR-03                          |
| User story     | US08                           |
| Trạng thái     | Một phần                       |
| Tiền điều kiện | Đăng nhập, có hồ sơ sinh viên. |
| Hậu điều kiện  | Không đổi dữ liệu.             |

**Luồng sự kiện chính (thành công)**

| STT | Thực hiện bởi | Hành động                         |
| --- | ------------- | --------------------------------- |
| 1   | Sinh viên     | mở Bảng Điểm & GPA                |
| 2   | Hệ thống      | lấy điểm của sinh viên            |
| 3   | Hệ thống      | thực hiện UC009 cho từng học phần |
| 4   | Hệ thống      | hiển thị bảng điểm và tổng hợp    |

**Luồng sự kiện thay thế**

| Bước | Thực hiện bởi | Hành động                                                                     |
| ---- | ------------- | ----------------------------------------------------------------------------- |
| 2a   | Hệ thống      | hiển thị trạng thái lỗi và nút thử lại                                        |
| 2b   | Hệ thống      | khi CSDL không trả dòng nào hoặc lỗi, repository trả dữ liệu mẫu trong bộ nhớ |

## Đặc tả use case UC008 “Nhập, sửa, xóa điểm”

| Mục            | Nội dung                             |
| -------------- | ------------------------------------ |
| Mã use case    | UC008                                |
| Tên            | Nhập, sửa, xóa điểm                  |
| Tác nhân       | Sinh viên, Giảng viên, Quản trị viên |
| FR             | FR-03                                |
| User story     | US09, US10                           |
| Trạng thái     | Một phần                             |
| Tiền điều kiện | Đã đăng nhập đúng vai trò.           |
| Hậu điều kiện  | Điểm được lưu.                       |

**Luồng sự kiện chính (thành công)**

| STT | Thực hiện bởi | Hành động                                                                                            |
| --- | ------------- | ---------------------------------------------------------------------------------------------------- |
| 1   | Người dùng    | chọn học phần hoặc lớp                                                                               |
| 2   | Người dùng    | nhập điểm                                                                                            |
| 3   | Hệ thống      | nếu là SV nhập 4 đầu điểm trên web, quy thành điểm QT = 20% chuyên cần + 40% giữa kỳ + 40% thực hành |
| 4   | Hệ thống      | thêm mới hoặc cập nhật điểm (QT, CK)                                                                 |
| 5   | Hệ thống      | thực hiện UC009 và trả kết quả                                                                       |

**Luồng sự kiện thay thế**

| Bước | Thực hiện bởi | Hành động                                                                          |
| ---- | ------------- | ---------------------------------------------------------------------------------- |
| 2a   | Quản trị viên | xóa điểm một sinh viên qua API (chỉ AD)                                            |
| 2b   | Sinh viên     | **[Đề xuất]** xóa điểm tự nhập                                                     |
| 4a   | Hệ thống      | **[Đề xuất]** từ chối điểm ngoài 0–10, lớp không đăng ký, giảng viên không dạy lớp |

**Dữ liệu vào/ra**

| Trường          | Bắt buộc?    | Điều kiện hợp lệ             | Ví dụ    |
| --------------- | ------------ | ---------------------------- | -------- |
| Mã lớp (`malh`) | Có           | Lớp tồn tại                  | 1        |
| Điểm quá trình  | Không        | 0–10 (máy chủ chưa kiểm tra) | 8.5      |
| Điểm cuối kỳ    | Không        | 0–10 (máy chủ chưa kiểm tra) | 8.0      |
| Mã SV           | Có với GV/AD | Sinh viên tồn tại            | 20210001 |

**Khác biệt hiện trạng:** Giao diện sinh viên gửi `madiem` thay cho `malh`, nên có thể ghi nhầm lớp. Quyền của sinh viên đối với điểm chính thức do giảng viên nhập chưa được định nghĩa.

## Đặc tả use case UC009 “Tính điểm học phần”

| Mục            | Nội dung                |
| -------------- | ----------------------- |
| Mã use case    | UC009                   |
| Tên            | Tính điểm học phần      |
| Tác nhân       | Hệ thống (được include) |
| FR             | FR-04                   |
| User story     | US11                    |
| Trạng thái     | Một phần                |
| Tiền điều kiện | Có điểm QT, CK.         |
| Hậu điều kiện  | Không đổi dữ liệu.      |

**Luồng sự kiện chính (thành công)**

| STT | Thực hiện bởi | Hành động                                       |
| --- | ------------- | ----------------------------------------------- |
| 1   | Hệ thống      | đọc trọng số quá trình w của lớp (mặc định 0.4) |
| 2   | Hệ thống      | tính điểm = QT×w + CK×(1−w), làm tròn 1 chữ số  |
| 3   | Hệ thống      | nếu CK < 3.0 gán F                              |
| 4   | Hệ thống      | ngược lại quy đổi theo bảng thang điểm          |
| 5   | Hệ thống      | trả điểm hệ 10, hệ 4, điểm chữ                  |

**Luồng sự kiện thay thế**

| Bước | Thực hiện bởi | Hành động                                       |
| ---- | ------------- | ----------------------------------------------- |
| 1a   | Hệ thống      | trọng số bằng 0 cũng bị thay bằng 0.4 ở backend |
| 2a   | Hệ thống      | điểm thiếu được coi là 0                        |

**Bảng quy đổi đang cài đặt** (cần đối chiếu quy chế):

| Điểm hệ 10 | ≥9.0 | 8.5–8.9 | 8.0–8.4 | 7.0–7.9 | 6.5–6.9 | 5.5–6.4 | 5.0–5.4 | 4.0–4.9 | <4.0 |
| ---------- | ---- | ------- | ------- | ------- | ------- | ------- | ------- | ------- | ---- |
| Điểm chữ   | A+   | A       | B+      | B       | C+      | C       | D+      | D       | F    |
| Hệ 4       | 4.0  | 3.7     | 3.5     | 3.0     | 2.5     | 2.0     | 1.5     | 1.0     | 0    |

## Đặc tả use case UC010 “Xem GPA/CPA”

| Mục            | Nội dung             |
| -------------- | -------------------- |
| Mã use case    | UC010                |
| Tên            | Xem GPA/CPA          |
| Tác nhân       | Sinh viên            |
| FR             | FR-05                |
| User story     | US12                 |
| Trạng thái     | Một phần             |
| Tiền điều kiện | Đăng nhập, có hồ sơ. |
| Hậu điều kiện  | Không đổi dữ liệu.   |

**Luồng sự kiện chính (thành công)**

| STT | Thực hiện bởi | Hành động                                                                                  |
| --- | ------------- | ------------------------------------------------------------------------------------------ |
| 1   | Sinh viên     | mở bảng điểm hoặc tổng quan                                                                |
| 2   | Hệ thống      | lấy điểm và số tín chỉ                                                                     |
| 3   | Hệ thống      | tính trung bình có trọng số tín chỉ                                                        |
| 4   | Hệ thống      | hiển thị GPA hệ 4, hệ 10 và xếp loại (≥3.6 Xuất sắc, ≥3.2 Giỏi, ≥2.5 Khá, ≥2.0 Trung bình) |

**Luồng sự kiện thay thế**

| Bước | Thực hiện bởi | Hành động                                                          |
| ---- | ------------- | ------------------------------------------------------------------ |
| 2a   | Sinh viên     | gọi API GPA kèm học kỳ để tính riêng học kỳ                        |
| 2b   | Hệ thống      | API CPA ưu tiên giá trị `cpa` lưu trong hồ sơ                      |
| 2c   | Hệ thống      | khi thiếu dữ liệu, API thống kê trả số mặc định (cần bỏ)           |
| 4a   | Hệ thống      | **[Đề xuất]** hiển thị tách GPA từng kỳ và CPA, áp quy tắc học lại |

## Đặc tả use case UC011 “Dự đoán kết quả với điểm giả định”

| Mục            | Nội dung                          |
| -------------- | --------------------------------- |
| Mã use case    | UC011                             |
| Tên            | Dự đoán kết quả với điểm giả định |
| Tác nhân       | Sinh viên                         |
| FR             | FR-06                             |
| User story     | US13, US14                        |
| Trạng thái     | Đã có                             |
| Tiền điều kiện | Đăng nhập, có hồ sơ.              |
| Hậu điều kiện  | Điểm thật không đổi.              |

**Luồng sự kiện chính (thành công)**

| STT | Thực hiện bởi | Hành động                                                              |
| --- | ------------- | ---------------------------------------------------------------------- |
| 1   | Sinh viên     | mở Dự Đoán Điểm (GPA/CPA)                                              |
| 2   | Hệ thống      | tải học phần và điểm thật                                              |
| 3   | Sinh viên     | sửa điểm QT, CK, trọng số hoặc thêm học phần giả định; lọc theo học kỳ |
| 4   | Hệ thống      | tính GPA/CPA thực tế và giả định ngay tại trình duyệt                  |
| 5   | Hệ thống      | hiển thị kết quả, chênh lệch, xếp loại, tín chỉ qua môn; không lưu     |

**Luồng sự kiện thay thế**

| Bước | Thực hiện bởi | Hành động                                                |
| ---- | ------------- | -------------------------------------------------------- |
| 2a   | Hệ thống      | báo lỗi và cho thử lại nếu không tải được điểm           |
| 3a   | Sinh viên     | bỏ một học phần khỏi phép tính                           |
| 3b   | Sinh viên     | chọn điểm chữ mục tiêu để xem và áp dụng điểm CK cần đạt |
| 3c   | Hệ thống      | cảnh báo nếu không thể đạt mục tiêu                      |
| 5a   | Sinh viên     | đặt lại về điểm thật                                     |

**Dữ liệu vào/ra**

| Trường                | Bắt buộc?       | Điều kiện hợp lệ      | Ví dụ            |
| --------------------- | --------------- | --------------------- | ---------------- |
| Điểm QT, CK giả định  | Không           | 0–10                  | 8, 7.5           |
| Trọng số QT - CK      | Không           | 20/80 đến 60/40       | 40/60            |
| Tên học phần giả định | Có khi thêm môn | Không rỗng            | Trí tuệ nhân tạo |
| Số tín chỉ            | Không           | 1–12                  | 3                |
| Học kỳ                | Không           | Mã học kỳ hoặc tất cả | 20261            |

**Khác biệt hiện trạng:** Máy chủ cũng có `POST /students/me/grades/simulate` làm phép tính tương tự nhưng giao diện chưa dùng.

## Đặc tả use case UC012 “Xem xếp hạng”

| Mục            | Nội dung                                          |
| -------------- | ------------------------------------------------- |
| Mã use case    | UC012                                             |
| Tên            | Xem xếp hạng                                      |
| Tác nhân       | Sinh viên                                         |
| FR             | FR-07                                             |
| User story     | US15                                              |
| Trạng thái     | Chưa cài đặt                                      |
| Tiền điều kiện | **[Đề xuất]** Chức năng được xác nhận triển khai. |
| Hậu điều kiện  | Không đổi dữ liệu.                                |

**Luồng sự kiện chính (thành công)**

| STT | Thực hiện bởi | Hành động                                                                      |
| --- | ------------- | ------------------------------------------------------------------------------ |
| 1   | Sinh viên     | **[Đề xuất]** mở bảng xếp hạng                                                 |
| 2   | Hệ thống      | **[Đề xuất]** xếp theo GPA/CPA trong phạm vi được thống nhất                   |
| 3   | Hệ thống      | **[Đề xuất]** hiển thị thứ hạng, bảo vệ thông tin người không đồng ý công khai |

**Khác biệt hiện trạng:** Chưa cài đặt; thuộc giai đoạn sau.

## Đặc tả use case UC013 “Quản lý deadline”

| Mục            | Nội dung                                         |
| -------------- | ------------------------------------------------ |
| Mã use case    | UC013                                            |
| Tên            | Quản lý deadline                                 |
| Tác nhân       | Sinh viên, Giảng viên                            |
| FR             | FR-08                                            |
| User story     | US16, US17, US18                                 |
| Trạng thái     | Một phần                                         |
| Tiền điều kiện | Đăng nhập (xem danh sách qua API không yêu cầu). |
| Hậu điều kiện  | Danh sách việc được cập nhật.                    |

**Luồng sự kiện chính (thành công)**

| STT | Thực hiện bởi | Hành động                                                             |
| --- | ------------- | --------------------------------------------------------------------- |
| 1   | Người dùng    | mở Bài Tập & Deadline                                                 |
| 2   | Hệ thống      | hiển thị danh sách                                                    |
| 3   | Người dùng    | thêm việc: học phần, tên, mô tả, hạn nộp, ưu tiên, trạng thái, số giờ |
| 4   | Hệ thống      | lưu tên, mô tả, hạn nộp                                               |
| 5   | Người dùng    | sửa, đánh dấu hoàn thành hoặc xóa (xóa có xác nhận)                   |
| 6   | Hệ thống      | cập nhật danh sách và thống kê                                        |

**Luồng sự kiện thay thế**

| Bước | Thực hiện bởi | Hành động                                                                          |
| ---- | ------------- | ---------------------------------------------------------------------------------- |
| 2a   | Người dùng    | tìm kiếm, lọc                                                                      |
| 4a   | Hệ thống      | **[Đề xuất]** gắn đúng học phần và lưu ưu tiên, số giờ, trạng thái theo từng người |
| 5a   | Hệ thống      | **[Đề xuất]** từ chối sửa/xóa việc không thuộc quyền                               |

**Dữ liệu vào/ra**

| Trường   | Bắt buộc? | Điều kiện hợp lệ             | Ví dụ            |
| -------- | --------- | ---------------------------- | ---------------- |
| Học phần | Có        | Chọn từ danh sách            | IT3040           |
| Tên      | Có        | Không rỗng                   | Viết SRS         |
| Hạn nộp  | Không     | Ngày giờ; form gợi ý +5 ngày | 2026-12-20 23:59 |
| Mô tả    | Không     | —                            | —                |

## Đặc tả use case UC014 “Quản lý nhóm bài tập”

| Mục            | Nội dung                           |
| -------------- | ---------------------------------- |
| Mã use case    | UC014                              |
| Tên            | Quản lý nhóm bài tập               |
| Tác nhân       | Sinh viên (GV/AD được xóa nhóm)    |
| FR             | Ngoài FR                           |
| User story     | US21                               |
| Trạng thái     | Một phần                           |
| Tiền điều kiện | Có bài tập; đăng nhập để thay đổi. |
| Hậu điều kiện  | Nhóm được cập nhật.                |

**Luồng sự kiện chính (thành công)**

| STT | Thực hiện bởi | Hành động                              |
| --- | ------------- | -------------------------------------- |
| 1   | Sinh viên     | mở nhóm của một bài tập                |
| 2   | Hệ thống      | hiển thị nhóm và thành viên            |
| 3   | Sinh viên     | tạo nhóm kèm đề tài hoặc tham gia nhóm |
| 4   | Hệ thống      | cập nhật thành viên                    |
| 5   | Sinh viên     | sửa đề tài hoặc rời nhóm               |

**Luồng sự kiện thay thế**

| Bước | Thực hiện bởi | Hành động                                                             |
| ---- | ------------- | --------------------------------------------------------------------- |
| 3a   | Hệ thống      | giao diện chặn tham gia nếu đã ở nhóm khác                            |
| 3b   | Hệ thống      | **[Đề xuất]** máy chủ cũng phải kiểm tra điều này và quyền thành viên |

## Đặc tả use case UC015 “Nhắc nhở deadline”

| Mục            | Nội dung                           |
| -------------- | ---------------------------------- |
| Mã use case    | UC015                              |
| Tên            | Nhắc nhở deadline                  |
| Tác nhân       | Sinh viên, Bộ định thời            |
| FR             | FR-09                              |
| User story     | US19, US20                         |
| Trạng thái     | Một phần                           |
| Tiền điều kiện | Có việc chưa hoàn thành và có hạn. |
| Hậu điều kiện  | Sinh viên được cảnh báo.           |

**Luồng sự kiện chính (thành công)**

| STT | Thực hiện bởi | Hành động                               |
| --- | ------------- | --------------------------------------- |
| 1   | Sinh viên     | mở cổng học tập                         |
| 2   | Hệ thống      | làm nổi việc quá hạn hoặc còn ≤ 3 ngày  |
| 3   | Sinh viên     | **[Đề xuất]** cấu hình mốc và kênh nhắc |
| 4   | Bộ định thời  | **[Đề xuất]** kiểm tra việc đến mốc     |
| 5   | Hệ thống      | **[Đề xuất]** gửi thông báo             |

**Luồng sự kiện thay thế**

| Bước | Thực hiện bởi | Hành động                                                             |
| ---- | ------------- | --------------------------------------------------------------------- |
| 4a   | Hệ thống      | **[Đề xuất]** bỏ qua việc đã xong, đã xóa hoặc người dùng đã tắt nhắc |

**Khác biệt hiện trạng:** Chỉ có cảnh báo trực quan khi người dùng đang mở ứng dụng.

## Đặc tả use case UC016 “Theo dõi và đăng ký hoạt động”

| Mục            | Nội dung                      |
| -------------- | ----------------------------- |
| Mã use case    | UC016                         |
| Tên            | Theo dõi và đăng ký hoạt động |
| Tác nhân       | Sinh viên                     |
| FR             | FR-10                         |
| User story     | US22, US23, US24              |
| Trạng thái     | Một phần                      |
| Tiền điều kiện | Mở cổng học tập.              |
| Hậu điều kiện  | Trạng thái đăng ký thay đổi.  |

**Luồng sự kiện chính (thành công)**

| STT | Thực hiện bởi | Hành động                                                                    |
| --- | ------------- | ---------------------------------------------------------------------------- |
| 1   | Sinh viên     | mở Hoạt Động & Săn ĐRL                                                       |
| 2   | Hệ thống      | hiển thị hoạt động và tổng hợp điểm rèn luyện ước tính                       |
| 3   | Sinh viên     | lọc hoặc tìm                                                                 |
| 4   | Sinh viên     | đăng ký hoặc hủy đăng ký                                                     |
| 5   | Hệ thống      | cập nhật trạng thái trong bộ nhớ máy chủ, hiện toast                         |
| 6   | Hệ thống      | **[Đề xuất]** lưu CSDL theo từng sinh viên, xác nhận tham gia, gửi thông báo |

**Luồng sự kiện thay thế**

| Bước | Thực hiện bởi | Hành động                           |
| ---- | ------------- | ----------------------------------- |
| 4a   | Sinh viên     | xác nhận trước khi hủy              |
| 4b   | Hệ thống      | **[Đề xuất]** từ chối khi hết chỗ   |
| 5a   | Hệ thống      | báo 404 nếu hoạt động không tồn tại |

## Đặc tả use case UC017 “Quản lý học phần và lớp học”

| Mục            | Nội dung                        |
| -------------- | ------------------------------- |
| Mã use case    | UC017                           |
| Tên            | Quản lý học phần và lớp học     |
| Tác nhân       | Sinh viên, Quản trị viên        |
| FR             | Ngoài FR                        |
| User story     | US25, US26                      |
| Trạng thái     | Một phần                        |
| Tiền điều kiện | Đăng nhập; thao tác lớp cần AD. |
| Hậu điều kiện  | Danh mục được cập nhật.         |

**Luồng sự kiện chính (thành công)**

| STT | Thực hiện bởi | Hành động                         |
| --- | ------------- | --------------------------------- |
| 1   | Người dùng    | mở Học Phần & Môn Học             |
| 2   | Hệ thống      | hiển thị danh sách                |
| 3   | Người dùng    | thêm, sửa hoặc xóa học phần       |
| 4   | Hệ thống      | lưu thay đổi                      |
| 5   | Quản trị viên | quản lý lớp và thành viên qua API |
| 6   | Sinh viên     | thêm (kèm lịch) hoặc bỏ môn học   |

**Luồng sự kiện thay thế**

| Bước | Thực hiện bởi | Hành động                                                       |
| ---- | ------------- | --------------------------------------------------------------- |
| 3a   | Hệ thống      | yêu cầu xác nhận khi xóa                                        |
| 4a   | Hệ thống      | **[Đề xuất]** áp quyền sửa danh mục, lưu lịch/học kỳ/trạng thái |

**Dữ liệu vào/ra**

| Trường      | Bắt buộc? | Điều kiện hợp lệ   | Ví dụ             |
| ----------- | --------- | ------------------ | ----------------- |
| Mã học phần | Có        | Duy nhất, viết hoa | IT3040            |
| Tên         | Có        | Không rỗng         | Kỹ thuật phần mềm |
| Tín chỉ     | Không     | Mặc định 3         | 3                 |

## Đặc tả use case UC018 “Xem thời khóa biểu”

| Mục            | Nội dung              |
| -------------- | --------------------- |
| Mã use case    | UC018                 |
| Tên            | Xem thời khóa biểu    |
| Tác nhân       | Sinh viên, Giảng viên |
| FR             | Ngoài FR              |
| User story     | US27                  |
| Trạng thái     | Đã có                 |
| Tiền điều kiện | Đã đăng nhập.         |
| Hậu điều kiện  | Không đổi dữ liệu.    |

**Luồng sự kiện chính (thành công)**

| STT | Thực hiện bởi | Hành động                                             |
| --- | ------------- | ----------------------------------------------------- |
| 1   | Người dùng    | mở Thời Khóa Biểu                                     |
| 2   | Hệ thống      | lấy lịch từ `lich_hoc`, mở ở ngày hiện tại            |
| 3   | Người dùng    | chọn tháng hoặc ngày                                  |
| 4   | Hệ thống      | hiển thị chi tiết trong ngày                          |

**Luồng sự kiện thay thế**

| Bước | Thực hiện bởi | Hành động                                                       |
| ---- | ------------- | --------------------------------------------------------------- |
| 2a   | Hệ thống      | giảng viên thấy lịch các lớp phụ trách                          |
| 2b   | Người dùng    | quản trị viên thêm, sửa buổi học; lịch trùng bị từ chối         |

## Đặc tả use case UC019 “Hỏi trợ lý học tập AI”

| Mục            | Nội dung                                                                |
| -------------- | ----------------------------------------------------------------------- |
| Mã use case    | UC019                                                                   |
| Tên            | Hỏi trợ lý học tập AI                                                   |
| Tác nhân       | Sinh viên, DeepSeek API (hệ thống ngoài)                                |
| FR             | FR-11                                                                   |
| User story     | US28                                                                    |
| Trạng thái     | Đã có                                                                   |
| Tiền điều kiện | Đăng nhập vai trò SV; backend đã cấu hình `DEEPSEEK_API_KEY`.           |
| Hậu điều kiện  | Câu trả lời hiển thị trong khung chat; dữ liệu học tập không thay đổi. |

**Luồng sự kiện chính (thành công)**

| STT | Thực hiện bởi | Hành động                                                                                 |
| --- | ------------- | ----------------------------------------------------------------------------------------- |
| 1   | Sinh viên     | mở Trợ lý AI, nhập câu hỏi hoặc chọn câu gợi ý                                            |
| 2   | Hệ thống      | xác thực token, kiểm tra độ dài và giới hạn số câu hỏi                                    |
| 3   | Hệ thống      | gửi câu hỏi, tối đa 10 tin nhắn gần nhất và danh sách công cụ chỉ đọc tới DeepSeek        |
| 4   | DeepSeek API  | chọn công cụ cần dùng                                                                     |
| 5   | Hệ thống      | lấy dữ liệu theo tài khoản trong token, trả kết quả cho DeepSeek                          |
| 6   | DeepSeek API  | viết câu trả lời tiếng Việt                                                               |
| 7   | Hệ thống      | hiển thị câu trả lời dần theo từng phần                                                   |

**Luồng sự kiện thay thế**

| Bước | Thực hiện bởi | Hành động                                                                    |
| ---- | ------------- | ---------------------------------------------------------------------------- |
| 2a   | Hệ thống      | trả 401 nếu chưa đăng nhập, 429 nếu vượt giới hạn                            |
| 3a   | Hệ thống      | báo lỗi nếu DeepSeek lỗi, quá tải, hết số dư hoặc chưa cấu hình khóa         |
| 5a   | Hệ thống      | báo chưa có dữ liệu nếu kết quả tra cứu rỗng                                 |
| 7a   | Sinh viên     | bấm Dừng; hệ thống hủy yêu cầu và giữ phần đã nhận                           |

**Dữ liệu vào/ra**

| Trường    | Bắt buộc? | Điều kiện hợp lệ                | Ví dụ                        |
| --------- | --------- | ------------------------------- | ---------------------------- |
| `message` | Có        | 1–2000 ký tự                    | Ngày mai mình học phòng nào? |
| `history` | Không     | Tối đa 10 mục user hoặc assistant | —                            |

# 4. Các yêu cầu khác

## 4.1 Chức năng (Functionality)

Yêu cầu chung cho nhiều use case. Cột hiện trạng cho biết code đã làm đến đâu.

| Yêu cầu                                                                       | Hiện trạng                                                                                                                                                          |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Phản hồi API theo khuôn `{code, message, data/details}`.                      | Phần lớn đạt; đăng nhập/đăng ký/làm mới trả token ở cấp ngoài.                                                                                                      |
| Chức năng của SV/GV/AD yêu cầu đăng nhập đúng vai trò.                        | Một phần (xem NFR-02).                                                                                                                                              |
| Lỗi CSDL phải được báo để phân biệt với lỗi người dùng; không giả thành công. | **Chưa đạt ở backend:** nhiều repository chuyển sang dữ liệu trong bộ nhớ khi lỗi, dữ liệu ghi sẽ mất khi khởi động lại. Frontend ở chế độ backend có hiển thị lỗi. |
| Xóa dữ liệu quan trọng dùng xóa mềm và có xác nhận.                           | Một phần: học phần, bài tập, nhóm, sinh viên xóa mềm; điểm xóa hẳn.                                                                                                 |
| Dữ liệu đầu vào được kiểm tra ở máy chủ.                                      | Một phần: chỉ một số route có `validateBody`.                                                                                                                       |

## 4.2 Tính dễ dùng (Usability)

- Giao diện tiếng Việt, điều hướng bằng thanh bên gồm 6 mục; có chế độ sáng/tối.
- Mỗi màn hình dữ liệu cần có trạng thái đang tải, lỗi (kèm thử lại) và rỗng.
- Lỗi nhập liệu cần chỉ rõ trường sai và cách sửa.
- Mục tiêu đo được cho NFR-04: xem bảng bên dưới; cần thử với người dùng thật để xác nhận.

## 4.3 Các yêu cầu khác (phi chức năng và kỹ thuật)

| Mã     | Thuộc tính       | Yêu cầu                                                                   | Tiêu chí đo (đề xuất, cần chốt)                                                                  | Hiện trạng                                                                                                                                                                                                                               | Đánh giá       |
| ------ | ---------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| NFR-01 | Hiệu năng        | Thao tác thông thường phản hồi nhanh trong điều kiện sử dụng đã xác định. | Đề xuất: p95 API < 200 ms (ngưỡng ghi trong README), cần chốt tải và môi trường.                 | Có middleware đo (`logger.middleware.ts`, `/metrics`) và `benchmark-nfr.ts`. Chưa chạy lại; số đo trong README chưa được kiểm chứng và cần đo với CSDL thật.                                                                             | Một phần       |
| NFR-02 | Bảo mật          | Mỗi người dùng chỉ truy cập dữ liệu thuộc quyền hạn.                      | 100% API đọc/ghi dữ liệu cá nhân yêu cầu xác thực và kiểm tra quyền sở hữu.                      | Có JWT, băm mật khẩu, `requireRole`, giới hạn tần suất. Chưa đạt: mật khẩu demo được chấp nhận; nhiều route đọc công khai; hoạt động không xác thực; bài tập, nhóm, học phần không kiểm tra sở hữu; token đã đăng xuất vẫn làm mới được. | Chưa đạt       |
| NFR-03 | Tính chính xác   | Công thức tính điểm nhất quán với quy chế đào tạo được chọn.              | Một nguồn công thức duy nhất, có bộ ca kiểm thử đối chiếu quy chế.                               | Công thức bị lặp ở `computeHustScore`, `getGpa`, `getStats` và `score.utils.ts`; tỷ trọng hiển thị lệch công thức; chưa xử lý học lại; có số mặc định giả khi thiếu dữ liệu. Chưa đối chiếu văn bản quy chế.                             | Một phần       |
| NFR-04 | Khả dụng         | Giao diện dễ dùng, hỗ trợ kích thước màn hình phổ biến.                   | Dùng được ở 375, 768, 1024, 1440 px; người dùng mới hoàn thành tác vụ chính không cần hướng dẫn. | Dùng lớp responsive của Tailwind, có trạng thái tải/lỗi/rỗng. Chưa kiểm tra trên thiết bị và chưa thử với người dùng.                                                                                                                    | Cần kiểm chứng |
| NFR-05 | Khả năng bảo trì | Mã nguồn có cấu trúc rõ ràng, dễ kiểm thử và mở rộng.                     | Lint, build và test chạy đạt trong quy trình của nhóm.                                           | Backend phân tầng route/controller/service/repository; có test Vitest và script tích hợp (chưa chạy trong lần soạn này). Dữ liệu dự phòng trong bộ nhớ trộn trong repository làm khó phát hiện lỗi CSDL.                                 | Một phần       |
| NFR-06 | Tương thích      | Hoạt động trên các trình duyệt được thống nhất.                           | Danh sách trình duyệt và phiên bản tối thiểu (chưa thống nhất).                                  | Chưa có danh sách trình duyệt được chốt và chưa có biên bản kiểm thử.                                                                                                                                                                    | Cần kiểm chứng |

**Ràng buộc kỹ thuật (theo code):** React + TypeScript + Vite; Express + TypeScript + Drizzle ORM; PostgreSQL; REST dưới `/api/v1`; tài liệu OpenAPI tại `/api/docs`.

**Lưu ý về dữ liệu:** ERD (`erd_pseudo_code.dbml`) chưa có thực thể cho nhắc nhở, thông báo, hoạt động và điểm rèn luyện. Các thực thể này cần được thiết kế trước khi hoàn thiện FR-09, FR-10.

## Phụ lục – Phủ FR bởi use case

| FR    | Tên                | Use case            |
| ----- | ------------------ | ------------------- |
| FR-01 | Quản lý tài khoản  | UC001, UC002, UC003 |
| FR-02 | Quản lý tài liệu   | UC006               |
| FR-03 | Nhập điểm          | UC007, UC008        |
| FR-04 | Tính điểm học phần | UC009               |
| FR-05 | Tính GPA/CPA       | UC010               |
| FR-06 | Công cụ tính điểm  | UC011               |
| FR-07 | Xếp hạng sinh viên | UC012               |
| FR-08 | Quản lý deadline   | UC013               |
| FR-09 | Nhắc nhở deadline  | UC015               |
| FR-10 | Quản lý hoạt động  | UC016               |
| FR-11 | Trợ lý học tập AI  | UC019               |
