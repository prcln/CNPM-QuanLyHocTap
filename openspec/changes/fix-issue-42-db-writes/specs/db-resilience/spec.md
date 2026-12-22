# Spec Delta

## Purpose

Ensures robust database connectivity handling, preventing silent in-memory fallbacks on write operations when the database is unavailable, and enforcing atomic transactions for critical user registrations.

## ADDED Requirements

### Requirement: Write failure propagation on database offline
The system SHALL return a `503 Service Unavailable` error (or appropriate DB rejection error) for any write operation when the database is offline or unavailable in non-test/non-demo environments, rather than falling back to in-memory storage and reporting success.

#### Scenario: Write operation when database is offline
- **WHEN** a client performs a write operation (e.g. create/update account or student) while the database is disconnected
- **THEN** the system rejects the operation and does not persist it solely in temporary memory

### Requirement: Atomic registration transaction
The system SHALL create user accounts and student profiles within a single atomic database transaction during registration.

#### Scenario: Registration failure mid-way
- **WHEN** a registration fails midway (e.g. student profile creation fails after account creation)
- **THEN** the transaction is rolled back leaving no partial orphan account without a profile
