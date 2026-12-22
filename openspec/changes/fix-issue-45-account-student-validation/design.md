# Design: Account & Student Management Validation & Security

## Architecture & Approach

1. **Role Validation (`account.service.ts`)**:
   - In `createAccount` and `updateAccount`, check if `role` is provided and is one of `["SV", "GV", "AD"]`. If invalid, throw an error with `statusCode = 400`.

2. **Transactional Account + Profile Creation (`account.service.ts` / `student.service.ts` / `lecturer.service.ts`)**:
   - Provide a method (or controller/service coordination) to create an account and its corresponding student (`sinhVien`) or lecturer (`giangVien`) record in a single database transaction (`db.transaction`).
   - Validate that `masv`/`magv` and `matk` are supplied and valid.

3. **Session Revocation on Account Changes (`account.service.ts`)**:
   - In `updateAccount` (when `password` or `role` is updated) and `deleteAccount`, call `await refreshTokenRepository.revokeAllForAccount(matk)`.

4. **Input Validation**:
   - Ensure middleware or service methods validate required fields and reject unexpected/malformed data with HTTP `400`.
   - Ensure duplicate username or MSSV/MSGV checks return HTTP `409`.
