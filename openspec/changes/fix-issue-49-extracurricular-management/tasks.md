# Implementation Tasks: fix-issue-49-extracurricular-management

- [ ] 1. Inspect backend schema (`backend/src/db/schema.ts`) and repository (`backend/src/repositories/activity.repository.ts`) for activity organizer / creator fields and ensure support for create, update, delete, and notification dispatch.
- [ ] 2. Implement backend controller & service methods for activity CRUD and role-based attendance confirmation (`backend/src/controllers/activity.controller.ts`, `backend/src/services/activity.service.ts`, `backend/src/routes/activity.routes.ts`).
- [ ] 3. Implement notification triggers when an activity is updated or canceled (`thong_bao` for registered students).
- [ ] 4. Update frontend API client (`frontend/src/api/studentApi.ts` / `mockDb.ts`) to support activity CRUD and attendance management.
- [ ] 5. Implement frontend component (`ExtracurricularView.tsx` and related modals/subcomponents) replacing "Đang phát triển" with full management UI.
- [ ] 6. Add/run backend and frontend tests verifying activity permissions, attendance confirmation, and notifications.
