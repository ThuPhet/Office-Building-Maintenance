# Auth API

Base path: `/api/v1/auth`

All success responses use `{ success: true, data }`. Errors use `{ success: false, error: { code, message, details? } }`.

## `POST /login`

Public. Authenticates by username or email.

Request:

```json
{
  "identifier": "manager.demo",
  "password": "FacilityOS2026!"
}
```

Response `200`:

```json
{
  "success": true,
  "data": {
    "accessToken": "jwt",
    "user": {
      "id": "3",
      "username": "manager.demo",
      "email": "manager@facilityos.local",
      "fullName": "Manager Demo",
      "role": "MANAGER"
    }
  }
}
```

Side effect: sets HttpOnly `refresh_token` cookie with `Path=/api/v1/auth`.

Errors: `401` invalid credentials, `403` locked or inactive account, `400` validation error.

## `POST /register-request`

Public. Creates an account registration request for `EMPLOYEE` or `TECHNICIAN`. This endpoint does not create a session and does not create an active user until a manager approves the request.

Request:

```json
{
  "fullName": "Nguyen Van A",
  "username": "nguyenvana",
  "email": "a.nguyen@facilityos.local",
  "password": "StrongPassword123!",
  "phone": "0901234567",
  "department": "Finance",
  "requestedRole": "EMPLOYEE"
}
```

Response `201`:

```json
{
  "success": true,
  "data": {
    "id": "42",
    "status": "PendingApproval",
    "createdAt": "2026-04-25T10:00:00.000Z"
  }
}
```

Rules:

- `requestedRole` must be `EMPLOYEE` or `TECHNICIAN`; `MANAGER` is rejected with `422`.
- Duplicate username/email in `users` or a `PendingApproval` registration request returns `409` with `error.details.field`.
- Password is hashed immediately and never returned.

Errors: `400` validation error, `422` disallowed role, `409` duplicate username/email.

## `POST /refresh`

Public. Requires the `refresh_token` cookie.

Response `200`:

```json
{
  "success": true,
  "data": {
    "accessToken": "jwt",
    "user": {
      "id": "1",
      "username": "employee.demo",
      "email": "employee@facilityos.local",
      "fullName": "Employee Demo",
      "role": "EMPLOYEE"
    }
  }
}
```

Side effect: re-sets the refresh cookie. Errors: `401` missing/invalid refresh token, `403` locked or inactive account.

## `POST /logout`

Protected. Requires a valid access token.

Response `200`:

```json
{
  "success": true,
  "data": {
    "loggedOut": true
  }
}
```

Side effect: clears the refresh cookie with `Max-Age=0`.

## `GET /me`

Protected. Returns the current active user from the access token context.

Response `200`: current user object. The user payload includes `id`, `username`, `email`, `fullName`, `phone`, `avatarUrl`, `accountStatus`, `createdAt`, and `role`.

Errors: `401` missing/invalid token or inactive/deleted user.

## `PATCH /profile`

Protected. Updates editable profile fields for the authenticated user.

Request:

```json
{
  "fullName": "Technician Updated",
  "phone": "0907654321"
}
```

Rules:

- `fullName` is optional but must be 2-150 characters when present.
- `phone` is optional, max 32 characters, and can be cleared with an empty value.
- `username`, `email`, `role`, and `accountStatus` are read-only in this endpoint.

Response `200`: updated current user object.

Errors: `400` validation/no editable field, `401` missing/invalid token.

## `POST /avatar`

Protected. Uploads and replaces the authenticated user's avatar image.

Request: `multipart/form-data` with field `avatar`.

Rules:

- One file per request.
- Only JPG, JPEG, or PNG images are accepted.
- Max file size is 5MB.
- The response stores `avatarUrl` as a `/uploads/...` URL.

Response `200`: updated current user object.

Errors: `400` missing/invalid file, `401` missing/invalid token.

## `POST /change-password`

Protected. Changes the authenticated user's password after verifying the current password.

Request:

```json
{
  "currentPassword": "FacilityOS2026!",
  "newPassword": "FacilityOS2027!"
}
```

Rules:

- Both password fields must be 8-72 characters.
- The current password must match the stored password hash.
- Existing access/refresh sessions are not invalidated by this endpoint.

Response `200`:

```json
{
  "success": true,
  "data": {
    "updated": true
  }
}
```

Errors: `400` validation error, `401` missing/invalid token or wrong current password.
