# Performance Report

Date: 2026-05-01  
Scope: Slice 10 performance seed and local NFR measurements

## Performance Seed

Command:

```bash
corepack pnpm seed:perf
```

The opt-in seed lives at `apps/backend/prisma/seed-performance.ts`. It removes existing `PERF-{year}-*` requests before reseeding and creates 200 synthetic maintenance requests using the existing schema and canonical master data.

Execution status on 2026-05-01: blocked. `corepack pnpm seed:perf` failed before seeding because `DATABASE_URL` was not set for Prisma.

Target distribution:

| Dimension | Intended distribution |
|---|---:|
| Requests | 200 |
| Statuses | All 8 canonical statuses |
| Priorities | All 5 canonical priorities |
| Locations/categories | Cycled through seeded master data |
| Requests with technician assignments | 108, about 54% |
| Overdue active requests | about 50, 25% |
| Requests with status history beyond submission | about 40% |
| Requests with work logs | 40, 20% |
| Requests with attachments | 30, 15% |

## Measurement Procedure

Run after `reset-demo`, `seed`, and `seed:perf` on local Docker MySQL 8:

1. Log in as `manager.demo`.
2. Measure `GET /api/v1/manager/dashboard` p95 over at least 20 calls.
3. Measure `GET /api/v1/manager/requests?pageSize=50` p95 over at least 20 calls.
4. Measure `GET /api/v1/manager/reports` p95 over at least 20 calls.
5. Upload 3 JPEG/PNG files of about 5 MB each through `POST /api/v1/requests`.

## Results

| Check | Target | Result | Status |
|---|---:|---:|---|
| `corepack pnpm seed:perf` | 200 requests seeded | Failed before DB connection | Blocked: `DATABASE_URL` is not set |
| `GET /manager/dashboard` p95 | < 800 ms | Not measured in this run | Blocked until local DB is available |
| `GET /manager/requests?pageSize=50` p95 | < 800 ms | Not measured in this run | Blocked until local DB is available |
| `GET /manager/reports` p95 | < 1.2 s | Not measured in this run | Blocked until local DB is available |
| `POST /requests` with 3 x 5 MB images | < 5 s | Not measured in this run | Blocked until local DB is available |

## Index Decision

No performance index migration is included in Slice 10 at this point. The current Prisma schema already has single-column indexes on `maintenance_requests.due_at`, `maintenance_requests.current_status_id`, `status_history.request_id`, `request_assignments.technician_id`, and `(request_id, is_active)`. The plan allows an additive index-only migration only after measured misses against the NFR targets.
