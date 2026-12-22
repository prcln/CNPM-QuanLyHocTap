# Proposal

## Why

Issue #44 identifies two critical flaws in the reminder scheduling system (`reminder.scheduler.ts` or equivalent notification scheduler):
1. **Deadline/Time Rescheduling Bug**: The reminder deduplication key currently only tracks assignment/activity ID and milestone type (e.g. 24h before), omitting the deadline or event time. Consequently, when an assignment deadline or extracurricular activity time is rescheduled, previously sent reminder milestones (including past-due notices) are suppressed and not re-sent for the new deadline/time.
2. **Lack of Pagination in Student Sweep**: `runReminderSweep` processes at most 500 students without pagination, failing to scale when the system has more than 500 students.

## What Changes

- **Reminder Scheduler Enhancement**:
  - Incorporate assignment deadline / activity event time into reminder deduplication tracking (or clear/invalidate existing tracking keys upon deadline/time modification).
  - Implement stable pagination in student sweeping (`runReminderSweep` or repository queries) to process all students in batches regardless of total count (>500 students).
  - Apply identical rescheduling and deduplication logic to extracurricular activities (`hoạt động ngoại khóa`).
- **Automated Tests**:
  - Add unit/integration tests verifying that rescheduling deadlines or activity times correctly triggers new reminders according to the new schedule, and that student sweeps correctly paginate through >500 students.

## Capabilities

### New Capabilities
- `reminder-system`: Robust reminder scheduling with deadline/time-aware deduplication, rescheduling invalidation, and paginated student sweep.

### Modified Capabilities
- (None)

## Impact

- **Affected Code**: `backend/src/services/reminder.scheduler.ts` (and related assignment/activity services/repositories).
- **APIs / Background Workers**: Background reminder sweep correctly processes all students in pages and honors rescheduled deadlines/times.
