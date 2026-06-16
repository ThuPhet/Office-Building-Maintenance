# Demo Script

Date: 2026-05-01  
Duration: about 15 minutes  
Audience: project reviewer or stakeholder

## Reset

1. Run `corepack pnpm reset-demo && corepack pnpm seed`.
2. Run `corepack pnpm dev`.
3. Open `http://localhost:5173`.

## Public and Auth

1. Open `/` and point out the public FacilityOS entry.
2. Open `/register-request` and show the account request form without submitting.
3. Open `/login`.

## Employee Flow

1. Sign in as `employee.demo` / `FacilityOS2026!`.
2. Open `EMP-001` `/employee/requests`.
3. Open `EMP-002` `/employee/requests/new`.
4. Submit a request with title, location, optional priority/category, and no more than 3 images.
5. Land on `EMP-003` detail. Check ticket number, status badge, attachments, status history, and comments.
6. Post one comment.
7. Sign out.

## Manager Flow

1. Sign in as `manager.demo`.
2. Open `MGR-001` `/manager/dashboard`.
3. Drill into overdue or status cards to `MGR-003` `/manager/requests`.
4. Open `MGR-002` `/manager/queue` and select a Submitted request.
5. On `MGR-004` detail, save triage to move the request to In Review.
6. Assign a technician, then reassign with a reason.
7. Open seeded `REQ-{year}-000010`, close it, then reopen it.
8. Open `MGR-005` technicians and drill into `MGR-006` technician profile.
9. Open `MGR-007` reports and change the date window.
10. Open `MGR-008` settings and confirm profile/password, notification, system configuration, appearance, and CSV export controls load from the backend; backup/restore remain disabled.
11. Open `MGR-009` registration requests and `MGR-010` detail for pending/rejected account requests.
12. Sign out.

## Technician Flow

1. Sign in as `technician.demo`.
2. Open `TECH-001` dashboard.
3. Open `TECH-002` assignments and filter by status.
4. Open `TECH-003` detail for an Assigned task.
5. Start work, add a work log, upload evidence, then mark as resolved.
6. Open `TECH-004` notifications, mark all as read, and follow a notification deep-link.
7. Open `TECH-005` profile.
8. Sign out.

## Final Checkpoints

- All status and priority values display through badges/chips.
- Permission-dependent actions appear only when enabled by the backend payload.
- Empty, loading, and error states have dedicated UI.
- No legacy prototype labels such as New, Triaged, Waiting Parts, or Completed are used as canonical statuses.
