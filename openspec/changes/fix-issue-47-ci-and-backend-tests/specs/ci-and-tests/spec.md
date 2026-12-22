# Spec: CI Pipeline and Backend Test Suites

## Capability: ci-and-tests

### Requirements
1. **CI Pipeline Triggers**:
   - `.github/workflows/ci.yml` must trigger on `push` and `pull_request` for `main`, `master`, `impl/backend`, and `develop`.
2. **Backend Test Suites**:
   - Missing test files (`test-schedule.ts`, `test-grades.ts`, `test-assignments.ts`) must be created in `backend/src/`.
   - Backend `package.json` must include scripts: `test:schedule`, `test:grades`, `test:assignments`.
   - CI workflow must execute all test suites (`test:integration`, `test:classes`, `test:auth`, `test:drl`, `test:schedule`, `test:grades`, `test:assignments`, `test:documents`, `test:ratelimit`, `test:reminders`, `test:nfr`).
3. **PostgreSQL Migration & Seeding Verification**:
   - CI and test runs must execute database migration, seeding, and core tests against PostgreSQL.
   - Migrations must be verified to run successfully on empty database and be idempotent (running twice succeeds without errors).
