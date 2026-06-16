# Decision: Notification Scaffolding

## Context

Later slices need to notify requesters, technicians, and managers when workflow events occur. Slice 2 should provide the service contract before those business events are implemented.

## Options considered

- Defer notifications entirely.
- Add a best-effort persistence service now.
- Add a production-grade notification gateway now.

## Decision

Add `NotificationsService.create()` now and persist to the `notifications` table best-effort. Notification failures are logged and do not roll back the business transaction.

## Impact

- S3+ modules can inject `NotificationsService`.
- UI notification list remains out of scope until the notifications hardening slice.
- Business services must not treat notification persistence as a transactional invariant.

## Files/modules affected

- `apps/backend/src/modules/notifications/*`
- `apps/backend/src/app.module.ts`

## Status

Status: accepted
