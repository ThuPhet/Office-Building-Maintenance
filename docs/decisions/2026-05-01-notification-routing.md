# Decision Note: Notification Routing

Date: 2026-05-01  
Author: Codex  
Status: `accepted`  
Supersedes: none  
Superseded by: none

## Context

The same notification can be seen by different roles, and each role has a different request detail route.

## Decision

Backend returns `requestId` and notification metadata. Frontend maps request notifications through `getRequestDetailRouteForRole`:

- Employee: `/employee/requests/:requestId`
- Manager: `/manager/requests/:requestId`
- Technician: `/technician/assignments/:requestId`

Notifications without `requestId` are marked read but do not navigate in Slice 8.

## Impact

The bell/dropdown is shared across all role shells. Only Technician gets the full notifications center because TECH-004 is the only registry entry for a notifications page.
