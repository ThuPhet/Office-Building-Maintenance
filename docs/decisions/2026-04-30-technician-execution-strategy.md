# Technician Execution Strategy for S6

## Context

Slice 6 adds technician execution actions after manager assignment. The workflow must preserve canonical request statuses, enforce active-assignee RBAC, and write `status_history` for every status change.

## Decision

- `POST /technician/assignments/:requestId/work-logs` handles both plain work logs and whitelisted work-status transitions.
- Valid transition commands are `START_WORK`, `PUT_ON_HOLD`, and `RESUME_WORK`.
- Transition matrix is enforced in backend service code:
  - `Assigned -> InProgress`
  - `InProgress -> OnHold`
  - `OnHold -> InProgress`
- Work log insert, request status update, and status history insert execute in one Prisma transaction.
- The frontend does not own transition rules; it renders actions only from `request.permissions`.

## Impact

Affected modules: backend `work-logs`, `requests`; frontend `features/work-logs`, TECH-003 task detail page.

## Status

Status: accepted
