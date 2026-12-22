# Design

## Context

See proposal.md - Why. The current reminder sweep mechanism hardcodes a limit of 500 students and uses a naive deduplication key (`assignmentId:milestone`), ignoring deadline changes.

## Goals / Non-Goals

**Goals:**
- Include deadline / activity time in reminder deduplication keys or clear tracking on update.
- Paginate student sweep with stable sorting (e.g. `ORDER BY masv LIMIT batchSize OFFSET offset` or cursor-based pagination) to handle systems with arbitrary numbers of students (>500).
- Apply robust rescheduling handling for both assignments and extracurricular activities.
- Provide comprehensive test coverage for rescheduling and pagination.

**Non-Goals:**
- Building a complex real-time WebSocket push notification delivery engine (focus is on the reminder scheduler, deduplication, and student pagination).

## Decisions

1. **Deduplication Key Structure**:
   - Format: `assignment:<mabt>:<deadline.toISOString()>:<milestone>` and `activity:<id>:<time>:<milestone>`.
   - *Alternative Considered*: Deleting old deduplication entries on update. Including timestamp in key is cleaner, immune to race conditions, and self-cleaning.

2. **Paginated Student Sweep**:
   - Implement batched queries in `studentRepository` or reminder service (e.g., page size 500 or 1000, iterating until all students are processed in stable ascending order of `masv`).

3. **Service Integration**:
   - When `updateAssignment` or `updateActivity` is called, update the record (which naturally changes the deadline/time, affecting the new deduplication key).

## Risks / Trade-offs

- [Memory usage of deduplication store] → Mitigated by time-based expiry or cleanup of past deduplication records.
