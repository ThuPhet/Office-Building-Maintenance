# Employee Requests API

Base path: `/api/v1`

All endpoints require a Bearer access token. Employee endpoints enforce `EMPLOYEE` role server-side.

## POST `/requests`

Creates a maintenance request for the authenticated employee.

Content type: `multipart/form-data`

Fields:

| Field | Type | Required | Notes |
|---|---|---:|---|
| `payload` | JSON string | Yes | `{ locationId, reportedCategoryId?, reportedPriorityId?, title, description? }` |
| `files` | File[] | No | Up to 3 images, JPG/JPEG/PNG, max 5MB each by default |

Rules:

- `requester_id` is always taken from the JWT, never from client payload.
- `ticketNo` is generated as `REQ-YYYY-NNNNNN`.
- Initial status is `Submitted`.
- Initial `status_history` row is created in the same transaction.
- Manager notification uses best-effort persistence and does not rollback request creation.

Success `201`:

```json
{
  "success": true,
  "data": {
    "id": "100",
    "ticketNo": "REQ-2026-000005",
    "status": "Submitted",
    "createdAt": "2026-04-25T08:00:00.000Z",
    "attachments": []
  }
}
```

Common errors:

- `400 VALIDATION_ERROR` with `details.field = "payload.title"`, `payload.locationId`, or `files`.
- `401 UNAUTHORIZED` without a valid token.
- `403 FORBIDDEN` for Manager/Technician callers.

## GET `/employee/requests`

Lists requests owned by the authenticated employee.

Query params:

| Param | Type | Default |
|---|---|---:|
| `status` | `Submitted | InReview | Assigned | InProgress | OnHold | Resolved | Closed | Rejected` | none |
| `page` | number | `1` |
| `pageSize` | number, max `100` | `10` |

Success `200`:

```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": "100",
        "ticketNo": "REQ-2026-000005",
        "title": "Laptop charger broken",
        "status": "Submitted",
        "location": { "id": "2", "code": "HQ-215", "name": "HQ-215 - Open Workspace" },
        "reportedCategory": { "id": "1", "code": "IT", "name": "IT Support" },
        "reportedPriority": { "id": "3", "code": "MED", "name": "Medium" },
        "createdAt": "2026-04-25T08:00:00.000Z",
        "attachmentCount": 0
      }
    ],
    "meta": { "page": 1, "pageSize": 10, "total": 1, "totalPages": 1 }
  }
}
```

## GET `/employee/requests/:id`

Returns one owned request with attachments and status history.

Ownership rule: not found and not owned both return `404 NOT_FOUND`.

## GET `/employee/requests/:requestId/attachments/:attachmentId`

Streams an owned attachment file. The same ownership rule applies: missing or not owned returns `404 NOT_FOUND`.

The frontend fetches this endpoint as a blob with the access token, then renders a local object URL for image previews.
