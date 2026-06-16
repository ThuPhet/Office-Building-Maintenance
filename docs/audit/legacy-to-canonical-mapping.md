# Legacy-to-Canonical Mapping
## Office Building Maintenance & Repair Request Management System

Date: 2026-04-23  
Scope: Slice 1 platform foundation audit  
Sources reviewed:
- `Project/database/*.csv`
- `Project/Frontend/Admin/*`
- `Project/knowledge-baseline-office-building-maintenance.md`
- `Project/data_modeling.sql`
- `Documents/UseCaseDescription.pdf`
- `Documents/ERD_Content.pdf`

---

## 1. Audit summary

Legacy assets under `Project/database/` and `Project/Frontend/Admin/` are reference-only inputs.
They do not match the canonical V1 model closely enough to be reused as production seed or production UI code.

Main findings:
- `roles.csv` uses abbreviated codes (`ADM`, `TCH`, `EMP`) and contains `ADMIN`, while canonical V1 uses exactly `EMPLOYEE`, `TECHNICIAN`, `MANAGER`.
- `request_statuses.csv` is not a master-data table. It incorrectly contains `request_id` and mixes row-level request state snapshots with status naming.
- `status_labels.csv` is also legacy-only. It introduces `OPEN` and `CANCELLED`, which do not match the canonical 8-status set.
- Manager HTML prototypes use UI labels such as `New`, `Triaged`, `Waiting Parts`, and `Completed`; these must map through canonical constants rather than become new enums.
- `locations.csv` does not match the canonical SQL shape exactly, so S1 will create fresh sample locations instead of importing prototype rows.

---

## 2. Role mapping

| Legacy source | Legacy value | Canonical result | Decision |
|---|---|---|---|
| `roles.csv` `role_name=ADMIN`, `role_code=ADM` | `ADMIN` / `ADM` | No canonical role | Drop from V1 scope |
| `roles.csv` `role_name=TECHNICIAN`, `role_code=TCH` | `TECHNICIAN` / `TCH` | `TECHNICIAN` | Keep meaning, normalize code to canonical full code |
| `roles.csv` `role_name=EMPLOYEE`, `role_code=EMP` | `EMPLOYEE` / `EMP` | `EMPLOYEE` | Keep meaning, normalize code to canonical full code |
| Missing in legacy seed | - | `MANAGER` | Add new canonical master-data record |

Conclusion:
- Legacy role abbreviations are not reused in code or seed.
- Canonical role master data for S1 is exactly: `EMPLOYEE`, `TECHNICIAN`, `MANAGER`.
- `ADMIN` is fully removed from V1 RBAC and seed scope.

---

## 3. Status mapping

### 3.1. Legacy status labels from prototype data

| Legacy label | Legacy source | Canonical code | Handling note |
|---|---|---|---|
| `Open` | `request_statuses.csv`, `status_labels.csv` | `Submitted` | Treat as initial submitted request waiting for manager action |
| `Assigned` | `status_labels.csv`, Manager HTML | `Assigned` | Same business meaning |
| `In Progress` | `request_statuses.csv`, `status_labels.csv`, Manager HTML | `InProgress` | Normalize formatting only |
| `On Hold` | `request_statuses.csv`, `status_labels.csv` | `OnHold` | Normalize formatting only |
| `Resolved` | `request_statuses.csv`, `status_labels.csv`, reports HTML | `Resolved` | Same business meaning |
| `Closed` | `request_statuses.csv`, `status_labels.csv`, Manager HTML | `Closed` | Same business meaning |
| `Cancelled` | `status_labels.csv` | `Rejected` (legacy-only approximation) | Not seeded in V1; normalize only if old reference data must be interpreted |
| `New` | Manager HTML | `Submitted` | UI label only, not canonical enum |
| `Triaged` | Manager HTML | `InReview` | UI label only, not canonical enum |
| `Waiting Parts` | Manager HTML | `OnHold` | UI label only, usually on-hold reason = awaiting parts |
| `Completed` | Manager HTML / report wording | `Resolved` or `Closed` | Must be mapped by context; never treated as standalone enum |

### 3.2. Canonical statuses missing from legacy sources

| Canonical code | Present in legacy sources? | S1 action |
|---|---|---|
| `Submitted` | No, only inferred through `Open` / `New` | Add new canonical status |
| `InReview` | No, only inferred through `Triaged` | Add new canonical status |
| `Assigned` | Partially | Keep canonical status |
| `InProgress` | Partially | Keep canonical status |
| `OnHold` | Partially | Keep canonical status |
| `Resolved` | Partially | Keep canonical status |
| `Closed` | Partially | Keep canonical status |
| `Rejected` | No direct legacy equivalent | Add new canonical status |

### 3.3. Canonical seed decision

S1 canonical seed for `request_statuses` must contain exactly:

1. `Submitted`
2. `InReview`
3. `Assigned`
4. `InProgress`
5. `OnHold`
6. `Resolved`
7. `Closed`
8. `Rejected`

`Reopen` remains an action/event, not a steady-state status master-data row.

---

## 4. Priority mapping

Priority semantics are reusable, but S1 must seed canonical master data directly in Prisma rather than import legacy CSV at runtime.

| Legacy code | Legacy name | Canonical code | Canonical display name | Default SLA hours |
|---|---|---|---|---|
| `CRIT` | `Critical` | `CRIT` | `Critical` | 4 |
| `HIGH` | `High` | `HIGH` | `High` | 8 |
| `MED` | `Medium` | `MED` | `Medium` | 24 |
| `LOW` | `Low` | `LOW` | `Low` | 72 |
| `PLAN` | `Planned` | `PLAN` | `Planned` | 168 |

Decision:
- Keep the 5-level priority set.
- Preserve existing code names.
- Normalize schema and seed shape only.

---

## 5. Category mapping

`request_categories.csv` is close enough to business scope to reuse as reference for canonical seed content.

| Category code | Category name | Canonical action |
|---|---|---|
| `IT` | `IT Support` | Keep |
| `HVAC` | `HVAC` | Keep |
| `ELEC` | `Electrical` | Keep |
| `PLMB` | `Plumbing` | Keep |
| `CLN` | `Cleaning` | Keep |
| `SECU` | `Security` | Keep |
| `FURN` | `Furniture` | Keep |
| `NET` | `Network` | Keep |
| `FIRE` | `Fire Safety` | Keep |
| `GEN` | `General` | Keep |

Decision:
- Seed the same 10 categories in S1.
- Do not import the CSV directly in production code.

---

## 6. Location seed decision

`locations.csv` is reference-only and does not match the canonical implementation target exactly:
- it includes `building_code`;
- `ERD_Content.pdf` also mentions extra location metadata;
- `Project/data_modeling.sql` is the concrete S1 schema reference and uses a smaller shape.

Decision for S1:
- do not import legacy locations;
- create fresh sample locations manually in `prisma/seed.ts`;
- follow the S1 schema defined from `Project/data_modeling.sql`.

---

## 7. Figma / HTML UI label mapping

These labels are allowed in UI copy only when centrally mapped:

| UI label | Canonical enum |
|---|---|
| `New` | `Submitted` |
| `Triaged` | `InReview` |
| `Waiting Parts` | `OnHold` |
| `Completed` | `Resolved` or `Closed` depending on actor/context |

Implementation rule:
- frontend must not render raw backend enum values directly;
- frontend must map canonical code -> display label through one shared source of truth;
- manager prototype labels do not define backend enums.

---

## 8. Explicitly removed from V1 canonical scope

These legacy assets are not implemented in S1 production schema or seed:
- `status_labels.csv`
- `work_tags.csv`
- `has_work_tags.csv`
- `request_statuses_legacy` table from `Project/data_modeling.sql`

Reason:
- they either duplicate canonical master data incorrectly, or represent scope that is not part of V1 baseline.

---

## 9. Final normalization decisions

1. Production seed code does not import from `Project/database/*.csv`.
2. Production frontend code does not import or reuse `Project/Frontend/Admin/*`.
3. S1 seed creates canonical master data from explicit in-code constants only.
4. All legacy labels are interpreted through this document before reaching canonical code, UI constants, or Prisma seed.
