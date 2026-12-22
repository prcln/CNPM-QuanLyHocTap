# Specification: Lecturer & Administrator Scope & UI

## Requirement 1: Roster Viewing Privileges (`canViewRoster`)
- `canViewRoster` SHALL return `true` for `ADMIN`, `LECTURER`, and `ASSISTANT` relations.
- Regular `STUDENT` relation SHALL not have roster access by default.

## Requirement 2: Requirements Scope Closed (Q05)
- Documentation in `docs/phan-tich-yeu-cau/06_can_thu_thap_yeu_cau.md` SHALL record that GV and AD are in MVP scope with assigned management and grading screens.

## Requirement 3: Role-Based Access & Pagination
- Login and navigation for `SV`, `GV`, and `AD` roles SHALL operate without encountering `403` errors.
- Course catalog SHALL support pagination and search for administrators and users.
