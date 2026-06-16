# Implementation Plan (Vertical Slices)
## Office Building Maintenance & Repair Request Management System

Version: 2.0  
Date: 2026-04-23  
Owner: Solo developer  
Project type: Web monolith, 3-layer architecture, feature-modularized  
Replaces: v1.0 (layer-first plan)

---

## 1. Mục tiêu của kế hoạch này

Kế hoạch này là **lộ trình thực thi** để build toàn bộ dự án theo cách:

- bám chặt `Project/knowledge-baseline-office-building-maintenance.md`;
- đi theo **vertical slices**: mỗi slice chạm đủ DB + backend + frontend cho một nhóm use case liên quan;
- có output, test, exit criteria rõ ràng cho từng slice;
- ưu tiên demo được end-to-end sớm thay vì làm xong hết backend rồi mới chạm UI.

Kế hoạch này **không quyết định lại** những gì baseline đã chốt (status set, transition matrix, RBAC, invariants, upload policy). Những điểm chưa chốt được liệt kê ở Slice 0.

---

## 2. Source of truth

Khi mâu thuẫn, ưu tiên theo thứ tự:

1. `Project/knowledge-baseline-office-building-maintenance.md`
2. Proposal và Use Case Description
3. API spec (khi được tạo trong codebase)
4. ERD + `Project/data_modeling.sql`
5. `Project/Rules/working-agreement-office-building-maintenance.md`
6. `Project/Rules/office-building-maintenance-folder-structure.md`
7. Figma trong `Project/Figma/`
8. `Project/Rules/frontend-working-rules-office-building-maintenance.md`

Tài liệu này đứng **trên** phần execution order, **dưới** baseline và Use Case về business behavior.

### 2.1. Lưu ý về tài sản đã có trong repo

Repo hiện đã có **tài sản prototype chưa đạt canonical**:

- `Project/database/*.csv`: dữ liệu mẫu, nhưng một số file (đặc biệt `request_statuses.csv`, `roles.csv`) **lệch canonical baseline** về naming và schema.
- `Project/Frontend/Admin/*.html` + `admin-frontend.js`: prototype tĩnh của role Manager, không phải frontend production.

Các tài sản này là **reference** và **input cho quá trình normalization** ở Slice 1, **không** phải nguồn implementation chính. Xem chi tiết ở Section 5A.

---

## 3. Nguyên tắc delivery

### 3.1. Vertical slice là đơn vị delivery chính

Một slice được coi là hoàn thành khi:

1. DB (migration + seed nếu cần) đủ cho scope của slice;
2. Backend endpoint + validation + RBAC đủ cho scope của slice;
3. Frontend UI đủ để demo scope của slice;
4. Có status history/assignment history đúng nếu slice đụng workflow;
5. Có evidence test/self-review rõ ràng.

### 3.2. Thứ tự delivery duy nhất

Không dùng 2 thứ tự song song như plan v1. Thứ tự chính thức là S0 -> S10 ở mục 6.

### 3.3. Không cắt invariant dù thiếu thời gian

Không được cắt bỏ:

- status history;
- assignment history;
- server-side validation;
- RBAC ở backend.

Được phép giảm scope ở phần nice-to-have (xem mục 18).

### 3.4. Notification là scaffolding sớm

Notification được đặt như service interface ngay từ Slice 2 để các slice sau chỉ cần gọi, không phải sửa contract về sau.

### 3.5. Account onboarding policy

Đây là policy chốt cho toàn bộ luồng tạo tài khoản. Mọi slice đụng đến user/account phải tuân thủ mục này.

1. **Không có self-register trực tiếp thành account active**. Luồng public duy nhất là `register-request` (gửi yêu cầu chờ duyệt).
2. **Chỉ 2 role được public register**: `EMPLOYEE` và `TECHNICIAN`. Role `MANAGER` **bị cấm** xuất hiện ở bất kỳ endpoint public register nào (phải reject ở validation layer).
3. **Manager account**:
   - Dev/Test: được tạo sẵn qua seed/migration (đã có từ S2).
   - Production: được provision qua kênh admin nội bộ (script/internal admin API/DBA), **không** qua public register.
4. **Approver duy nhất cho register-request**: `MANAGER`. Employee/Technician không được approve/reject.
5. **Chỉ account `Active` mới login được**. Account `PendingApproval`/`Rejected`/`Locked` đều không login được, trả error rõ ràng theo envelope.
6. **Duplicate rule**: trùng username/email đang dùng ở bảng `users` hoặc đang có request `PendingApproval` -> reject request mới (409 CONFLICT).
7. **Audit bắt buộc**: mọi approve/reject phải lưu `reviewed_by_user_id` + `reviewed_at` + `rejection_reason` (khi reject).
8. **Password storage**: password do user đặt ở register-request phải được hash ngay khi tạo request; không lưu plain text ở bất kỳ bảng nào.

---

## 4. Tech stack freeze

Các quyết định sau được áp dụng cho toàn dự án. Mọi thay đổi phải đi kèm decision note.

### 4.1. Stack chính thức

| Thành phần | Lựa chọn | Ghi chú |
|---|---|---|
| Frontend framework | React + TypeScript | tuân theo folder structure khuyến nghị |
| Frontend build tool | Vite | `vite.config.ts` theo folder structure |
| Frontend server state | TanStack Query | server cache/mutation |
| Frontend UI state | Zustand hoặc React Context tối giản | không lạm dụng global |
| Frontend routing | React Router | phù hợp folder `app/router/` |
| Frontend test | Vitest + Testing Library | nhanh, ít setup |
| Frontend e2e | Playwright | 1-2 kịch bản chính |
| Backend framework | NestJS + TypeScript | phù hợp folder `modules/` |
| Backend ORM | Prisma hoặc TypeORM | chọn 1 trong Slice 0 |
| Backend validation | class-validator + class-transformer | khớp NestJS |
| Backend test | Jest | mặc định NestJS |
| Database | MySQL 8 | `Project/data_modeling.sql` đang là MySQL |
| Migration tool | theo ORM đã chọn | Prisma Migrate hoặc TypeORM migrations |
| Auth mode | JWT bearer + HttpOnly refresh cookie | stateless API, phù hợp SPA |
| File storage V1 | local filesystem qua `StorageAdapter` interface | dev-friendly |
| API style | REST JSON, prefix `/api/v1` | envelope theo working agreement |
| Node version | LTS hiện hành khi khởi tạo repo | pin vào `.nvmrc`/`engines` |
| Package manager | pnpm hoặc npm | chọn 1 trong Slice 0, pin lockfile |

### 4.2. Điểm vẫn phải chốt trong Slice 0

- Prisma hay TypeORM.
- pnpm hay npm.
- Refresh token strategy cụ thể (rotation hay không).
- CI provider (GitHub Actions là mặc định gợi ý).

---

## 5. Environment và config baseline

### 5.1. File env bắt buộc

- `.env.example` ở root và trong `backend/`, `frontend/` (nếu tách).
- `.env` không commit.
- Mọi thay đổi `.env.example` phải update trong cùng PR với code đọc biến đó.

### 5.2. Biến bắt buộc (tối thiểu)

Backend:

- `APP_PORT`
- `APP_BASE_URL`
- `DATABASE_URL`
- `JWT_ACCESS_SECRET`
- `JWT_REFRESH_SECRET`
- `JWT_ACCESS_TTL`
- `JWT_REFRESH_TTL`
- `UPLOAD_DIR`
- `UPLOAD_MAX_FILE_MB`
- `UPLOAD_MAX_FILES_PER_ACTION` (= 3)
- `CORS_ORIGIN`

Frontend:

- `VITE_API_BASE_URL`
- `VITE_APP_NAME`

### 5.3. Local setup yêu cầu tối thiểu

Repo phải có script:

- `dev` chạy FE + BE;
- `migrate` chạy migration;
- `seed` chạy seed canonical;
- `test` chạy unit test BE + FE;
- `lint` và `type-check`;
- `reset-demo` (dùng cho demo).

---

## 5A. Pre-existing assets và chiến lược audit

### 5A.1. Danh mục asset hiện có

**Database prototype (`Project/database/`):**

| File | Trạng thái | Hành động dự kiến |
|---|---|---|
| `roles.csv` | Lệch canonical (có `ADMIN`, thiếu `MANAGER`) | Regenerate theo baseline |
| `request_statuses.csv` | Sai schema (có `request_id`), tên trạng thái không canonical (`Open`, `On Hold`...) | Regenerate hoàn toàn |
| `priority_levels.csv` | Gần khớp baseline | Giữ làm reference, seed lại theo schema SQL |
| `request_categories.csv` | Khớp business logic | Giữ làm reference |
| `locations.csv` | Reference-only | Tạo lại seed tối thiểu |
| `users.csv` | Prototype | Regenerate với password hash thật |
| `maintenance_requests.csv` | Prototype dữ liệu giả | Không dùng cho seed chính thức |
| `request_assignments.csv` | Prototype | Không dùng |
| `work_logs.csv` | Prototype | Không dùng |
| `status_history.csv` | Prototype | Không dùng |
| `request_attachments.csv` | Prototype | Không dùng |
| `request_comments.csv` | Prototype | Không dùng |
| `notifications.csv` | Prototype | Không dùng |
| `work_tags.csv`, `has_work_tags.csv` | Ngoài scope V1 | Giữ reference, không implement |
| `status_labels.csv` | Ngoài scope V1 | Giữ reference, không implement |

**Frontend prototype (`Project/Frontend/Admin/`):**

| File | Vai trò |
|---|---|
| `Manager_Dashboard.html` | Reference UI cho MGR-001 |
| `Request_Queue.html` | Reference UI cho MGR-002 |
| `All_Requests.html` | Reference UI cho MGR-003 |
| `Request_Detail.html` | Reference UI cho MGR-004 |
| `Technicians_Page.html` | Reference UI cho MGR-005 |
| `Technician_Profile.html` | Reference UI cho MGR-006 |
| `Reports_Dashboard.html` | Reference UI cho MGR-007 |
| `Desktop_Settings.html` | Reference UI cho MGR-008 |
| `admin-frontend.js` | Reference navigation logic |

### 5A.2. Quy tắc sử dụng asset hiện có

1. Asset trong `Project/database/` chỉ được dùng như **nguồn tham chiếu** để sinh seed canonical. Không được import trực tiếp vào DB.
2. Asset trong `Project/Frontend/Admin/` là **design reference** cho Manager screens. Không dùng code/HTML trực tiếp; rebuild theo stack React + TS.
3. Mọi label UI lệch canonical (`New`, `Waiting Parts`, `Triaged`...) phải map qua bảng canonical trong baseline, không tạo enum mới.
4. Không mở rộng asset hiện có; chỉ được giữ nguyên hoặc thay thế.

### 5A.3. Deliverable bắt buộc của quá trình audit (chạy trong Slice 1)

1. `Project/docs/audit/legacy-to-canonical-mapping.md`:
   - Mapping role: `ADMIN -> (không có)`, cần Manager role mới.
   - Mapping status: `Open -> Submitted`, `On Hold -> OnHold`, `In Progress -> InProgress`, ...
   - Mapping priority nếu có khác biệt.
   - Mapping Figma label -> canonical (đã có sẵn trong baseline, copy sang đây để tập trung).
2. `Project/docs/audit/frontend-prototype-inventory.md`:
   - Mỗi màn Admin HTML map sang screen ID canonical (MGR-00x).
   - Ghi chú phần nào tái sử dụng được (layout/color/pattern), phần nào không (auth, API, routing).
3. Quyết định xử lý asset:
   - giữ nguyên `Project/database/` dưới dạng folder reference;
   - khuyến nghị di chuyển `Project/Frontend/Admin/` sang `Project/docs/reference-prototype/admin/` để tránh nhầm với frontend production (ở `frontend/` theo folder structure).

### 5A.4. Ranh giới giữa reference và production

- Production source code sẽ nằm ở `frontend/` và `backend/` theo `office-building-maintenance-folder-structure.md`.
- Thư mục `Project/database/` và `Project/Frontend/` là **read-only reference** kể từ sau Slice 1.
- Bất kỳ seed/source code production nào **không** được `import`/`require` từ 2 thư mục reference này.

---

## 6. Slice map (overview)

| Slice | Tên | Scope chính |
|---|---|---|
| S0 | Kickoff freeze | Chốt các quyết định còn mở trong mục 4.2, setup decision log |
| S1 | Platform foundation | Repo, CI, lint, DB boot, migration baseline, canonical seeds, FE shell, BE health, mapping/token shared |
| S2 | Auth end-to-end | users, 3 role login, route guard, role redirect, notification service scaffolding |
| S2.5 | Account onboarding via manager approval | Public register-request (Employee/Technician), manager approval UI/API, lifecycle `PendingApproval -> Approved/Rejected` |
| S3 | Employee submit + track | Tạo request, attachments, my requests, request detail, notify manager |
| S4 | Manager triage + reject | Queue, triage form, reject with reason, notify requester |
| S5 | Assign + reassign + technician read | Assign/reassign manager UI, technician My Tasks, Task Detail read |
| S6 | Technician execute + resolve | Work log, status transitions, evidence upload, mark resolved |
| S7 | Manager verify/close/reopen | Close từ Resolved, reopen với reason |
| S8 | Comments + notifications hardening | Comment thread, notification list + mark read, notification UI 3 role |
| S9 | Dashboard + all requests + technicians + reports | Aggregation queries, filters, drill-down |
| S10 | Hardening + demo readiness | A11y, responsive polish, empty/loading/error sweep, demo dataset, docs final |

Dependency chính:

- S1 là prerequisite của mọi slice.
- S2 là prerequisite của S2.5 và S3-S9.
- S2.5 là prerequisite của S3 (Employee/Technician thật phải tạo được qua flow approval trước khi test submit request end-to-end).
- S3 là prerequisite của S4.
- S4 là prerequisite của S5.
- S5 là prerequisite của S6.
- S6 là prerequisite của S7.
- S8 phụ thuộc S3-S7 (notification event đã được raise từ sớm).
- S9 phụ thuộc dữ liệu có thật từ S3-S7 để dashboard có ý nghĩa.
- S10 luôn đi sau cùng.

---

## 7. Slice 0 - Kickoff freeze

### 7.1. Mục tiêu

Chốt các quyết định còn mở và tạo khung decision log để không phải code trong trạng thái mơ hồ.

### 7.2. Việc phải làm

1. Chọn ORM: Prisma hoặc TypeORM.
2. Chọn package manager: pnpm hoặc npm.
3. Chốt JWT strategy: có rotation refresh hay không, TTL access/refresh cụ thể.
4. Chốt CI: GitHub Actions mặc định, job chạy lint + test + build.
5. Tạo folder decision log: `Project/docs/decisions/`.
6. Thêm template decision note `Project/docs/decisions/_template.md`.

### 7.3. Deliverables

- `Project/docs/decisions/2026-04-23-tech-stack-freeze.md`
- `Project/docs/decisions/2026-04-23-auth-mode.md`
- `Project/docs/decisions/_template.md`

### 7.4. Exit criteria

- Không còn quyết định công nghệ/tổ chức nào đang mở ảnh hưởng đến S1.
- Có thể khởi tạo repo mà không phải hỏi lại.

---

## 8. Slice 1 - Platform foundation

### 8.1. Mục tiêu

Dựng sàn kỹ thuật và master data để mọi slice sau chỉ tập trung vào feature.  
Đồng thời hoàn tất **audit + normalization** tài sản prototype hiện có (xem Section 5A).

### 8.2. Việc phải làm

Legacy asset audit (bắt buộc làm trước các phần còn lại của S1):

- đọc toàn bộ `Project/database/*.csv` và `Project/Frontend/Admin/*`;
- lập `Project/docs/audit/legacy-to-canonical-mapping.md`;
- lập `Project/docs/audit/frontend-prototype-inventory.md`;
- chốt quyết định reorg asset reference theo Section 5A.3;
- ghi decision note nếu di chuyển `Project/Frontend/Admin/` sang `Project/docs/reference-prototype/admin/`.

Repo và tooling:

- tạo cấu trúc repo đúng `office-building-maintenance-folder-structure.md`;
- setup `README.md`, `.gitignore`, `.editorconfig`, `.env.example`;
- setup lint + format + type-check;
- setup CI job tối thiểu (lint, type-check, test, build);
- setup test runner FE (Vitest) + BE (Jest).

Backend:

- khởi tạo NestJS app;
- health endpoint `GET /api/v1/health`;
- response envelope chuẩn + global exception filter;
- global validation pipe;
- swagger/openapi skeleton nếu dùng.

Frontend:

- khởi tạo Vite + React + TS;
- app shell, layout trống theo role;
- React Router + public route `/` và `/login` placeholder;
- API client wrapper với envelope unwrap;
- shared tokens + semantic constants:
  - color/spacing/radius/shadow;
  - status label + badge color;
  - priority chip color;
  - role label.
- shared primitives tối thiểu:
  - `Button`, `Input`, `Textarea`, `Select`, `Badge`, `StatusBadge`, `PriorityChip`, `EmptyState`, `ErrorState`, `LoadingSkeleton`, `ConfirmDialog`.

Database:

- boot DB local qua docker-compose;
- migration baseline tạo toàn bộ bảng canonical theo ERD;
- seed canonical master data:
  - `roles`: Employee / Technician / Manager (role_code khớp canonical);
  - `request_statuses`: 8 trạng thái canonical theo baseline;
  - `priority_levels`: 4-5 mức theo dữ liệu đã có;
  - `request_categories`: theo dữ liệu có sẵn;
  - `locations`: vài sample.
- **loại bỏ dữ liệu seed legacy** không khớp canonical (ví dụ `request_statuses.csv` hiện tại có cột `request_id` và tên như Open/On Hold lẫn trạng thái không canonical).

### 8.3. Output bắt buộc

- Repo chạy được FE + BE + DB local.
- Canonical seed đã import.
- `GET /api/v1/health` trả 200.
- FE render shell với route public.
- Shared tokens + status mapping có 1 nguồn duy nhất.
- `Project/docs/audit/legacy-to-canonical-mapping.md` hoàn thành.
- `Project/docs/audit/frontend-prototype-inventory.md` hoàn thành.
- Asset reference đã được reorg rõ ràng (nếu có quyết định di chuyển).

### 8.4. Test/kiểm tra hoàn thành

- [ ] Clean clone chạy `dev` thành công không cần hỏi.
- [ ] `migrate` + `seed` chạy được trên DB sạch.
- [ ] `lint`, `type-check`, `test` pass.
- [ ] CI chạy pass trên nhánh mặc định.
- [ ] Có `StatusBadge` render đúng mapping canonical (không nhận raw enum).
- [ ] Mapping document cover đủ: role, status, priority, Figma label, UI label prototype (`New`, `Waiting Parts`...).
- [ ] Không có code production nào `import` từ `Project/database/` hoặc `Project/Frontend/`.

### 8.5. Exit criteria

- Mọi slice tiếp theo chỉ cần add feature, không phải sửa infra.
- Mọi lệch canonical từ asset prototype đã được ghi nhận bằng mapping document; không còn ambiguity khi code slice sau.

---

## 9. Slice 2 - Auth end-to-end

### 9.1. Mục tiêu

Login/logout/current user + route guard + role redirect hoạt động chính thức, đồng thời scaffolding `notification` service để các slice sau dùng ngay.

### 9.2. Việc phải làm

Database:

- seed 3 tài khoản demo cho 3 role với password hash thật.

Backend:

- `POST /api/v1/auth/login`
- `POST /api/v1/auth/logout`
- `GET /api/v1/auth/me`
- `@CurrentUser` decorator, `JwtAuthGuard`, `RolesGuard`.
- Refresh token theo quyết định ở S0.
- Error response chuẩn cho 401/403 theo envelope.
- `NotificationService` interface + implementation minimal:
  - `create(recipientUserId, type, title, message, requestId?)`
  - tạm thời chỉ persist vào bảng `notifications` (chưa có UI list).

Frontend:

- `pages/auth/login-page.tsx` và `logout-page.tsx`;
- `features/auth/api/auth.api.ts`, hooks `useLogin`, `useLogout`, `useCurrentUser`;
- `app/guards/require-auth.tsx`, `require-role.tsx`;
- role-based post-login redirect:
  - Employee -> `/employee/requests`
  - Manager -> `/manager/dashboard`
  - Technician -> `/technician/dashboard`
- layout 3 role tối thiểu (sidebar + topbar) hiển thị menu đúng role.

### 9.3. Output bắt buộc

- 3 tài khoản login được.
- Cross-role access bị chặn (ẩn menu + chặn API).
- Current session load đúng sau reload.
- Notification service sẵn sàng cho slice sau.

### 9.4. Test/kiểm tra hoàn thành

Backend:

- [ ] login đúng credential trả token hợp lệ.
- [ ] login sai credential trả 401.
- [ ] login với account bị khóa trả 403.
- [ ] `/auth/me` trả đúng user context.
- [ ] access token hết hạn -> 401, refresh token hoạt động.
- [ ] Employee call manager-only endpoint trả 403.
- [ ] Technician call manager-only endpoint trả 403.

Frontend:

- [ ] protected route chưa login -> redirect login.
- [ ] login xong redirect đúng role.
- [ ] logout clear session và quay lại login.
- [ ] reload giữ session (qua refresh token) mà không mất state.

### 9.5. Exit criteria

Mọi slice sau có thể dựa vào `currentUser` thật và role guard mà không phải mock.

### 9.6. Lưu ý chuyển tiếp sang S2.5

- S2 chỉ có `POST /auth/login`, `POST /auth/logout`, `POST /auth/refresh`, `GET /auth/me`. Chưa có endpoint `register` hay `register-request`. Đây là chủ đích theo policy ở mục 3.5.
- 3 account demo ở S2 (`employee.demo`, `technician.demo`, `manager.demo`) được seed trực tiếp cho mục đích bootstrap + smoke test S2. S2.5 sẽ mở luồng chính thức tạo Employee/Technician qua register-request.
- Mọi slice sau S2.5 phải giả định Employee/Technician được tạo qua flow approval, không phải qua seed, trừ Manager (vẫn seed cho dev/test; production provision riêng).

---

## 9A. Slice 2.5 - Account onboarding via manager approval

### 9A.1. Mục tiêu

Mở luồng chính thức tạo tài khoản người dùng cuối:

- Guest gửi `register-request` (Employee hoặc Technician) qua public endpoint.
- Manager review và approve/reject qua UI + API bảo vệ bởi RBAC.
- Account chỉ chuyển sang `Active` và login được **sau khi** manager approve.
- Manager không đi qua luồng này (theo policy mục 3.5).

### 9A.2. Policy recap (không được vi phạm)

- Public register-request chỉ chấp nhận `requested_role_code IN ('EMPLOYEE','TECHNICIAN')`. `MANAGER` bị reject ở validation layer (422).
- Chỉ `MANAGER` được gọi approve/reject.
- Register-request `Approved` là trigger duy nhất (trong runtime) để tạo user `Active` qua API. Seed Manager vẫn giữ nguyên.
- Không được hạ yêu cầu password hash/rule.
- Không được cho login với account có `account_status != Active`.

### 9A.3. Việc phải làm

Database:

- Migration mới: bảng `registration_requests` (ví dụ schema tối thiểu):
  - `id` (PK, bigint auto-increment)
  - `full_name` (varchar)
  - `email` (varchar, indexed)
  - `username` (varchar, indexed)
  - `phone` (varchar, nullable)
  - `department` (varchar, nullable)
  - `requested_role_code` (varchar, check in (`EMPLOYEE`,`TECHNICIAN`))
  - `password_hash` (varchar, bcrypt output, NOT NULL)
  - `status` (varchar, enum: `PendingApproval`, `Approved`, `Rejected`, indexed)
  - `rejection_reason` (text, nullable)
  - `reviewed_by_user_id` (FK -> users.id, nullable)
  - `reviewed_at` (datetime, nullable)
  - `created_at` (datetime, default now)
  - `updated_at` (datetime)
- Unique chỉ áp dụng khi cần: không đặt UNIQUE cứng trên `email`/`username` ở `registration_requests` (vì cần cho phép resubmit sau khi `Rejected`); thay vào đó enforce trong application code: không cho tạo request mới nếu email/username đang trùng với `users` hoặc đang trùng với 1 request `PendingApproval` khác.
- Không chỉnh schema bảng `users`.
- Seed tối thiểu (cho dev/test): 2 pending request mẫu để manager test duyệt (1 Employee, 1 Technician).

Backend:

- Public endpoint (không auth):
  - `POST /api/v1/auth/register-request`
    - Body: `fullName`, `email`, `username`, `password`, `phone?`, `department?`, `requestedRole` (`EMPLOYEE`|`TECHNICIAN`).
    - Validation: required fields, email format, username format, password strength (tối thiểu đồng bộ với rule của `LoginDto` hiện tại), requestedRole whitelist.
    - Hash password bằng bcrypt trước khi persist.
    - Check duplicate (`users` và `registration_requests` với status `PendingApproval`) -> 409 kèm `field: 'username' | 'email'` trong `error.details`.
    - Tạo record `PendingApproval`.
    - Gọi `NotificationService` best-effort notify toàn bộ manager active (không rollback business transaction nếu notify fail).
    - Response: `{ id, status: 'PendingApproval', createdAt }`. **Không** tự login.
- Manager endpoints (`@Roles('MANAGER')`):
  - `GET /api/v1/manager/registration-requests` filter status (default `PendingApproval`) + pagination + search theo fullName/email/username.
  - `GET /api/v1/manager/registration-requests/:id` detail đầy đủ (ẩn `password_hash`).
  - `POST /api/v1/manager/registration-requests/:id/approve`
    - Guard state = `PendingApproval`.
    - Trong 1 transaction:
      1. Re-check duplicate username/email ở `users`; nếu đã có -> 409, vẫn giữ request ở `PendingApproval` để manager quyết định reject.
      2. Tạo user mới ở `users` với `role_id` tương ứng `requested_role_code`, `password_hash` copy từ request, `account_status = 'Active'`.
      3. Update `registration_requests` -> `status='Approved'`, `reviewed_by_user_id=<manager.id>`, `reviewed_at=now()`.
    - Gọi `NotificationService.create(userId, 'ACCOUNT_APPROVED', ...)` cho user mới (best-effort; slice sau lo UI).
  - `POST /api/v1/manager/registration-requests/:id/reject`
    - Guard state = `PendingApproval`.
    - Bắt buộc `reason` (non-empty).
    - Update `status='Rejected'`, lưu `rejection_reason`, `reviewed_by_user_id`, `reviewed_at`.
    - Không tạo user. Không gửi notification ở V1 (vì user chưa có account); nếu cần thông báo email cho guest thì ghi note cho slice tương lai.
- Auth hardening:
  - `AuthService.validateCredentials` đã reject `account_status != 'Active'` từ S2 (giữ nguyên). Không cần sửa thêm.
- Error envelope chuẩn: 400 (validation), 401, 403 (RBAC), 404 (request not found), 409 (duplicate/ state conflict), 422 (state không hợp lệ), 500.

Frontend:

- Public:
  - `pages/auth/register-request-page.tsx`: form đầy đủ field theo DB, client-side validation bằng zod/schema; success state hướng dẫn chờ duyệt; link quay về login.
  - `features/auth/api/auth.api.ts`: thêm `registerRequest()`.
  - Link từ `login-page` sang `/register-request`.
  - Không được tự động login sau khi submit thành công.
- Manager:
  - `pages/manager/registration-requests-page.tsx` list + filter status (default pending) + pagination + search.
  - `pages/manager/registration-request-detail-page.tsx` (hoặc modal) với Approve / Reject (modal reason).
  - Sau approve/reject: refetch list + toast kết quả + cập nhật unread badge (nếu đã có S8, chưa bắt buộc ở S2.5).
  - Menu Manager thêm entry `Registration Requests` (với unread count nếu tiện).
- Router:
  - Thêm route public `/register-request`.
  - Thêm route Manager: `/manager/registration-requests` và `/manager/registration-requests/:id` (bảo vệ bằng `RequireAuth` + `RequireRole(['MANAGER'])`).
- Empty/loading/error state đầy đủ theo baseline S1.

Docs/decision:

- `Project/docs/decisions/YYYY-MM-DD-account-onboarding-policy.md` chốt policy mục 3.5.
- Update `Project/docs/api/auth.md`: thêm section `POST /auth/register-request`.
- Thêm `Project/docs/api/manager-registration-requests.md` (hoặc gộp vào 1 file admin API) liệt kê 4 endpoint manager.
- Cập nhật `Project/README.md`: bổ sung ghi chú public register-request + luồng approval.

### 9A.4. Output bắt buộc

- Guest gửi `register-request` thành công và nhìn thấy success state.
- Manager list được request pending, approve hoặc reject được.
- Approve -> user mới login được ngay (qua `/auth/login`).
- Reject -> user không login được, reason lưu đúng.
- Manager không tự đăng ký qua public flow (bị chặn ở API).
- Manager ở dev/test vẫn login bằng seed (`manager.demo`).

### 9A.5. Test/kiểm tra hoàn thành

Backend:

- [ ] `POST /auth/register-request` hợp lệ trả 201 và record `PendingApproval`.
- [ ] `requestedRole='MANAGER'` -> 422 và không tạo record.
- [ ] Trùng username với `users` -> 409, `error.details.field='username'`.
- [ ] Trùng email với `users` -> 409, `error.details.field='email'`.
- [ ] Trùng với request `PendingApproval` cùng email/username -> 409.
- [ ] Password lưu dạng bcrypt hash; không có plain text trong DB/log.
- [ ] `GET /manager/registration-requests` yêu cầu MANAGER; Employee/Technician -> 403.
- [ ] Approve pending -> tạo user `Active`, request -> `Approved`, `reviewed_by/at` đúng; user mới login được ngay.
- [ ] Approve mà username/email vừa bị chiếm ở `users` -> 409, transaction rollback, request vẫn `PendingApproval`.
- [ ] Approve request `Approved/Rejected` -> 422/409.
- [ ] Reject thiếu reason -> 400.
- [ ] Reject pending -> request `Rejected`, lưu `rejection_reason`.
- [ ] Reject request đã `Approved/Rejected` -> 422/409.
- [ ] Login với account bị `Rejected` -> 401/403 theo rule S2 (không có `users` row cho Rejected nên sẽ 401 invalid credentials).
- [ ] Register-request không auth; `/manager/registration-requests` mọi endpoint đều yêu cầu auth + role MANAGER.

Frontend:

- [ ] Register form validate required/email/password trước khi submit.
- [ ] Submit success hiển thị success state, không redirect vào app.
- [ ] Lỗi duplicate hiển thị đúng field.
- [ ] Trang manager list mặc định lọc `PendingApproval`.
- [ ] Approve action refetch list và item biến khỏi pending.
- [ ] Reject modal không submit nếu thiếu reason; reason hiển thị ở detail sau khi reject.
- [ ] Employee/Technician truy cập `/manager/registration-requests` -> `/403`.
- [ ] Guest truy cập `/manager/registration-requests` -> `/login` rồi `/403` nếu không phải manager.

E2E (khuyến nghị thêm 1 kịch bản mới vào Playwright):

- [ ] Guest submit -> manager approve -> user login lần đầu thành công và vào đúng role layout.

### 9A.6. Exit criteria

Demo được luồng: guest điền form `register-request` -> manager đăng nhập thấy pending request -> approve -> guest login được với role tương ứng. Nhánh reject hoạt động, user không login được, reason được lưu.

---

## 10. Slice 3 - Employee submit + track

### 10.1. Mục tiêu

Employee tạo request end-to-end, upload attachment hợp lệ, xem danh sách và chi tiết request của mình, có status history khởi tạo, manager nhận notification.

### 10.2. Việc phải làm

Database:

- không đổi schema (đã ở S1);
- seed thêm vài request mẫu cho Employee test.

Backend:

- `POST /api/v1/requests`
  - validate payload, attachment count/type/size;
  - generate `ticket_no` (prefix + sequence an toàn cho concurrent submit);
  - tạo request với `current_status_id = Submitted`;
  - tạo dòng `status_history` khởi tạo (`from_status_id = NULL`, `to_status_id = Submitted`);
  - persist attachments metadata + file ra `UPLOAD_DIR` qua `StorageAdapter`;
  - gọi `NotificationService` notify manager queue (best-effort, không rollback business transaction nếu notify fail).
- `GET /api/v1/employee/requests` với filter status + pagination.
- `GET /api/v1/employee/requests/:requestId` với guard ownership.

Frontend:

- EMP-001 My Requests list (filter status, empty/loading/error).
- EMP-002 Create Request form:
  - label thật cho mọi field;
  - required marker + client validation;
  - upload UI đúng policy (3 file, jpg/jpeg/png);
  - submit loading + success toast + rollback UX khi fail.
- EMP-003 Request Detail:
  - header ticket_no/status;
  - summary info (location/category/priority/due);
  - description;
  - attachments;
  - status history timeline;
  - khu vực comment (placeholder disabled cho tới S8).

### 10.3. Output bắt buộc

- Employee tạo request hợp lệ với 0-3 attachment.
- Manager thấy request trong bảng `notifications` (scaffolding) kể cả khi chưa có UI notification.
- My Requests + Detail hiển thị đúng ticket của Employee đang login.

### 10.4. Test/kiểm tra hoàn thành

Backend:

- [ ] create request hợp lệ trả 201 + ticket_no unique.
- [ ] create request thiếu field bắt buộc -> 400/422.
- [ ] upload quá 3 file -> reject cả batch.
- [ ] upload sai extension -> reject file đó.
- [ ] persistence fail giữa chừng -> không còn request/attachments/history nửa vời.
- [ ] `requester_id` lấy từ auth, bỏ qua giá trị client gửi.
- [ ] employee A không GET được request của employee B (403 hoặc 404).
- [ ] concurrent submit không sinh trùng `ticket_no`.

Frontend:

- [ ] form hiển thị lỗi đúng field khi sai.
- [ ] upload vượt rule bị chặn sớm ở FE.
- [ ] my requests filter status hoạt động.
- [ ] empty state hiển thị khi chưa có request.
- [ ] detail hiển thị đúng status history theo thứ tự thời gian.

### 10.5. Exit criteria

Demo được luồng: login Employee -> tạo request có ảnh -> thấy trong My Requests -> mở detail thấy history + attachment.

---

## 11. Slice 4 - Manager triage + reject

### 11.1. Mục tiêu

Manager xử lý request mới: accept đưa vào workflow hoặc reject với lý do, có status history đầy đủ, notify requester.

### 11.2. Việc phải làm

Backend:

- `GET /api/v1/manager/queue` trả request `Submitted` + filter/search.
- `PATCH /api/v1/manager/requests/:id/triage`:
  - guard state = `Submitted`;
  - chuẩn hóa `category_id` + `priority_id` + `due_at`;
  - transition `Submitted -> InReview`;
  - ghi `status_history`;
  - cùng transaction.
- `PATCH /api/v1/manager/requests/:id/reject`:
  - guard state in (`Submitted`, `InReview`);
  - bắt buộc reason (lưu vào `status_history.note`);
  - transition `-> Rejected`;
  - ghi history;
  - notify requester.
- `GET /api/v1/manager/requests/:id` đầy đủ (dùng lại cho S5/S7).

Frontend:

- MGR-002 Request Queue:
  - list + search + filter status/priority;
  - click mở detail.
- MGR-004 Request Detail (triage section):
  - panel triage với category/priority/due;
  - submit triage;
  - reject modal bắt buộc reason;
  - status/timeline cập nhật ngay sau action.

### 11.3. Output bắt buộc

- Manager triage hoặc reject được và state chuyển đúng.
- Status history đủ dòng cho mỗi action.
- Requester thấy trạng thái mới trong My Requests.

### 11.4. Test/kiểm tra hoàn thành

Backend:

- [ ] triage từ `Submitted` thành công -> `InReview`.
- [ ] triage thiếu category/priority/due bị chặn với lỗi rõ theo field.
- [ ] triage từ state khác `Submitted` bị chặn.
- [ ] reject bắt buộc reason; reject không reason -> 400.
- [ ] reject từ state terminal (Closed/Rejected) bị chặn.
- [ ] employee/technician call triage/reject -> 403.
- [ ] status_history ghi đúng `from_status_id`/`to_status_id`/`note`.

Frontend:

- [ ] queue chỉ hiển thị request Submitted mặc định.
- [ ] triage form validate đầy đủ trước submit.
- [ ] reject modal không submit được nếu thiếu reason.
- [ ] sau action, detail refetch và hiển thị state mới không cần reload tay.

### 11.5. Exit criteria

Demo được luồng: Manager mở queue -> chọn request mới -> triage thành công / reject có reason -> Employee thấy update.

---

## 12. Slice 5 - Assign + reassign + technician read

### 12.1. Mục tiêu

Manager giao việc và giao lại việc cho technician với lịch sử đầy đủ, technician nhìn thấy task của mình (read-only trước khi có action ở S6).

### 12.2. Việc phải làm

Backend:

- `GET /api/v1/manager/technicians/eligible` trả technician active.
- `POST /api/v1/manager/requests/:id/assignments`:
  - guard state `InReview`;
  - enforce invariant 1 active assignment/request;
  - tạo `request_assignments` với `is_active=TRUE`;
  - transition `InReview -> Assigned`;
  - ghi history;
  - notify technician.
- `POST /api/v1/manager/requests/:id/reassign`:
  - guard state in (`Assigned`, `InProgress`, `OnHold`);
  - close assignment cũ (set `is_active=FALSE`, `unassigned_at`, `unassigned_by_user_id`, `unassignment_reason`);
  - tạo assignment mới active;
  - transition về `Assigned`;
  - ghi history;
  - notify cả technician cũ và mới.
- `GET /api/v1/technician/assignments` trả request đang active assigned cho technician hiện tại.
- `GET /api/v1/technician/assignments/:requestId` guard ownership.

Frontend:

- MGR-004 Request Detail mở rộng:
  - assign panel với list eligible;
  - reassign modal bắt buộc reason;
  - hiển thị assignment history.
- TECH-001 Dashboard tối giản (counter theo status của task mình).
- TECH-002 My Tasks/Assigned Requests list (filter status/priority, sort theo due/priority).
- TECH-003 Task Detail read-only (chưa có action panel, chưa có work log form).

### 12.3. Output bắt buộc

- Manager giao việc và giao lại việc được, giữ history đầy đủ.
- Technician nhìn thấy task của mình và mở được detail.

### 12.4. Test/kiểm tra hoàn thành

Backend:

- [ ] assign từ state ngoài `InReview` bị chặn.
- [ ] assign tạo đúng 1 active assignment; concurrent assign không sinh 2 active.
- [ ] reassign đóng assignment cũ và tạo cái mới trong cùng transaction.
- [ ] reassign thất bại ở bước bất kỳ -> rollback, giữ nguyên assignment cũ active.
- [ ] reassign bắt buộc reason.
- [ ] technician A không thấy task của technician B.
- [ ] employee gọi các endpoint manager/technician đều 403.

Frontend:

- [ ] assign UI chỉ cho chọn technician eligible.
- [ ] reassign modal không submit nếu thiếu reason.
- [ ] task list của technician chỉ hiển thị request active assigned.
- [ ] sau reassign, technician cũ không còn thấy task.

### 12.5. Exit criteria

Demo được: Manager triage -> assign tech A -> reassign sang tech B -> tech A mất quyền, tech B có quyền xem.

---

## 13. Slice 6 - Technician execute + resolve

### 13.1. Mục tiêu

Technician xử lý thực tế: work log, transition trạng thái hợp lệ, upload evidence trước/sau, mark resolved.

### 13.2. Việc phải làm

Backend:

- `POST /api/v1/technician/assignments/:requestId/work-logs`:
  - guard active assignment của technician hiện tại;
  - bắt buộc `log_note` không rỗng;
  - optional `status_transition` trong whitelist:
    - `Assigned -> InProgress`
    - `InProgress -> OnHold` (bắt buộc reason trong note)
    - `OnHold -> InProgress`
  - nếu có transition -> ghi `status_history` cùng transaction.
- `POST /api/v1/technician/assignments/:requestId/evidence`:
  - upload policy chuẩn (3 file, jpg/jpeg/png);
  - optional label (before/after/other);
  - gắn vào request + ghi uploader/time.
- `POST /api/v1/technician/assignments/:requestId/resolve`:
  - guard state = `InProgress`;
  - bắt buộc completion note;
  - transition `-> Resolved`;
  - ghi history;
  - notify manager và requester.
- chặn technician gọi close/reject.

Frontend:

- TECH-003 Task Detail bổ sung action panel:
  - Start Work / Put On Hold / Resume Work / Add Work Log;
  - upload evidence;
  - Mark as Resolved (disabled khi state không hợp lệ, kèm giải thích);
  - hiển thị work log theo thời gian.
- các màn liên quan cập nhật badge status đúng canonical.

### 13.3. Output bắt buộc

- Technician chạy được toàn bộ transition hợp lệ.
- Evidence hiển thị sau khi upload.
- Resolve chuyển state sang `Resolved` đúng chỗ.

### 13.4. Test/kiểm tra hoàn thành

Backend:

- [ ] work log yêu cầu note không rỗng.
- [ ] technician thao tác request không thuộc active assignment -> 403.
- [ ] transition ngoài whitelist -> 422.
- [ ] evidence upload áp đúng policy, vi phạm -> reject batch.
- [ ] resolve từ state khác `InProgress` -> 422.
- [ ] resolve fail bước ghi history -> rollback toàn bộ, state không đổi.
- [ ] technician gọi close/reject -> 403.

Frontend:

- [ ] nút action ẩn/disable theo state hiện tại.
- [ ] disabled nút hiển thị tooltip/lý do rõ.
- [ ] work log list refetch sau add.
- [ ] resolve confirm dialog và feedback đầy đủ.
- [ ] evidence hiển thị caption before/after.

### 13.5. Exit criteria

Demo được: Manager assign -> Technician start work -> add log -> upload evidence -> resolve -> request sang `Resolved`.

---

## 14. Slice 7 - Manager verify/close/reopen

### 14.1. Mục tiêu

Manager đóng request đã Resolved hoặc mở lại khi chưa đạt, với reason bắt buộc và notify parties.

### 14.2. Việc phải làm

Backend:

- `POST /api/v1/manager/requests/:id/close`:
  - guard state = `Resolved`;
  - optional closing note;
  - transition `-> Closed`;
  - ghi history;
  - notify requester + technician.
- `POST /api/v1/manager/requests/:id/reopen`:
  - guard state in (`Resolved`, `Closed`);
  - bắt buộc reason;
  - transition theo baseline:
    - `Resolved -> InProgress`
    - `Closed -> InReview`
  - ghi history;
  - notify parties liên quan.
- chặn employee/technician gọi close/reopen.

Frontend:

- MGR-004 Request Detail bổ sung:
  - Close action (chỉ hiện khi `Resolved`);
  - Reopen action (modal reason bắt buộc);
  - hiển thị closing note / reopen reason trong timeline.
- Employee detail và Technician detail refetch để thấy trạng thái mới.

### 14.3. Output bắt buộc

- Close chỉ đi từ `Resolved`.
- Reopen đi đúng target state theo baseline.
- Employee/Technician thấy cập nhật.

### 14.4. Test/kiểm tra hoàn thành

Backend:

- [ ] close từ state khác `Resolved` -> 422.
- [ ] close thành công ghi `status_history` với actor là manager hiện tại.
- [ ] reopen thiếu reason -> 400.
- [ ] reopen từ `Resolved` -> `InProgress`, từ `Closed` -> `InReview`.
- [ ] technician call close/reopen -> 403.

Frontend:

- [ ] nút Close không xuất hiện với Employee/Technician.
- [ ] Reopen modal không submit khi thiếu reason.
- [ ] sau close/reopen, detail refetch và badge đúng.

### 14.5. Exit criteria

Demo full flow: Submit -> Triage -> Assign -> InProgress -> Resolved -> Close, và nhánh Reopen hoạt động.

---

## 15. Slice 8 - Comments + notifications hardening

### 15.1. Mục tiêu

Biến communication thành usable: comment thread trên request, notification list + unread cho cả 3 role.

### 15.2. Việc phải làm

Backend:

- `GET /api/v1/requests/:id/comments` guard visibility theo role.
- `POST /api/v1/requests/:id/comments` hỗ trợ reply theo `parent_comment_id` cùng request.
- `GET /api/v1/notifications` trả notification của current user, phân trang + filter read/unread.
- `POST /api/v1/notifications/:id/read` mark read 1 item.
- `POST /api/v1/notifications/read-all` mark all read.
- bổ sung event notification ở các slice trước nếu thiếu (create/assign/reassign/resolve/close/reopen/comment).

Frontend:

- Comment thread reusable trong:
  - EMP-003 Request Detail;
  - MGR-004 Request Detail;
  - TECH-003 Task Detail.
- Notification bell + dropdown trong topbar 3 role.
- TECH-004 Notifications Center full page.
- empty/loading/error đầy đủ.

### 15.3. Output bắt buộc

- Comment hoạt động theo đúng visibility rule.
- Notification count chính xác, mark read hoạt động, tránh lệch giữa bell và page.

### 15.4. Test/kiểm tra hoàn thành

Backend:

- [ ] employee không thấy comment của request không phải của mình.
- [ ] technician không thấy/comment được request không thuộc active assignment.
- [ ] manager comment được mọi request hợp lệ.
- [ ] reply có parent khác request -> 400/422.
- [ ] notification list chỉ trả của current user.
- [ ] mark read chỉ update `read_at` của bản ghi thuộc user đó.

Frontend:

- [ ] unread badge cập nhật sau mark read.
- [ ] comment optimistic update rollback khi fail.
- [ ] notification click điều hướng đúng request.

### 15.5. Exit criteria

Communication layer usable end-to-end, không còn notification “chết” ở DB nhưng không thấy UI.

---

## 16. Slice 9 - Dashboard + all requests + technicians + reports

### 16.1. Mục tiêu

Manager có dashboard thật, có list toàn bộ request, quản lý technician ở mức xem, và báo cáo cơ bản.

### 16.2. Việc phải làm

Backend:

- `GET /api/v1/manager/dashboard` trả:
  - count by status;
  - count by priority;
  - overdue count (logic canonical: có `due_at`, quá hạn, chưa terminal);
  - filters: time range, location.
- `GET /api/v1/manager/requests` full list với filter (status/priority/category/location/technician/date range).
- `GET /api/v1/manager/technicians` list + counts task active.
- `GET /api/v1/manager/technicians/:id` profile + task đang xử lý.
- `GET /api/v1/manager/reports` aggregation theo category/priority/workload/technician performance.

Frontend:

- MGR-001 Dashboard với cards, alerts, drill-down.
- MGR-003 All Maintenance Requests.
- MGR-005 Technicians list, MGR-006 Technician Profile.
- MGR-007 Reports cơ bản.
- MGR-008 Settings view-only (chưa edit sâu trong V1 core).

### 16.3. Output bắt buộc

- Dashboard số liệu khớp seed.
- Overdue dùng chung 1 logic với các màn khác.
- Filter đồng bộ giữa dashboard và list.

### 16.4. Test/kiểm tra hoàn thành

Backend:

- [ ] count by status khớp với SQL aggregation thủ công trên seed.
- [ ] overdue count đúng công thức canonical.
- [ ] filter time range/location áp dụng đúng lên từng metric.
- [ ] endpoint chỉ cho Manager.

Frontend:

- [ ] số liệu dashboard = số liệu drill-down list.
- [ ] empty state khi filter không ra kết quả.
- [ ] loading skeleton cho cards và charts.

### 16.5. Exit criteria

Manager có bức tranh vận hành thật, không còn mock.

---

## 17. Slice 10 - Hardening + demo readiness

### 17.1. Mục tiêu

Đưa hệ thống từ “chạy được” sang “demo được, nộp được, maintain được”.

### 17.2. Việc phải làm

Chất lượng:

- sweep loading/empty/error cho mọi màn chính;
- a11y baseline: focus ring, accessible name, error text, label thật;
- responsive baseline theo rule safe fallback;
- xóa dead code, console log thừa;
- kiểm tra không còn raw enum rò ra UI.

Hiệu năng/NFR:

- seed ~200 request để đo dashboard/list;
- thêm index còn thiếu nếu phát hiện query chậm;
- kiểm tra upload ổn định với file gần sát limit.

Tài liệu:

- README final;
- setup guide final;
- API spec final (`docs/api/openapi.yaml`);
- test report;
- demo script;
- decision log rà soát.

Demo:

- seed demo dataset có đủ request ở mọi trạng thái chính;
- tài khoản demo 3 role;
- `reset-demo` script.

### 17.3. Test/kiểm tra hoàn thành

- [ ] Lint/type-check/test pass.
- [ ] CI xanh trên nhánh demo.
- [ ] Demo chạy toàn bộ scenario dưới đây không cần sửa tay DB.
- [ ] Screenshot/video evidence cho các màn chính lưu ở `docs/demo/`.

### 17.4. Exit criteria

Build đủ ổn để demo live, nộp bài, bàn giao repo cho người khác đọc hiểu.

---

## 18. Scope de-prioritization (khi thiếu thời gian)

### 18.1. Không được cắt

- Auth + RBAC end-to-end.
- Create request.
- Triage + reject.
- Assign + reassign.
- Technician status + work log + evidence.
- Resolve.
- Close.
- Status history và assignment history.
- Dashboard baseline (count by status, priority, overdue).

### 18.2. Có thể tối giản

- Reports nâng cao (chỉ giữ cơ bản).
- Settings (view-only, bỏ edit sâu).
- Profile editing sâu.
- Responsive polish sâu.
- Animation/UX vi mô.
- Comment UI phức tạp (thread lồng nhiều tầng).

### 18.3. Cấm đơn giản hóa sai logic

- Không bỏ status history.
- Không bỏ assignment history.
- Không bỏ validation server-side.
- Không cho Technician close.
- Không hard-code dashboard values.
- Không bỏ RBAC ở backend.

---

## 19. Risk register

| # | Rủi ro | Mức | Tác động | Mitigation |
|---|---|---|---|---|
| R1 | Seed/status legacy lệch canonical | Cao | FE/BE map sai, test không đúng | S1 bắt buộc regenerate seeds theo baseline, xóa/đánh dấu file legacy |
| R2 | Quyết định auth/ORM bị trì hoãn | Cao | Chặn toàn bộ slice sau | Bắt buộc khóa trong S0 bằng decision note |
| R3 | Upload policy lệch giữa FE và BE | Trung | Lỗi UX và security | Chia sẻ constants từ 1 nguồn qua shared types hoặc env |
| R4 | Mất đồng bộ enum UI vs backend | Trung | UI hiển thị sai trạng thái | Rule: không render raw enum; 1 mapping center |
| R5 | Transaction reassign không rollback đúng | Cao | Hai assignment cùng active | Viết test concurrent + guard DB-level |
| R6 | Notification “chết” | Trung | Event raise mà user không thấy | Scaffolding từ S2, UI hardening ở S8 |
| R7 | Overdue logic lệch giữa dashboard và list | Trung | Số liệu không khớp | 1 helper tính overdue dùng chung FE + BE |
| R8 | Solo dev burnout/trượt tiến độ | Trung | Không demo được | Chia task <= 1-2 ngày, kết thúc mỗi ngày có commit chạy được |
| R9 | Tên Figma lệch enum canonical | Thấp | Dev tưởng phải tạo enum mới | Mapping table trong baseline (đã có) |
| R10 | CI không chạy lâu -> lỗi tích tụ | Trung | PR cuối bị dồn lỗi | CI bật từ S1, mỗi slice phải xanh trước khi sang slice kế |
| R11 | Nhầm `Project/Frontend/Admin/` là FE production | Cao | Code lẫn giữa prototype và production, phá folder structure | Reorg sang `docs/reference-prototype/` hoặc quy ước rõ trong Section 5A; CI check `import` không chạm reference |
| R12 | Copy CSS/JS từ Admin HTML vào FE thật | Trung | Lệch design tokens, khó maintain | Rule: rebuild UI bằng component baseline; không copy nguyên block |
| R13 | Dev seed prototype CSV vào DB thật | Cao | Lệch canonical status/role, kéo sai toàn hệ thống | Seed pipeline đọc từ source-of-truth trong migration, không đọc `Project/database/*.csv` |
| R14 | Self-register leak role MANAGER | Cao | Leo thang đặc quyền, phá RBAC toàn hệ thống | `requestedRole` whitelist ở validation + test backend chặn role MANAGER ở public register-request; RBAC rule ở S2.5 |
| R15 | Manager approval bottleneck / request tồn đọng | Trung | User chờ lâu, mất trust | Manager list có filter pending + sort theo `created_at`; SLA duyệt nội bộ (ví dụ 24h); cân nhắc thêm notification email ở slice tương lai |
| R16 | Race condition khi approve (username/email bị chiếm giữa lúc pending) | Trung | Tạo user trùng hoặc fail không rollback | Re-check duplicate trong transaction approve; rollback transaction nếu vi phạm; test concurrent approve + new user creation |
| R17 | Password plain text rò rỉ ở `registration_requests` | Cao | Lộ credential, vi phạm bảo mật | Bắt buộc hash bcrypt khi tạo request; test kiểm tra DB không chứa plain; không log password ở bất kỳ layer nào |

---

## 20. Effort estimate (định hướng, không phải cam kết)

Đơn vị: session làm việc 3-4 giờ cho solo dev.

| Slice | Ước lượng | Ghi chú |
|---|---|---|
| S0 Kickoff freeze | 1-2 sessions | |
| S1 Platform foundation | 5-7 sessions | +1 vì bao gồm legacy audit + mapping docs |
| S2 Auth end-to-end | 3-4 sessions | |
| S2.5 Account onboarding via manager approval | 2-3 sessions | Migration mới + 5 endpoint + 2 trang FE + e2e |
| S3 Employee submit + track | 4-6 sessions | |
| S4 Manager triage + reject | 3-4 sessions | |
| S5 Assign + reassign + technician read | 4-5 sessions | |
| S6 Technician execute + resolve | 4-5 sessions | |
| S7 Manager verify/close/reopen | 2-3 sessions | |
| S8 Comments + notifications hardening | 3-4 sessions | |
| S9 Dashboard + all requests + reports | 4-5 sessions | Có thể giảm nhẹ do Admin HTML giúp có reference layout |
| S10 Hardening + demo readiness | 3-5 sessions | |

Tổng ước lượng: ~38-55 sessions (đã tính S2.5). Nếu 1 session/ngày, rơi vào khoảng 8-11 tuần cho solo dev.

Ghi chú: phần audit ở S1 không phát sinh rủi ro lớn nếu làm sớm, nhưng nếu bỏ qua sẽ **nhân đôi chi phí ở S3-S9** khi dev phát hiện mapping lệch giữa lúc code.

---

## 21. Definition of Done (solo dev adapted)

Một slice chỉ được coi là Done khi thỏa tất cả:

1. Code chạy local thành công (FE + BE + DB).
2. Migration/seed đã update nếu có schema/data impact.
3. API spec (openapi) đã update nếu có endpoint mới/đổi.
4. Không vi phạm baseline (status set, RBAC, invariants).
5. Có test/checklist evidence cho các case chính trong slice.
6. Lint/type-check/test pass.
7. CI pass trên nhánh slice.
8. Đã self-review theo checklist ở mục 22.
9. Có commit message rõ theo Conventional Commits.
10. Không còn TODO blocker trong slice.

---

## 22. Self-review checklist (per slice)

### 22.1. Logic

- [ ] Bám đúng baseline, không tự phát minh workflow/enum.
- [ ] Không vi phạm RBAC.
- [ ] Không vi phạm invariants (1 active assignment, history bắt buộc, Close chỉ từ Resolved, v.v.).

### 22.2. Data

- [ ] Migration/seed đầy đủ.
- [ ] Status history ghi đúng trong cùng transaction.
- [ ] Assignment history đầy đủ khi reassign.

### 22.3. API

- [ ] Request/response đúng spec.
- [ ] HTTP status dùng đúng nghĩa.
- [ ] Error envelope thống nhất.
- [ ] Validate server-side.

### 22.4. Frontend

- [ ] Loading/empty/error/success state đủ.
- [ ] Không render raw enum.
- [ ] Không gọi API trực tiếp trong page component.
- [ ] Không hard-code master data.
- [ ] Dùng shared mapping/token.

### 22.5. Delivery

- [ ] Demo được slice độc lập.
- [ ] Có test/checklist evidence.
- [ ] Docs/spec cần update đã update.
- [ ] Screenshot đính trong decision log hoặc `docs/demo/` nếu slice đụng UI.

---

## 23. Decision log workflow

### 23.1. Khi nào cần decision note

Bất kỳ khi nào phát sinh thay đổi ảnh hưởng:

- workflow/status/transition;
- RBAC;
- API contract dùng ở nhiều slice;
- folder structure;
- auth model;
- upload policy;
- tech stack.

### 23.2. Format

File: `Project/docs/decisions/YYYY-MM-DD-<topic>.md`

Nội dung tối thiểu:

- Context
- Options considered
- Decision
- Impact
- Files/modules affected
- Status (proposed/accepted/superseded)

### 23.3. Template

Được tạo ở S0 tại `Project/docs/decisions/_template.md`.

---

## 24. Test tooling baseline

- Backend unit: Jest, colocate `*.spec.ts` gần source.
- Backend e2e: Jest + supertest, ở `backend/test/e2e/`.
- Frontend unit: Vitest + Testing Library, colocate `*.test.tsx`.
- Frontend e2e: Playwright, ở `frontend/tests/e2e/` với tối thiểu 3 kịch bản:
  - Flow full (Submit -> Assign -> Resolve -> Close).
  - Reassign.
  - Permission isolation.
- Coverage target không bắt buộc số cứng, nhưng phải cover các business-critical path đã liệt kê trong từng slice.

---

## 25. Seed reset strategy

### 25.1. Canonical seeds (bắt buộc có ở S1)

- `roles`: Employee, Technician, Manager (role_code chuẩn `EMPLOYEE`, `TECHNICIAN`, `MANAGER`).
- `request_statuses`: 8 trạng thái canonical theo baseline, kèm `display_order` và `is_terminal`.
- `priority_levels`: Critical/High/Medium/Low/Planned (theo CSV hiện có, nhưng seed lại đúng schema SQL).
- `request_categories`: theo CSV hiện có (IT, HVAC, Electrical, Plumbing, ...).
- `locations`: tối thiểu 5-10 sample thật, không phụ thuộc CSV cũ.

### 25.2. Demo seeds (bắt buộc có ở S10)

- Account strategy theo policy mục 3.5:
  - **Manager**: 1 account seed trực tiếp (dev/test). Production provision qua kênh admin nội bộ.
  - **Employee/Technician**: seed ở mức "đã được approve" để demo các slice sau (S3-S9) chạy được ngay, **không** đi qua runtime flow register-request. Nhưng giữ 2-3 registration request ở status `PendingApproval` và `Rejected` trong demo dataset để manager demo luồng review.
- ~20-30 request rải đều ở các status.
- Ít nhất:
  - 1 request ở mỗi trạng thái canonical;
  - 1 request có reassign history;
  - 1 request reopen sau khi close;
  - 1 request rejected với reason;
  - 1 registration request pending + 1 rejected (với reason) để demo S2.5.

### 25.3. Legacy-to-canonical mapping (tham chiếu nhanh)

Bảng này là phần copy từ `docs/audit/legacy-to-canonical-mapping.md` để tiện cho dev khi seed.

**Roles:**

| Legacy (`Project/database/roles.csv`) | Canonical |
|---|---|
| `ADMIN` | Không map - loại bỏ khỏi V1 (không có role này trong scope) |
| `TECHNICIAN` | `TECHNICIAN` |
| `EMPLOYEE` | `EMPLOYEE` |
| (thiếu) | **Thêm mới** `MANAGER` |

**Statuses:**

| Legacy label | Canonical code | Ghi chú |
|---|---|---|
| `Open` | `Submitted` | trạng thái khởi tạo |
| `Triaged` | `InReview` | sau manager review |
| `Assigned` | `Assigned` | đã giao technician |
| `In Progress` | `InProgress` | đang xử lý |
| `On Hold` | `OnHold` | tạm dừng |
| `Waiting Parts` | `OnHold` | map về OnHold, dùng note để chỉ định lý do |
| `Resolved` | `Resolved` | technician báo xong |
| `Closed` | `Closed` | manager verify + close |
| `Rejected` | `Rejected` | bị từ chối |
| `New` (trong Admin HTML) | `Submitted` | chỉ là label UI |
| `Completed` (trong Admin HTML) | `Resolved` hoặc `Closed` | tùy ngữ cảnh; không dùng làm enum |

**Priority (gần khớp, chỉ cần seed lại đúng schema):**

| Legacy | Canonical |
|---|---|
| `CRIT` Critical | `Critical` |
| `HIGH` High | `High` |
| `MED` Medium | `Medium` |
| `LOW` Low | `Low` |
| `PLAN` Planned | `Planned` |

### 25.4. Legacy cleanup

- Đánh dấu các CSV hiện có trong `Project/database/` không đúng canonical là **reference-only**.
- Không dùng cho migration/seed chính thức của backend.
- Giữ nguyên trong repo (không xóa) để tham chiếu khi audit/debug, nhưng không import vào production code.
- Tham chiếu `Project/docs/audit/legacy-to-canonical-mapping.md` là canonical mapping file duy nhất.

### 25.5. Frontend prototype handling

- `Project/Frontend/Admin/` **không** phải là frontend production.
- Frontend production sẽ được khởi tạo mới ở `frontend/` theo `office-building-maintenance-folder-structure.md`.
- Khi build Manager screens ở S4-S9, dev dùng:
  - Figma PDF (`Project/Figma/Manager.pdf`) là **source of truth về design**;
  - `Project/Frontend/Admin/*.html` là **reference phụ** (navigation pattern, layout hint) khi Figma thiếu chi tiết;
  - canonical label đã map tại 25.3 cho status/priority.
- Không được copy-paste CSS/JS từ Admin HTML vào frontend production; rebuild bằng design tokens và component baseline đã dựng ở S1.

---

## 26. Kịch bản test cuối dự án

Trước khi đóng dự án, bắt buộc pass bộ sau:

### 26.1. Auth / RBAC

- [ ] 3 role login pass.
- [ ] Wrong password fail.
- [ ] Inactive fail.
- [ ] Cross-role endpoint access bị chặn.
- [ ] Public `POST /auth/register-request` chấp nhận role Employee/Technician, reject role Manager (422).
- [ ] Duplicate username/email (ở `users` hoặc pending request) -> 409.
- [ ] Manager approve pending request -> user mới login ngay được.
- [ ] Manager reject pending request -> user không login được, reason lưu đủ.
- [ ] Employee/Technician gọi `/manager/registration-requests/*` -> 403.
- [ ] Password ở bảng `registration_requests` luôn là bcrypt hash, không plain text.

### 26.2. Employee

- [ ] Create request không attachment.
- [ ] Create request 1-3 file hợp lệ.
- [ ] Create request file sai rule bị reject.
- [ ] My Requests filter đúng.
- [ ] Employee A không xem được request Employee B.

### 26.3. Manager

- [ ] Triage thành công.
- [ ] Reject thành công với reason.
- [ ] Assign thành công.
- [ ] Reassign giữ history.
- [ ] Close thành công từ Resolved.
- [ ] Reopen từ Resolved về InProgress, từ Closed về InReview.

### 26.4. Technician

- [ ] Chỉ thấy task active assigned.
- [ ] Add work log thành công.
- [ ] Assigned -> InProgress -> OnHold -> InProgress hợp lệ.
- [ ] Evidence upload hợp lệ, vi phạm rule bị reject.
- [ ] Resolve thành công.
- [ ] Không thể close/reject.

### 26.5. Data integrity

- [ ] Mọi state change có status history.
- [ ] Reassign giữ cả assignment cũ và mới.
- [ ] Close/reject/reopen có note/reason đúng.
- [ ] Attachments có uploader metadata.
- [ ] Không có 2 assignment active cùng request.

### 26.6. Dashboard / notifications / comments

- [ ] Dashboard count theo status/priority đúng seed.
- [ ] Overdue count đúng công thức.
- [ ] Notification đúng recipient.
- [ ] Comment visibility đúng theo role và request access.

---

## 27. Kết luận thực thi

Nguyên tắc ngắn:

1. Mỗi slice là một bước demo được.
2. Không mở lại quyết định baseline khi đang code slice.
3. Notification và mapping enum được scaffolding sớm, tránh sửa contract về sau.
4. Khi thiếu thời gian, cắt nice-to-have, không cắt invariant.
5. Self-review + decision log thay cho 2-dev review vì project này solo.

Quy tắc quan trọng nhất:

> **Chỉ chuyển sang slice tiếp theo khi slice hiện tại đã có bằng chứng demo end-to-end và test/checklist evidence rõ ràng.**
