# Design: Hoàn thiện quản lý hoạt động ngoại khóa và xác nhận tham gia

## Architecture & Data Flow
1. **Database Schema (`hoat_dong`)**:
   - Add `nguoi_phu_trach` (or reuse / add field if needed, or map organizer/creator) to track which lecturer created/manages the activity. Let's check existing schema in `backend/src/db/schema.ts`.
2. **Backend Services & Routes**:
   - `activityController`: `createActivity`, `updateActivity`, `deleteActivity`, `getActivities`, `toggleRegister`, `confirmAttendance`, `getDrlSummary`.
   - `activityService`: validates organizer permissions (`req.user.id` or `req.user.role`).
   - Notifications: uses `notificationService` or `thong_bao` table to insert notifications for registered students (`tham_gia_hoat_dong` where `mahd = :id`).
3. **Frontend Components**:
   - `ExtracurricularView.tsx`: Tabs or sections for student view (browse, register, DRL summary) and lecturer/admin view (create/edit activity, manage attendees, confirm attendance).

## Security & Permissions
- Students (SV): view activities, register/unregister, view DRL summary.
- Lecturers (GV): create activities, update/cancel their own activities (or admin can update any), confirm attendance for participants of activities they manage.
- Admins (QL): full CRUD and confirmation rights.
