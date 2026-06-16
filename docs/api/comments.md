# Comments API

Base path: `/api/v1`

All endpoints require a Bearer access token with role `EMPLOYEE`, `MANAGER`, or `TECHNICIAN`.

Visibility is delegated to the same request detail policy:

- Employee: only own requests.
- Manager: all requests.
- Technician: only requests with an active assignment for the current technician.

## GET `/requests/:requestId/comments`

Returns one-level comment threads for a visible request. Parent comments are sorted oldest first; replies are nested under their top-level parent.

Query params:

| Param | Type | Default | Notes |
|---|---|---:|---|
| `page` | number | `1` | Minimum `1` |
| `pageSize` | number | `50` | Maximum `100` |

Success `200`:

```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": "1",
        "requestId": "100",
        "author": {
          "id": "3",
          "username": "manager.demo",
          "fullName": "Manager Demo"
        },
        "content": "Please inspect before end of day.",
        "createdAt": "2026-05-01T08:00:00.000Z",
        "updatedAt": "2026-05-01T08:00:00.000Z",
        "isEdited": false,
        "replies": []
      }
    ],
    "meta": {
      "page": 1,
      "pageSize": 50,
      "total": 1,
      "totalPages": 1
    }
  }
}
```

## POST `/requests/:requestId/comments`

Creates a top-level comment or one reply. Comments are allowed in all request states as long as the user can see the request.

Request:

```json
{
  "content": "I will check this today.",
  "parentCommentId": 1
}
```

Rules:

- `content` is trimmed and must be 1 to 2000 characters.
- `parentCommentId` is optional.
- Replies can only target a top-level comment on the same request.
- Reply-to-reply returns `422 INVALID_REPLY_TARGET`.
- Edit/delete are out of scope for Slice 8.
- Best-effort `COMMENT_ADDED` notifications fan out to requester plus active technician; replies also include the parent comment author. The posting user is excluded and recipients are deduplicated.

Success `201`: returns the created comment in the same shape as a thread item, with `replies: []`.

Common errors:

- `400 VALIDATION_ERROR` for invalid body.
- `401 UNAUTHORIZED` for missing/invalid auth.
- `403 FORBIDDEN` when technician has no active assignment.
- `404 NOT_FOUND` when the request is not visible to employee/manager or does not exist.
- `422 INVALID_REPLY_TARGET` when the parent is missing, belongs to another request, or is already a reply.
