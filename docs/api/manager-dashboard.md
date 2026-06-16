# Manager Dashboard API

Base path: `/api/v1`

All endpoints require a Bearer access token with role `MANAGER`.

## GET `/manager/dashboard`

Returns portfolio counters, overdue count, SLA alert rows, and canonical drill-down links.

Query params:

| Param | Type | Notes |
|---|---|---|
| `from` | ISO 8601 date | Filters `createdAt >= from` |
| `to` | ISO 8601 date | Filters `createdAt <= to` |
| `locationId` | number | Filters one location |

Success `200` data:

- `countsByStatus`: all canonical statuses, including zero-count statuses.
- `countsByPriority`: active priorities, using triaged priority with reported priority fallback.
- `overdueCount`: shared overdue helper result.
- `slaAlerts`: top 10 overdue non-terminal requests by due date.
- `drilldown`: URLs for `/manager/requests` filters.

Common errors: `400 VALIDATION_ERROR`, `401 UNAUTHORIZED`, `403 FORBIDDEN`.
