# Delta Specification: Auth, Custom Class Schedule, and Security Fixes

## Added Requirements

### Requirement 1: Password Recovery
- The login page MUST provide a functional "Quên mật khẩu" modal or flow allowing users to initiate password recovery.

### Requirement 2: Remember Me Session Handling
- When `rememberMe` is unchecked during login, the auth state and session token MUST be stored in `sessionStorage` rather than `localStorage`.

### Requirement 3: Self-Created Class Schedule & Conflict Checking
- Students creating custom classes MUST be able to add schedule sessions (day of week, time slot, room) to their custom classes.
- The system MUST validate and prevent scheduling conflicts when adding schedule sessions to self-created classes.

### Requirement 4: Dependency Security (`shadcn` relocation)
- `shadcn` MUST be moved from `dependencies` to `devDependencies` in `frontend/package.json`.
- `npm audit --omit=dev` MUST report zero high or critical vulnerabilities.
