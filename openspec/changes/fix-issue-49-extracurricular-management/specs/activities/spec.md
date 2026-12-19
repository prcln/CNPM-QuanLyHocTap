# Delta Specification: Extracurricular Activities Management & Attendance Confirmation

## Added Capabilities
- `POST /activities`: Create extracurricular activity (Lecturer/Admin).
- `PUT /activities/:id`: Update extracurricular activity (Organizer/Admin). Sends notification to registered students on change/cancellation.
- `DELETE /activities/:id`: Delete/cancel extracurricular activity (Organizer/Admin). Sends cancellation notification to registered students.
- Attendance confirmation permission check: only assigned organizer or admin can call `POST /activities/:id/confirm/:masv`.
- Frontend activity management UI (`ExtracurricularView`) replacing "Đang phát triển".

## Modified Capabilities
- `activity.routes.ts`: Added create, update, delete routes with role and organizer authorization middleware.
- `activity.service.ts` & `activity.repository.ts`: Added CRUD methods, organizer validation, and notification dispatching upon event update/cancel.
- `ExtracurricularView.tsx`: Full interactive UI for viewing, filtering, registering, managing, and confirming student attendance.
