# Proposal

## Why

The current rate-limiting implementation in `rateLimit.middleware.ts` applies a blanket 300 requests/15 minutes limit per IP address without distinguishing authenticated user accounts or tracking failed login attempts. This causes campus network users sharing an IP to block each other and leaves authentication endpoints vulnerable to password brute-force attacks. Furthermore, environment variables (`RATE_LIMIT_MAX`, `RATE_LIMIT_WINDOW_MS`) defined in documentation are not read by the code, and Express proxy trust settings are not explicitly enabled.

## What Changes

- **Enhanced Rate Limiting Middleware**: 
  - Read configuration (`RATE_LIMIT_MAX`, `RATE_LIMIT_WINDOW_MS`, etc.) from environment variables with sensible defaults.
  - Configure Express `trust proxy` properly so `req.ip` is reliable and secure against client spoofing via headers.
  - Support per-account rate limiting for authenticated requests (fallback to IP for unauthenticated requests).
- **Brute-Force Protection for Login**:
  - Implement strict rate limiting for failed login attempts (by account username/email and IP combination).
  - Return `429 Too Many Requests` with `Retry-After` header on rate limit violation.
- **Environment & Documentation Updates**:
  - Update `backend/.env.example` with rate limit configuration variables.
- **Comprehensive Automated Tests**:
  - Add unit and integration tests covering rate limits, failed login blocking, multi-user shared networks, and environment config reading.

## Capabilities

### New Capabilities
- `rate-limiting`: Advanced rate limiting and password brute-force protection middleware with environment configuration, proxy trust, and per-account tracking.

### Modified Capabilities
- (None)

## Impact

- **Affected Code**: `backend/src/app.ts`, `backend/src/middlewares/rateLimit.middleware.ts`, `backend/src/routes/auth.routes.ts`, `backend/src/controllers/auth.controller.ts`.
- **Environment**: New environment variables in `backend/.env.example`.
- **APIs**: Login and general API endpoints return standard `429` with `Retry-After` when rate-limited.
