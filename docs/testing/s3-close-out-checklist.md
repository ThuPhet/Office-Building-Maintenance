# S3 Close-Out Checklist

## Backend

- [x] `POST /api/v1/requests` creates `Submitted` request from authenticated Employee.
- [x] `requester_id` comes from JWT and ignores client identity fields.
- [x] `ticket_no` uses `REQ-YYYY-NNNNNN` via `app_sequences`.
- [x] Initial `status_history` row is created in the same transaction.
- [x] Upload policy is enforced server-side: max 3 files, JPG/JPEG/PNG, max size from env.
- [x] Manager notification is best-effort.
- [x] Manager/Technician cannot submit Employee request endpoint.
- [x] `GET /employee/requests` returns only current employee requests.
- [x] `GET /employee/requests/:id` returns 404 for not-owned requests.

## Frontend

- [x] Employee routes exist: `/employee/requests`, `/employee/requests/new`, `/employee/requests/:requestId`.
- [x] Pages do not call API directly; requests go through `features/requests/api`.
- [x] Master data comes from `features/master-data`.
- [x] Status UI uses shared `StatusBadge` mapping.
- [x] Create form validates required title/location and file rules before submit.
- [x] List/detail/create screens include loading/error/empty or success states as applicable.

## Figma Fidelity

- [ ] EMP-001 compared with Figma frame 4-263.
- [x] EMP-001 compared with local `Project/Figma/Employee.pdf` fallback.
- [ ] EMP-002 compared with Figma frame 4-352.
- [x] EMP-002 compared with local `Project/Figma/Employee.pdf` fallback.
- [ ] EMP-003 compared with Figma frame 4-418.
- [x] EMP-003 compared with local `Project/Figma/Employee.pdf` fallback.

Figma MCP blocker: account `22070286@vnu.edu.vn` could not access master file `NJzYZ0qvx1vHItu3ZaCJUp`; the MCP server returned a file access error. Local PDF render was used as the visual fallback.

## Verification Run

- [x] `corepack pnpm --filter backend type-check`
- [x] `corepack pnpm --filter frontend type-check`
- [x] `corepack pnpm --filter backend test`
- [x] `corepack pnpm --filter frontend test`
