# Decision Note: Account Onboarding Policy

Date: 2026-04-25  
Author: Solo dev  
Status: `accepted`  
Supersedes: —  
Superseded by: —

Related notes:

- `2026-04-23-auth-mode.md` (JWT stateless + HttpOnly refresh cookie + Active-only login).

---

## Context

Sau khi S2 (Auth end-to-end) hoàn thành, hệ thống chỉ có 4 endpoint auth: `login`, `logout`, `refresh`, `me`. Tài khoản hiện được tạo qua seed (`employee.demo`, `technician.demo`, `manager.demo`). Cần quyết định **chính thức** cách người dùng thật có tài khoản trong hệ thống production.

Ràng buộc nghiệp vụ:

1. Đây là nội bộ toà nhà văn phòng, không phải dịch vụ public.
2. Role `MANAGER` có quyền rất rộng (triage, assign, close, reopen, reject registration, v.v.) — không thể để user tự gán role này.
3. Employee/Technician là end-user thường, không muốn bắt họ liên hệ IT mỗi lần cần tạo account -> cần UX nhẹ hơn seed thủ công.
4. Cần audit rõ ai được cấp tài khoản, ai duyệt, khi nào.
5. Chỉ account `Active` mới login được (đã chốt ở S2 `AuthService.validateCredentials`).

Áp lực:

- Phải chốt trước khi code S2.5 (đang là prerequisite của S3).
- Không được phá vỡ baseline RBAC và workflow đã chốt.

---

## Options considered

### Option A: Open self-register -> tự động Active

- Pros:
  - UX tốt nhất, không cần manager can thiệp.
  - Implementation đơn giản nhất: 1 endpoint `POST /auth/register`.
- Cons:
  - **Lỗ hổng nghiêm trọng**: user có thể gửi `role='MANAGER'` và leo quyền nếu validation layer sơ hở.
  - Không kiểm soát được ai được vào hệ thống — không phù hợp với nội bộ công ty.
  - Không có audit về cấp tài khoản.

### Option B: Register request + manager approval (hybrid)

- Pros:
  - User tự khởi tạo, không bắt manager điền thay.
  - Manager giữ quyền gatekeeping.
  - Có audit (reviewed_by, reviewed_at, rejection_reason).
  - RBAC rõ ràng: role MANAGER bị cấm ở endpoint public.
- Cons:
  - Thêm bảng mới + 5 endpoint + 2 trang FE -> khoảng 2-3 sessions công sức.
  - Có nguy cơ bottleneck nếu manager không duyệt kịp -> mitigate bằng SLA nội bộ.

### Option C: Không có public register, manager tạo trực tiếp qua UI

- Pros:
  - Kiểm soát chặt tuyệt đối.
  - Không cần bảng mới, chỉ cần UI CRUD user cho manager.
- Cons:
  - Manager phải nhập thay toàn bộ thông tin (fullname/email/phone/department/password tạm) -> phiền.
  - User phải đổi password lần đầu -> thêm 1 flow "first-login password change".
  - Tổng effort không nhỏ hơn Option B nhưng UX kém hơn.

**Kết luận: chọn Option B.** Lý do: cân bằng giữa UX và kiểm soát, có audit trail, giữ nguyên nguyên tắc "Chỉ Active mới login" ở S2 mà không cần sửa.

---

## Decision

### 1. Phạm vi áp dụng cho từng role

| Role | Cách tạo account dev/test | Cách tạo account production |
|---|---|---|
| `EMPLOYEE` | Có thể seed để test S3-S9; chính thức đi qua flow approval | Qua public `register-request` + manager approve |
| `TECHNICIAN` | Có thể seed để test S3-S9; chính thức đi qua flow approval | Qua public `register-request` + manager approve |
| `MANAGER` | Seed trực tiếp (đã có `manager.demo` từ S2) | Qua kênh admin nội bộ: seed script, internal admin API, hoặc DBA provision. **Không** qua public register |

### 2. Lifecycle của một register-request

```
          POST /auth/register-request
Guest --------------------------------> (record 'PendingApproval')
                                         |
                                         |  Manager review
                                         |
              +--------------------------+----------------------+
              |                                                 |
              v                                                 v
    POST /manager/.../approve                        POST /manager/.../reject
    (transactional)                                  (reason required)
              |                                                 |
              v                                                 v
 INSERT user(role, Active)                          UPDATE request SET status='Rejected',
 UPDATE request SET status='Approved'                           rejection_reason, reviewed_by/at
              |                                                 |
              v                                                 v
   User login OK via /auth/login                   User không login được
```

State của `registration_requests`: `PendingApproval` -> `Approved` | `Rejected`. Không cho phép quay về `PendingApproval` sau khi đã Approved/Rejected.

### 3. Ai được approve/reject

Chỉ `MANAGER`. Áp dụng `@Roles('MANAGER')` trên toàn bộ endpoint `/api/v1/manager/registration-requests/*`. Không có "super admin" trong V1.

### 4. Role whitelist khi register-request

```
requestedRole ∈ { EMPLOYEE, TECHNICIAN }
```

Nếu body gửi `MANAGER` (hoặc bất kỳ giá trị khác whitelist) -> trả 422 với `error.details.field='requestedRole'`. Đây là defense-in-depth: cần check ở cả DTO validator và service layer trước khi persist.

### 5. Duplicate rule

Không chấp nhận request mới nếu:

- `username` đang tồn tại trong `users`, hoặc
- `email` đang tồn tại trong `users`, hoặc
- `username`/`email` đang có 1 record `PendingApproval` khác trong `registration_requests`.

Response: HTTP 409 với `error.details = { field: 'username' | 'email' }` để FE render đúng chỗ.

Request `Rejected` cũ **không chặn** resubmit cùng email/username -> user có thể đăng ký lại sau khi bị từ chối.

### 6. Password storage

- Password do user nhập ở register-request được **hash bằng bcrypt ngay khi tạo request** (cùng cost factor như `users`).
- Cột lưu: `registration_requests.password_hash` (NOT NULL).
- Khi approve: copy nguyên `password_hash` sang `users.password_hash`. **Không** re-hash (vì đã là bcrypt).
- **Không** log plain password ở bất kỳ layer nào (controller, service, validation error).
- **Không** trả `password_hash` ra response của bất kỳ endpoint manager nào.

### 7. Approve transaction (bắt buộc)

Trong 1 transaction duy nhất:

1. Re-check duplicate `username`/`email` ở `users` (phòng race condition với request khác vừa được approve).
2. Nếu duplicate -> rollback, trả 409, giữ request ở `PendingApproval`.
3. `INSERT` row mới vào `users` với:
   - `role_id` map từ `requested_role_code`.
   - `password_hash` copy từ request.
   - `account_status = 'Active'`.
   - `username`, `email`, `full_name` copy từ request.
4. `UPDATE` `registration_requests` -> `status='Approved'`, `reviewed_by_user_id`, `reviewed_at=NOW()`.

Nếu bất kỳ bước nào fail -> rollback toàn bộ, user không được tạo, request vẫn ở `PendingApproval`.

### 8. Reject rule

- `reason` bắt buộc, non-empty (tối thiểu 10 ký tự là khuyến nghị, nhưng không cứng hoá trong policy).
- `UPDATE` `registration_requests` -> `status='Rejected'`, `rejection_reason`, `reviewed_by_user_id`, `reviewed_at=NOW()`.
- Không tạo user. Không notify guest trong V1 (chưa có kênh email). Nếu cần thông báo -> slice tương lai.

### 9. Notification integration (best-effort)

- Khi tạo register-request: `NotificationService.create(recipientUserId=<mỗi manager active>, type='REGISTRATION_REQUEST_CREATED', ...)`.
- Khi approve: `NotificationService.create(recipientUserId=<user mới>, type='ACCOUNT_APPROVED', ...)` để slice S8 có sẵn data hiển thị.
- Notify là best-effort: không rollback business transaction nếu notify fail.

### 10. Login rule (giữ nguyên từ S2)

`AuthService.validateCredentials` đã reject `account_status != 'Active'`. Vì user chỉ được tạo ở `users` khi approve, nên:

- `PendingApproval` -> chưa có row ở `users` -> login trả 401 "Invalid credentials".
- `Rejected` -> chưa có row ở `users` -> login trả 401 "Invalid credentials".
- `Approved` -> row ở `users` với `Active` -> login OK.

Không cần sửa `AuthService`.

---

## API contract (chốt ở đây để S2.5 implement 1:1)

### Public

**`POST /api/v1/auth/register-request`**

Request:

```json
{
  "fullName": "Nguyen Van A",
  "username": "nguyenvana",
  "email": "a.nguyen@facilityos.local",
  "password": "StrongPassword123!",
  "phone": "0901234567",
  "department": "Finance",
  "requestedRole": "EMPLOYEE"
}
```

Response `201`:

```json
{
  "success": true,
  "data": {
    "id": "42",
    "status": "PendingApproval",
    "createdAt": "2026-04-25T09:30:00Z"
  }
}
```

Errors:

- `400/422` validation (including `requestedRole` ngoài whitelist).
- `409` duplicate username/email, `error.details.field`.

### Manager (role=MANAGER, auth required)

- `GET /api/v1/manager/registration-requests?status=PendingApproval&search=&page=1&pageSize=20`
- `GET /api/v1/manager/registration-requests/:id`
- `POST /api/v1/manager/registration-requests/:id/approve`
- `POST /api/v1/manager/registration-requests/:id/reject` — body `{ "reason": "..." }`

Tất cả response envelope chuẩn. Tất cả đều ẩn `password_hash` khỏi body.

---

## Database schema (chốt tối thiểu cho S2.5)

Bảng `registration_requests`:

| Cột | Kiểu | Constraint |
|---|---|---|
| `id` | `BIGINT AUTO_INCREMENT` | PK |
| `full_name` | `VARCHAR(150)` | NOT NULL |
| `username` | `VARCHAR(64)` | NOT NULL, INDEX |
| `email` | `VARCHAR(150)` | NOT NULL, INDEX |
| `phone` | `VARCHAR(32)` | NULL |
| `department` | `VARCHAR(100)` | NULL |
| `requested_role_code` | `VARCHAR(32)` | NOT NULL, CHECK in (`EMPLOYEE`,`TECHNICIAN`) |
| `password_hash` | `VARCHAR(255)` | NOT NULL |
| `status` | `VARCHAR(32)` | NOT NULL, default `PendingApproval`, INDEX |
| `rejection_reason` | `TEXT` | NULL |
| `reviewed_by_user_id` | `BIGINT` | NULL, FK -> `users.id` |
| `reviewed_at` | `DATETIME` | NULL |
| `created_at` | `DATETIME` | NOT NULL, default NOW |
| `updated_at` | `DATETIME` | NOT NULL, auto-update |

**Chủ ý không đặt UNIQUE** trên `username`/`email` ở bảng này (cho phép resubmit sau `Rejected`). Uniqueness enforce ở application layer theo rule mục 5.

---

## Impact

- **S2**: không thay đổi code đã merge. Nhưng note chuyển tiếp ở S2.6 (plan) bắt buộc.
- **S2.5**: triển khai toàn bộ theo decision này.
- **S3**: có thể giả định Employee/Technician được tạo qua approval flow; seed demo vẫn chạy được để phục vụ test nội bộ.
- **S8 (Notifications)**: thêm 2 notification type mới `REGISTRATION_REQUEST_CREATED`, `ACCOUNT_APPROVED`. Chỉ cần thêm vào enum/constant, logic persistence đã có sẵn từ S2.
- **S10 (Demo)**: demo dataset phải có ít nhất 1 `PendingApproval` + 1 `Rejected` register-request để manager demo luồng.

---

## Files / modules affected

Backend (tạo mới trong S2.5):

- `apps/backend/prisma/migrations/<timestamp>_add_registration_requests/`
- `apps/backend/prisma/schema.prisma` — thêm model `RegistrationRequest`.
- `apps/backend/prisma/seed.ts` — seed 2 pending request mẫu.
- `apps/backend/src/modules/registration-requests/` (module mới):
  - `registration-requests.module.ts`
  - `registration-requests.controller.ts` (public `/auth/register-request` + manager `/manager/registration-requests/*`)
  - `registration-requests.service.ts`
  - `dto/register-request.dto.ts`
  - `dto/reject-registration-request.dto.ts`
  - `dto/registration-request-response.dto.ts`
- `apps/backend/src/modules/auth/auth.module.ts` — đăng ký controller public route `register-request` qua decorator `@Public()`.
- `apps/backend/src/modules/notifications/` — thêm type constant mới (không sửa logic).

Frontend (tạo mới trong S2.5):

- `apps/frontend/src/pages/auth/register-request-page.tsx`
- `apps/frontend/src/pages/auth/register-request-success-page.tsx` (hoặc state nội bộ trong page trên)
- `apps/frontend/src/pages/manager/registration-requests-page.tsx`
- `apps/frontend/src/pages/manager/registration-request-detail-page.tsx`
- `apps/frontend/src/features/registration/` (feature module mới):
  - `api/registration.api.ts`
  - `hooks/use-register-request.ts`
  - `hooks/use-pending-registrations.ts`
  - `hooks/use-approve-registration.ts`
  - `hooks/use-reject-registration.ts`
  - `components/register-request-form.tsx`
  - `components/registration-request-list.tsx`
  - `components/approve-action.tsx`
  - `components/reject-modal.tsx`
  - `validation/register-request.schema.ts`
  - `types/registration.types.ts`
- `apps/frontend/src/app/router/index.tsx` — thêm 2 route: `/register-request` (public), `/manager/registration-requests` (manager guard).
- `apps/frontend/src/features/auth/components/login-form.tsx` — thêm link sang `/register-request`.
- `apps/frontend/src/shared/constants/role-navigation.ts` — thêm menu item `Registration Requests` cho manager.

Docs (tạo/update trong S2.5):

- `Project/docs/api/auth.md` — thêm section `POST /auth/register-request`.
- `Project/docs/api/manager-registration-requests.md` (mới) — 4 endpoint manager.
- `Project/docs/testing/s2.5-close-out-checklist.md` (mới) — checklist S2.5.
- `Project/README.md` — thêm ghi chú public register-request + luồng approval.

---

## Review notes

- Trade-off chấp nhận:
  - Manager bottleneck: chấp nhận ở V1. SLA nội bộ 24h. Nếu thực tế nghẽn, cân nhắc "duyệt hàng loạt" hoặc email auto-notify guest ở slice tương lai.
  - Không có email xác thực email công ty: chấp nhận vì hệ thống nội bộ, IT có thể kiểm tra email bằng domain match khi review. Nếu mở rộng public, phải thêm email verification flow.
- Cần monitor:
  - Tỉ lệ reject, thời gian trung bình từ `PendingApproval` -> `Approved|Rejected` — có thể thêm vào dashboard S9 nếu còn thời gian.
  - Bug race condition ở approve: test concurrent approve cùng lúc với register mới cùng email/username.
- Điểm có thể thay đổi sau:
  - Upgrade lên self-service "reset password" thay vì bắt user chờ manager tạo lại khi quên pass (ngoài scope V1).
  - Thêm role `ADMIN` riêng cho người provision Manager (hiện tại hợp nhất vào DBA/seed script).
  - Thêm "first-login change password" nếu policy security của công ty yêu cầu.
- Không được thay đổi mà chưa tạo decision note kế tiếp:
  - Cho phép public register role `MANAGER`.
  - Bỏ manager approval (tự động Active).
  - Cho phép role khác ngoài MANAGER approve/reject.
  - Lưu plain password ở bất kỳ bảng nào.
