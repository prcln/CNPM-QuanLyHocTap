# Design: Lecturer & Administrator Scope & UI Finalization

## Architecture & Approach

1. **Roster Access (`classAccess.service.ts`)**:
   - Update `canViewRoster(relation: ClassRelation): boolean`:
     - Return `true` if `relation` is `"ADMIN"`, `"LECTURER"`, or `"ASSISTANT"`.
     - Return `false` for regular `"STUDENT"` unless they are an assistant.

2. **Requirements Documentation (Q05)**:
   - Fill in Q05 answer in `docs/phan-tich-yeu-cau/06_can_thu_thap_yeu_cau.md`: "Giảng viên và quản trị viên đều thuộc phạm vi MVP. Giảng viên cần màn hình tổng quan lịch dạy, quản lý lớp phụ trách, và nhập/sửa điểm. Quản trị viên cần màn hình quản lý học phần, lớp học, tài khoản, sinh viên, giảng viên với phân trang đầy đủ."

3. **Role-Based Navigation & UI Support**:
   - Ensure frontend role switcher and navigation correctly display views suited for `SV`, `GV`, and `AD` without unexpected `403` errors.
   - Verify course list pagination handling.

4. **Testing**:
   - Add unit/integration tests confirming correct access permissions and pagination.
