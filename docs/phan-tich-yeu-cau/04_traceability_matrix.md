# QLHT – Ma trận truy vết yêu cầu

> **Hiện trạng code:** rà lại ngày 22/12/2026 trên nhánh `main` (commit `dcee409` và các bản sửa cùng ngày) bằng cách đọc mã nguồn, chạy các bộ test backend và frontend, và gọi thử API. Thay cho đánh giá ngày 06/12/2026.
>
> **Phạm vi:** US15 (xếp hạng) để giai đoạn sau, không tính vào tỷ lệ AC đạt. Mã US10 không sử dụng.

Nguồn gốc của FR/NFR là `docs/requirements.md`. Dự án chưa có bản ghi phỏng vấn hay khảo sát nên không có mã yêu cầu thô (RAW ID).

## 1. Tổng hợp theo FR

| FR | Tên | Epic | User story | Acceptance criteria | Use case | AC đạt | Trạng thái |
|---|---|---|---|---|---|---|---|
| FR-01 | Quản lý tài khoản | EP01 | US01, US02, US03 | AC-US01-01…05, AC-US02-01…04, AC-US03-01…02 | UC001, UC002, UC003 | 11/11 | Đã có |
| FR-02 | Quản lý tài liệu | EP02 | US06, US07 | AC-US06-01…02, AC-US07-01…03 | UC006 | 5/5 | Đã có |
| FR-03 | Nhập điểm | EP03 | US08, US09 | AC-US08-01…03, AC-US09-01…04 | UC007, UC008 | 7/7 | Đã có |
| FR-04 | Tính điểm học phần | EP04 | US11 | AC-US11-01…05 | UC009 | 5/5 | Đã có |
| FR-05 | Tính GPA/CPA | EP04 | US12 | AC-US12-01…05 | UC010 | 5/5 | Đã có |
| FR-06 | Công cụ tính điểm | EP04 | US13, US14 | AC-US13-01…03, AC-US14-01…02 | UC011 | 5/5 | Đã có |
| FR-07 | Xếp hạng sinh viên | EP04 | US15 | AC-US15-01…02 | UC012 | — | Ngoài phạm vi |
| FR-08 | Quản lý deadline | EP05 | US16, US17, US18 | AC-US16-01…03, AC-US17-01…05, AC-US18-01…03 | UC013 | 11/11 | Đã có |
| FR-09 | Nhắc nhở deadline | EP05 | US19, US20 | AC-US19-01…02, AC-US20-01…03 | UC015 | 5/5 | Đã có |
| FR-10 | Quản lý hoạt động | EP06 | US22, US23, US24 | AC-US22-01…04, AC-US23-01…04, AC-US24-01…02 | UC016 | 10/10 | Đã có |
| FR-11 | Trợ lý học tập AI | EP08 | US28 | AC-US28-01…06 | UC019 | 6/6 | Đã có |
| FR-12 | Hồ sơ cá nhân | EP01 | US04 | AC-US04-01…03 | UC004 | 3/3 | Đã có |
| FR-13 | Quản trị người dùng | EP01 | US05 | AC-US05-01…03 | UC005 | 3/3 | Đã có |
| FR-14 | Nhóm bài tập | EP05 | US21 | AC-US21-01…04 | UC014 | 4/4 | Đã có |
| FR-15 | Học phần và lớp | EP07 | US25, US26 | AC-US25-01…05, AC-US26-01…03 | UC017 | 8/8 | Đã có |
| FR-16 | Thời khóa biểu | EP07 | US27 | AC-US27-01…04 | UC018 | 4/4 | Đã có |

## 2. Chi tiết theo tiêu chí

| FR | Epic | Feature | US | AC | Use case | Mã nguồn | Code đáp ứng |
|---|---|---|---|---|---|---|---|
| FR-01 | EP01 | F01 | US01 | AC-US01-01 | UC001 | `auth.routes.ts`, `auth.service.ts#register`, `register-form.tsx` | Có |
| FR-01 | EP01 | F01 | US01 | AC-US01-02 | UC001 | `auth.routes.ts`, `auth.service.ts#register`, `register-form.tsx` | Có |
| FR-01 | EP01 | F01 | US01 | AC-US01-03 | UC001 | `auth.routes.ts`, `auth.service.ts#register`, `register-form.tsx` | Có |
| FR-01 | EP01 | F01 | US01 | AC-US01-04 | UC001 | `auth.routes.ts`, `auth.service.ts#register`, `register-form.tsx` | Có |
| FR-01 | EP01 | F01 | US01 | AC-US01-05 | UC001 | `auth.routes.ts`, `auth.service.ts#register`, `register-form.tsx` | Có |
| FR-01 | EP01 | F01 | US02 | AC-US02-01 | UC002 | `auth.service.ts#login`, `LoginPage.tsx`, `AuthContext.tsx`, `client.ts` | Có |
| FR-01 | EP01 | F01 | US02 | AC-US02-02 | UC002 | `auth.service.ts#login`, `LoginPage.tsx`, `AuthContext.tsx`, `client.ts` | Có |
| FR-01 | EP01 | F01 | US02 | AC-US02-03 | UC002 | `auth.service.ts#login`, `LoginPage.tsx`, `AuthContext.tsx`, `client.ts` | Có |
| FR-01 | EP01 | F01 | US02 | AC-US02-04 | UC002 | `auth.service.ts#login`, `LoginPage.tsx`, `AuthContext.tsx`, `client.ts` | Có |
| FR-01 | EP01 | F01 | US03 | AC-US03-01 | UC003 | `Sidebar.tsx`, `auth.controller.ts#logout`, `auth.service.ts#logout` | Có |
| FR-01 | EP01 | F01 | US03 | AC-US03-02 | UC003 | `Sidebar.tsx`, `auth.controller.ts#logout`, `auth.service.ts#logout` | Có |
| FR-02 | EP02 | F03 | US06 | AC-US06-01 | UC006 | `document.routes.ts`, `document.service.ts`, `DocumentList.tsx` | Có |
| FR-02 | EP02 | F03 | US06 | AC-US06-02 | UC006 | `document.routes.ts`, `document.service.ts`, `DocumentList.tsx` | Có |
| FR-02 | EP02 | F03 | US07 | AC-US07-01 | UC006 | `document.routes.ts`, `document.service.ts`, `DocumentList.tsx` | Có |
| FR-02 | EP02 | F03 | US07 | AC-US07-02 | UC006 | `document.routes.ts`, `document.service.ts`, `DocumentList.tsx` | Có |
| FR-02 | EP02 | F03 | US07 | AC-US07-03 | UC006 | `document.routes.ts`, `document.service.ts`, `DocumentList.tsx` | Có |
| FR-03 | EP03 | F04 | US08 | AC-US08-01 | UC007 | `GET /students/me/grades`, `GradeTracker.tsx` | Có |
| FR-03 | EP03 | F04 | US08 | AC-US08-02 | UC007 | `GET /students/me/grades`, `GradeTracker.tsx` | Có |
| FR-03 | EP03 | F04 | US08 | AC-US08-03 | UC007 | `GET /students/me/grades`, `GradeTracker.tsx` | Có |
| FR-03 | EP03 | F04 | US09 | AC-US09-01 | UC008 | `PUT/POST/DELETE /students/me/grades/:malh`, `grade.service.ts`, `CourseGradeDetailModal.tsx`, `GradeTracker.tsx` | Có |
| FR-03 | EP03 | F04 | US09 | AC-US09-02 | UC008 | `PUT/POST/DELETE /students/me/grades/:malh`, `grade.service.ts`, `CourseGradeDetailModal.tsx`, `GradeTracker.tsx` | Có |
| FR-03 | EP03 | F04 | US09 | AC-US09-03 | UC008 | `PUT/POST/DELETE /students/me/grades/:malh`, `grade.service.ts`, `CourseGradeDetailModal.tsx`, `GradeTracker.tsx` | Có |
| FR-03 | EP03 | F04 | US09 | AC-US09-04 | UC008 | `PUT/POST/DELETE /students/me/grades/:malh`, `grade.service.ts`, `CourseGradeDetailModal.tsx`, `GradeTracker.tsx` | Có |
| FR-04 | EP04 | F05 | US11 | AC-US11-01 | UC009 | `grading.ts#computeCourseGrade`, `CourseGradeDetailModal.tsx`, `CourseModal.tsx`, `score.utils.test.ts` | Có |
| FR-04 | EP04 | F05 | US11 | AC-US11-02 | UC009 | `grading.ts#computeCourseGrade`, `CourseGradeDetailModal.tsx`, `CourseModal.tsx`, `score.utils.test.ts` | Có |
| FR-04 | EP04 | F05 | US11 | AC-US11-03 | UC009 | `grading.ts#computeCourseGrade`, `CourseGradeDetailModal.tsx`, `CourseModal.tsx`, `score.utils.test.ts` | Có |
| FR-04 | EP04 | F05 | US11 | AC-US11-04 | UC009 | `grading.ts#computeCourseGrade`, `CourseGradeDetailModal.tsx`, `CourseModal.tsx`, `score.utils.test.ts` | Có |
| FR-04 | EP04 | F05 | US11 | AC-US11-05 | UC009 | `grading.ts#computeCourseGrade`, `CourseGradeDetailModal.tsx`, `CourseModal.tsx`, `score.utils.test.ts` | Có |
| FR-05 | EP04 | F05 | US12 | AC-US12-01 | UC010 | `grade.service.ts#getGpa`, `grade.service.ts#getCpa`, `grading.ts#officialAttempts`, `student.service.ts#getStats`, `GradeTracker.tsx` | Có |
| FR-05 | EP04 | F05 | US12 | AC-US12-02 | UC010 | `grade.service.ts#getGpa`, `grade.service.ts#getCpa`, `grading.ts#officialAttempts`, `student.service.ts#getStats`, `GradeTracker.tsx` | Có |
| FR-05 | EP04 | F05 | US12 | AC-US12-03 | UC010 | `grade.service.ts#getGpa`, `grade.service.ts#getCpa`, `grading.ts#officialAttempts`, `student.service.ts#getStats`, `GradeTracker.tsx` | Có |
| FR-05 | EP04 | F05 | US12 | AC-US12-04 | UC010 | `grade.service.ts#getGpa`, `grade.service.ts#getCpa`, `grading.ts#officialAttempts`, `student.service.ts#getStats`, `GradeTracker.tsx` | Có |
| FR-05 | EP04 | F05 | US12 | AC-US12-05 | UC010 | `grade.service.ts#getGpa`, `grade.service.ts#getCpa`, `grading.ts#officialAttempts`, `student.service.ts#getStats`, `GradeTracker.tsx` | Có |
| FR-06 | EP04 | F06 | US13 | AC-US13-01 | UC011 | `GradeSimulator.tsx`, `score.utils.ts#calculateSimulationImpact`, `POST /students/me/grades/simulate` | Có |
| FR-06 | EP04 | F06 | US13 | AC-US13-02 | UC011 | `GradeSimulator.tsx`, `score.utils.ts#calculateSimulationImpact`, `POST /students/me/grades/simulate` | Có |
| FR-06 | EP04 | F06 | US13 | AC-US13-03 | UC011 | `GradeSimulator.tsx`, `score.utils.ts#calculateSimulationImpact`, `POST /students/me/grades/simulate` | Có |
| FR-06 | EP04 | F06 | US14 | AC-US14-01 | UC011 | `GradeSimulator.tsx`, `grading.ts#requiredFinalScore` | Có |
| FR-06 | EP04 | F06 | US14 | AC-US14-02 | UC011 | `GradeSimulator.tsx`, `grading.ts#requiredFinalScore` | Có |
| FR-07 | EP04 | F07 | US15 | AC-US15-01 | UC012 | Không có | Ngoài phạm vi |
| FR-07 | EP04 | F07 | US15 | AC-US15-02 | UC012 | Không có | Ngoài phạm vi |
| FR-08 | EP05 | F08 | US16 | AC-US16-01 | UC013 | `GET /assignments`, `assignment.service.ts#listForStudent`, `AssignmentList.tsx` | Có |
| FR-08 | EP05 | F08 | US16 | AC-US16-02 | UC013 | `GET /assignments`, `assignment.service.ts#listForStudent`, `AssignmentList.tsx` | Có |
| FR-08 | EP05 | F08 | US16 | AC-US16-03 | UC013 | `GET /assignments`, `assignment.service.ts#listForStudent`, `AssignmentList.tsx` | Có |
| FR-08 | EP05 | F08 | US17 | AC-US17-01 | UC013 | `AssignmentModal.tsx`, `assignment.service.ts`, `assignment.repository.ts` | Có |
| FR-08 | EP05 | F08 | US17 | AC-US17-02 | UC013 | `AssignmentModal.tsx`, `assignment.service.ts`, `assignment.repository.ts` | Có |
| FR-08 | EP05 | F08 | US17 | AC-US17-03 | UC013 | `AssignmentModal.tsx`, `assignment.service.ts`, `assignment.repository.ts` | Có |
| FR-08 | EP05 | F08 | US17 | AC-US17-04 | UC013 | `AssignmentModal.tsx`, `assignment.service.ts`, `assignment.repository.ts` | Có |
| FR-08 | EP05 | F08 | US17 | AC-US17-05 | UC013 | `AssignmentModal.tsx`, `assignment.service.ts`, `assignment.repository.ts` | Có |
| FR-08 | EP05 | F08 | US18 | AC-US18-01 | UC013 | `PATCH /assignments/:mabt/toggle-status`, `assignment.repository.ts#upsertProgress` | Có |
| FR-08 | EP05 | F08 | US18 | AC-US18-02 | UC013 | `PATCH /assignments/:mabt/toggle-status`, `assignment.repository.ts#upsertProgress` | Có |
| FR-08 | EP05 | F08 | US18 | AC-US18-03 | UC013 | `PATCH /assignments/:mabt/toggle-status`, `assignment.repository.ts#upsertProgress` | Có |
| FR-09 | EP05 | F09 | US19 | AC-US19-01 | UC015 | `OverviewDashboard.tsx`, `AssignmentList.tsx`, `deadline.utils.ts#getDeadlineBadgeInfo` | Có |
| FR-09 | EP05 | F09 | US19 | AC-US19-02 | UC015 | `OverviewDashboard.tsx`, `AssignmentList.tsx`, `deadline.utils.ts#getDeadlineBadgeInfo` | Có |
| FR-09 | EP05 | F09 | US20 | AC-US20-01 | UC015 | `reminder.scheduler.ts#sweepStudentReminders`, `notification.service.ts`, `NotificationCenter.tsx` | Có |
| FR-09 | EP05 | F09 | US20 | AC-US20-02 | UC015 | `reminder.scheduler.ts#sweepStudentReminders`, `notification.service.ts`, `NotificationCenter.tsx` | Có |
| FR-09 | EP05 | F09 | US20 | AC-US20-03 | UC015 | `reminder.scheduler.ts#sweepStudentReminders`, `notification.service.ts`, `NotificationCenter.tsx` | Có |
| FR-10 | EP06 | F11 | US22 | AC-US22-01 | UC016 | `activity.service.ts`, `activity.repository.ts`, `ExtracurricularView.tsx` | Có |
| FR-10 | EP06 | F11 | US22 | AC-US22-02 | UC016 | `activity.service.ts`, `activity.repository.ts`, `ExtracurricularView.tsx` | Có |
| FR-10 | EP06 | F11 | US22 | AC-US22-03 | UC016 | `activity.service.ts`, `activity.repository.ts`, `ExtracurricularView.tsx` | Có |
| FR-10 | EP06 | F11 | US22 | AC-US22-04 | UC016 | `activity.service.ts`, `activity.repository.ts`, `ExtracurricularView.tsx` | Có |
| FR-10 | EP06 | F11 | US23 | AC-US23-01 | UC016 | `POST /activities/:id/toggle`, `activity.repository.ts#toggleRegistration` | Có |
| FR-10 | EP06 | F11 | US23 | AC-US23-02 | UC016 | `POST /activities/:id/toggle`, `activity.repository.ts#toggleRegistration` | Có |
| FR-10 | EP06 | F11 | US23 | AC-US23-03 | UC016 | `POST /activities/:id/toggle`, `activity.repository.ts#toggleRegistration` | Có |
| FR-10 | EP06 | F11 | US23 | AC-US23-04 | UC016 | `POST /activities/:id/toggle`, `activity.repository.ts#toggleRegistration` | Có |
| FR-10 | EP06 | F11 | US24 | AC-US24-01 | UC016 | `activity.service.ts`, `reminder.scheduler.ts`, `ExtracurricularView.tsx` | Có |
| FR-10 | EP06 | F11 | US24 | AC-US24-02 | UC016 | `activity.service.ts`, `reminder.scheduler.ts`, `ExtracurricularView.tsx` | Có |
| FR-11 | EP08 | F14 | US28 | AC-US28-01 | UC019 | `ai.service.ts`, `ai.tools.ts`, `AIChatbot.tsx` | Có |
| FR-11 | EP08 | F14 | US28 | AC-US28-02 | UC019 | `ai.tools.ts`, `ai.controller.ts` | Có |
| FR-11 | EP08 | F14 | US28 | AC-US28-03 | UC019 | `ai.routes.ts` | Có |
| FR-11 | EP08 | F14 | US28 | AC-US28-04 | UC019 | `ai.controller.ts`, `deepseek.client.ts`, `AIChatbot.tsx` | Có |
| FR-11 | EP08 | F14 | US28 | AC-US28-05 | UC019 | `ai.routes.ts` | Có |
| FR-11 | EP08 | F14 | US28 | AC-US28-06 | UC019 | `deepseek.client.ts`, `ai.controller.ts`, `AIChatbot.tsx` | Có |
| FR-12 | EP01 | F02 | US04 | AC-US04-01 | UC004 | `GET/PUT /students/me`, `student.service.ts`, `ProfileSetting.tsx` | Có |
| FR-12 | EP01 | F02 | US04 | AC-US04-02 | UC004 | `GET/PUT /students/me`, `student.service.ts`, `ProfileSetting.tsx` | Có |
| FR-12 | EP01 | F02 | US04 | AC-US04-03 | UC004 | `GET/PUT /students/me`, `student.service.ts`, `ProfileSetting.tsx` | Có |
| FR-13 | EP01 | F02 | US05 | AC-US05-01 | UC005 | `account.routes.ts`, `student.routes.ts`, `AdminUsers.tsx` | Có |
| FR-13 | EP01 | F02 | US05 | AC-US05-02 | UC005 | `account.routes.ts`, `student.routes.ts`, `AdminUsers.tsx` | Có |
| FR-13 | EP01 | F02 | US05 | AC-US05-03 | UC005 | `account.routes.ts`, `student.routes.ts`, `AdminUsers.tsx` | Có |
| FR-14 | EP05 | F10 | US21 | AC-US21-01 | UC014 | `AssignmentGroupModal.tsx`, `group.routes.ts`, `assignment.service.ts` | Có |
| FR-14 | EP05 | F10 | US21 | AC-US21-02 | UC014 | `AssignmentGroupModal.tsx`, `group.routes.ts`, `assignment.service.ts` | Có |
| FR-14 | EP05 | F10 | US21 | AC-US21-03 | UC014 | `AssignmentGroupModal.tsx`, `group.routes.ts`, `assignment.service.ts` | Có |
| FR-14 | EP05 | F10 | US21 | AC-US21-04 | UC014 | `AssignmentGroupModal.tsx`, `group.routes.ts`, `assignment.service.ts` | Có |
| FR-15 | EP07 | F12 | US25 | AC-US25-01 | UC017 | `CourseList.tsx`, `CourseModal.tsx`, `course.routes.ts`, `student.service.ts#updateMyClass` | Có |
| FR-15 | EP07 | F12 | US25 | AC-US25-02 | UC017 | `CourseList.tsx`, `CourseModal.tsx`, `course.routes.ts`, `student.service.ts#updateMyClass` | Có |
| FR-15 | EP07 | F12 | US25 | AC-US25-03 | UC017 | `CourseList.tsx`, `CourseModal.tsx`, `course.routes.ts`, `student.service.ts#updateMyClass` | Có |
| FR-15 | EP07 | F12 | US25 | AC-US25-04 | UC017 | `CourseList.tsx`, `CourseModal.tsx`, `course.routes.ts`, `student.service.ts#updateMyClass` | Có |
| FR-15 | EP07 | F12 | US25 | AC-US25-05 | UC017 | `CourseList.tsx`, `CourseModal.tsx`, `course.routes.ts`, `student.service.ts#updateMyClass` | Có |
| FR-15 | EP07 | F12 | US26 | AC-US26-01 | UC017 | `class.routes.ts`, `/students/me/classes/:malh`, `CourseModal.tsx` | Có |
| FR-15 | EP07 | F12 | US26 | AC-US26-02 | UC017 | `class.routes.ts`, `/students/me/classes/:malh`, `CourseModal.tsx` | Có |
| FR-15 | EP07 | F12 | US26 | AC-US26-03 | UC017 | `class.routes.ts`, `/students/me/classes/:malh`, `CourseModal.tsx` | Có |
| FR-16 | EP07 | F13 | US27 | AC-US27-01 | UC018 | `ScheduleView.tsx`, `schedule.routes.ts`, `/students/me/schedule` | Có |
| FR-16 | EP07 | F13 | US27 | AC-US27-02 | UC018 | `ScheduleView.tsx`, `schedule.routes.ts`, `/students/me/schedule` | Có |
| FR-16 | EP07 | F13 | US27 | AC-US27-03 | UC018 | `ScheduleView.tsx`, `schedule.routes.ts`, `/students/me/schedule` | Có |
| FR-16 | EP07 | F13 | US27 | AC-US27-04 | UC018 | `ScheduleView.tsx`, `schedule.routes.ts`, `/students/me/schedule` | Có |

## 3. NFR

| NFR | Thuộc tính | User story liên quan | Đánh giá |
|---|---|---|---|
| NFR-01 | Hiệu năng | US20 | Đạt trên máy cục bộ (`test:nfr`); chưa đo trên Supabase |
| NFR-02 | Bảo mật | US01, US02, US03, US04, US05, US06, US07, US08, US09, US15, US16, US17, US18, US21, US23, US24, US25, US26, US28 | Đã có: test phân quyền ở `test-security.ts`, `test-classes.ts` |
| NFR-03 | Tính chính xác | US08, US09, US11, US12, US13, US14, US22 | Đạt: `test-grades.ts`, `score.utils.test.ts` |
| NFR-04 | Khả dụng | US16, US19, US27 | Đạt: 10 màn hình × 4 bề rộng trên Chrome 159 |
| NFR-05 | Khả năng bảo trì | — | Đạt: CI chạy lint, build, test |
| NFR-06 | Tương thích | — | Đạt trên Chrome 159; Edge chưa chạy riêng |
| NFR-07 | Tài liệu | US06, US07 | Đạt: `test-documents.ts` |
| NFR-08 | Tải | — | Đạt ở 20 người trên máy cục bộ (`test:load`); 50 người vượt 200 ms |
