# Spec Delta

## Purpose

Provides robust rate limiting and brute-force protection for authentication and general API requests, supporting per-account tracking, secure IP resolution via trusted proxies, and environment-driven configuration.

## ADDED Requirements

### Requirement: Environment-driven rate limit configuration
The system SHALL read rate limit settings (`RATE_LIMIT_MAX`, `RATE_LIMIT_WINDOW_MS`) from environment variables, falling back to secure defaults if not specified.

#### Scenario: Reading environment configuration
- **WHEN** the rate limiter middleware initializes
- **THEN** it uses `RATE_LIMIT_MAX` and `RATE_LIMIT_WINDOW_MS` from `process.env` if present

### Requirement: Secure client IP identification via trusted proxy
The system SHALL determine client IP addresses reliably using Express `trust proxy` configuration and `req.ip`, preventing clients from forging identity headers.

#### Scenario: Request behind trusted proxy
- **WHEN** a request arrives with proxy headers (`x-forwarded-for`) while `app.set('trust proxy', ...)` is enabled
- **THEN** `req.ip` correctly resolves to the originating client IP

### Requirement: Per-account and per-IP rate limiting
The system SHALL calculate rate limits per authenticated user account when a valid session or user identifier is present, ensuring users sharing the same network IP do not block each other during normal use.

#### Scenario: Authenticated requests sharing an IP
- **WHEN** multiple authenticated users sharing the same network IP make requests
- **THEN** each user's rate limit quota is tracked independently by their account ID

### Requirement: Brute-force protection for failed login attempts
The system SHALL temporarily block excessive failed login attempts against specific user accounts and client IPs, returning status code `429` with a `Retry-After` header.

#### Scenario: Excessive failed login attempts
- **WHEN** a client exceeds the maximum allowed failed login attempts within the sliding window
- **THEN** the system responds with HTTP `429` and sets the `Retry-After` header
