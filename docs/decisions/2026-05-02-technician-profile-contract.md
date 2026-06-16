# Decision: Technician Profile Contract

Date: 2026-05-02

## Context

TECH-005 requires a technician self-profile screen with personal information, password update, and notification preferences. The design includes fields and controls that were not fully represented by existing API contracts.

## Decision

- Add a technician-scoped `GET /api/v1/technician/profile` endpoint that returns the authenticated technician's own profile and task statistics.
- Reuse editable current-user profile APIs under `/api/v1/auth` for `fullName`, `phone`, and password changes.
- Add `users.avatar_url` and `POST /api/v1/auth/avatar` so the profile screen can update the technician avatar with the same JPG/PNG upload policy used elsewhere.
- Persist notification preferences in `user_notification_preferences`, keyed one-to-one by `users.user_id`.
- Do not add or fake a `department` field because the canonical `users` table does not store it.

## Consequences

- TECH-005 can render and submit against real backend state without production mocks.
- Existing manager technician profile remains compatible; the new technician stats are additive.
- Avatar URLs are served from local upload storage under `/uploads/...`; initials remain the fallback when no avatar exists.
- Future notification senders may read preferences before delivering optional notification channels.
