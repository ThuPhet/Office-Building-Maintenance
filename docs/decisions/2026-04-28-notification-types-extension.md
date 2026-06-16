# Notification Types Extension for Request Triage

Status: accepted

## Context

Slice 4 needs a requester-visible notification when a Manager rejects a maintenance request. The existing notification service already supports best-effort persistence, so the decision is limited to the event type contract.

## Options considered

- Reuse a generic request notification type. This avoids a new constant, but makes downstream filtering and UI copy less precise.
- Add explicit request workflow notification types. This creates a clearer event contract for later notification-center work.

## Decision

Add `REQUEST_REJECTED` and `REQUEST_TRIAGED` to `NOTIFICATION_TYPES`.

In Slice 4, `REQUEST_REJECTED` is persisted for the requester after the reject transaction commits. Notification persistence is best-effort and must not rollback the request transition or status history.

`REQUEST_TRIAGED` is reserved for future workflow/event handling. S4 does not notify the requester on successful triage because the requester can see the status change by refetching request detail, and notification UI is out of scope until later slices.

## Impact

- Extends `apps/backend/src/modules/notifications/notifications.constants.ts`.
- Reject service emits `REQUEST_REJECTED` to the original requester.
- Future notification UI can filter by specific workflow event type.

## Files/modules affected

- `apps/backend/src/modules/notifications/notifications.constants.ts`
- `apps/backend/src/modules/triage/triage.service.ts`

## Review notes

Do not include sensitive internal-only notes in notification messages. The S4 reject reason is requester-facing because it explains why the requester-owned ticket was rejected.
