# Knowledge Baseline (Canonical)
## Office Building Maintenance & Repair Request Management System

Version: 1.7
Date: 2026-05-01
Applies to: toàn bộ implementation trong `Project/`

Changelog:
- v1.7 (2026-05-01): Add S8 comments, notification API, `COMMENT_ADDED`, `REQUEST_TRIAGED` hardening, role-based notification routing, and TECH-004 notifications center.
- v1.6 (2026-04-30): Add S7 manager close/reopen endpoints, close assignment deactivation, reopen semantics, frontend verification permissions, and integration test baseline.
- v1.5 (2026-04-30): Add S6 technician execution endpoints, work log/evidence resolve policy, frontend permissions, notification types, and integration test baselines.
- v1.4 (2026-04-30): Add S5 assignment/reassignment vocabulary, technician read endpoints, notification types, and integration test baselines.
- v1.3 (2026-04-28): Add S4 Manager triage/reject API vocabulary, due date and reject reason semantics, and integration test baselines for triage/reject.
- v1.2 (2026-04-25): Add S3 ticket number, attachment storage adapter, and Employee submit/track API details.
- v1.1 (2026-04-25): Bổ sung account onboarding policy (S2.5), cập nhật RBAC/data model/routes/invariants.

---

## 1) Mục đích tài liệu

Tài liệu này là **nguồn chuẩn để code** cho dự án. Mọi quyết định implementation về:

- workflow;
- RBAC;
- status transition;
- naming;
- data model;
- route/screen;
- mapping UI <-> enum;
- validation/upload policy

phải bám theo baseline này để tránh lệch giữa Proposal, Use Case, ERD, Rules và Figma.

---

## 2) Source of truth và thứ tự ưu tiên

Khi có mâu thuẫn tài liệu, ưu tiên theo thứ tự:

1. `Proposal.pdf` (scope, mục tiêu, business intent).
2. `UseCaseDescription.pdf` (main flow, alternative flow, guard conditions).
3. API spec (khi được tạo/chốt trong codebase).
4. `ERD_Content.pdf` + schema SQL (`Project/data_modeling.sql`).
5. `Project/Rules/working-agreement-office-building-maintenance.md`.
6. `Project/Rules/office-building-maintenance-folder-structure.md`.
7. Figma PDFs trong `Project/Figma/`.
8. `Project/Rules/frontend-working-rules-office-building-maintenance.md`.

Nguyên tắc:  
**Figma là source of truth cho UI layout/interaction placement, nhưng không phải source of truth cho canonical enum/business rule.**

---

## 3) Scope V1 chuẩn hóa

### In-scope (MUST)

1. Authentication + RBAC cho 3 role.
2. Account onboarding: public register-request (Employee/Technician) + manager approval.
3. Employee: create request, my requests, request detail/progress.
4. Manager: triage, assign/reassign, verify/close, dashboard cơ bản, approve/reject register-request.
5. Technician: assigned requests, update status + work log, evidence upload, resolve.
6. Core comments.
7. Core notifications.
8. Status history + assignment history đầy đủ.

### Out-of-scope (V1)

1. Payment/procurement/accounting integration.
2. Booking non-maintenance services.
3. SSO/IoT/BMS/SMS/Email gateway integration production-grade.
4. Advanced reports beyond required dashboard baseline.

---

## 4) Canonical vocabulary

Dùng thống nhất các thuật ngữ sau trong code/domain:

- `request` (display có thể dùng `ticket`).
- `requester` hoặc `employee`.
- `technician`.
- `manager`.
- `current_status`.
- `status_history`.
- `reported_category` / `reported_priority`.
- `category` / `priority` (sau triage).
- `request_assignments`.
- `work_logs`.
- `work_log` (technician progress note tied to an assignment).
- `evidence` (technician uploaded proof image stored as `request_attachment` with `TECHNICIAN_EVIDENCE_*` type).
- `completion_note` (technician resolve note stored in `status_history.note` and mirrored into the resolve work log).
- `ticket_no` (display request number, format `REQ-YYYY-NNNNNN`).
- `triage` (Manager action that normalizes category/priority/due_at and moves `Submitted -> InReview`).
- `reject_reason` (stored in `status_history.note` for Manager reject actions).
- `due_at` (Manager-owned target completion timestamp set during triage).
- `attachment` / `request_attachment` (request evidence file metadata).
- `registration_request` (yêu cầu đăng ký tài khoản, chưa phải user).
- `assign` (Manager first assignment from `InReview` to `Assigned`).
- `reassign` (Manager closes current assignment and creates a new active assignment).
- `active_assignment` (the current `request_assignments` row with `is_active=true` for a request).
- `eligible_technician` (active user with role `TECHNICIAN`, sorted by active workload for Manager selection).

Không mix tùy ý: `issue`, `job`, `staff`, `admin` (khi không đúng nghĩa nghiệp vụ).

---

## 5) Canonical RBAC matrix

### Employee

- Được:
  - đăng nhập/đăng xuất;
  - tạo request;
  - xem list/detail request của chính mình;
  - theo dõi history/comment/attachments được phép;
  - bổ sung comment theo policy.
- Không được:
  - triage/assign/reassign;
  - đổi trạng thái vận hành kỹ thuật;
  - close ticket theo luồng chuẩn V1.

### Technician

- Được:
  - xem request có **active assignment** cho mình;
  - update progress status hợp lệ;
  - thêm work log;
  - upload evidence;
  - mark resolved.
- Không được:
  - close;
  - reject;
  - thao tác request không thuộc active assignment.

### Manager

- Được:
  - xem toàn bộ request;
  - triage/reject;
  - assign/reassign;
  - verify resolution, close, reopen;
  - xem dashboard/reports V1;
  - quản trị master data/settings (theo scope UI);
  - approve/reject register-request (Employee/Technician).
- Không được:
  - tự đăng ký qua public register-request (Manager provision qua seed hoặc kênh admin nội bộ).

### Account onboarding RBAC

- Guest (chưa có account): chỉ được gửi `register-request` với role `EMPLOYEE` hoặc `TECHNICIAN`. Không được chọn `MANAGER`.
- Employee / Technician: không được approve/reject register-request.
- Manager: là approver duy nhất. Approve tạo user `Active`, reject lưu reason.

---

## 6) Canonical status model

## 6.1 Status set dùng trong code (V1)

Danh sách trạng thái chuẩn:

1. `Submitted`
2. `InReview`
3. `Assigned`
4. `InProgress`
5. `OnHold`
6. `Resolved`
7. `Closed`
8. `Rejected`

Quy ước chuẩn hóa:

- `Reopen` là **action/event**, không phải trạng thái steady-state chính để render như status thường trực.
- Nhãn Figma như `New`, `Triaged`, `Waiting Parts` phải map về enum chuẩn:
  - `New` -> `Submitted`
  - `Triaged` -> `InReview`
  - `Waiting Parts` -> `OnHold`

## 6.2 Terminal statuses

- Terminal: `Closed`, `Rejected`
- Non-terminal: còn lại

## 6.3 Transition matrix chuẩn

1. Submit request  
   Actor: Employee  
   Transition: `null -> Submitted`  
   Side effects: tạo request, tạo history khởi tạo, lưu attachment hợp lệ, vào manager queue.

2. Triage accepted  
   Actor: Manager  
   Transition: `Submitted -> InReview`  
   Side effects: chuẩn hóa category/priority, set due date, ghi history.

3. Triage rejected  
   Actor: Manager  
   Transition: `Submitted|InReview -> Rejected`  
   Side effects: lưu reason, ghi history, notify requester.

4. Assign  
   Actor: Manager  
   Transition: `InReview -> Assigned`  
   Side effects: tạo active assignment, ghi history, notify technician.

5. Reassign  
   Actor: Manager  
   Transition: `Assigned|InProgress|OnHold -> Assigned`  
   Side effects: đóng assignment cũ, tạo assignment mới, lưu reason, ghi history, notify old/new technician.

6. Start/resume work  
   Actor: Technician (active assignee)  
   Transition: `Assigned|OnHold -> InProgress`  
   Side effects: ghi history, optional work log.

7. Put on hold  
   Actor: Technician (active assignee)  
   Transition: `InProgress -> OnHold`  
   Side effects: bắt buộc reason/note, ghi history.

8. Resolve  
   Actor: Technician (active assignee)  
   Transition: `InProgress -> Resolved`  
   Guard: at least one `TECHNICIAN_EVIDENCE_*` attachment exists.  
   Side effects: completion note/work log, required evidence, ghi history, notify manager/requester.

9. Close  
   Actor: Manager  
   Transition: `Resolved -> Closed`  
   Guard: chỉ hợp lệ khi current status là `Resolved`  
   Side effects: ghi history, auto-deactivate active assignment trong cùng transaction, notify requester/technician.

10. Reopen  
    Actor: Manager  
    Transition ưu tiên:
    - `Resolved -> InProgress` (fix chưa đạt, quay lại xử lý kỹ thuật)
    - `Closed -> InReview` (mở lại sau đóng để manager triage lại)  
    Assignment rule: `Resolved -> InProgress` giữ active assignment; `Closed -> InReview` không tạo lại assignment cũ.
    Side effects: bắt buộc reopen reason, ghi history, notify parties.

---

## 7) Business invariants bắt buộc

1. Employee chỉ thấy request của chính mình.
2. Technician chỉ thao tác request có active assignment cho mình.
3. Manager thấy toàn bộ và điều phối toàn bộ.
4. Mọi status change phải có `status_history`.
5. `maintenance_requests.current_status_id` là snapshot hiện tại; không thay thế history.
6. Reassign không overwrite assignment cũ; phải giữ lịch sử đầy đủ.
7. `Closed` chỉ từ `Resolved`.
8. Upload policy thống nhất frontend/backend:
   - tối đa 3 file/lần;
   - chỉ `jpg/jpeg/png` cho V1;
   - giới hạn size theo server config.
9. Technician resolve requires evidence. Backend must reject empty-evidence resolve with `RESOLVE_REQUIRES_EVIDENCE`.
9. Overdue logic thống nhất:
   - có `due_at`;
   - thời điểm hiện tại > `due_at`;
   - trạng thái chưa terminal.
10. Account onboarding:
    - Chỉ account `Active` mới login được. `PendingApproval`, `Rejected`, `Locked` đều bị chặn.
    - Public register-request chỉ chấp nhận role `EMPLOYEE` hoặc `TECHNICIAN`. `MANAGER` bị reject ở validation.
    - Duplicate username/email với `users` hoặc pending request -> `409 CONFLICT`.
    - Password phải hash bcrypt ngay khi tạo request. Không lưu plain text ở bất kỳ bảng/log nào.
    - Manager account: dev/test tạo qua seed; production provision qua kênh admin nội bộ. Không qua public register.

---

## 8) Data model baseline (implementation reference)

## 8.1 Core entities

- `roles`
- `users`
- `locations`
- `request_categories`
- `priority_levels`
- `request_statuses`
- `maintenance_requests`
- `request_assignments`
- `work_logs`
- `request_attachments`
- `status_history`
- `request_comments`
- `notifications`
- `registration_requests`

## 8.2 Semantics quan trọng

1. `maintenance_requests` là aggregate trung tâm.
2. `reported_category_id` / `reported_priority_id` là dữ liệu do Employee đề xuất.
3. `category_id` / `priority_id` là dữ liệu sau triage của Manager.
4. `request_assignments` lưu lịch sử assign/reassign theo thời gian.
5. `work_logs` là bằng chứng tiến độ xử lý kỹ thuật.
6. `status_history` là audit bắt buộc cho transition.
7. `registration_requests` lưu yêu cầu đăng ký tài khoản. Trạng thái canonical: `PendingApproval`, `Approved`, `Rejected`. Khi `Approved`, tạo record ở `users` với `account_status='Active'`. Khi `Rejected`, không tạo user. `password_hash` lưu sẵn (bcrypt) từ lúc gửi request; copy sang `users` khi approve.

## 8.3 Constraints bắt buộc khi triển khai DB

1. Unique business keys:
   - role_code, username, email, category_code, priority_code, status_code, ticket_no.
   - `ticket_no` format: `REQ-YYYY-NNNNNN`; generate with `app_sequences` inside the request creation transaction.
2. Chỉ một active assignment/request tại một thời điểm.
3. Reassign phải có unassignment metadata cho assignment cũ.
4. Numeric checks:
   - `priority_weight >= 0`
   - `time_spent_minutes >= 0`
   - `file_size_bytes >= 0`
5. Nếu có parent comment, phải đảm bảo cùng request context (enforce bằng constraint hoặc service guard).
6. `registration_requests`: không UNIQUE cứng trên username/email (cho phép resubmit sau `Rejected`). Duplicate enforce ở application layer: không cho tạo request mới nếu username/email trùng với `users` hoặc với request `PendingApproval` hiện có.
7. Approve phải nằm trong transaction: re-check duplicate ở `users` + tạo user + update request status. Rollback toàn bộ nếu bất kỳ bước nào fail.

---

## 9) API baseline conventions

1. Prefix chuẩn: `/api/v1`.
2. Response envelope chuẩn:
   - success: `{ success: true, data, meta? }`
   - error: `{ success: false, error: { code, message, details? } }`
3. HTTP status sử dụng đúng nghĩa:
   - 200/201/400/401/403/404/409/422/500.
4. Không tin dữ liệu role/user_id từ client; lấy identity từ auth context.
5. Mọi endpoint protected phải enforce RBAC ở backend, không chỉ ẩn nút ở frontend.

---

## 10) Frontend baseline (role routes + screen map)

Route baseline (theo rules hiện tại):

- Public/Auth:
  - `/`
  - `/login`
  - `/logout`
  - `/register-request`
- Employee:
  - `/employee/requests`
  - `/employee/requests/new`
  - `/employee/requests/:requestId`
- Manager:
  - `/manager/dashboard`
  - `/manager/queue`
  - `/manager/requests`
  - `/manager/requests/:requestId`
  - `/manager/technicians`
  - `/manager/technicians/:technicianId`
  - `/manager/reports`
  - `/manager/registration-requests`
  - `/manager/registration-requests/:id`
  - `/manager/settings`
- Technician:
  - `/technician/dashboard`
  - `/technician/assignments`
  - `/technician/assignments/:requestId`
  - `/technician/notifications`
  - `/technician/profile`

Nguyên tắc page/feature:

1. Page chỉ compose.
2. API call đi qua `features/*/api`.
3. Mapping status/priority/role tập trung một nơi.
4. Mỗi màn chính có đủ `loading/empty/error/success`.
5. Technician task detail must consume backend permissions:
   `canStartWork`, `canPutOnHold`, `canResumeWork`, `canAddWorkLog`, `canUploadEvidence`, `canResolve`.

---

## 11) Figma-to-code alignment baseline

## 11.1 Shared pages

- Landing page + Login page + Register Request page dùng chung (public).
- Post-login redirect theo role:
  - Employee -> My Requests
  - Manager -> Dashboard
  - Technician -> Dashboard hoặc Assigned Tasks

## 11.2 Employee flow (Figma PDF)

1. My Requests list.
2. Create New Request form.
3. Request detail/progress timeline + comments + attachments.

## 11.3 Manager flow (Figma PDF)

1. Dashboard.
2. Request Queue.
3. All Requests.
4. Request Detail (triage + assign).
5. Technicians list/profile.
6. Registration Requests (approve/reject register-request).
7. Reports.
8. Settings.

## 11.4 Technician flow (Figma PDF)

1. Dashboard.
2. My Tasks/Assigned Requests.
3. Task detail (status action, work log, evidence, comments).
4. Notifications center.
5. Profile.

## 11.5 Chuẩn hóa label Figma

UI label có thể khác enum code, nhưng phải map qua constant:

- `New` hiển thị -> enum `Submitted`
- `Triaged` hiển thị -> enum `InReview`
- `Waiting Parts` hiển thị -> enum `OnHold`
- `Completed` (nếu xuất hiện trong mock) -> map theo context:
  - với technician action thường tương ứng `Resolved`
  - với manager verified tương ứng `Closed`

---

## 12) Validation và upload baseline

1. Required field không chỉ thể hiện bằng màu.
2. Có label thật cho mọi input (không dùng placeholder thay label).
3. Thông báo lỗi phải cụ thể theo field.
4. Submit luôn có feedback: loading/success/error.
5. Upload:
   - max 3 file;
   - `jpg/jpeg/png`;
   - validate sớm ở frontend + enforce thật ở backend;
   - fail upload không làm corrupt request state.
6. Technician evidence labels are `BEFORE`, `AFTER`, `OTHER`; storage uses `TECHNICIAN_EVIDENCE_*`.

---

## 13) Integration test baseline (minimum)

Bắt buộc pass các kịch bản:

1. Employee create request (with/without attachment) -> Manager queue nhìn thấy.
2. Manager triage -> assign technician.
3. Technician update status + work log -> resolve.
4. Manager verify -> close.
5. Reassign flow giữ lịch sử assignment đúng.
6. Permission isolation:
   - Employee A không xem request Employee B.
   - Technician X không thao tác request không thuộc active assignment.
   - Manager truy cập toàn bộ.
7. Account onboarding:
   - Guest submit register-request -> Manager approve -> user login OK.
   - Guest submit register-request -> Manager reject -> user login fail.
   - Role `MANAGER` ở register-request -> 422 reject.
   - Duplicate username/email -> 409.
   - Employee/Technician calling approve/reject -> 403.
8. Employee submit + track:
   - Employee creates request with 0-3 valid attachments.
   - New request has `ticket_no`, current status `Submitted`, and history `null -> Submitted`.
   - Active managers receive best-effort `REQUEST_SUBMITTED` notification.
   - Employee list/detail only exposes owned requests; not-owned detail returns 404.
9. Manager triage:
   - Manager queue defaults to `Submitted` and supports `Submitted | InReview | Rejected` filters.
   - Manager triage from `Submitted` sets canonical category/priority/due_at, moves to `InReview`, and writes `Submitted -> InReview` history.
   - Triage from any other status returns `REQUEST_NOT_TRIAGABLE`.
   - Employee/Technician callers receive 403 for Manager queue/detail/triage endpoints.
10. Manager reject:
   - Manager reject from `Submitted | InReview` moves to `Rejected`, stores the reason in `status_history.note`, and writes `REQUEST_REJECTED` notification for the requester.
   - Reject from any other status returns `REQUEST_NOT_REJECTABLE`.
   - Reject reason is trimmed and must be 5-1000 characters.
11. Manager assign:
   - Assign from `InReview` creates one active assignment, moves to `Assigned`, writes `InReview -> Assigned` history, and creates `TASK_ASSIGNED` plus `REQUEST_ASSIGNED` notifications.
   - Assign from any other status returns `REQUEST_NOT_ASSIGNABLE`.
   - Ineligible technician returns `TECHNICIAN_NOT_ELIGIBLE`.
12. Manager reassign:
   - Reassign from `Assigned | InProgress | OnHold` closes the old assignment, stores unassignment metadata and reason, creates a new active assignment, writes history, and creates `TASK_UNASSIGNED` plus `TASK_ASSIGNED`.
   - Reassign from any other status returns `REQUEST_NOT_REASSIGNABLE`.
   - Reassign to the current active technician returns a field error on `technicianId`.
13. Technician read:
   - `/technician/assignments` returns only requests with an active assignment for the current technician.
   - `/technician/assignments/:requestId` returns task detail with action permissions, `workLogs[]`, and `evidence[]`.
   - Requests not actively assigned to the current technician return 403.
14. Technician execution:
   - `POST /technician/assignments/:requestId/work-logs` inserts work logs and optionally applies `START_WORK`, `PUT_ON_HOLD`, or `RESUME_WORK`.
   - Invalid transitions return `INVALID_STATUS_TRANSITION`.
   - Status transitions write `status_history` in the same transaction and notify managers with `WORK_STATUS_CHANGED`.
15. Technician evidence and resolve:
   - `POST /technician/assignments/:requestId/evidence` stores `TECHNICIAN_EVIDENCE_*` attachments and rejects invalid states with `EVIDENCE_NOT_ALLOWED`.
   - `POST /technician/assignments/:requestId/resolve` requires `InProgress` and at least one technician evidence attachment.
   - Resolve writes `InProgress -> Resolved`, adds a resolve work log, and notifies manager/requester with `REQUEST_RESOLVED`.
16. Manager close/reopen:
   - `POST /manager/requests/:requestId/close` requires `Resolved`, writes `Resolved -> Closed`, deactivates active assignment, and returns `REQUEST_NOT_CLOSABLE` for invalid states.
   - `POST /manager/requests/:requestId/reopen` requires `Resolved | Closed`, writes `Resolved -> InProgress` or `Closed -> InReview`, and returns `REQUEST_NOT_REOPENABLE` for invalid states.
   - Reopen from `Closed` does not recreate the inactive assignment; manager assignment flow must be used again.
17. Comments:
   - `GET /requests/:requestId/comments` and `POST /requests/:requestId/comments` reuse request detail visibility.
   - Reply targets must be top-level comments on the same request; reply-to-reply returns `INVALID_REPLY_TARGET`.
   - `COMMENT_ADDED` notification fan-out is requester plus active technician plus parent author for replies, excluding the posting user.
18. Notifications:
   - `GET /notifications` returns only current-user notifications with `all | unread | read` filters.
   - `POST /notifications/:id/read` returns `404` for cross-user notification IDs.
   - `POST /notifications/read-all` affects only the current user.
   - Manager triage success emits best-effort `REQUEST_TRIAGED` for the requester.

---

## 14) Implementation ordering baseline

Đề xuất thứ tự để giảm rework:

1. Foundation (auth/rbac, app shell, core tokens/mappings, DB master data).
2. Employee core flow.
3. Manager triage/assign core flow.
4. Technician execution core flow.
5. Dashboard/comments/notifications.
6. Hardening (responsive/a11y/regression).

---

## 15) Canonical decisions chốt để code ngay

1. Dùng canonical status set 8 trạng thái:  
   `Submitted, InReview, Assigned, InProgress, OnHold, Resolved, Closed, Rejected`.
2. `Reopen` là action, không phải display status steady-state chính.
3. `Close` chỉ Manager thực hiện trong V1 chuẩn.
4. Technician không có quyền close/reject.
5. UI labels khác enum phải map trung tâm, không tạo enum mới theo mock.
6. Legacy seed/status naming không khớp baseline phải được migrate theo baseline này trước khi phát triển sâu.
7. Không có self-register trực tiếp thành account Active. Luồng duy nhất (qua API runtime) là register-request + manager approve.
8. Chi tiết account onboarding policy: xem `Project/docs/decisions/2026-04-25-account-onboarding-policy.md`.

---

## 16) Điều kiện cập nhật baseline

Chỉ cập nhật file này khi có decision chính thức ảnh hưởng:

- status model;
- transition guard;
- RBAC visibility/action matrix;
- data schema semantics;
- route/screen registry.

Mọi thay đổi phải đi cùng cập nhật tài liệu liên quan trong cùng một PR.
