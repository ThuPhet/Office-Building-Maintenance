# Decision Note: Canonical Overdue Helper

Date: 2026-05-01  
Author: Codex  
Status: `accepted`  

## Context

Dashboard, all-requests, technician profile, and reports all need the same overdue definition.

## Decision

Use one backend helper at `apps/backend/src/common/lib/overdue.ts` and a mirrored frontend helper at `apps/frontend/src/shared/lib/overdue.ts`.

Overdue means `dueAt < now` and current status is not `Closed` or `Rejected`. `Resolved` remains non-terminal for Slice 9 because manager verification is still pending.

## Impact

Dashboard `overdueCount`, `/manager/requests?overdue=true`, reports, and UI badges share one semantic definition.
