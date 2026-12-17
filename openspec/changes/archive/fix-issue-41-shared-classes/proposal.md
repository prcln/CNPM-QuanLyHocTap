# Proposal

## Why

Issue #41 highlights a critical vulnerability where shared entities like classes (`lop_hoc`) and courses (`hoc_phan`) can be incorrectly modified by individual students (via legacy or insecure endpoints like `updateMyClass` or student-created classes), which overwrites shared weights, credits, or course details and corrupts GPA/CPA calculations for all other enrolled students. Furthermore, deleted soft-deleted courses can be improperly restored. We must isolate shared course/class data so that students cannot mutate shared academic definitions or other students' GPA/CPA metrics.

## What Changes

- **Secure Student Class Management**: Restrict student actions on classes to registration (`POST /students/me/classes/:malh`) and unregistration (`DELETE /students/me/classes/:malh`) only. Remove or restrict any student endpoints that allow mutating shared class metadata (`lop_hoc`) or course definitions (`hoc_phan`).
- **Authorization & Role Enforcement**: Ensure that updating or creating shared class/course definitions is strictly restricted to administrative (`AD`) or lecturing (`GV`) roles.
- **Data Integrity**: Protect student GPA/CPA calculations by ensuring shared class attributes (e.g. `trongso_qt`, credits, course names) are immutable by students.

## Capabilities

### New Capabilities
- `shared-data-protection`: Protects shared academic entities (`hoc_phan`, `lop_hoc`) from unauthorized modification by students, ensuring GPA/CPA calculation integrity across enrollments.

### Modified Capabilities
- (None)

## Impact

- Backend controllers and services (`student.service.ts`, `class.service.ts`)
- API endpoints for student class management and validation
- Test suites verifying role-based access control and isolation of student edits
