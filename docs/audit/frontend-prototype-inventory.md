# Frontend Prototype Inventory
## Office Building Maintenance & Repair Request Management System

Date: 2026-04-23  
Scope: Slice 1 platform foundation audit  
Prototype source: `Project/Frontend/Admin/`

---

## 1. Decision summary

S1 keeps the existing prototype in place.

Decision:
- **Do not move** `Project/Frontend/Admin/`.
- Keep it as a read-only reference folder.
- Rebuild all production frontend code from scratch under `Project/apps/frontend/`.
- Keep `Project/docs/reference-prototype/admin/` as a placeholder/reference marker only.

Reason:
- the user selected the `apps/` production layout;
- the prototype is manager-only and static;
- moving files adds churn without improving production correctness.

---

## 2. Prototype file inventory

| File | Screen ID | Canonical route | Reusable reference value | Must be rebuilt |
|---|---|---|---|---|
| `Manager_Dashboard.html` | `MGR-001` | `/manager/dashboard` | dashboard card hierarchy, sidebar grouping, table section order | React layout, router, live data, canonical status mapping |
| `Request_Queue.html` | `MGR-002` | `/manager/queue` | queue table structure, filter bar layout, manager actions placement | state handling, API integration, canonical `Submitted` / `InReview` mapping |
| `All_Requests.html` | `MGR-003` | `/manager/requests` | table density, row action placement, filter/search arrangement | request query model, pagination, typed API client |
| `Request_Detail.html` | `MGR-004` | `/manager/requests/:requestId` | section grouping, summary/info/action block ordering | triage form logic, assignment flow, status history, comments, attachments |
| `Technicians_Page.html` | `MGR-005` | `/manager/technicians` | list layout, technician metric card ideas | live list queries, filters, navigation, typed models |
| `Technician_Profile.html` | `MGR-006` | `/manager/technicians/:technicianId` | profile summary layout, assignment history placement | canonical task/history data, routed detail view |
| `Reports_Dashboard.html` | `MGR-007` | `/manager/reports` | chart/card grouping and KPI section layout | real aggregation data, canonical overdue logic, filters |
| `Desktop_Settings.html` | `MGR-008` | `/manager/settings` | settings section grouping, form spacing | auth-sensitive settings behavior, validation, API contract |
| `admin-frontend.js` | - | - | navigation intent between manager prototype screens | React Router, role guards, production event handling |

---

## 3. Reusable vs non-reusable boundaries

### 3.1. Reusable as visual reference

These parts can inform production implementation:
- sidebar information architecture for manager pages;
- header actions grouping;
- dashboard card and table composition patterns;
- broad color direction and spacing rhythm;
- section order on manager list/detail/report pages.

### 3.2. Not reusable as production code

These parts must be rebuilt completely:
- raw HTML structure;
- inline CSS blocks;
- prototype JavaScript routing/navigation;
- hard-coded request data;
- prototype badge labels (`New`, `Triaged`, `Waiting Parts`, `Completed`);
- all auth, RBAC, and API behavior.

---

## 4. Status/label drift detected in the prototype

| Prototype label | Seen in file(s) | Canonical meaning |
|---|---|---|
| `New` | `Manager_Dashboard.html`, `Request_Detail.html`, `Request_Queue.html` | `Submitted` |
| `Triaged` | `Request_Queue.html` | `InReview` |
| `Waiting Parts` | `Manager_Dashboard.html` | `OnHold` |
| `Completed` | report wording / manager context | `Resolved` or `Closed` by context |

Implementation consequence:
- production React code must use centralized status constants;
- the prototype cannot be used as enum truth.

---

## 5. Route and screen alignment

The prototype covers manager-only screens and maps cleanly to the canonical screen registry:

1. `MGR-001` Dashboard
2. `MGR-002` Request Queue
3. `MGR-003` All Maintenance Requests
4. `MGR-004` Request Detail / Triage & Assignment
5. `MGR-005` Technicians List
6. `MGR-006` Technician Profile
7. `MGR-007` Reports
8. `MGR-008` Settings

There is no production-ready coverage in the prototype for:
- public landing page;
- login/logout;
- employee flow;
- technician flow;
- shared app shell behavior across all roles.

Those must be created fresh in `Project/apps/frontend/`.

---

## 6. S1 execution rule

During Slice 1:
- the prototype remains available for reference;
- no production file under `Project/apps/frontend/` may import, embed, or copy its HTML/CSS/JS directly;
- design tokens, shared primitives, and routes must be authored from scratch according to the canonical ruleset.
