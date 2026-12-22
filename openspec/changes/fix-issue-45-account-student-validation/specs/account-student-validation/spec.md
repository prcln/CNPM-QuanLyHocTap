# Specification: Account & Student Management Validation

## Requirement: Strict Role and Field Validation
The system SHALL validate account roles (`SV`, `GV`, `AD`), required fields, and data formats upon creation or update, rejecting invalid requests with `400 Bad Request` and duplicates with `409 Conflict`.

### Scenario: Creating account with invalid role
- **Given** an admin user making a request to `POST /accounts`
- **When** the role provided is invalid (e.g. `UNKNOWN`)
- **Then** the server responds with `400 Bad Request` and an appropriate error message.

### Scenario: Creating student with missing required fields
- **Given** an admin user making a request to `POST /students`
- **When** required fields like `masv` or `matk` are missing
- **Then** the server responds with `400 Bad Request`.

## Requirement: Atomic Account and Profile Creation
The system SHALL create user accounts and their corresponding student or lecturer profiles atomically within a database transaction.

## Requirement: Session Revocation on Security Changes
The system SHALL revoke all active refresh tokens for an account when an admin changes its password, changes its role, or deletes/deactivates the account.
