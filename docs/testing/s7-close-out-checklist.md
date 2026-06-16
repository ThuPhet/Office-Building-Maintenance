# Slice 7 Close-Out Checklist

Date: 2026-04-30  
Scope: Manager verify / close / reopen

Note: Slice 8 hardening adds `REQUEST_TRIAGED` and `COMMENT_ADDED` notification coverage on top of the Slice 7 close/reopen notification set.

## Backend

- [x] `REQUEST_NOT_CLOSABLE` and `REQUEST_NOT_REOPENABLE` error codes added.
- [x] `REQUEST_CLOSED` and `REQUEST_REOPENED` notification types added.
- [x] `POST /manager/requests/:id/close` supports `Resolved -> Closed`.
- [x] Close deactivates active assignment in the same transaction.
- [x] Close writes `status_history` with optional/default closing note.
- [x] Close notifies requester and ex-technician best-effort.
- [x] `POST /manager/requests/:id/reopen` supports `Resolved -> InProgress`.
- [x] Reopen from `Resolved` keeps active assignment.
- [x] `POST /manager/requests/:id/reopen` supports `Closed -> InReview`.
- [x] Reopen from `Closed` does not recreate assignment.
- [x] Reopen reason is required and written to `status_history`.
- [x] Manager detail exposes `permissions.canClose` and `permissions.canReopen`.
- [x] Employee/Technician callers receive 403 for manager closeout endpoints.
- [x] Seed includes `REQ-{year}-000010` Resolved with active assignment.
- [x] Seed includes `REQ-{year}-000011` Closed with inactive assignment.

## Frontend

- [x] `ManagerRequestDetail.permissions` includes `canClose` and `canReopen`.
- [x] `features/closeout` contains API, hooks, validation, panel, and modals.
- [x] Verification panel renders after Assignment and before Timeline on MGR-004.
- [x] Close button renders only when `permissions.canClose=true`.
- [x] Reopen button renders only when `permissions.canReopen=true`.
- [x] Close modal focuses textarea, closes on Escape, and restores focus.
- [x] Close blank note is allowed; 1 to 4 chars shows inline error.
- [x] Reopen modal title changes by current status.
- [x] Reopen reason under 5 chars disables submit with inline error.
- [x] Close hook updates manager detail cache and invalidates manager queue.
- [x] Reopen hook updates manager detail cache and invalidates manager, employee, and technician affected caches.
- [x] Technician task detail refetches on window focus for reopened work.

## Manual Scenarios

- [ ] MS01 Login `manager.demo`; open seeded `REQ-{year}-000010`.
- [ ] MS02 Close `REQ-{year}-000010` with blank note; verify badge `Closed`, timeline `Resolved -> Closed`, assignment inactive.
- [ ] MS03 Reopen the same request from `Closed`; verify badge `In Review`, timeline reason, and assignment action availability.
- [ ] MS04 Close a resolved request with explicit note `Verified working as expected.`.
- [ ] MS05 Login `employee.demo`; verify closed status and timeline on employee detail.
- [ ] MS06 Login `technician.demo`; verify closed request task detail is forbidden because assignment is inactive.
- [ ] MS07 Reopen a resolved request directly to `In Progress`.
- [ ] MS08 Login `technician.demo`; verify task detail shows `In Progress`, actions re-enabled, work log and resolve still work.

## Figma / Visual QA

- [x] Figma MCP attempted for MGR-004 (`NJzYZ0qvx1vHItu3ZaCJUp`, node `2:672`) and was blocked by file access.
- [x] FG-FALLBACK used: `Project/Figma/Manager.pdf`, page 6, section order/card hierarchy.
- [ ] Browser screenshot evidence saved under `Project/docs/demo/s7/`.
- [ ] Compare Verification card placement and modal layout against existing Triage/Assignment/Reject/Resolve patterns.

## Automated QA

- [x] `corepack pnpm --filter backend type-check`
- [x] `corepack pnpm --filter backend test -- request-closeout.e2e-spec.ts`
- [x] `corepack pnpm --filter frontend type-check`
- [x] `corepack pnpm --filter frontend test`
- [x] `corepack pnpm --filter backend test`
- [x] `corepack pnpm lint`
- [x] `corepack pnpm --filter backend build`
- [x] `corepack pnpm --filter frontend build`
- [ ] Prisma migrate status clean. Blocked locally: `DATABASE_URL` is not set by default and Docker Desktop daemon is not running, so Prisma cannot connect to MySQL for status.
