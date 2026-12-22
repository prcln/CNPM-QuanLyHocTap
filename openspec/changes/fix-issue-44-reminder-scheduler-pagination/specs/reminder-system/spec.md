# Specification: Reminder System (Issue #44)

## Requirement 1: Deadline and Activity Rescheduling Deduplication
- The system SHALL include assignment deadlines and extracurricular activity times in reminder deduplication tracking keys.
- When an assignment deadline or activity time is modified, previously sent reminders for past milestones SHALL not block new reminders for the updated schedule.

## Requirement 2: Paginated Student Sweep
- The reminder background sweep (`runReminderSweep`) SHALL process all active students in stable batches (pagination) rather than being capped at 500 students.

## Requirement 3: Testing
- Automated test suites SHALL verify correct reminder generation upon deadline rescheduling and complete coverage of student pagination.
