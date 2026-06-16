# Decision Note: Close/Reopen Strategy

Date: 2026-04-30  
Author: Codex  
Status: `accepted`  
Supersedes: none  
Superseded by: none

---

## Context

Slice 7 adds Manager verification actions after technician resolve. The main risk is assignment lifecycle drift: if closing leaves an active assignment behind, reopening a closed request to `InReview` can block the normal assignment flow with an active-assignment conflict.

## Options considered

### Option A: Keep active assignment when closing

- Pros: Less data mutation during close.
- Cons: Leaves a terminal `Closed` request with an active assignment and blocks clean re-triage after reopen.

### Option B: Deactivate active assignment on close

- Pros: Each close cycle ends assignment ownership clearly; `Closed -> InReview` can be assigned again without conflict.
- Cons: Reopen after close requires a new assignment.

### Option C: Recreate assignment automatically on reopen from Closed

- Pros: Old technician is restored automatically.
- Cons: Hides manager triage intent and can reassign work without explicit manager action.

## Decision

**Decision:** Use Option B. `POST /manager/requests/:id/close` deactivates any active assignment in the same transaction. `Resolved -> InProgress` reopen keeps the active assignment. `Closed -> InReview` reopen does not recreate an assignment.

## Impact

Slice 7 backend owns close/reopen in `request-closeout`. Frontend reads `permissions.canClose` and `permissions.canReopen` from manager detail and does not hard-code transition logic.

## Files / modules affected

- `Project/apps/backend/src/modules/request-closeout/`
- `Project/apps/backend/src/modules/requests/requests.service.ts`
- `Project/apps/frontend/src/features/closeout/`

## Review notes

This preserves the canonical eight statuses and keeps `Reopen` as an action, not a new steady-state status.
