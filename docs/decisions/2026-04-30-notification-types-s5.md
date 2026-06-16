# Notification Types for S5

## Context

Assignment actions need notification records for later notification UI slices, but notification delivery must not roll back assignment state changes.

## Decision

Add these notification types:

- `TASK_ASSIGNED`: sent to the new technician on assign or reassign.
- `TASK_UNASSIGNED`: sent to the old technician on reassign.
- `REQUEST_ASSIGNED`: sent to the requester when first assigned.

Messages avoid leaking technician identity to the requester in V1.
Notification creation remains best effort and runs after the assignment transaction.

## Impact

Affected files: notification constants and assignment service.

## Status

Status: accepted
