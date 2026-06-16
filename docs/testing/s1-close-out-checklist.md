# S1 Close-out Checklist (1-page)
## Office Building Maintenance System - Platform Foundation

Date: ____ / ____ / ______  
Reviewer: __________________  
Scope reference: `Project/Rules/implementation-plan-office-building-maintenance.md` (Section 8.3, 8.4, 8.5)

---

## A) Preflight (must pass before verification)

- [ ] You are in `Project/` root.
- [ ] `corepack pnpm -v` works.
- [ ] MySQL is running and credentials in env are valid.
- [ ] Required env files exist:
  - [ ] `Project/.env` (or equivalent env injection)
  - [ ] `Project/apps/backend/.env` (if backend reads local env file)
  - [ ] `Project/apps/frontend/.env` (if frontend reads local env file)

Quick checks:

```bash
corepack pnpm -v
docker compose ps
```

---

## B) Mandatory Deliverables (S1 output)

- [ ] Repo runs FE + BE + DB locally.
- [ ] Canonical seed is implemented.
- [ ] Health endpoint exists and returns 200.
- [ ] Frontend renders public shell.
- [ ] Shared status mapping has a single source.
- [ ] Audit docs completed:
  - [ ] `Project/docs/audit/legacy-to-canonical-mapping.md`
  - [ ] `Project/docs/audit/frontend-prototype-inventory.md`

---

## C) Verification Commands (run in order)

Run from `Project/`:

```bash
corepack pnpm install --frozen-lockfile
corepack pnpm migrate
corepack pnpm seed
corepack pnpm lint
corepack pnpm type-check
corepack pnpm test
```

Pass criteria:

- [ ] `install` passed
- [ ] `migrate` passed
- [ ] `seed` passed
- [ ] `lint` passed
- [ ] `type-check` passed
- [ ] `test` passed

---

## D) Runtime Smoke Checks

Start apps:

```bash
corepack pnpm dev
```

Then verify:

- [ ] Frontend available at `http://localhost:5173`
- [ ] Backend boots without startup errors
- [ ] Health endpoint returns canonical envelope:

```bash
curl http://localhost:3000/api/v1/health
```

Expected shape:

```json
{
  "success": true,
  "data": {
    "status": "ok"
  }
}
```

- [ ] FE renders landing/public route (`/`)
- [ ] FE renders login placeholder (`/login`)

---

## E) Rule Integrity Checks

- [ ] `StatusBadge` canonical guard test exists and passes.
- [ ] No production import from prototype folders:
  - [ ] no import from `Project/database/`
  - [ ] no import from `Project/Frontend/`

Recommended grep:

```bash
rg "Project/database|Project/Frontend|Frontend/Admin|database/.*\\.csv" Project/apps
```

Expected: no matches.

- [ ] Mapping docs include role/status/priority/Figma/UI label mapping (`New`, `Waiting Parts`, etc.).

---

## F) CI Gate

- [ ] CI workflow file exists at repository root: `.github/workflows/ci.yml`
- [ ] Latest PR/branch CI status is green for:
  - [ ] lint-type-check
  - [ ] test-backend
  - [ ] test-frontend
  - [ ] build

Evidence link (PR / run URL): __________________________________________

---

## G) Final Sign-off (S1 Exit Criteria)

- [ ] S1 is stable enough that S2 can start without infra refactor.
- [ ] Canonical normalization ambiguity is resolved (documented in audit docs).
- [ ] All checks A-F are complete.

Decision:

- [ ] **S1 PASSED**
- [ ] **S1 BLOCKED** (list blockers below)

Blockers:
1. ______________________________________
2. ______________________________________
3. ______________________________________

