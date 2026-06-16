# S2 Close-Out Checklist

## Backend

- [ ] Seed creates `employee.demo`, `technician.demo`, `manager.demo`, and `locked.demo` idempotently.
- [ ] Login by username returns access token, current user, and HttpOnly refresh cookie.
- [ ] Login by email works.
- [ ] Wrong password returns `401`.
- [ ] Locked account returns `403`.
- [ ] `GET /api/v1/auth/me` without token returns `401`.
- [ ] `GET /api/v1/auth/me` with token returns the active current user.
- [ ] `POST /api/v1/auth/refresh` without cookie returns `401`.
- [ ] `POST /api/v1/auth/refresh` with valid cookie returns a new access token.
- [ ] `POST /api/v1/auth/logout` clears refresh cookie.
- [ ] `RolesGuard` blocks Employee and Technician from manager-only handlers.

## Frontend

- [ ] Access token is stored only in Zustand memory, not local storage.
- [ ] `RequireAuth` redirects unauthenticated users to `/login`.
- [ ] `RequireRole` redirects cross-role access to `/403`.
- [ ] Login success redirects Employee to `/employee/requests`.
- [ ] Login success redirects Manager to `/manager/dashboard`.
- [ ] Login success redirects Technician to `/technician/dashboard`.
- [ ] Reload bootstraps session through `/auth/refresh`.
- [ ] Logout clears session and returns to `/login`.
- [ ] Role shell menu comes from one shared role-navigation source.

## Docs and config

- [ ] `apps/backend/.env.example` documents `COOKIE_SECURE=false` for local development.
- [ ] `docs/api/auth.md` documents the four auth endpoints.
- [ ] Decision notes exist for login identifier and notification scaffolding.
- [ ] README lists demo accounts and local auth-cookie behavior.

## Evidence

- [ ] `corepack pnpm --filter backend type-check`
- [ ] `corepack pnpm --filter frontend type-check`
- [ ] `corepack pnpm --filter backend test`
- [ ] `corepack pnpm --filter frontend test`
- [ ] `corepack pnpm build`
