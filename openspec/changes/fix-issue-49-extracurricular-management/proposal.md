# Proposal: Hoàn thiện quản lý hoạt động ngoại khóa và xác nhận tham gia (Issue #49)

## Problem Statement
Currently, extracurricular activities (hoạt động ngoại khóa) and participation have backend APIs and tables, but:
1. There is no API or UI for creating, updating, or deleting extracurricular activities (data comes only from seed).
2. Any lecturer can confirm attendance for any activity, without restriction to the assigned organizer or admin.
3. Students are not notified when registered activities are updated or canceled.
4. Extracurricular UI in frontend still shows "Đang phát triển" / incomplete management features.

## Proposed Solution
1. **Backend API Enhancements**:
   - Add CRUD endpoints for extracurricular activities (`POST /activities`, `PUT /activities/:id`, `DELETE /activities/:id`), restricted to lecturers/admins (and specific organizer matching).
   - Update `confirmAttendance` permission check: only allow the activity's organizer (`nguoiPhuTrach` or createdBy) or admin (GV/QL with admin role) to confirm attendance.
   - Trigger notifications (`thong_bao`) when an activity is updated or canceled, notifying registered students.
2. **Frontend UI Enhancements**:
   - Replace "Đang phát triển" in `ExtracurricularView` with full activity management (list, filter, create/edit modal for lecturers/admins, attendance confirmation interface, student registration/cancellation).
3. **Tests**:
   - Add integration/unit tests for activity CRUD permissions, attendance confirmation role checks, and update/cancellation notifications.
