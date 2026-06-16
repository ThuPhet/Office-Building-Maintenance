# Decision Note: Slice 7 Notification Types

Date: 2026-04-30  
Author: Codex  
Status: `accepted`  
Supersedes: none  
Superseded by: none

---

## Context

Close and reopen are user-visible lifecycle events. Requesters and technicians need persisted notification records even though notification list UI remains out of scope for Slice 7.

## Options considered

### Option A: Reuse `REQUEST_RESOLVED`

- Pros: No new constants.
- Cons: Loses meaning for audit and future notification UI.

### Option B: Add `REQUEST_CLOSED` and `REQUEST_REOPENED`

- Pros: Clear lifecycle semantics and easier filtering later.
- Cons: Adds two constants.

## Decision

**Decision:** Add `REQUEST_CLOSED` and `REQUEST_REOPENED`. Close notifies requester and the technician whose assignment was deactivated. Reopen always notifies requester and notifies active technician only for `Resolved -> InProgress`.

## Impact

Notifications remain best-effort. Failure to persist notification rows must not rollback close/reopen business transitions.

## Files / modules affected

- `Project/apps/backend/src/modules/notifications/notifications.constants.ts`
- `Project/apps/backend/src/modules/request-closeout/request-closeout.service.ts`

## Review notes

`Closed -> InReview` intentionally does not notify the inactive old technician because there is no active assignment after close.
