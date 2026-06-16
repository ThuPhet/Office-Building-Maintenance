# Decision: Screen Registry Update for Slice 10

## Context

Slice 10 identified screens implemented in earlier slices but missing from the official frontend screen registry: AUTH-003, MGR-009, MGR-010, and PROF-001. Frontend working rules require registry updates before treating screens as V1 scope.

## Decision

Add the four screens to Rule 7 with their stable routes and current Figma/PDF source status:

- AUTH-003 `/register-request`
- MGR-009 `/manager/registration-requests`
- MGR-010 `/manager/registration-requests/:id`
- PROF-001 `/profile`

Figma MCP access to the master file remains blocked, so PDF fallback and implemented route behavior are the active references until frame-specific links are available.

## Impact

The frontend registry now matches the implemented V1 route surface. No new routes, endpoints, or business behavior are introduced by this documentation change.

## Status

Status: accepted
