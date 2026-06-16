# Manager Technicians API

Base path: `/api/v1`

All endpoints require a Bearer access token with role `MANAGER`.

## GET `/manager/technicians`

Returns technician roster rows with workload context.

Query params:

| Param | Type | Notes |
|---|---|---|
| `search` | string | Username, full name, or email |
| `status` | string | Account status |
| `workload` | `idle \| balanced \| busy \| overloaded` | Backend-computed band |
| `sort` | `fullName \| activeAssignmentCount \| lastAssignedAt` | Defaults to `fullName` |
| `page`, `pageSize` | number | `pageSize` max `100` |

## GET `/manager/technicians/:id`

Returns read-only profile, stats, active assignments, and recent completed work for a technician.

Stats:

- `activeAssignmentCount`: active assignment rows.
- `completedLast30Days`: first `Resolved` history in the last 30 days.
- `averageResolutionHours`: first `Resolved` timestamp minus request creation.
- `onTimeRate`: resolved assigned requests with `dueAt` and resolved before or at due.

Common errors: `400 VALIDATION_ERROR`, `401 UNAUTHORIZED`, `403 FORBIDDEN`, `404 NOT_FOUND`.
