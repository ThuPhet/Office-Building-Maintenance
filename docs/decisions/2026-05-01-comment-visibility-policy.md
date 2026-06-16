# Decision Note: Comment Visibility Policy

Date: 2026-05-01  
Author: Codex  
Status: `accepted`  
Supersedes: none  
Superseded by: none

## Context

Slice 8 adds comments to Employee, Manager, and Technician request detail pages. A separate comment visibility rule would drift from request detail visibility and create leak risk.

## Decision

Comment read/write visibility delegates to `RequestsService.assertVisibilityFor`:

- Employee can comment only on owned requests.
- Manager can comment on every existing request.
- Technician can comment only on requests with an active assignment.

Comments are allowed in every request state for users who pass visibility.

## Impact

The frontend does not duplicate RBAC. It renders comment UI and relies on backend `404`/`403` responses for defensive isolation.
