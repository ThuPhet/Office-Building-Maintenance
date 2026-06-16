# Slice 10 Close-Out Checklist

Date: 2026-05-01  
Scope: Final hardening, demo readiness, and project closeout

## Playwright E2E

- [x] `playwright.config.mts` added.
- [x] Fixtures added: login, reset-demo, axe.
- [x] `auth.spec.ts`.
- [x] `employee-full-flow.spec.ts`.
- [x] `manager-triage-assign-close.spec.ts`.
- [x] `technician-execute-resolve.spec.ts`.
- [x] `manager-portfolio.spec.ts`.
- [x] `comments-notifications.spec.ts`.
- [x] `permission-isolation.spec.ts`.
- [x] `a11y-smoke.spec.ts`.
- [x] Playwright discovery passed: 10 tests in 8 files.
- [ ] Full Chromium E2E suite executed.
  - Blocked on 2026-05-01: `corepack pnpm e2e` stops at `prisma migrate reset` because `DATABASE_URL` is not set.

## Per-Screen Hardening Evidence

Figma MCP status: FG-FALLBACK. The master file `NJzYZ0qvx1vHItu3ZaCJUp` returned an access error on 2026-05-01, so the PDF fallback in `Project/Figma/` is the active visual source.

| Screen | Route | Visual QA | Screenshot |
|---|---|---|---|
| PUB-001 | `/` | FG-FALLBACK pending manual comparison | pending |
| AUTH-001 | `/login` | FG-FALLBACK pending manual comparison | pending |
| AUTH-002 | `/logout` | action-only | pending |
| AUTH-003 | `/register-request` | FG-FALLBACK pending manual comparison | pending |
| EMP-001 | `/employee/requests` | FG-FALLBACK pending manual comparison | pending |
| EMP-002 | `/employee/requests/new` | FG-FALLBACK pending manual comparison | pending |
| EMP-003 | `/employee/requests/:requestId` | FG-FALLBACK pending manual comparison | pending |
| PROF-001 | `/profile` | FG-FALLBACK pending manual comparison | pending |
| MGR-001 | `/manager/dashboard` | FG-FALLBACK pending manual comparison | pending |
| MGR-002 | `/manager/queue` | FG-FALLBACK pending manual comparison | pending |
| MGR-003 | `/manager/requests` | FG-FALLBACK pending manual comparison | pending |
| MGR-004 | `/manager/requests/:requestId` | FG-FALLBACK pending manual comparison | pending |
| MGR-005 | `/manager/technicians` | FG-FALLBACK pending manual comparison | pending |
| MGR-006 | `/manager/technicians/:technicianId` | FG-FALLBACK pending manual comparison | pending |
| MGR-007 | `/manager/reports` | FG-FALLBACK pending manual comparison | pending |
| MGR-008 | `/manager/settings` | FG-FALLBACK pending manual comparison | pending |
| MGR-009 | `/manager/registration-requests` | FG-FALLBACK pending manual comparison | pending |
| MGR-010 | `/manager/registration-requests/:id` | FG-FALLBACK pending manual comparison | pending |
| TECH-001 | `/technician/dashboard` | FG-FALLBACK pending manual comparison | pending |
| TECH-002 | `/technician/assignments` | FG-FALLBACK pending manual comparison | pending |
| TECH-003 | `/technician/assignments/:requestId` | FG-FALLBACK pending manual comparison | pending |
| TECH-004 | `/technician/notifications` | FG-FALLBACK pending manual comparison | pending |
| TECH-005 | `/technician/profile` | FG-FALLBACK pending manual comparison | pending |

## Cleanup Audit

- [x] Production `src` audit found no `console.log`, `TODO`, `FIXME`, `XXX`, `@ts-ignore`, or unjustified `eslint-disable`.
- [x] Request status literal audit remediated to use canonical constants; remaining `Rejected` hits are registration-request status, not maintenance-request status.
- [x] Dead export/import audit confirmed by lint and type-check.

## Documentation

- [x] `docs/api/openapi.yaml`.
- [x] `openapi-coverage.e2e-spec.ts`.
- [x] `docs/setup-guide.md`.
- [x] `docs/demo/demo-script.md`.
- [x] `docs/testing/performance-report.md`.
- [x] `docs/testing/final-project-test-report.md`.
- [x] Screen registry updated for AUTH-003, MGR-009, MGR-010, PROF-001.
- [x] Decision log status audit normalized for missing Status lines.

## Final Gates

- [x] Gate A: lint, type-check, and build.
- [x] Gate B: backend/frontend tests and OpenAPI coverage.
- [ ] Gate C: Playwright E2E and axe smoke.
  - Blocked by missing `DATABASE_URL`; Playwright spec discovery passed.
- [ ] Gate D: performance seed and measurements.
  - Blocked by missing `DATABASE_URL`.
- [ ] Gate E: migrate status and reset-demo idempotence.
  - Blocked by missing `DATABASE_URL`.
- [ ] Gate F: screenshots and Figma/PDF visual QA evidence.
- [x] Gate G: documentation lint and decision log audit.
- [ ] Gate H: S9/S10 checklists and clean worktree.
