# Spec Delta: Documentation Updates (Issue #48)

## Capability: Documentation Synchronization & Completeness

### Requirement 1: API Contract & OpenAPI Completeness
The OpenAPI specification (`docs/api_doc_openapi.yaml`) SHALL include all active backend endpoints, including `GET /lecturers/{magv}/schedule`.

### Requirement 2: Grading Scale Consistency
Documentation, README, and frontend/backend code SHALL use the unified HUST grading scale (A+ from 9.5, A from 8.5, etc., per `backend/src/shared/grading.ts` / `score.utils.ts`).

### Requirement 3: Missing Project Documentation Artifacts
The project SHALL provide complete documentation artifacts in `docs/`:
- System Design Document (SDD)
- Test Plan & Results
- Installation & Setup Guide
- Project Plan & Risk Management
- Final Project Report
