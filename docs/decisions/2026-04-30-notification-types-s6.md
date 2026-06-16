# Notification Types for S6

## Context

Notification persistence already exists. Slice 6 needs to notify stakeholders for meaningful status changes without creating noise for every plain work note.

## Decision

- Add `WORK_STATUS_CHANGED` for technician status transitions.
- Add `REQUEST_RESOLVED` for technician resolve.
- Plain work logs without a status transition do not create notifications.
- Notification writes remain best-effort and must not roll back the business transaction.

## Impact

Affected modules: backend `notifications`, `work-logs`.

## Status

Status: accepted
