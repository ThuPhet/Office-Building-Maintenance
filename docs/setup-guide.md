# Setup Guide

Date: 2026-05-01  
Scope: Slice 10 final project setup and verification

## Prerequisites

- Node.js 22.x.
- Corepack enabled.
- Docker with MySQL 8 available through the project compose file.
- pnpm is managed by `packageManager` in `Project/package.json`.

## Install

Run from `Project/`:

```bash
corepack enable
corepack pnpm install
```

## Environment

Create the backend environment file used by Nest and Prisma:

```bash
cp apps/backend/.env.example apps/backend/.env
```

Required local values:

```env
DATABASE_URL="mysql://root:root@localhost:3307/office_building_maintenance"
JWT_ACCESS_SECRET="local-access-secret"
JWT_REFRESH_SECRET="local-refresh-secret"
COOKIE_SECURE=false
CORS_ORIGIN=http://localhost:5173
```

Create the frontend environment file if you want to override the default local API URL:

```bash
cp apps/frontend/.env.example apps/frontend/.env
```

## Database

```bash
docker compose up -d mysql
corepack pnpm migrate
corepack pnpm seed
```

Reset the canonical demo data:

```bash
corepack pnpm reset-demo
corepack pnpm seed
```

Performance seed is developer-only and not used by CI:

```bash
corepack pnpm seed:perf
```

## Development

```bash
corepack pnpm dev
```

Default local URLs:

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:3000/api/v1`

## Quality Gates

```bash
corepack pnpm lint
corepack pnpm --filter backend type-check
corepack pnpm --filter frontend type-check
corepack pnpm --filter backend test
corepack pnpm --filter frontend test
corepack pnpm --filter backend build
corepack pnpm --filter frontend build
corepack pnpm openapi:lint
```

## E2E

The E2E command resets and seeds the local database, then runs Chromium-only Playwright tests:

```bash
corepack pnpm e2e
```

To reuse an already running frontend/backend stack:

```bash
E2E_BASE_URL=http://localhost:5173 E2E_API_BASE_URL=http://localhost:3000/api/v1 corepack pnpm --filter frontend e2e
```

## Production Build Check

```bash
corepack pnpm build
```

The build is a local verification gate for the coursework project. Production deployment packaging remains out of V1 scope.
