# Notifications API

Base path: `/api/v1`

All endpoints require a Bearer access token with role `EMPLOYEE`, `MANAGER`, or `TECHNICIAN`. Every query and mutation is scoped to the current JWT user.

## GET `/notifications`

Lists current-user notifications newest first.

Query params:

| Param | Type | Default | Notes |
|---|---|---:|---|
| `status` | `all | unread | read` | `all` | Filters by `isRead` |
| `page` | number | `1` | Minimum `1` |
| `pageSize` | number | `20` | Maximum `100` |

Success `200`:

```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": "10",
        "notificationType": "COMMENT_ADDED",
        "title": "New comment on REQ-2026-000006",
        "message": "Server room cooling inspection has a new comment.",
        "requestId": "106",
        "isRead": false,
        "createdAt": "2026-05-01T08:00:00.000Z"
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

## POST `/notifications/:id/read`

Marks one current-user notification as read. The endpoint returns `404 NOT_FOUND` if the notification belongs to another user.

Success `200`: returns the updated notification.

## POST `/notifications/read-all`

Marks all unread notifications for the current user as read.

Success `200`:

```json
{
  "success": true,
  "data": {
    "updatedCount": 3
  }
}
```

Common errors:

- `400 VALIDATION_ERROR` for invalid query/id input.
- `401 UNAUTHORIZED` for missing/invalid auth.
- `404 NOT_FOUND` for cross-user or missing notification in `:id/read`.

Frontend routing note: notifications expose `requestId` only when the event belongs to a maintenance request. The frontend maps that request ID to the current role route.

## GET `/notifications/preferences`

Returns current-user notification preferences. If the user has no saved row yet, the backend returns defaults without creating a row:

```json
{
  "newTaskAssigned": true,
  "taskUpdates": true,
  "overdueAlerts": true,
  "weeklySummaryEmails": false,
  "eventGroups": {
    "newMaintenanceRequests": true,
    "taskAssigned": true,
    "taskCompletion": true,
    "systemAnnouncements": true
  }
}
```

## PATCH `/notifications/preferences`

Upserts current-user notification preferences.

Request:

```json
{
  "newTaskAssigned": true,
  "taskUpdates": true,
  "overdueAlerts": true,
  "weeklySummaryEmails": false,
  "eventGroups": {
    "newMaintenanceRequests": true,
    "taskAssigned": true,
    "taskCompletion": true,
    "systemAnnouncements": true
  }
}
```

Response `200`: saved preferences.

MGR-008 event-group preferences suppress matching notification creation where event types exist:

- `newMaintenanceRequests`: `REQUEST_SUBMITTED`
- `taskAssigned`: assignment-related notifications
- `taskCompletion`: resolved/closed notifications
- `systemAnnouncements`: registration/account announcements

Errors: `400 VALIDATION_ERROR` for non-boolean fields, `401 UNAUTHORIZED` for missing/invalid auth.
