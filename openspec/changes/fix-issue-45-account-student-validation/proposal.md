# Proposal: Fix Issue 45 - Account & Student Management Data Validation and Security

## Why

Currently, the admin APIs for accounts and students lack strict validation and transaction guarantees:
- `POST /accounts` accepts invalid roles (anything other than `SV`, `GV`, `AD`).
- `POST /students` accepts requests missing required fields (`masv`, `matk`, etc.) or arbitrary/invalid columns.
- Student accounts created by admins can sometimes lack corresponding student profiles, leading to `404` errors on `/students/me`.
- When an admin updates an account's password or role, or deletes an account, existing active sessions (refresh tokens) are not revoked, posing a security risk.

## What Changes

1. **Strict Role Validation**: Enforce that account roles must be one of `SV`, `GV`, `AD`, returning `400` on invalid values.
2. **Input Validation & Sanitization**: Validate required fields, formats, and allowed columns for creating and updating accounts, students, and lecturers.
3. **Atomic Transactions**: Ensure account creation paired with student/lecturer profile creation occurs atomically within a database transaction (`db.transaction`).
4. **Session Revocation**: Automatically revoke all refresh tokens (`refreshTokenRepository.revokeAllForAccount(matk)`) when an admin changes an account's password, modifies its role, or deletes/deactivates the account.
5. **Error Status Codes**: Ensure proper HTTP status codes (`400` for bad input, `409` for duplicate unique keys like username/masv/magv, `503` if DB offline).

## Capabilities

### New Capabilities
- `account-student-validation`: Robust validation, transactional profile creation, and session revocation for admin account and student/lecturer management.

## Impact

- `backend/src/services/account.service.ts`
- `backend/src/services/student.service.ts`
- `backend/src/controllers/` & `routes/`
- Integration and unit tests
