# Decision: Login Identifier

## Context

Slice 2 needs a single login form that works for demo users and remains simple for all three roles. The project has both unique `username` and unique `email` columns.

## Options considered

- Username only.
- Email only.
- One `identifier` field accepting username or email.

## Decision

Use one `identifier` field. Backend lookup checks `username` first, then falls back to `email`.

## Impact

- Frontend login form has one "Username or email" field.
- Backend `POST /api/v1/auth/login` accepts `{ identifier, password }`.
- Error response stays generic for invalid credentials to avoid account enumeration.

## Files/modules affected

- `apps/backend/src/modules/auth/*`
- `apps/frontend/src/features/auth/*`
- `docs/api/auth.md`

## Status

Status: accepted
