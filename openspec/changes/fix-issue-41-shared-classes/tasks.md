# Tasks

## 1. Backend Security and Role Enforcement

- [x] 1.1 Review and restrict student class services in `backend/src/services/student.service.ts` and ensure students cannot mutate shared `lop_hoc` or `hoc_phan` records. Verify with unit tests.
- [x] 1.2 Verify that `class.routes.ts` enforces `requireRole("AD")` or appropriate faculty/admin roles for creating, updating, or deleting shared classes and courses. Verify with integration tests.

## 2. Verification and Documentation

- [x] 2.1 Run backend build and tests (`npm run build`, test suite) to ensure all tests pass successfully without breaking legitimate student registration flows.
- [x] 2.2 Update documentation (`docs/API_contract.md`, `docs/api_doc_openapi.yaml`) if any endpoint contracts require clarification regarding shared data protection.

## Workflow follow-up

- Archive the change after review requirements are satisfied.
