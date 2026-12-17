# Tasks

## 1. Environment & Configuration Setup

- [ ] 1.1 Add rate limit environment variables (`RATE_LIMIT_MAX`, `RATE_LIMIT_WINDOW_MS`, `LOGIN_RATE_LIMIT_MAX`, `LOGIN_RATE_LIMIT_WINDOW_MS`) to `backend/.env.example` and verify file exists.
- [ ] 1.2 Update `backend/src/app.ts` to set `app.set('trust proxy', 1)` and read rate limit configuration from `process.env`. Verify app starts successfully.

## 2. Rate Limiter & Login Brute-Force Implementation

- [ ] 2.1 Refactor `backend/src/middlewares/rateLimit.middleware.ts` to support per-account rate limiting for authenticated requests (`req.user`) and secure IP identification via `req.ip`. Verify unit tests pass.
- [ ] 2.2 Implement specialized login rate limiting middleware / logic to track failed login attempts by username and IP, returning HTTP `429` and `Retry-After` on failure. Verify tests verify 429 response.

## 3. Testing & Integration Verification

- [ ] 3.1 Write comprehensive unit and integration tests in `backend/tests/rateLimit.test.ts` or `auth.test.ts` covering rate limits, failed login blocking, multi-user shared networks, and environment config reading. Verify all tests pass successfully.

## Workflow follow-up

- [ ] Archive the change after review and approval.
