# Manager Requests API

Base path: `/api/v1`

All endpoints require a Bearer access token with role `MANAGER`. Employee and Technician callers receive `403 FORBIDDEN`.

## GET `/manager/queue`

Lists requests in the Manager triage queue. The default status is `Submitted`.

Query params:

| Param | Type | Default | Notes |
|---|---|---:|---|
| `status` | `Submitted | InReview | Rejected` | `Submitted` | S4 queue whitelist only |
| `search` | string | none | Matches ticket number, title, or requester full name |
| `priorityId` | number | none | Matches reported priority or triaged priority |
| `page` | number | `1` | Minimum `1` |
| `pageSize` | number | `20` | Maximum `100` |

Success `200`:

```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": "100",
        "ticketNo": "REQ-2026-000001",
        "title": "Laptop charger broken",
        "status": "Submitted",
        "requester": {
          "id": "10",
          "username": "employee.demo",
          "fullName": "Employee Demo"
        },
        "location": {
          "id": "2",
          "code": "HQ-215",
          "name": "HQ-215 - Open Workspace"
        },
        "reportedCategory": {
          "id": "1",
          "code": "IT",
          "name": "IT Support"
        },
        "reportedPriority": {
          "id": "3",
          "code": "MED",
          "name": "Medium"
        },
        "createdAt": "2026-04-25T08:00:00.000Z",
        "updatedAt": "2026-04-25T08:00:00.000Z",
        "attachmentCount": 0
      }
    ],
    "meta": {
      "page": 1,
      "pageSize": 20,
      "total": 1,
      "totalPages": 1
    }
  }
}
```

Common errors: `400 VALIDATION_ERROR`, `401 UNAUTHORIZED`, `403 FORBIDDEN`.

## GET `/manager/requests`

Lists all maintenance requests for portfolio browsing and drill-down from Manager Dashboard. This endpoint is documented in [manager-all-requests.md](manager-all-requests.md).

Use `/manager/queue` for the S4 triage queue; use `/manager/requests` for Slice 9 all-request browsing, overdue drill-down, and report consistency checks.

## GET `/manager/requests/:id`

Returns one request visible to Manager. There is no requester ownership filter for Manager.

Success `200`:

```json
{
  "success": true,
  "data": {
    "id": "100",
    "ticketNo": "REQ-2026-000001",
    "title": "Laptop charger broken",
    "description": "The shared laptop charger is no longer charging devices consistently.",
    "status": "Submitted",
    "requester": {
      "id": "10",
      "username": "employee.demo",
      "fullName": "Employee Demo"
    },
    "location": {
      "id": "2",
      "code": "HQ-215",
      "name": "HQ-215 - Open Workspace"
    },
    "reportedCategory": {
      "id": "1",
      "code": "IT",
      "name": "IT Support"
    },
    "reportedPriority": {
      "id": "3",
      "code": "MED",
      "name": "Medium"
    },
    "category": null,
    "priority": null,
    "dueAt": null,
    "createdAt": "2026-04-25T08:00:00.000Z",
    "attachmentCount": 0,
    "attachments": [],
    "statusHistory": [
      {
        "id": "501",
        "fromStatus": null,
        "toStatus": "Submitted",
        "changedByUser": {
          "id": "10",
          "username": "employee.demo",
          "fullName": "Employee Demo"
        },
        "note": "Request submitted",
        "changedAt": "2026-04-25T08:00:00.000Z"
      }
    ],
    "permissions": {
      "canTriage": true,
      "canReject": true,
      "canAssign": false,
      "canReassign": false,
      "canClose": false,
      "canReopen": false
    }
  }
}
```

Errors: `404 NOT_FOUND` when the request does not exist.

## PATCH `/manager/requests/:id/triage`

Accepts a `Submitted` request into triage, normalizes category/priority, sets `dueAt`, moves the request to `InReview`, and writes `status_history` in the same transaction.

Request:

```json
{
  "categoryId": 2,
  "priorityId": 2,
  "dueAt": "2026-05-01T10:00:00.000Z",
  "note": "Reviewed by facility manager"
}
```

Rules:

- Only current status `Submitted` is triageable.
- `categoryId` and `priorityId` must reference active master data.
- `dueAt` must be a strict ISO 8601 date in the future.
- `changedByUserId` always comes from the JWT, never from request body.
- Slice 8 hardening creates a best-effort `REQUEST_TRIAGED` notification for the requester after the transition succeeds.
- The response is the refreshed Manager request detail.

Success `200`: same shape as `GET /manager/requests/:id`, with `status = "InReview"`, `category`, `priority`, `dueAt`, and one additional history row.

Common errors:

- `400 VALIDATION_ERROR` for invalid field input.
- `404 NOT_FOUND` for missing request.
- `422 REQUEST_NOT_TRIAGABLE` when status is not `Submitted`.

## PATCH `/manager/requests/:id/reject`

Rejects a request from `Submitted` or `InReview`, stores the reason in `status_history.note`, and best-effort notifies the requester with `REQUEST_REJECTED`.

Request:

```json
{
  "reason": "Duplicate of REQ-2026-000003"
}
```

Rules:

- `reason` is trimmed before validation.
- Reason length must be 5 to 1000 characters.
- Only current status `Submitted` or `InReview` is rejectable.
- Notification failure is logged and does not rollback the business transition.
- The response is the refreshed Manager request detail.

Success `200`: same shape as `GET /manager/requests/:id`, with `status = "Rejected"` and one additional history row containing the reason.

Common errors:

- `400 VALIDATION_ERROR` for invalid reason.
- `404 NOT_FOUND` for missing request.
- `422 REQUEST_NOT_REJECTABLE` when status is not `Submitted` or `InReview`.

## POST `/manager/requests/:id/close`

Closes a `Resolved` request after manager verification, writes `status_history`, deactivates any active assignment in the same transaction, and best-effort notifies the requester plus the technician whose assignment was closed.

Request:

```json
{
  "closingNote": "Verified working as expected."
}
```

Rules:

- `closingNote` is optional. Blank or omitted input is accepted and stored as `Request closed by manager`.
- Non-blank `closingNote` is trimmed and must be 5 to 1000 characters.
- Only current status `Resolved` is closable.
- Active assignment, when present, is updated to `isActive=false` with `unassignedAt`, `unassignedByUserId`, and `unassignmentReason`.
- Notification failure is logged and does not rollback the business transition.
- The response is the refreshed Manager request detail.

Success `200`: same shape as `GET /manager/requests/:id`, with `status = "Closed"`, `activeAssignment = null`, `permissions.canClose = false`, `permissions.canReopen = true`, and one additional history row `Resolved -> Closed`.

Common errors:

- `400 VALIDATION_ERROR` for invalid `closingNote`.
- `404 NOT_FOUND` for missing request.
- `422 REQUEST_NOT_CLOSABLE` when status is not `Resolved` or a concurrent status/assignment change wins the optimistic guard.

## POST `/manager/requests/:id/reopen`

Reopens a request for additional work or re-triage, stores the required reason in `status_history.note`, and best-effort notifies affected parties.

Request:

```json
{
  "reason": "Quality check failed after employee review."
}
```

Rules:

- `reason` is required, trimmed, and must be 5 to 1000 characters.
- `Resolved -> InProgress`: keep the active assignment so the technician can resume work.
- `Closed -> InReview`: do not recreate the old assignment; manager must assign again through the assignment flow.
- Notifications:
  - always requester with `REQUEST_REOPENED`;
  - active technician only when reopening `Resolved -> InProgress`.
- The response is the refreshed Manager request detail.

Success `200`:

- From `Resolved`: detail has `status = "InProgress"`, active assignment remains present, and close/reopen permissions are false.
- From `Closed`: detail has `status = "InReview"`, `activeAssignment = null`, `permissions.canAssign = true`, and close/reopen permissions are false.

Common errors:

- `400 VALIDATION_ERROR` for invalid `reason`.
- `404 NOT_FOUND` for missing request.
- `422 REQUEST_NOT_REOPENABLE` when status is not `Resolved` or `Closed`, or a concurrent status change wins the optimistic guard.
