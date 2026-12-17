# Design

## Context

See proposal.md - Why. Students currently have unchecked access or vulnerable endpoints (`updateMyClass` / `createMyClass` concepts or direct class mutations) allowing them to modify shared courses (`hoc_phan`) and classes (`lop_hoc`), impacting other students' GPAs and CPAs.

## Goals / Non-Goals

**Goals:**
- Enforce strict role-based access control (`AD` / `GV`) on all endpoints that modify shared courses (`hoc_phan`) and classes (`lop_hoc`).
- Prevent students (`SV`) from updating shared class metadata, weights (`trongso_qt`), or course definitions.
- Ensure proper validation so that student class endpoints only permit `POST` (register) and `DELETE` (unregister).

**Non-Goals:**
- Completely redesigning the grading calculation engine (which already follows `lop_hoc.trongso_qt` rules per Guardrail 3).

## Decisions

- **Decision 1: Restrict Class Modification Endpoints**: Only `AD` role can create/update/delete classes (`PUT /classes/:malh`, `POST /classes`). Students can only register/unregister via `/students/me/classes/:malh`.
- **Decision 2: Immutable Shared Data for Students**: Ensure student service methods do not expose or permit updates to `lop_hoc` fields.

## Risks / Trade-offs

- [Risk] Legacy client code or mock tests attempting to update classes as a student → [Mitigation] Ensure backend explicitly rejects with 403 Forbidden and update test suite.
- [Trade-off] Stricter isolation requires clean separation of admin/teacher routes versus student-facing routes.
