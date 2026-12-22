# Design

## Context

See proposal.md - Why. Currently, `rateLimit.middleware.ts` uses an in-memory Map keyed strictly by `x-forwarded-for` / `remoteAddress`, hardcodes `max = 300` and `windowMs = 15 * 60 * 1000`, and does not track login failures or authenticated user accounts.

## Goals / Non-Goals

**Goals:**
- Implement robust rate limiting supporting per-account keys for authenticated requests and secure IP keys for unauthenticated requests.
- Add specific brute-force protection for failed login attempts.
- Read `RATE_LIMIT_MAX` and `RATE_LIMIT_WINDOW_MS` from environment variables and document them in `backend/.env.example`.
- Enable Express `app.set('trust proxy', 1)` (or configurable) for reliable `req.ip`.
- Provide comprehensive test coverage for all requirements.

**Non-Goals:**
- Distributed rate limiting via Redis (in-memory Map storage is consistent with the existing architecture and project scope).
- Frontend UI changes for rate limiting notifications beyond standard API error handling (`429`).

## Decisions

1. **Rate Limiter Key Generation**:
   - For authenticated requests (e.g. `req.user?.userId` or parsed JWT / session): Key = `user:<userId>`.
   - For unauthenticated requests: Key = `ip:<req.ip>`.
   - For login endpoint failures: Key = `login:<username>:<req.ip>` and `login:ip:<req.ip>`.
   - *Rationale*: Balances security (preventing brute force on accounts/IPs) with user experience (users on shared campus NAT don't block each other's normal API usage).

2. **Environment Variable Integration**:
   - Read `process.env.RATE_LIMIT_MAX` (default: 300) and `process.env.RATE_LIMIT_WINDOW_MS` (default: 900000ms / 15m), plus login-specific limits (`LOGIN_RATE_LIMIT_MAX` default: 5, `LOGIN_RATE_LIMIT_WINDOW_MS` default: 900000ms).

3. **Proxy Trust**:
   - Add `app.set('trust proxy', 1)` in `backend/src/app.ts` so `req.ip` respects trusted proxy headers safely.

## Risks / Trade-offs

- [In-memory storage memory limits] → Mitigated by existing background cleanup interval in `createRateLimiter` which purges expired timestamps every 5 minutes.
- [IP spoofing] → Mitigated by enabling Express `trust proxy` and using `req.ip` rather than raw untrusted header parsing.
