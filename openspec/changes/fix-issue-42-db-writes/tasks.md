# Tasks

## 1. Repository Write Error Propagation

- [x] 1.1 Update `AccountRepository` write methods (`createAccount`, `updateAccount`, `deleteAccount`) to use `throwIfRejectedByDb` and avoid silent in-memory fallback success when DB is offline, verifying unit test passes.
- [x] 1.2 Update `StudentRepository` write methods to use `throwIfRejectedByDb` and avoid silent in-memory fallback success when DB is offline, verifying unit test passes.

## 2. Atomic Registration Transaction

- [x] 2.1 Refactor registration service to wrap account and student creation inside a single atomic database transaction (`db.transaction`), verifying that registration failure rolls back both records.

## 3. Documentation & Verification

- [x] 3.1 Update README.md Circuit Breaker description to accurately reflect write operation behavior during DB disconnection.
- [x] 3.2 Add integration/unit tests simulating database disconnection and constraint violations for writes and registration transactions, verifying all tests pass successfully.

## Workflow follow-up

- Archive the change after review requirements are satisfied.
- Verify the archived result.
