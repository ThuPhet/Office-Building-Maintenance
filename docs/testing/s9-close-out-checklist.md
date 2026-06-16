# Slice 9 Close-Out Checklist

Date: 2026-05-01  
Scope: Manager portfolio carryover closed inside Slice 10

## Carryover Items

- [x] Playwright `manager-portfolio.spec.ts` added under `apps/frontend/tests/e2e/`.
- [ ] Playwright manager portfolio path executed locally.
- [ ] Screenshot captured: `docs/demo/s9/MGR-001.png`.
- [ ] Screenshot captured: `docs/demo/s9/MGR-003.png`.
- [ ] Screenshot captured: `docs/demo/s9/MGR-005.png`.
- [ ] Screenshot captured: `docs/demo/s9/MGR-006.png`.
- [ ] Screenshot captured: `docs/demo/s9/MGR-007.png`.
- [ ] Screenshot captured: `docs/demo/s9/MGR-008.png`.

## Figma / Visual QA

- [x] Figma MCP retried for master file `NJzYZ0qvx1vHItu3ZaCJUp`.
- [x] FG-FALLBACK recorded because MCP returned `This figma file could not be accessed`.
- [x] PDF fallback source is `Project/Figma/Manager.pdf`.
- [ ] Browser screenshots compared with Manager PDF fallback.

## Verification

- [ ] `corepack pnpm --filter frontend e2e -- manager-portfolio.spec.ts`.
- [ ] `corepack pnpm lint`.
- [ ] `corepack pnpm --filter frontend type-check`.
- [ ] `corepack pnpm --filter frontend build`.

## Notes

This checklist intentionally separates implemented carryover artifacts from evidence that requires a running browser and database stack.
