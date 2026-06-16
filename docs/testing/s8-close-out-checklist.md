# Slice 8 Close-Out Checklist

Date: 2026-05-01  
Scope: Comments and notifications hardening

## Backend

- [x] `INVALID_REPLY_TARGET` error code added.
- [x] `COMMENT_ADDED` notification type added.
- [x] `RequestsService.assertVisibilityFor` centralizes detail/comment visibility.
- [x] `GET /requests/:requestId/comments` implemented.
- [x] `POST /requests/:requestId/comments` implemented.
- [x] Comment replies are limited to one level.
- [x] Comment notifications use minimal deduped fan-out.
- [x] `GET /notifications` implemented.
- [x] `POST /notifications/:id/read` implemented with current-user isolation.
- [x] `POST /notifications/read-all` implemented.
- [x] Triage success emits best-effort `REQUEST_TRIAGED`.
- [x] Seed includes demo comments and mixed read/unread notifications.

## Frontend

- [x] `features/comments` contains API, hooks, validation, and thread components.
- [x] CommentThread replaces the placeholder on EMP-003, MGR-004, and TECH-003.
- [x] `features/notifications` contains API, hooks, bell/dropdown/list/filter components.
- [x] NotificationBell is integrated into the shared role topbar.
- [x] Notification deep-link routing is centralized by role.
- [x] TECH-004 `/technician/notifications` renders a real notifications center.
- [x] Employee/Manager do not get a notifications center route.

## Figma / Visual QA

- [x] Figma MCP attempted for EMP-003, MGR-004, TECH-003, and TECH-004.
- [x] FG-FALLBACK used because Figma MCP returned file access errors.
- [x] PDF fallback rendered locally with PyMuPDF:
  - `Project/docs/demo/s8/employee-emp003-fallback.png`
  - `Project/docs/demo/s8/manager-mgr004-fallback.png`
  - `Project/docs/demo/s8/technician-tech003-fallback.png`
  - `Project/docs/demo/s8/technician-tech004-fallback.png`
- [x] Browser screenshot evidence saved under `Project/docs/demo/s8/`:
  - `Project/docs/demo/s8/technician-notifications-browser.png`
  - `Project/docs/demo/s8/technician-notifications-bell-browser.png`

## Automated QA

- [x] `corepack pnpm --filter backend type-check`
- [x] `corepack pnpm --filter frontend type-check`
- [x] `corepack pnpm --filter backend test`
- [x] `corepack pnpm --filter frontend test`
- [x] `corepack pnpm lint`
- [x] `corepack pnpm --filter backend build`
- [x] `corepack pnpm --filter frontend build`
- [ ] Prisma migrate status clean. Blocked locally: `DATABASE_URL` is not set.

## Manual Scenarios

- [ ] Login `employee.demo`, open a visible request, post a top-level comment.
- [ ] Login `technician.demo`, verify comment notification appears and deep-links to task detail.
- [ ] Reply to a top-level comment and verify one-level nesting.
- [ ] Attempt reply-to-reply through API and verify `INVALID_REPLY_TARGET`.
- [ ] Login `manager.demo`, mark all notifications read from the bell.
- [ ] Login `technician.demo`, open `/technician/notifications`, filter Unread/All/Read, and navigate from a request notification.
