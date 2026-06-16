# Manager All Requests API

Base path: `/api/v1`

All endpoints require a Bearer access token with role `MANAGER`.

## GET `/manager/requests`

Lists all maintenance requests for manager portfolio browsing. This is separate from `GET /manager/queue`, which remains the S4 triage queue.

Query params:

| Param | Type | Notes |
|---|---|---|
| `status` | canonical status or repeated array | Multi-status filter |
| `priorityId` | number | Matches triaged or reported priority |
| `categoryId` | number | Matches triaged or reported category |
| `locationId` | number | Exact location |
| `technicianId` | number | Filters assignments |
| `assignmentScope` | `active \| any` | Defaults to `active` |
| `from`, `to` | ISO 8601 date | Filters `createdAt` |
| `overdue` | `true` | Uses shared overdue helper |
| `search` | string | Ticket, title, requester full name |
| `sort` | `createdAt \| dueAt \| priority` | Defaults to `createdAt` |
| `page`, `pageSize` | number | `pageSize` max `100` |

Each item reuses the manager request list shape and adds `activeAssignmentTechnician` as `null` when no active technician exists.

Common errors: `400 VALIDATION_ERROR`, `401 UNAUTHORIZED`, `403 FORBIDDEN`.
