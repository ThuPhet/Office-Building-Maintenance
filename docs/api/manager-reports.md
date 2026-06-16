# Manager Reports API

Base path: `/api/v1`

All endpoints require a Bearer access token with role `MANAGER`.

## GET `/manager/reports`

Returns Slice 9 baseline aggregations. There is no cache and no export endpoint in V1.

Query params:

| Param | Type | Notes |
|---|---|---|
| `from` | ISO 8601 date | Defaults to last 30 days |
| `to` | ISO 8601 date | Defaults to request time |
| `locationId` | number | Optional request location filter |

Response sections:

- `byCategory`: count and average resolution hours.
- `byPriority`: count and overdue rate.
- `workload`: active count, completed-in-window, and on-time rate per technician.
- `sla`: opened total, closed/resolved total, on-time count/rate, and active overdue count.

Common errors: `400 VALIDATION_ERROR`, `401 UNAUTHORIZED`, `403 FORBIDDEN`.
