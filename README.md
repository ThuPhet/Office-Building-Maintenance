# Office Building Maintenance System

Slice 2 adds end-to-end authentication, RBAC route protection, refresh-cookie session bootstrap, and notification service scaffolding for the Office Building Maintenance & Repair Request Management System. Slice 2.5 adds account onboarding through public registration requests and manager approval. Slice 3 adds Employee request submission, attachment upload, My Requests, and request detail/progress tracking. Slice 4 adds Manager queue, triage, and reject workflow. Slice 5 adds Manager assign/reassign and Technician read-only task views. Slice 6 adds technician work logs, status transitions, evidence upload, and resolve. Slice 7 adds Manager verify, close, and reopen. Slice 8 adds comments, notification APIs, topbar bell, and the Technician notifications center. Slice 9 adds Manager dashboard, all requests, technician roster/profile, reports, and settings foundations. MGR-008 now adds backend-backed interactive Manager System Settings for the safe supported subset. Slice 10 adds final hardening artifacts: Playwright E2E coverage, OpenAPI route coverage, performance seed, setup/demo docs, and final close-out checklists.
Application code lives under `Project/apps/`; legacy assets under `Project/database/` and `Project/Frontend/` remain reference-only.

## Source of truth

Build and review changes against these documents first:
- `Project/knowledge-baseline-office-building-maintenance.md`
- `Project/Rules/implementation-plan-office-building-maintenance.md`
- `Project/Rules/working-agreement-office-building-maintenance.md`
- `Project/Rules/frontend-working-rules-office-building-maintenance.md`
- `Project/docs/decisions/2026-04-23-tech-stack-freeze.md`
- `Project/docs/decisions/2026-04-23-auth-mode.md`
- `Project/docs/decisions/2026-04-23-login-identifier.md`
- `Project/docs/decisions/2026-04-23-notification-scaffolding.md`
- `Project/docs/decisions/2026-04-25-account-onboarding-policy.md`
- `Project/docs/decisions/2026-04-28-triage-reject-strategy.md`
- `Project/docs/decisions/2026-04-28-notification-types-extension.md`
- `Project/docs/decisions/2026-04-30-technician-execution-strategy.md`
- `Project/docs/decisions/2026-04-30-evidence-attachment-strategy.md`
- `Project/docs/decisions/2026-04-30-notification-types-s6.md`
- `Project/docs/decisions/2026-04-30-close-reopen-strategy.md`
- `Project/docs/decisions/2026-04-30-close-reopen-ux.md`
- `Project/docs/decisions/2026-04-30-notification-types-s7.md`
- `Project/docs/decisions/2026-05-01-comment-visibility-policy.md`
- `Project/docs/decisions/2026-05-01-comment-threading-strategy.md`
- `Project/docs/decisions/2026-05-01-notification-types-s8.md`
- `Project/docs/decisions/2026-05-01-notification-routing.md`

## Local development

Run the commands below from the `Project/` directory (the folder that contains this `README.md` and `package.json`).

### Prerequisites

- **Node.js** 22.x (see `.nvmrc` and `package.json` → `engines`).
- **Docker** with Docker Compose, used to run MySQL 8 from `docker-compose.yml`.
- **Corepack** enabled so the repository’s pinned **pnpm** version (`packageManager` in `package.json`) is used.

### Install dependencies

```bash
corepack enable
corepack pnpm install
```

### Environment files

**Backend (required).** NestJS and Prisma read `apps/backend/.env`. Create it from the example:

```bash
cp apps/backend/.env.example apps/backend/.env
```

Windows PowerShell:

```powershell
Copy-Item apps\backend\.env.example apps\backend\.env
```

For a typical local stack, ensure these values are present (they match MySQL exposed on port **3307** and the Vite dev server on **5173**):

```env
DATABASE_URL="mysql://root:root@localhost:3307/office_building_maintenance"
JWT_ACCESS_SECRET="local-access-secret"
JWT_REFRESH_SECRET="local-refresh-secret"
COOKIE_SECURE=false
CORS_ORIGIN=http://localhost:5173
```

The values above match `docs/setup-guide.md`. The committed `apps/backend/.env.example` is a suitable starting point; you still need a real `apps/backend/.env` file on disk.

**Frontend (optional).** Copy only if you want to override defaults (for example API base URL or app name):

```bash
cp apps/frontend/.env.example apps/frontend/.env
```

If `VITE_API_BASE_URL` is unset, the client defaults to `http://localhost:3000/api/v1`. After changing any `VITE_*` variable, restart the Vite dev server.

### Database

```bash
docker compose up -d mysql
corepack pnpm migrate
corepack pnpm seed
```

Reset canonical demo data and re-seed:

```bash
corepack pnpm reset-demo
corepack pnpm seed
```

### Run the application

Start the API and the web UI together:

```bash
corepack pnpm dev
```

Backend only (for example when the frontend is already running elsewhere):

```bash
corepack pnpm --filter backend dev
```

### Default URLs

| Service | URL |
|--------|-----|
| Web UI | http://localhost:5173 |
| HTTP API (versioned base path) | http://localhost:3000/api/v1 |

Open http://localhost:5173 and sign in with a [demo account](#demo-accounts).

### Troubleshooting

- **Sign-in shows “Failed to fetch”.** The browser could not complete the request to the API (often the Nest process is not running, MySQL is down, or the client points at the wrong base URL). Confirm `corepack pnpm dev` is running without errors, `docker compose ps` shows MySQL up, and `CORS_ORIGIN` matches how you open the app (default: `http://localhost:5173`). After editing `VITE_API_BASE_URL`, restart the frontend.
- **Quality gates, E2E, and production build checks** are step-by-step in `docs/setup-guide.md`.

## Demo accounts

Seed creates these local demo users. The shared demo password is `FacilityOS2026!`.

| Username | Email | Role |
|---|---|---|
| `employee.demo` | `employee@facilityos.local` | Employee |
| `employee.secondary` | `employee.secondary@facilityos.local` | Employee |
| `technician.demo` | `technician@facilityos.local` | Technician |
| `technician.beta` | `technician.beta@facilityos.local` | Technician |
| `manager.demo` | `manager@facilityos.local` | Manager |

There is also a locked test account: `locked.demo` / `locked@facilityos.local`.

Login accepts either username or email in the same identifier field. In local development, `COOKIE_SECURE=false` allows the HttpOnly refresh cookie to work over `http://localhost`.

## Account onboarding

Runtime account creation uses the S2.5 approval flow:

1. Guest opens `/register-request` and submits an Employee or Technician account request.
2. Backend stores the request in `registration_requests` with status `PendingApproval` and a bcrypt password hash.
3. Manager reviews requests at `/manager/registration-requests`.
4. Approve creates an `Active` user and marks the request `Approved`; reject stores a reason and does not create a user.

Manager accounts are still provisioned through seed/internal admin paths. Public registration never accepts `MANAGER`.

Seed also creates demo registration requests:

| Username | Email | Requested role | Status |
|---|---|---|---|
| `pending.employee` | `pending.employee@facilityos.local` | Employee | Pending approval |
| `rejected.tech` | `rejected.tech@facilityos.local` | Technician | Rejected |

## Submit a request

Employee flow for local demo:

1. Sign in as `employee.demo` with `FacilityOS2026!`.
2. Open `/employee/requests`.
3. Choose `New request`.
4. Fill title, location, optional category/priority/description, and optionally attach up to 3 JPG/PNG images.
5. Submit. The app redirects to `/employee/requests/:requestId` with a generated ticket such as `REQ-2026-000005`.

Local uploaded files are stored under `apps/backend/uploads/`, which is ignored by git.

## Manager triage flow

Manager flow for local demo:

1. Sign in as `manager.demo` with `FacilityOS2026!`.
2. Open `/manager/queue`.
3. The default queue shows `Submitted` requests. Use status tabs for `Submitted`, `InReview`, and `Rejected`; search matches ticket number, title, or requester.
4. Open a request detail at `/manager/requests/:requestId`.
5. For `Submitted` requests, choose category, priority, and a future due date, then save triage. The request moves to `InReview` and a status history row is recorded.
6. For `Submitted` or `InReview` requests, use `Reject` and enter a reason of at least 5 characters. The request moves to `Rejected`, the reason is stored in status history, and the requester receives a best-effort `REQUEST_REJECTED` notification.

Seed includes Submitted, InReview, and Rejected maintenance requests for this flow.

## Manager assignment flow

Manager flow for local demo:

1. Sign in as `manager.demo` with `FacilityOS2026!`.
2. Open an `InReview` request at `/manager/requests/:requestId`.
3. The Assignment card loads active eligible technicians from `/manager/technicians/eligible`.
4. Assign moves the request to `Assigned`, creates an active assignment, writes status history, and creates best-effort notifications.
5. Reassign closes the old assignment with reason metadata and creates a new active assignment.

## Technician task views

Technician flow for local demo:

1. Sign in as `technician.demo` or `technician.beta`.
2. Open `/technician/dashboard` to see assignment counters by status.
3. Open `/technician/assignments` to filter active tasks by status and priority.
4. Open `/technician/assignments/:requestId` for active assignment, requester attachments, technician evidence, status history, and work log timeline.
5. From an `Assigned` task, choose `Start Work`, enter a note, and verify the status moves to `In Progress`.
6. Add work logs, upload before/after/other evidence images, then choose `Mark as Resolved` once evidence exists.
7. Resolve moves the request to `Resolved`, writes history and a work log, and creates best-effort `REQUEST_RESOLVED` notifications.

Seed includes assigned, reassigned, in-progress, and on-hold demo requests for this flow.

## Manager verify, close, and reopen

Manager closeout flow for local demo:

1. Sign in as `manager.demo` with `FacilityOS2026!`.
2. Open `/manager/requests/:requestId` for seeded `REQ-{year}-000010` (`Resolved`).
3. Use the Verification card to `Close Request`. Blank closing note is allowed and stores the default close note.
4. Close moves the request to `Closed`, writes status history, deactivates the active assignment, and creates best-effort `REQUEST_CLOSED` notifications.
5. Use `Reopen Request` from `Resolved` to move back to `InProgress` and keep the active assignment for technician resume.
6. Use `Reopen Request` from `Closed` to move back to `InReview`; the old assignment stays inactive and Manager must assign again.

Seed includes `REQ-{year}-000010` as `Resolved` with an active assignment and `REQ-{year}-000011` as `Closed` with an inactive assignment.

## Manager portfolio views

Manager portfolio routes:

1. `/manager/dashboard` shows status/priority counters, overdue count, and SLA alerts.
2. `/manager/requests` lists all maintenance requests with URL-synced filters.
3. `/manager/technicians` lists technicians with workload bands.
4. `/manager/technicians/:technicianId` shows a read-only technician profile.
5. `/manager/reports` shows baseline category, priority, workload, and SLA aggregation.
6. `/manager/settings` shows backend-backed System Settings: profile/password, notification event groups, system configuration, appearance preferences, CSV export, and disabled backup/restore capability flags.

Overdue is canonicalized as `dueAt < now` and status not in `Closed` or `Rejected`.

## Comments and notifications

Slice 8 communication flow for local demo:

1. Sign in as any demo role and open a visible request detail page.
2. Use the Comments card to post a top-level comment or reply to one top-level parent.
3. The backend enforces the same visibility as request detail and rejects reply-to-reply with `INVALID_REPLY_TARGET`.
4. NotificationBell appears in the shared topbar for Employee, Manager, and Technician.
5. Clicking a request notification deep-links to the current role detail route.
6. Technician can open `/technician/notifications` for the TECH-004 full-page notification center with All/Unread/Read filters, pagination, and mark-all.

Seed adds demo comments across multiple request states and mixed read/unread notifications for the demo accounts.

## Available scripts

```bash
corepack pnpm dev
corepack pnpm build
corepack pnpm lint
corepack pnpm type-check
corepack pnpm test
corepack pnpm migrate
corepack pnpm seed
corepack pnpm reset-demo
corepack pnpm seed:perf
corepack pnpm e2e
corepack pnpm openapi:lint
```

## Slice 10 final hardening

Final hardening references:

- Local install, env files, database, run commands, and URLs: **Local development** (this README).
- Extended setup, quality gates, E2E, and production build check: `Project/docs/setup-guide.md`
- Demo walkthrough: `Project/docs/demo/demo-script.md`
- OpenAPI contract: `Project/docs/api/openapi.yaml`
- Performance baseline: `Project/docs/testing/performance-report.md`
- S9 carryover checklist: `Project/docs/testing/s9-close-out-checklist.md`
- S10 checklist: `Project/docs/testing/s10-close-out-checklist.md`
- Final test report: `Project/docs/testing/final-project-test-report.md`

Final gates are lint, backend/frontend type-check, backend/frontend tests, backend/frontend builds, OpenAPI lint, Playwright E2E, performance seed measurements, Prisma migrate status, screenshot evidence, and clean worktree review.

## Notes

- First-time setup and default local URLs are documented in **Local development** above.
- Node.js is pinned to `22.x` in `.nvmrc` and `package.json`.
- Package management uses `pnpm` through Corepack.
- Local MySQL is provided through `docker-compose.yml`.
- Canonical master data is seeded from `apps/backend/prisma/seed.ts`, not from prototype CSV files.
- Employee demo request data is seeded from `apps/backend/prisma/seed.ts`; the ticket sequence is advanced to avoid collisions with seeded tickets.
- Auth access tokens are kept in frontend memory only; refresh tokens are HttpOnly cookies scoped to `/api/v1/auth`.
- GitHub Actions workflows must live at repository root for GitHub to detect them. The CI workflow therefore targets `Project/` as its working directory even though the application root is this folder.
