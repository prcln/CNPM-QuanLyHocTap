# Proposal: Fix Issue 46 - Lecturer & Administrator Scope & UI Finalization

## Why

Issue #46 requires closing scope and finalizing interfaces and permissions for Lecturers (`GV`) and Administrators (`AD`):
- Currently, dashboard, grade tracking, assignments, and notifications APIs are restricted or fail with `403` for lecturers and admins.
- Management screens for accounts, students, lecturers, classes, and course catalogs need proper support and pagination.
- `canViewRoster` in `classAccess.service.ts` had a `TODO(human)` regarding assistant (`ASSISTANT`) and student (`STUDENT`) roster viewing privileges.
- Course catalog for admins only loads the first 20 items without robust pagination on UI/API.

## What Changes

1. **Scope Decision & Documentation**:
   - Confirm GV and AD are part of the MVP scope: GV has access to assigned classes, schedule, grade input, and roster; AD has full administrative access to courses, classes, accounts, students, and lecturers.
   - Update `canViewRoster` in `classAccess.service.ts` to explicitly allow `ADMIN`, `LECTURER`, and `ASSISTANT` (for classes they assist).
   - Document decisions in `docs/phan-tich-yeu-cau/06_can_thu_thap_yeu_cau.md` (Q05 answered).
2. **Role-Based UI & API Access**:
   - Ensure role-appropriate dashboards and navigation/hiding of restricted sections for GV and AD.
   - Support paginated course catalog browsing for admins and users.
3. **Verification**:
   - Ensure login and navigation for all roles (`SV`, `GV`, `AD`) work without `403` errors.
   - Verify course pagination and role access tests.

## Capabilities

### New Capabilities
- `lecturer-admin-scope`: Complete role-based access control, roster viewing rules, course pagination, and interface support for lecturers and administrators.

## Impact

- `backend/src/services/classAccess.service.ts`
- Frontend components and role navigation / dashboard views
- Requirements documentation (`docs/phan-tich-yeu-cau/06_can_thu_thap_yeu_cau.md`)
- Test suites
