# Design: CI Pipeline and Backend Test Suites

## Architecture & Approach
1. **GitHub Actions Workflow (`.github/workflows/ci.yml`)**:
   - Add `"develop"` to `on.push.branches` and `on.pull_request.branches`.
   - Add dedicated steps or include test commands for schedule, grades, and assignments in the backend job.
2. **Test Implementation (`backend/src/`)**:
   - `test-schedule.ts`: Tests schedule retrieval and management endpoints.
   - `test-grades.ts`: Tests grade recording and retrieval endpoints.
   - `test-assignments.ts`: Tests assignment creation, submission, and grading endpoints.
3. **Database Migration Idempotency & Seeding**:
   - Ensure `runMigrations()` in `backend/src/db/migrate.ts` uses `IF NOT EXISTS` for all SQL files so it can be run twice safely.
   - Add a step in CI or test script that runs `npm run db:migrate` twice consecutively to verify idempotency.
