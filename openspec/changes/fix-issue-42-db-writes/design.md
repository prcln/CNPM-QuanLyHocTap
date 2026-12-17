# Design

## Context

- See proposal.md - Why
- Current repositories (e.g., `account.repository.ts`, `student.repository.ts`) catch errors during write operations and fallback to in-memory store (`memoryAccounts`, `academicMemory`), reporting success to clients even when the database is offline.
- Module tài liệu (documents) already correctly returns `503` instead of temporary storage.

## Goals / Non-Goals

**Goals:**
- Eliminate silent in-memory fallback successes for write operations when the database is disconnected.
- Use `throwIfRejectedByDb` consistently across all repository write methods.
- Wrap account and student creation in an atomic database transaction during registration.
- Update README documentation accurately describing Circuit Breaker behavior.

**Non-Goals:**
- Removing in-memory fallback for read operations or testing/demo modes where fallback is explicitly desired.

## Decisions

- **Decision 1**: Enforce `throwIfRejectedByDb` in `AccountRepository` and `StudentRepository` write methods (create, update, delete) to catch DB offline / constraint rejection and propagate errors (503 / 409).
- **Decision 2**: Use Drizzle ORM transactions (`db.transaction(...)`) in the registration service to ensure atomicity between account creation and student profile creation.
- **Decision 3**: Update README description of Circuit Breaker to clarify that writes require DB connection or return service unavailable, while read-heavy or fallback capabilities are scoped appropriately.

## Risks / Trade-offs

- [Risk] Breaking legacy tests that rely on in-memory write fallback.
  → [Mitigation] Ensure test environment explicitly configures demo mode or mock repositories where needed, and update test assertions to match expected 503 behavior on DB offline.
