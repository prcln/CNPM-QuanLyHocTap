# Proposal: CI Pipeline on Develop & Missing Backend Test Suites

## Problem
Currently, GitHub Actions CI (`ci.yml`) only runs on `main`, `master`, and `impl/backend` branches, missing `develop`. Furthermore, several backend test suites (`test:schedule`, `test:grades`, `test:assignments`, etc.) are missing or not fully integrated into CI, and PostgreSQL migration/seeding validation needs to be robustly checked on empty databases and idempotent re-runs.

## Solution
1. Update `.github/workflows/ci.yml` to trigger on `develop` branch pushes and pull requests.
2. Create missing test scripts and test files (`test-schedule.ts`, `test-grades.ts`, `test-assignments.ts`) covering schedules, grades, and assignments.
3. Add backend npm scripts for `test:schedule`, `test:grades`, `test:assignments` in `backend/package.json`.
4. Run all backend tests and PostgreSQL migration & seed verification in CI (including verifying that migrations run successfully on empty database and can be executed twice without error).

## Impact
- All PRs into `develop` and `main` will automatically execute full linting, building, and comprehensive test suites.
- Ensures robust backend test coverage and database migration stability.
