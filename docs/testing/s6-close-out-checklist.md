# S6 Close-out Checklist

Context note: Slice 7 changes assignment lifecycle on Manager close. Closing a `Resolved` request now deactivates the active assignment before any `Closed -> InReview` reopen path can be assigned again.

S6 is not complete until all applicable items pass or a documented fallback is recorded.

- [x] BE-WL: work log endpoint covers plain log, start work, invalid transition, transaction history, and manager notification.
- [x] BE-EV: evidence endpoint validates upload policy, active assignee, allowed status, and attachment type namespace.
- [x] BE-RV: resolve endpoint requires `InProgress`, requires technician evidence, writes history/work log, and notifies manager/requester.
- [x] BE-DP: technician detail returns server-derived permissions, `workLogs[]`, and `evidence[]`.
- [x] FE-WL: work action panel, add work log modal, resolve modal, hooks, API layer, validation, and focused modal behavior.
- [x] FE-EV: evidence upload form, evidence grid, shared file picker reuse, client upload validation.
- [x] FE-PI: technician UI renders only server-enabled actions; employee/manager access remains guarded by route/backend RBAC.
- [x] DOC01: `Project/docs/api/technician-tasks.md` documents S6 endpoints.
- [x] DOC02: S6 decision notes created.
- [x] DOC03: this close-out checklist created.
- [x] DOC04: knowledge baseline bumped to v1.5.
- [x] DOC05: README includes Slice 6 demo flow.
- [x] FG01: Figma MCP live access failed; fallback is `Project/Figma/Technician.pdf` page 3 and TECH-003 section order in the plan.
- [x] FG02: TECH-002 route/table behavior unchanged.
- [x] FG03: status badge continues using canonical `request-statuses.ts`.
- [x] QA01: `corepack pnpm --filter backend type-check`.
- [x] QA02: `corepack pnpm --filter frontend type-check`.
- [x] QA03: `corepack pnpm --filter backend test`.
- [x] QA04: `corepack pnpm --filter frontend test`.
- [x] QA05: `corepack pnpm lint`.
- [x] QA06: `corepack pnpm --filter backend build`.
- [x] QA07: `corepack pnpm --filter frontend build`.
- [ ] QA08: Prisma migrate status clean. Attempted `DATABASE_URL=mysql://root:root@localhost:3306/office_building_maintenance corepack pnpm --filter backend exec prisma migrate status`; blocked locally because the Prisma schema engine cannot connect to MySQL and Docker Desktop is not running.
- [ ] MS01..MS06: manual browser scenario after local DB/server startup. Blocked by the same local database dependency.
