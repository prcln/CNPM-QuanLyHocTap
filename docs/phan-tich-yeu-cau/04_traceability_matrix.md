# QLHT – Ma trận truy vết yêu cầu

> **Hiện trạng code:** đánh giá bằng cách đọc mã nguồn nhánh `impl/backend` (commit `b75413d` cùng các thay đổi chưa commit trong thư mục làm việc, gồm công cụ dự đoán điểm đang được hoàn thiện song song) ngày 06/12/2026. Chưa chạy ứng dụng để kiểm thử. Cần rà lại sau khi các bản sửa bảo mật (làm riêng) được gộp.
>
> **Bổ sung 22/12/2026:** US28 (trợ lý học tập AI) đánh giá theo nhánh `main` và bộ test `npm run test:ai`; các story khác giữ nguyên đánh giá ngày 06/12/2026.

Nguồn gốc của FR/NFR là `docs/requirements.md`. Dự án chưa có bản ghi phỏng vấn hay khảo sát nên không có mã yêu cầu thô (RAW ID).

## 1. Tổng hợp theo FR

| FR | Tên | Epic | User story | Acceptance criteria | Use case | AC đạt | Trạng thái |
|---|---|---|---|---|---|---|---|
| FR-01 | Quản lý tài khoản | EP01 | US01, US02, US03 | AC-US01-01…05, AC-US02-01…04, AC-US03-01…02 | UC001, UC002, UC003 | 6/11 | Một phần |
| FR-02 | Quản lý tài liệu | EP02 | US06, US07 | AC-US06-01…02, AC-US07-01…03 | UC006 | 5/5 | Đã có |
| FR-03 | Nhập điểm | EP03 | US08, US09, US10 | AC-US08-01…03, AC-US09-01…04, AC-US10-01…04 | UC007, UC008 | 5/11 | Một phần |
| FR-04 | Tính điểm học phần | EP04 | US11 | AC-US11-01…05 | UC009 | 3/5 | Một phần |
| FR-05 | Tính GPA/CPA | EP04 | US12 | AC-US12-01…05 | UC010 | 2/5 | Một phần |
| FR-06 | Công cụ tính điểm | EP04 | US13, US14 | AC-US13-01…03, AC-US14-01…02 | UC011 | 5/5 | Đã có |
| FR-07 | Xếp hạng sinh viên | EP04 | US15 | AC-US15-01…02 | UC012 | 0/2 | Thiếu |
| FR-08 | Quản lý deadline | EP05 | US16, US17, US18 | AC-US16-01…03, AC-US17-01…05, AC-US18-01…03 | UC013 | 5/11 | Một phần |
| FR-09 | Nhắc nhở deadline | EP05 | US19, US20 | AC-US19-01…02, AC-US20-01…03 | UC015 | 2/5 | Một phần |
| FR-10 | Quản lý hoạt động | EP06 | US22, US23, US24 | AC-US22-01…04, AC-US23-01…04, AC-US24-01…02 | UC016 | 3/10 | Một phần |
| FR-11 | Trợ lý học tập AI | EP08 | US28 | AC-US28-01…06 | UC019 | 6/6 | Đã có |

## 2. Chi tiết theo tiêu chí

| FR | Epic | Feature | US | AC | Use case | Mã nguồn | Code đáp ứng |
|---|---|---|---|---|---|---|---|
| FR-01 | EP01 | F01 | US01 | AC-US01-01 | UC001 | `auth.routes.ts`, `auth.service.ts#register`, `register-form.tsx` | Có |
| FR-01 | EP01 | F01 | US01 | AC-US01-02 | UC001 | `auth.routes.ts`, `auth.service.ts#register`, `register-form.tsx` | Có |
| FR-01 | EP01 | F01 | US01 | AC-US01-03 | UC001 | `auth.routes.ts`, `auth.service.ts#register`, `register-form.tsx` | Có |
| FR-01 | EP01 | F01 | US01 | AC-US01-04 | UC001 | `auth.routes.ts`, `auth.service.ts#register`, `register-form.tsx` | Chưa |
| FR-01 | EP01 | F01 | US01 | AC-US01-05 | UC001 | `auth.routes.ts`, `auth.service.ts#register`, `register-form.tsx` | Chưa |
| FR-01 | EP01 | F01 | US02 | AC-US02-01 | UC002 | `auth.service.ts#login`, `LoginPage.tsx`, `AuthContext.tsx` | Có |
| FR-01 | EP01 | F01 | US02 | AC-US02-02 | UC002 | `auth.service.ts#login`, `LoginPage.tsx`, `AuthContext.tsx` | Có |
| FR-01 | EP01 | F01 | US02 | AC-US02-03 | UC002 | `auth.service.ts#login`, `LoginPage.tsx`, `AuthContext.tsx` | Chưa |
| FR-01 | EP01 | F01 | US02 | AC-US02-04 | UC002 | `auth.service.ts#login`, `LoginPage.tsx`, `AuthContext.tsx` | Chưa |
| FR-01 | EP01 | F01 | US03 | AC-US03-01 | UC003 | `Sidebar.tsx`, `auth.controller.ts#logout`, `auth.service.ts#logout` | Có |
| FR-01 | EP01 | F01 | US03 | AC-US03-02 | UC003 | `Sidebar.tsx`, `auth.controller.ts#logout`, `auth.service.ts#logout` | Chưa |
| FR-02 | EP02 | F03 | US06 | AC-US06-01 | UC006 | `document.routes.ts`, `document.service.ts`, `DocumentList.tsx` | Có |
| FR-02 | EP02 | F03 | US06 | AC-US06-02 | UC006 | `document.routes.ts`, `document.service.ts`, `DocumentList.tsx` | Có |
| FR-02 | EP02 | F03 | US07 | AC-US07-01 | UC006 | `document.routes.ts`, `document.service.ts`, `DocumentList.tsx` | Có |
| FR-02 | EP02 | F03 | US07 | AC-US07-02 | UC006 | `document.routes.ts`, `document.service.ts`, `DocumentList.tsx` | Có |
| FR-02 | EP02 | F03 | US07 | AC-US07-03 | UC006 | `document.routes.ts`, `document.service.ts`, `DocumentList.tsx` | Có |
| FR-03 | EP03 | F04 | US08 | AC-US08-01 | UC007 | `GET /students/me/grades`, `GradeTracker.tsx` | Có |
| FR-03 | EP03 | F04 | US08 | AC-US08-02 | UC007 | `GET /students/me/grades`, `GradeTracker.tsx` | Có |
| FR-03 | EP03 | F04 | US08 | AC-US08-03 | UC007 | `GET /students/me/grades`, `GradeTracker.tsx` | Chưa |
| FR-03 | EP03 | F04 | US09 | AC-US09-01 | UC008 | `PUT/POST /students/me/grades/:malh`, `CourseGradeDetailModal.tsx` | Có |
| FR-03 | EP03 | F04 | US09 | AC-US09-02 | UC008 | `PUT/POST /students/me/grades/:malh`, `CourseGradeDetailModal.tsx` | Chưa |
| FR-03 | EP03 | F04 | US09 | AC-US09-03 | UC008 | `PUT/POST /students/me/grades/:malh`, `CourseGradeDetailModal.tsx` | Chưa |
| FR-03 | EP03 | F04 | US09 | AC-US09-04 | UC008 | `PUT/POST /students/me/grades/:malh`, `CourseGradeDetailModal.tsx` | Chưa |
| FR-03 | EP03 | F04 | US10 | AC-US10-01 | UC008 | `/classes/:malh/grades*`, `grade.controller.ts` | Có |
| FR-03 | EP03 | F04 | US10 | AC-US10-02 | UC008 | `/classes/:malh/grades*`, `grade.controller.ts` | Có |
| FR-03 | EP03 | F04 | US10 | AC-US10-03 | UC008 | `/classes/:malh/grades*`, `grade.controller.ts` | Chưa |
| FR-03 | EP03 | F04 | US10 | AC-US10-04 | UC008 | `/classes/:malh/grades*`, `grade.controller.ts` | Chưa |
| FR-04 | EP04 | F05 | US11 | AC-US11-01 | UC009 | `grade.service.ts#computeHustScore`, `score.utils.ts#calculateHustGrade`, `tests/score.utils.test.ts` | Có |
| FR-04 | EP04 | F05 | US11 | AC-US11-02 | UC009 | `grade.service.ts#computeHustScore`, `score.utils.ts#calculateHustGrade`, `tests/score.utils.test.ts` | Có |
| FR-04 | EP04 | F05 | US11 | AC-US11-03 | UC009 | `grade.service.ts#computeHustScore`, `score.utils.ts#calculateHustGrade`, `tests/score.utils.test.ts` | Có |
| FR-04 | EP04 | F05 | US11 | AC-US11-04 | UC009 | `grade.service.ts#computeHustScore`, `score.utils.ts#calculateHustGrade`, `tests/score.utils.test.ts` | Chưa |
| FR-04 | EP04 | F05 | US11 | AC-US11-05 | UC009 | `grade.service.ts#computeHustScore`, `score.utils.ts#calculateHustGrade`, `tests/score.utils.test.ts` | Chưa |
| FR-05 | EP04 | F05 | US12 | AC-US12-01 | UC010 | `student.service.ts#getGpa/getCpa/getStats`, `GradeTracker.tsx` | Có |
| FR-05 | EP04 | F05 | US12 | AC-US12-02 | UC010 | `student.service.ts#getGpa/getCpa/getStats`, `GradeTracker.tsx` | Có |
| FR-05 | EP04 | F05 | US12 | AC-US12-03 | UC010 | `student.service.ts#getGpa/getCpa/getStats`, `GradeTracker.tsx` | Chưa |
| FR-05 | EP04 | F05 | US12 | AC-US12-04 | UC010 | `student.service.ts#getGpa/getCpa/getStats`, `GradeTracker.tsx` | Chưa |
| FR-05 | EP04 | F05 | US12 | AC-US12-05 | UC010 | `student.service.ts#getGpa/getCpa/getStats`, `GradeTracker.tsx` | Chưa |
| FR-06 | EP04 | F06 | US13 | AC-US13-01 | UC011 | `GradeSimulator.tsx`, `score.utils.ts#calculateSimulationImpact`, `POST /students/me/grades/simulate` (thay đổi chưa commit) | Có |
| FR-06 | EP04 | F06 | US13 | AC-US13-02 | UC011 | `GradeSimulator.tsx`, `score.utils.ts#calculateSimulationImpact`, `POST /students/me/grades/simulate` (thay đổi chưa commit) | Có |
| FR-06 | EP04 | F06 | US13 | AC-US13-03 | UC011 | `GradeSimulator.tsx`, `score.utils.ts#calculateSimulationImpact`, `POST /students/me/grades/simulate` (thay đổi chưa commit) | Có |
| FR-06 | EP04 | F06 | US14 | AC-US14-01 | UC011 | `GradeSimulator.tsx`, `score.utils.ts#calculateRequiredFinalScore` (thay đổi chưa commit) | Có |
| FR-06 | EP04 | F06 | US14 | AC-US14-02 | UC011 | `GradeSimulator.tsx`, `score.utils.ts#calculateRequiredFinalScore` (thay đổi chưa commit) | Có |
| FR-07 | EP04 | F07 | US15 | AC-US15-01 | UC012 | Không có | Chưa |
| FR-07 | EP04 | F07 | US15 | AC-US15-02 | UC012 | Không có | Chưa |
| FR-08 | EP05 | F08 | US16 | AC-US16-01 | UC013 | `GET /assignments`, `AssignmentList.tsx` | Có |
| FR-08 | EP05 | F08 | US16 | AC-US16-02 | UC013 | `GET /assignments`, `AssignmentList.tsx` | Có |
| FR-08 | EP05 | F08 | US16 | AC-US16-03 | UC013 | `GET /assignments`, `AssignmentList.tsx` | Chưa |
| FR-08 | EP05 | F08 | US17 | AC-US17-01 | UC013 | `AssignmentModal.tsx`, `assignment.controller.ts`, `assignment.repository.ts` | Có |
| FR-08 | EP05 | F08 | US17 | AC-US17-02 | UC013 | `AssignmentModal.tsx`, `assignment.controller.ts`, `assignment.repository.ts` | Có |
| FR-08 | EP05 | F08 | US17 | AC-US17-03 | UC013 | `AssignmentModal.tsx`, `assignment.controller.ts`, `assignment.repository.ts` | Chưa |
| FR-08 | EP05 | F08 | US17 | AC-US17-04 | UC013 | `AssignmentModal.tsx`, `assignment.controller.ts`, `assignment.repository.ts` | Chưa |
| FR-08 | EP05 | F08 | US17 | AC-US17-05 | UC013 | `AssignmentModal.tsx`, `assignment.controller.ts`, `assignment.repository.ts` | Chưa |
| FR-08 | EP05 | F08 | US18 | AC-US18-01 | UC013 | `PATCH /assignments/:mabt/toggle-status` | Có |
| FR-08 | EP05 | F08 | US18 | AC-US18-02 | UC013 | `PATCH /assignments/:mabt/toggle-status` | Chưa |
| FR-08 | EP05 | F08 | US18 | AC-US18-03 | UC013 | `PATCH /assignments/:mabt/toggle-status` | Chưa |
| FR-09 | EP05 | F09 | US19 | AC-US19-01 | UC015 | `OverviewDashboard.tsx#getDueStatus`, `AssignmentList.tsx`, `getStats.urgentDeadlinesCount` | Có |
| FR-09 | EP05 | F09 | US19 | AC-US19-02 | UC015 | `OverviewDashboard.tsx#getDueStatus`, `AssignmentList.tsx`, `getStats.urgentDeadlinesCount` | Có |
| FR-09 | EP05 | F09 | US20 | AC-US20-01 | UC015 | Không có bộ định thời, bảng cấu hình hay kênh thông báo | Chưa |
| FR-09 | EP05 | F09 | US20 | AC-US20-02 | UC015 | Không có bộ định thời, bảng cấu hình hay kênh thông báo | Chưa |
| FR-09 | EP05 | F09 | US20 | AC-US20-03 | UC015 | Không có bộ định thời, bảng cấu hình hay kênh thông báo | Chưa |
| FR-10 | EP06 | F11 | US22 | AC-US22-01 | UC016 | `activity.service.ts`, `ExtracurricularView.tsx` | Có |
| FR-10 | EP06 | F11 | US22 | AC-US22-02 | UC016 | `activity.service.ts`, `ExtracurricularView.tsx` | Có |
| FR-10 | EP06 | F11 | US22 | AC-US22-03 | UC016 | `activity.service.ts`, `ExtracurricularView.tsx` | Chưa |
| FR-10 | EP06 | F11 | US22 | AC-US22-04 | UC016 | `activity.service.ts`, `ExtracurricularView.tsx` | Chưa |
| FR-10 | EP06 | F11 | US23 | AC-US23-01 | UC016 | `POST /activities/:id/toggle` | Có |
| FR-10 | EP06 | F11 | US23 | AC-US23-02 | UC016 | `POST /activities/:id/toggle` | Chưa |
| FR-10 | EP06 | F11 | US23 | AC-US23-03 | UC016 | `POST /activities/:id/toggle` | Chưa |
| FR-10 | EP06 | F11 | US23 | AC-US23-04 | UC016 | `POST /activities/:id/toggle` | Chưa |
| FR-10 | EP06 | F11 | US24 | AC-US24-01 | UC016 | Trường `attended` luôn là false; chỉ có toast tức thời | Chưa |
| FR-10 | EP06 | F11 | US24 | AC-US24-02 | UC016 | Trường `attended` luôn là false; chỉ có toast tức thời | Chưa |
| FR-11 | EP08 | F14 | US28 | AC-US28-01 | UC019 | `ai.service.ts`, `ai.tools.ts`, `AIChatbot.tsx` | Có |
| FR-11 | EP08 | F14 | US28 | AC-US28-02 | UC019 | `ai.tools.ts`, `ai.controller.ts` | Có |
| FR-11 | EP08 | F14 | US28 | AC-US28-03 | UC019 | `ai.routes.ts` | Có |
| FR-11 | EP08 | F14 | US28 | AC-US28-04 | UC019 | `ai.controller.ts`, `deepseek.client.ts`, `AIChatbot.tsx` | Có |
| FR-11 | EP08 | F14 | US28 | AC-US28-05 | UC019 | `ai.routes.ts` | Có |
| FR-11 | EP08 | F14 | US28 | AC-US28-06 | UC019 | `deepseek.client.ts`, `ai.controller.ts`, `AIChatbot.tsx` | Có |
| Ngoài FR | EP01 | F02 | US04 | AC-US04-01 | UC004 | `GET/PUT /students/me`, `/lecturers/me` | Có |
| Ngoài FR | EP01 | F02 | US04 | AC-US04-02 | UC004 | `GET/PUT /students/me`, `/lecturers/me` | Có |
| Ngoài FR | EP01 | F02 | US04 | AC-US04-03 | UC004 | `GET/PUT /students/me`, `/lecturers/me` | Chưa |
| Ngoài FR | EP01 | F02 | US05 | AC-US05-01 | UC005 | `account.routes.ts`, `student.routes.ts`, `lecturer.routes.ts` | Có |
| Ngoài FR | EP01 | F02 | US05 | AC-US05-02 | UC005 | `account.routes.ts`, `student.routes.ts`, `lecturer.routes.ts` | Có |
| Ngoài FR | EP01 | F02 | US05 | AC-US05-03 | UC005 | `account.routes.ts`, `student.routes.ts`, `lecturer.routes.ts` | Chưa |
| Ngoài FR | EP05 | F10 | US21 | AC-US21-01 | UC014 | `AssignmentGroupModal.tsx`, `group.routes.ts` | Có |
| Ngoài FR | EP05 | F10 | US21 | AC-US21-02 | UC014 | `AssignmentGroupModal.tsx`, `group.routes.ts` | Có |
| Ngoài FR | EP05 | F10 | US21 | AC-US21-03 | UC014 | `AssignmentGroupModal.tsx`, `group.routes.ts` | Chưa |
| Ngoài FR | EP05 | F10 | US21 | AC-US21-04 | UC014 | `AssignmentGroupModal.tsx`, `group.routes.ts` | Chưa |
| Ngoài FR | EP07 | F12 | US25 | AC-US25-01 | UC017 | `CourseList.tsx`, `CourseModal.tsx`, `course.routes.ts` | Có |
| Ngoài FR | EP07 | F12 | US25 | AC-US25-02 | UC017 | `CourseList.tsx`, `CourseModal.tsx`, `course.routes.ts` | Có |
| Ngoài FR | EP07 | F12 | US25 | AC-US25-03 | UC017 | `CourseList.tsx`, `CourseModal.tsx`, `course.routes.ts` | Chưa |
| Ngoài FR | EP07 | F12 | US25 | AC-US25-04 | UC017 | `CourseList.tsx`, `CourseModal.tsx`, `course.routes.ts` | Chưa |
| Ngoài FR | EP07 | F12 | US25 | AC-US25-05 | UC017 | `CourseList.tsx`, `CourseModal.tsx`, `course.routes.ts` | Chưa |
| Ngoài FR | EP07 | F12 | US26 | AC-US26-01 | UC017 | `class.routes.ts`, `/students/me/classes/:malh` | Có |
| Ngoài FR | EP07 | F12 | US26 | AC-US26-02 | UC017 | `class.routes.ts`, `/students/me/classes/:malh` | Có |
| Ngoài FR | EP07 | F12 | US26 | AC-US26-03 | UC017 | `class.routes.ts`, `/students/me/classes/:malh` | Chưa |
| Ngoài FR | EP07 | F13 | US27 | AC-US27-01 | UC018 | `ScheduleView.tsx`, `schedule.routes.ts`, `/students/me/schedule` | Có |
| Ngoài FR | EP07 | F13 | US27 | AC-US27-02 | UC018 | `ScheduleView.tsx`, `schedule.routes.ts`, `/students/me/schedule` | Có |
| Ngoài FR | EP07 | F13 | US27 | AC-US27-03 | UC018 | `ScheduleView.tsx`, `schedule.routes.ts`, `/students/me/schedule` | Có |
| Ngoài FR | EP07 | F13 | US27 | AC-US27-04 | UC018 | `ScheduleView.tsx`, `schedule.routes.ts`, `/students/me/schedule` | Có |

## 3. NFR

| NFR | Thuộc tính | User story liên quan | Đánh giá |
|---|---|---|---|
| NFR-01 | Hiệu năng | US20 | Một phần |
| NFR-02 | Bảo mật | US01, US02, US03, US04, US05, US06, US07, US08, US09, US10, US15, US16, US17, US18, US21, US23, US24, US25, US26, US28 | Chưa đạt |
| NFR-03 | Tính chính xác | US08, US09, US11, US12, US13, US14, US22 | Một phần |
| NFR-04 | Khả dụng | US16, US19, US27 | Cần kiểm chứng |
| NFR-05 | Khả năng bảo trì | — | Một phần |
| NFR-06 | Tương thích | — | Cần kiểm chứng |
