# S4 Close-Out Checklist

## Backend - Triage

- [x] BE-T01 valid `Submitted -> InReview` triage updates request, due date, category, priority, and history.
- [x] BE-T02 missing `categoryId` returns validation error.
- [x] BE-T03 missing `priorityId` returns validation error.
- [x] BE-T04 missing `dueAt` returns validation error.
- [x] BE-T05 past `dueAt` returns field validation error.
- [x] BE-T06 invalid/inactive category is rejected.
- [x] BE-T07 invalid/inactive priority is rejected.
- [x] BE-T08 triage from `InReview` returns `REQUEST_NOT_TRIAGABLE`.
- [x] BE-T09 non-triageable terminal or later states use the same business guard.
- [x] BE-T10 missing request returns 404.
- [x] BE-T11 Employee caller receives 403.
- [x] BE-T12 Technician caller receives 403.
- [x] BE-T13 missing authorization is covered by auth e2e.
- [x] BE-T14 optimistic state update prevents duplicate transition.
- [x] BE-T15 history actor comes from JWT user.
- [x] BE-T16 request update and history write are in one transaction.

## Backend - Reject

- [x] BE-R01 valid reject from `Submitted` writes `Rejected` history with reason.
- [x] BE-R02 valid reject from `InReview` writes `InReview -> Rejected`.
- [x] BE-R03 missing reason returns validation error.
- [x] BE-R04 whitespace-only reason is trimmed and rejected.
- [x] BE-R05 short reason is rejected.
- [x] BE-R06 overlong reason is rejected.
- [x] BE-R07 non-rejectable states return `REQUEST_NOT_REJECTABLE`.
- [x] BE-R08 missing request returns 404.
- [x] BE-R09 Employee caller receives 403.
- [x] BE-R10 Technician caller receives 403.
- [x] BE-R11 successful reject writes `REQUEST_REJECTED` notification.
- [x] BE-R12 notification failure is isolated from business transaction by best-effort handling.
- [x] BE-R13 request update and history write are in one transaction.

## Backend - Manager Queue and Detail

- [x] BE-Q01 default queue status is `Submitted`.
- [x] BE-Q02 queue filters `InReview`.
- [x] BE-Q03 queue filters `Rejected`.
- [x] BE-Q04 unsupported queue status is rejected by DTO validation.
- [x] BE-Q05 search matches ticket number.
- [x] BE-Q06 search matches title.
- [x] BE-Q07 search matches requester full name.
- [x] BE-Q08 priority filter matches reported or triaged priority.
- [x] BE-Q09 pagination metadata is returned.
- [x] BE-Q10 Employee caller receives 403.
- [x] BE-Q11 Technician caller receives 403.
- [x] BE-D01 Manager detail returns request, requester, metadata, attachments, history, and permissions.
- [x] BE-D02 Manager can view requests from any employee.
- [x] BE-D03 missing detail returns 404.
- [x] BE-D04 `permissions.canTriage` is true for `Submitted`.
- [x] BE-D05 `permissions.canTriage` is false otherwise.
- [x] BE-D06 `permissions.canReject` is true for `Submitted` and `InReview`.
- [x] BE-D07 `permissions.canReject` is false otherwise.
- [x] BE-D08 Employee caller receives 403.
- [x] BE-D09 Technician caller receives 403.
- [x] BE-D10 status history is returned oldest first.

## Frontend

- [x] FE-T01 `use-triage-request` calls API, updates detail cache, invalidates queue.
- [x] FE-T02 field-level triage errors remain available through mutation error handling.
- [x] FE-T03 business errors from envelope are surfaced by the mutation path.
- [x] FE-T04 `use-reject-request` calls API, updates detail cache, invalidates queue.
- [x] FE-T05 reason validation is covered in reject modal.
- [x] FE-T06 triage panel blocks missing required fields before submit.
- [x] FE-T07 triage panel blocks past due date before API call.
- [x] FE-T08 reject modal enforces minimum reason length.
- [x] FE-T09 Escape closes reject modal and returns focus.
- [x] FE-T10 reject modal focuses the reason textarea on open.
- [x] FE-T11 Manager queue defaults to Submitted.
- [x] FE-T12 row action navigates to request detail.
- [x] FE-T13 queue empty state renders.
- [x] FE-T14 detail page renders header, info, description, attachments, timeline, triage, and comments placeholder.
- [x] FE-T15 disabled triage banner renders when `canTriage=false`.
- [x] FE-T16 reject action is hidden when `canReject=false`.

## Quality Gate

- [x] QA01 `corepack pnpm --filter backend type-check`
- [x] QA02 `corepack pnpm --filter frontend type-check`
- [x] QA03 `corepack pnpm --filter backend test`
- [x] QA04 `corepack pnpm --filter frontend test`
- [x] QA05 `corepack pnpm lint`
- [x] QA06 `corepack pnpm --filter backend build`
- [x] QA07 `corepack pnpm --filter frontend build`
- [ ] QA08 `prisma migrate status` clean - blocked locally because Docker daemon/MySQL is not running.

## Figma Fidelity

- [ ] FG01 MGR-002 compared with live Figma frame 2-397.
- [x] FG01 fallback: MGR-002 compared with rendered `Project/Figma/Manager.pdf` page 3.
- [ ] FG02 MGR-004 compared with live Figma frame 2-672.
- [x] FG02 fallback: MGR-004 compared with rendered `Project/Figma/Manager.pdf` page 6.
- [x] FG03 status mapping uses canonical enum codes; no `Triaged` enum was introduced.
- [x] FG04 action placement follows the Manager detail frame structure.

Figma MCP blocker: account `22070286@vnu.edu.vn` could not access file `NJzYZ0qvx1vHItu3ZaCJUp`, so the local PDF fallback was used.

## Documentation

- [x] DOC01 `docs/api/manager-requests.md`
- [x] DOC02 decision notes for triage/reject strategy and notification type extension
- [x] DOC03 this close-out checklist
- [x] DOC04 knowledge baseline v1.3 update
- [x] DOC05 README Manager triage flow section
