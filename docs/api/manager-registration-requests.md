# Manager Registration Requests API

Base path: `/api/v1/manager/registration-requests`

All endpoints require a valid access token with role `MANAGER`. Employee and Technician users receive `403`.

## `GET /`

Lists registration requests.

Query params:

| Name | Required | Notes |
|---|---|---|
| `status` | No | `PendingApproval`, `Approved`, or `Rejected` |
| `search` | No | Matches full name, username, or email |
| `page` | No | Default `1` |
| `pageSize` | No | Default `20`, max `100` |

Response `200`:

```json
{
  "success": true,
  "data": {
    "items": [
      {
        "id": "42",
        "fullName": "Nguyen Van A",
        "username": "nguyenvana",
        "email": "a.nguyen@facilityos.local",
        "requestedRole": "EMPLOYEE",
        "status": "PendingApproval",
        "createdAt": "2026-04-25T10:00:00.000Z"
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

## `GET /:id`

Returns one registration request. `passwordHash` is never returned.

Response `200`:

```json
{
  "success": true,
  "data": {
    "id": "42",
    "fullName": "Nguyen Van A",
    "username": "nguyenvana",
    "email": "a.nguyen@facilityos.local",
    "phone": "0901234567",
    "department": "Finance",
    "requestedRole": "EMPLOYEE",
    "status": "PendingApproval",
    "createdAt": "2026-04-25T10:00:00.000Z"
  }
}
```

Errors: `404` if the request does not exist.

## `POST /:id/approve`

Approves a `PendingApproval` request in a transaction:

1. Re-check duplicate username/email in `users`.
2. Create an active user with the stored bcrypt password hash.
3. Mark the request `Approved` with `reviewedByUserId` and `reviewedAt`.

Response `200`:

```json
{
  "success": true,
  "data": {
    "user": {
      "id": "12",
      "username": "nguyenvana",
      "role": "EMPLOYEE"
    }
  }
}
```

Errors: `404` missing request, `409` duplicate user or request not pending.

## `POST /:id/reject`

Rejects a `PendingApproval` request. Does not create a user.

Request:

```json
{
  "reason": "Not part of the facility team."
}
```

Response `200`:

```json
{
  "success": true,
  "data": {
    "id": "42",
    "status": "Rejected"
  }
}
```

Errors: `400` invalid or short reason, `404` missing request, `409` request not pending.
