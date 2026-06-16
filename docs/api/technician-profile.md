# Technician Profile API

Base path: `/api/v1`

All endpoints require a Bearer access token with role `TECHNICIAN`.

## GET `/technician/profile`

Returns the authenticated technician's own profile, workload stats, active assignments, and recent completed work. This is the self-profile equivalent of the manager technician detail API and is scoped to the JWT user. The `profile` object includes `avatarUrl` when the technician has uploaded an avatar through `POST /auth/avatar`.

Stats:

- `activeAssignmentCount`: active assignment rows for the technician.
- `completedAssignmentCount`: unique assigned requests that reached `Resolved`.
- `inProgressAssignmentCount`: active assignments whose current request status is `InProgress`.
- `overdueAssignmentCount`: active assignments whose `dueAt` is past and status is not terminal.
- `completedLast30Days`, `averageResolutionHours`, and `onTimeRate`: same calculation as manager technician detail.

Common errors: `401 UNAUTHORIZED`, `403 FORBIDDEN`.
