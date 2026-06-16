# Decision Note: Slice 8 Notification Types

Date: 2026-05-01  
Author: Codex  
Status: `accepted`  
Supersedes: none  
Superseded by: none

## Context

Notification scaffolding existed before Slice 8, but comment events and triage success were not complete end to end.

## Decision

Add `COMMENT_ADDED` and emit `REQUEST_TRIAGED` after successful manager triage.

`COMMENT_ADDED` fan-out is intentionally minimal:

- top-level comment: requester plus active technician;
- reply: requester plus active technician plus parent author;
- posting user excluded;
- recipients deduplicated.

## Impact

Notification persistence remains best-effort. Business transactions are not rolled back if notification create fails.
