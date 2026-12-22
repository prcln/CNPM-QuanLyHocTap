# Proposal

## Why

When the database is offline or unavailable, several repositories currently fallback to an in-memory store and return successful responses for write operations (such as creating accounts or students). This causes data loss upon server restart and violates reliability requirements (FR-01, FR-03, NFR-03, NFR-05). Write operations in production must correctly reject requests with a `503 Service Unavailable` error when the database is unavailable, rather than silently succeeding in temporary memory.

## What Changes

- **BREAKING**: Modify write operations across repositories (`account.repository.ts`, `student.repository.ts`, etc.) to reject database unavailability errors instead of silently falling back to in-memory store and reporting success in production/real environments.
- Enforce consistent use of `throwIfRejectedByDb` for all write operations.
- Ensure user account creation and student profile creation occur atomically within the same database transaction during registration.
- Update documentation in `README.md` regarding the Circuit Breaker and fallback store behavior.

## Capabilities

### New Capabilities
- `db-resilience`: Ensures database connectivity failure handling and write operation error propagation (`503` status when DB offline).

## Impact

- Backend repository layer (`account.repository.ts`, `student.repository.ts`, etc.)
- Registration service / transaction handling
- Documentation (`README.md`)
- Automated tests simulating database disconnection and constraints.
