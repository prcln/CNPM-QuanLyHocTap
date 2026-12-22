# Tasks

## 1. Reminder Scheduler & Deduplication Refactoring

- [ ] 1.1 Update reminder deduplication keys to incorporate assignment deadlines and activity times (`deadline` / `thoiGian`).
- [ ] 1.2 Implement paginated student sweep (`runReminderSweep`) with stable ordering (`ORDER BY masv`) supporting arbitrary student counts (>500).
- [ ] 1.3 Apply identical deadline/time tracking and deduplication logic to extracurricular activities.

## 2. Testing & Verification

- [ ] 2.1 Add unit tests for reminder rescheduling (verifying reminders are re-triggered when deadlines or activity times change).
- [ ] 2.2 Add unit tests for paginated student sweep with >500 mock students.
- [ ] 2.3 Run backend tests, typecheck, and build to ensure no regressions.

## Workflow follow-up

- [ ] Archive the change after review and approval.
