# Manager Triage and Reject Strategy

Status: accepted

## Context

Slice 4 adds the first Manager workflow on maintenance requests: list the triage queue, inspect one request, accept it into review, or reject it with a reason. These actions change request state and therefore must preserve the canonical status history invariant.

## Options considered

- Model triage and reject as `POST` action resources. This is simple, but it implies creating a new subordinate resource rather than partially updating the request workflow state.
- Model triage and reject as `PATCH` request state transitions. This matches the existing request aggregate and keeps API intent clear.
- Store reject reason on `maintenance_requests`. This makes the latest reason easy to read, but duplicates data already represented by audit history.
- Store reject reason only in `status_history.note`. This keeps history as the audit source of truth and avoids new schema for Slice 4.

## Decision

Use `PATCH /manager/requests/:id/triage` and `PATCH /manager/requests/:id/reject`.

Triage is valid only from `Submitted` and transitions to `InReview`. It sets `categoryId`, `priorityId`, and `dueAt`, and writes a `Submitted -> InReview` history row in the same transaction.

Reject is valid from `Submitted` or `InReview` and transitions to `Rejected`. The rejection reason is stored in `status_history.note`; no new `maintenance_requests` column is added.

Both actions use optimistic state checks during update, and both return the refreshed Manager request detail.

## Impact

- Adds `modules/triage` for state transition endpoints and service logic.
- Adds Manager detail permissions so the frontend renders triage/reject actions from server eligibility.
- Keeps S4 schema unchanged.
- Keeps reject audit data in status history.

## Files/modules affected

- `apps/backend/src/modules/triage/*`
- `apps/backend/src/modules/requests/manager-requests.controller.ts`
- `apps/backend/src/modules/requests/requests.service.ts`
- `apps/frontend/src/features/triage/*`
- `apps/frontend/src/pages/manager/*`

## Review notes

The backend remains the source of truth for action eligibility. Frontend validation exists for usability only.
