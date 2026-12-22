# Design: Issue #50 Implementation Design

## Architecture & Components
1. **Auth & Session (`AuthContext.tsx` & `LoginPage.tsx`):**
   - Add a "Quên mật khẩu" dialog trigger in `LoginPage.tsx` with email input and success feedback.
   - In `AuthContext.tsx`, check `rememberMe` parameter: if `true`, use `localStorage`; if `false`, use `sessionStorage`.
2. **Custom Class Schedule (`classApi.ts`, `MyClassesView.tsx` or class creation modals):**
   - Extend custom class data structures or API to include schedule items (`schedules: Array<{ dayOfWeek: number, startTime: string, endTime: string, room?: string }>` or similar).
   - Add a schedule editor in the class creation/edit modal.
   - Implement conflict checking logic against existing student schedule.
3. **Security (`package.json`):**
   - Move `"shadcn"` from `"dependencies"` to `"devDependencies"` in `frontend/package.json`.
   - Run `pnpm install` / audit to verify resolution.
