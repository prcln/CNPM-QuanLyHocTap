# Tasks

## 1. Service & Repository Validation
- [ ] 1.1 Add strict role validation (`SV`, `GV`, `AD`) in `AccountService` (`createAccount`, `updateAccount`).
- [ ] 1.2 Validate required fields and uniqueness for student/lecturer and account creation.

## 2. Transactions & Session Revocation
- [ ] 2.1 Ensure account and profile creation (student/lecturer) can be performed or verified atomically in transactions.
- [ ] 2.2 Add automatic refresh token revocation (`refreshTokenRepository.revokeAllForAccount`) in `updateAccount` (on password/role change) and `deleteAccount`.

## 3. Testing & Verification
- [ ] 3.1 Add integration/unit tests for invalid roles (`400`), missing required student fields (`400`), duplicate entries (`409`), and session revocation.
- [ ] 3.2 Run backend tests and verify all checks pass successfully.
