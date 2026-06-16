# Assignment Strategy for S5

## Context

Slice 5 adds Manager assign/reassign and Technician read-only task access. The canonical invariant is one active assignment per request while preserving historical assignments.

## Decision

- First assignment uses `POST /manager/requests/:id/assignments`.
- Reassignment uses `POST /manager/requests/:id/reassign`.
- Assign is only valid from `InReview` and moves the request to `Assigned`.
- Reassign is valid from `Assigned`, `InProgress`, or `OnHold`, closes the old assignment, creates a new assignment, and moves the request to `Assigned`.
- `status_history` and `request_assignments` writes happen inside the same Prisma transaction.
- Service-level guards enforce no active assignment conflict. The current schema has an index on `(request_id, is_active)` but no partial unique constraint, so this slice does not add a migration.

## Impact

Affected modules: backend `assignments`/`requests`, frontend `features/assignments`, and manager/technician pages.

## Status

Status: accepted
