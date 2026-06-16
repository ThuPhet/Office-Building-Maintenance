# Decision Note: Tech Stack Freeze

Date: 2026-04-23  
Author: Solo dev  
Status: `accepted`  
Supersedes: —  
Superseded by: —

---

## Context

Dự án Office Building Maintenance & Repair Request Management System cần khóa toàn bộ lựa chọn công nghệ trước khi bắt đầu code (Slice 1). Nếu không chốt sớm, mỗi người có thể đưa ra quyết định cục bộ khác nhau, gây ra conflict tooling, migration strategy lệch nhau, và test setup không thống nhất.

Các điểm đã được chốt trong `implementation-plan` (Section 4.1) bao gồm: React, NestJS, MySQL, JWT, Vite, TanStack Query, Vitest, Playwright, Jest, class-validator. Phần còn mở cần chốt tại S0: **ORM**, **package manager**, và **CI provider**.

---

## Options considered

### ORM: Prisma vs TypeORM

#### Option A: Prisma

- Pros:
  - Schema-first: file `schema.prisma` là source of truth duy nhất cho DB model.
  - Type safety cực mạnh: Prisma Client được auto-generate từ schema, không cần viết type thủ công.
  - Migration tự động, clean và versioned theo file.
  - DX tốt: `prisma studio`, `prisma format`, introspection hỗ trợ tốt.
  - Cộng đồng lớn, tài liệu rõ ràng, tích hợp NestJS chính thức.
  - Seed script đơn giản với `prisma db seed`.
- Cons:
  - Prisma Client là singleton global, cần handle cẩn thận trong test.
  - Không native `@Column` decorator như TypeORM, phải hiểu Prisma schema syntax.
  - Relation queries có cú pháp khác với SQL thuần.

#### Option B: TypeORM

- Pros:
  - Decorator-based, quen thuộc nếu đã biết Java/Spring hoặc các ORM truyền thống.
  - Entity class kiêm luôn type và schema.
  - Native NestJS module `@nestjs/typeorm`.
- Cons:
  - Migration generation kém ổn định hơn Prisma khi schema phức tạp (có thể sinh sai migration).
  - Type inference yếu hơn Prisma trong một số trường hợp relation.
  - Nhiều footgun: lazy loading, circular dependency giữa entities.
  - DX kém hơn Prisma cho solo dev.

**Kết luận ORM: chọn Prisma.**  
Lý do: dự án này cần migration an toàn (workflow DB phức tạp với nhiều FK, constraint, business invariant), type safety cao, và DX tốt cho solo dev. Prisma đáp ứng tốt hơn TypeORM trong các tiêu chí này.

---

### Package manager: pnpm vs npm

#### Option A: pnpm

- Pros:
  - Nhanh hơn npm đáng kể khi install (hard-link thay vì copy).
  - Tiết kiệm dung lượng disk (store dùng chung).
  - Strict dependency isolation: tránh phantom dependencies.
  - Hỗ trợ monorepo tốt nếu cần mở rộng.
  - Lockfile (`pnpm-lock.yaml`) nhỏ và rõ hơn `package-lock.json`.
- Cons:
  - Cần cài thêm (`npm install -g pnpm` hoặc `corepack enable`).
  - Một số package cũ chưa tương thích hoàn toàn.

#### Option B: npm

- Pros:
  - Có sẵn mọi nơi, không cần cài thêm.
  - Universal, không có learning curve.
- Cons:
  - Chậm hơn pnpm.
  - `node_modules` lớn, không có store chia sẻ.
  - Phantom dependencies dễ xảy ra.

**Kết luận package manager: chọn pnpm.**  
Lý do: performance và disk efficiency quan trọng cho solo dev (nhiều lần install). Phantom dependency isolation giúp phát hiện sớm lỗi import. Node.js LTS 20+ đã có `corepack` built-in nên không cần install thêm.

---

### CI provider: GitHub Actions vs alternatives

#### Option A: GitHub Actions

- Pros:
  - Tích hợp sẵn với GitHub, không cần cấu hình webhook ngoài.
  - Free cho public repo và có free tier hợp lý cho private.
  - Ecosystem phong phú: matrix build, caching, secrets management.
  - YAML-based, version control trực tiếp trong repo tại `.github/workflows/`.
  - Cộng đồng lớn, nhiều action có sẵn (`setup-node`, `pnpm`, v.v.).
- Cons:
  - Thời gian cold start đôi khi chậm.
  - Không offline.

#### Option B: GitLab CI / Bitbucket Pipelines / CircleCI

- Pros: tương tự GitHub Actions với từng platform.
- Cons: không phải native với GitHub, phải thêm integration.

**Kết luận CI: chọn GitHub Actions.**  
Lý do: repo được host trên GitHub, GitHub Actions là lựa chọn tự nhiên nhất với zero integration overhead.

---

## Decision

**Quyết định đầy đủ cho S0 tech stack freeze:**

| Thành phần | Quyết định | Phiên bản pin |
|---|---|---|
| ORM | **Prisma** | latest stable khi init (pin trong `package.json`) |
| Package manager | **pnpm** | latest stable, corepack enabled |
| CI provider | **GitHub Actions** | — |
| Node.js | **LTS 22.x** | pin vào `.nvmrc` và `engines` field |
| Database engine | **MySQL 8.0** | confirm với `data_modeling.sql` đang là MySQL |

Toàn bộ stack còn lại đã chốt tại `implementation-plan` Section 4.1:

| Thành phần | Quyết định |
|---|---|
| Frontend framework | React 18 + TypeScript 5 |
| Build tool FE | Vite 5 |
| Server state FE | TanStack Query v5 |
| UI state FE | Zustand 4 |
| Routing FE | React Router 6 |
| FE unit test | Vitest + Testing Library |
| FE e2e | Playwright |
| Backend framework | NestJS 10 + TypeScript 5 |
| Backend validation | class-validator + class-transformer |
| Backend test | Jest |
| Auth mode | JWT (xem `2026-04-23-auth-mode.md`) |
| File storage V1 | Local filesystem qua `StorageAdapter` interface |
| API style | REST JSON, prefix `/api/v1` |

---

## Impact

- **S1** bị ảnh hưởng trực tiếp: setup repo dùng `pnpm`, `prisma init`, `.github/workflows/ci.yml`.
- **S2–S10**: mọi slice đều dùng Prisma Client thay vì TypeORM entity.
- DB migration trong S1 sẽ dùng `prisma migrate dev`.
- Seed dùng `prisma db seed` với `ts-node` script.
- `package.json` root và `backend/package.json` đều dùng `pnpm`.

---

## Files / modules affected

- `backend/package.json` — Prisma, @prisma/client dependencies
- `backend/prisma/schema.prisma` — Prisma schema file (tạo tại S1)
- `backend/prisma/migrations/` — migration files
- `backend/prisma/seed.ts` — canonical seed script
- `.nvmrc` — pin Node version
- `.github/workflows/ci.yml` — GitHub Actions CI pipeline
- `package.json` (root) — pnpm workspaces nếu cần

---

## Review notes

- Nếu dự án sau này cần tách thành microservices, Prisma vẫn hoạt động tốt theo từng service.
- pnpm cần developer chạy `corepack enable` hoặc `npm install -g pnpm` lần đầu; cần ghi rõ vào `README.md` (S1).
- GitHub Actions có limit 2000 phút/tháng cho private repo (free tier); với solo dev chạy test nhẹ thì đủ dùng.
- Nếu team expand sau này, có thể cân nhắc đổi sang paid tier hoặc self-hosted runner.
