# Folder Structure Proposal
## OFFICE BUILDING MAINTENANCE & REPAIR REQUEST MANAGEMENT SYSTEM

## 1. Kết luận nghiên cứu

Một folder structure chuyên nghiệp, tối ưu và thật tốt **không phải** là cây thư mục “đẹp mắt” hay “giống template nổi tiếng”, mà là cây thư mục:

- phản ánh đúng **kiến trúc hệ thống**;
- bộc lộ rõ **feature boundary**;
- giúp team **tìm đúng chỗ, sửa đúng chỗ, mở rộng đúng chỗ**;
- giữ **cohesion cao, coupling thấp**;
- tách bạch **source code / config / assets / database / docs / scripts**;
- ưu tiên **feature-first**, sau đó mới chia nhỏ theo technical type;
- colocate các file liên quan gần nhau;
- có **public/internal boundary** rõ ràng;
- hỗ trợ mở rộng theo quy mô dự án và số lượng thành viên;
- nhất quán, dễ onboard, dễ review, dễ test.

## 2. Tiêu chí thiết kế được áp dụng cho dự án này

Folder structure được thiết kế dựa trên các tiêu chí sau:

1. **Kiến trúc phải nhìn thấy được từ cây thư mục**  
   Repo phải thể hiện rõ frontend, backend, database, docs, scripts, infra.

2. **Tổ chức theo feature/domain trước**  
   Không tổ chức kiểu chỉ có `components/`, `services/`, `controllers/` ở cấp cao nhất cho toàn hệ thống.

3. **Colocation cho những thứ thay đổi cùng nhau**  
   DTO, service, validator, API client, UI component chuyên biệt, test của một feature nên nằm gần nhau.

4. **Shared chỉ chứa thứ thật sự dùng chung**  
   `shared/` không được biến thành “sọt rác”.

5. **Rõ public/internal**  
   Những thứ chỉ dùng nội bộ của feature phải nằm trong `_internal/`, `_components/`, `_lib/` hoặc khu vực tương đương.

6. **Tối ưu cho team 2 người**  
   Cấu trúc phải giúp chia việc ít đụng nhau khi code và merge.

7. **Bám sát nghiệp vụ của đề tài**  
   Auth, RBAC, maintenance request, triage, assignment, work log, attachment, comment, notification, dashboard, reporting, audit log.

## 3. Quyết định kiến trúc cho folder structure này

### 3.1. Cấp repo

Chọn **single repository** để quản lý toàn bộ sản phẩm:

- `frontend/` cho web UI
- `backend/` cho API + nghiệp vụ + phân quyền + workflow
- `database/` cho schema, migration, seed
- `docs/` cho UML, ERD, API, quyết định thiết kế
- `scripts/` cho automation nội bộ
- `infra/` cho docker, deploy, env mẫu

### 3.2. Cấp ứng dụng

- **Frontend**: tổ chức theo `pages + features + shared + app`
- **Backend**: tổ chức theo `modules + common + config`

### 3.3. Cấp feature

Mỗi feature chỉ nên chứa những gì thuộc đúng nghiệp vụ đó.

Ví dụ:

- `requests/` quản lý ticket
- `triage/` xử lý review + priority + due date
- `assignments/` phân công technician
- `work-logs/` nhật ký xử lý
- `attachments/` file đính kèm
- `comments/` trao đổi
- `notifications/` thông báo
- `dashboard/` tổng quan
- `reports/` thống kê

## 4. Folder structure đề xuất

```text
office-building-maintenance-system/
├── README.md
├── .gitignore
├── .editorconfig
├── .env.example
├── docker-compose.yml
├── package.json                      
│
├── docs/
│   ├── proposal/
│   │   └── proposal.md
│   ├── uml/
│   │   
│   ├── api/
│   │   ├── endpoints.md
│   │   ├── request-response-examples.md
│   │   └── error-codes.md
│   ├── adr/                            # architecture decision records
│   │   ├── 0001-repo-structure.md
│   │   ├── 0002-role-based-access-control.md
│   │   └── 0003-file-upload-strategy.md
│   ├── testing/
│   │   ├── test-plan.md
│   │   ├── test-cases.md
│   │   └── uat-checklist.md
│   └── onboarding/
│       ├── setup-guide.md
│       ├── coding-conventions.md
│       └── branching-strategy.md
│
├── database/
│   ├── schema/
│   │   ├── schema.sql
│   │   └── constraints.md
│   ├── migrations/
│   ├── seeds/
│   ├── views/
│   └── backup-samples/
│
├── scripts/
│   ├── dev/
│   ├── db/
│   ├── seed/
│   └── ci/
│
├── infra/
│   ├── docker/
│   │   ├── frontend.Dockerfile
│   │   ├── backend.Dockerfile
│   │   └── nginx.conf
│   ├── env/
│   │   ├── backend.env.example
│   │   └── frontend.env.example
│   └── deploy/
│
├── frontend/
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts                  # or next.config.js / angular.json / etc.
│   ├── public/
│   │   ├── images/
│   │   ├── icons/
│   │   └── uploads-placeholder/
│   └── src/
│       ├── main.tsx                    # app entry point
│       ├── app/
│       │   ├── router/
│       │   │   ├── index.tsx
│       │   │   ├── employee.routes.tsx
│       │   │   ├── technician.routes.tsx
│       │   │   └── manager.routes.tsx
│       │   ├── providers/
│       │   │   ├── auth-provider.tsx
│       │   │   ├── query-provider.tsx
│       │   │   └── theme-provider.tsx
│       │   ├── layouts/
│       │   │   ├── auth-layout/
│       │   │   ├── employee-layout/
│       │   │   ├── technician-layout/
│       │   │   └── manager-layout/
│       │   ├── store/
│       │   │   ├── index.ts
│       │   │   └── root-state.ts
│       │   └── guards/
│       │       ├── require-auth.tsx
│       │       ├── require-role.tsx
│       │       └── route-permission.ts
│       │
│       ├── pages/
│       │   ├── auth/
│       │   │   ├── login-page.tsx
│       │   │   └── logout-page.tsx
│       │   ├── employee/
│       │   │  
│       │   ├── technician/
│       │   │   
│       │   ├── manager/
│       │   │  
│       │   ├── errors/
│       │   │   ├── forbidden-page.tsx
│       │   │   ├── not-found-page.tsx
│       │   │   └── server-error-page.tsx
│       │   └── profile/
│       │       └── my-profile-page.tsx
│       │
│       ├── features/
│       │   ├── auth/
│       │   │   ├── api/
│       │   │   │   └── auth.api.ts
│       │   │   ├── components/
│       │   │   │   ├── login-form.tsx
│       │   │   │   └── logout-button.tsx
│       │   │   ├── hooks/
│       │   │   │   ├── use-auth.ts
│       │   │   │   └── use-login.ts
│       │   │   ├── state/
│       │   │   │   └── auth.store.ts
│       │   │   ├── types/
│       │   │   │   └── auth.types.ts
│       │   │   └── validation/
│       │   │       └── login.schema.ts
│       │   │
│       │   ├── requests/
│       │   │   ├── api/
│       │   │   │   └── requests.api.ts
│       │   │   ├── components/
│       │   │   │   ├── request-form/
│       │   │   │   ├── request-list/
│       │   │   │   ├── request-detail/
│       │   │   │   ├── request-status-badge/
│       │   │   │   └── request-priority-chip/
│       │   │   ├── hooks/
│       │   │   │   ├── use-create-request.ts
│       │   │   │   ├── use-request-detail.ts
│       │   │   │   └── use-my-requests.ts
│       │   │   ├── state/
│       │   │   │   └── requests.store.ts
│       │   │   ├── types/
│       │   │   │   └── request.types.ts
│       │   │   └── validation/
│       │   │       └── request.schema.ts
│       │   │
│       │   ├── triage/
│       │   │   ├── api/
│       │   │   │   └── triage.api.ts
│       │   │   ├── components/
│       │   │   │   ├── triage-panel.tsx
│       │   │   │   └── due-date-picker.tsx
│       │   │   ├── hooks/
│       │   │   │   └── use-triage-request.ts
│       │   │   ├── types/
│       │   │   │   └── triage.types.ts
│       │   │   └── validation/
│       │   │       └── triage.schema.ts
│       │   │
│       │   ├── assignments/
│       │   │   ├── api/
│       │   │   │   └── assignments.api.ts
│       │   │   ├── components/
│       │   │   │   ├── assign-technician-modal.tsx
│       │   │   │   ├── reassign-technician-modal.tsx
│       │   │   │   └── assignment-history.tsx
│       │   │   ├── hooks/
│       │   │   │   ├── use-assign-technician.ts
│       │   │   │   └── use-reassign-technician.ts
│       │   │   └── types/
│       │   │       └── assignment.types.ts
│       │   │
│       │   ├── work-logs/
│       │   │   ├── api/
│       │   │   │   └── work-logs.api.ts
│       │   │   ├── components/
│       │   │   │   ├── work-log-form.tsx
│       │   │   │   └── work-log-timeline.tsx
│       │   │   ├── hooks/
│       │   │   │   └── use-work-logs.ts
│       │   │   └── types/
│       │   │       └── work-log.types.ts
│       │   │
│       │   ├── comments/
│       │   │   ├── api/
│       │   │   │   └── comments.api.ts
│       │   │   ├── components/
│       │   │   │   ├── comment-thread.tsx
│       │   │   │   └── comment-form.tsx
│       │   │   ├── hooks/
│       │   │   │   └── use-comments.ts
│       │   │   └── types/
│       │   │       └── comment.types.ts
│       │   │
│       │   ├── attachments/
│       │   │   ├── api/
│       │   │   │   └── attachments.api.ts
│       │   │   ├── components/
│       │   │   │   ├── attachment-upload.tsx
│       │   │   │   └── attachment-gallery.tsx
│       │   │   ├── hooks/
│       │   │   │   └── use-attachments.ts
│       │   │   └── types/
│       │   │       └── attachment.types.ts
│       │   │
│       │   ├── notifications/
│       │   │   ├── api/
│       │   │   │   └── notifications.api.ts
│       │   │   ├── components/
│       │   │   │   ├── notification-bell.tsx
│       │   │   │   └── notification-list.tsx
│       │   │   ├── hooks/
│       │   │   │   └── use-notifications.ts
│       │   │   └── types/
│       │   │       └── notification.types.ts
│       │   │
│       │   ├── dashboard/
│       │   │   ├── api/
│       │   │   │   └── dashboard.api.ts
│       │   │   ├── components/
│       │   │   │   ├── kpi-cards.tsx
│       │   │   │   ├── overdue-chart.tsx
│       │   │   │   ├── status-chart.tsx
│       │   │   │   └── priority-chart.tsx
│       │   │   ├── hooks/
│       │   │   │   └── use-dashboard.ts
│       │   │   └── types/
│       │   │       └── dashboard.types.ts
│       │   │
│       │   ├── master-data/
│       │   │   ├── api/
│       │   │   │   ├── categories.api.ts
│       │   │   │   ├── locations.api.ts
│       │   │   │   ├── priorities.api.ts
│       │   │   │   └── statuses.api.ts
│       │   │   └── types/
│       │   │       └── master-data.types.ts
│       │   │
│       │   └── users/
│       │       ├── api/
│       │       │   └── users.api.ts
│       │       ├── components/
│       │       │   ├── user-form.tsx
│       │       │   └── user-table.tsx
│       │       └── types/
│       │           └── user.types.ts
│       │
│       ├── shared/
│       │   ├── ui/
│       │   │   ├── button/
│       │   │   ├── modal/
│       │   │   ├── table/
│       │   │   ├── badge/
│       │   │   ├── empty-state/
│       │   │   └── loading/
│       │   ├── hooks/
│       │   │   ├── use-debounce.ts
│       │   │   ├── use-dialog.ts
│       │   │   └── use-pagination.ts
│       │   ├── lib/
│       │   │   ├── api-client.ts
│       │   │   ├── date.ts
│       │   │   ├── file.ts
│       │   │   ├── permissions.ts
│       │   │   └── ticket.ts
│       │   ├── constants/
│       │   │   ├── roles.ts
│       │   │   ├── request-statuses.ts
│       │   │   └── priorities.ts
│       │   ├── types/
│       │   │   ├── api-response.ts
│       │   │   └── pagination.ts
│       │   └── validation/
│       │       └── common.schema.ts
│       │
│       ├── assets/
│       │   ├── illustrations/
│       │   └── styles/
│       │
│       └── tests/
│           ├── integration/
│           └── e2e/
│
├── backend/
│   ├── package.json
│   ├── tsconfig.json
│   ├── nest-cli.json                  # if using NestJS
│   ├── src/
│   │   ├── main.ts
│   │   ├── app.module.ts
│   │   ├── config/
│   │   │   ├── app.config.ts
│   │   │   ├── auth.config.ts
│   │   │   ├── database.config.ts
│   │   │   ├── storage.config.ts
│   │   │   └── validation.ts
│   │   │
│   │   ├── common/
│   │   │   ├── constants/
│   │   │   │   ├── roles.constant.ts
│   │   │   │   ├── request-status.constant.ts
│   │   │   │   └── error-codes.constant.ts
│   │   │   ├── decorators/
│   │   │   │   ├── current-user.decorator.ts
│   │   │   │   └── roles.decorator.ts
│   │   │   ├── dto/
│   │   │   │   ├── pagination-query.dto.ts
│   │   │   │   └── api-response.dto.ts
│   │   │   ├── enums/
│   │   │   ├── exceptions/
│   │   │   ├── filters/
│   │   │   ├── guards/
│   │   │   │   ├── jwt-auth.guard.ts
│   │   │   │   ├── roles.guard.ts
│   │   │   │   └── request-access.guard.ts
│   │   │   ├── interceptors/
│   │   │   ├── pipes/
│   │   │   ├── utils/
│   │   │   ├── validators/
│   │   │   └── storage/
│   │   │       ├── file-storage.service.ts
│   │   │       └── upload-policy.ts
│   │   │
│   │   ├── modules/
│   │   │   ├── auth/
│   │   │   │   ├── dto/
│   │   │   │   ├── auth.controller.ts
│   │   │   │   ├── auth.service.ts
│   │   │   │   ├── auth.module.ts
│   │   │   │   ├── jwt.strategy.ts
│   │   │   │   └── password.service.ts
│   │   │   │
│   │   │   ├── roles/
│   │   │   │   ├── roles.module.ts
│   │   │   │   ├── roles.service.ts
│   │   │   │   └── role.entity.ts
│   │   │   │
│   │   │   ├── users/
│   │   │   │   ├── dto/
│   │   │   │   ├── entities/
│   │   │   │   ├── users.controller.ts
│   │   │   │   ├── users.service.ts
│   │   │   │   ├── users.repository.ts
│   │   │   │   └── users.module.ts
│   │   │   │
│   │   │   ├── locations/
│   │   │   │   ├── dto/
│   │   │   │   ├── entities/
│   │   │   │   ├── locations.controller.ts
│   │   │   │   ├── locations.service.ts
│   │   │   │   └── locations.module.ts
│   │   │   │
│   │   │   ├── request-categories/
│   │   │   │   ├── dto/
│   │   │   │   ├── entities/
│   │   │   │   ├── request-categories.controller.ts
│   │   │   │   ├── request-categories.service.ts
│   │   │   │   └── request-categories.module.ts
│   │   │   │
│   │   │   ├── priority-levels/
│   │   │   │   ├── dto/
│   │   │   │   ├── entities/
│   │   │   │   ├── priority-levels.controller.ts
│   │   │   │   ├── priority-levels.service.ts
│   │   │   │   └── priority-levels.module.ts
│   │   │   │
│   │   │   ├── request-statuses/
│   │   │   │   ├── dto/
│   │   │   │   ├── entities/
│   │   │   │   ├── request-statuses.controller.ts
│   │   │   │   ├── request-statuses.service.ts
│   │   │   │   └── request-statuses.module.ts
│   │   │   │
│   │   │   ├── requests/
│   │   │   │   ├── dto/
│   │   │   │   │   ├── create-request.dto.ts
│   │   │   │   │   ├── update-request.dto.ts
│   │   │   │   │   └── request-query.dto.ts
│   │   │   │   ├── entities/
│   │   │   │   │   └── maintenance-request.entity.ts
│   │   │   │   ├── policies/
│   │   │   │   ├── requests.controller.ts
│   │   │   │   ├── requests.service.ts
│   │   │   │   ├── requests.repository.ts
│   │   │   │   └── requests.module.ts
│   │   │   │
│   │   │   ├── triage/
│   │   │   │   ├── dto/
│   │   │   │   ├── triage.controller.ts
│   │   │   │   ├── triage.service.ts
│   │   │   │   └── triage.module.ts
│   │   │   │
│   │   │   ├── request-assignments/
│   │   │   │   ├── dto/
│   │   │   │   ├── entities/
│   │   │   │   ├── request-assignments.controller.ts
│   │   │   │   ├── request-assignments.service.ts
│   │   │   │   ├── request-assignments.repository.ts
│   │   │   │   └── request-assignments.module.ts
│   │   │   │
│   │   │   ├── work-logs/
│   │   │   │   ├── dto/
│   │   │   │   ├── entities/
│   │   │   │   ├── work-logs.controller.ts
│   │   │   │   ├── work-logs.service.ts
│   │   │   │   └── work-logs.module.ts
│   │   │   │
│   │   │   ├── request-attachments/
│   │   │   │   ├── dto/
│   │   │   │   ├── entities/
│   │   │   │   ├── request-attachments.controller.ts
│   │   │   │   ├── request-attachments.service.ts
│   │   │   │   └── request-attachments.module.ts
│   │   │   │
│   │   │   ├── request-comments/
│   │   │   │   ├── dto/
│   │   │   │   ├── entities/
│   │   │   │   ├── request-comments.controller.ts
│   │   │   │   ├── request-comments.service.ts
│   │   │   │   └── request-comments.module.ts
│   │   │   │
│   │   │   ├── status-history/
│   │   │   │   ├── dto/
│   │   │   │   ├── entities/
│   │   │   │   ├── status-history.service.ts
│   │   │   │   └── status-history.module.ts
│   │   │   │
│   │   │   ├── notifications/
│   │   │   │   ├── dto/
│   │   │   │   ├── entities/
│   │   │   │   ├── notifications.controller.ts
│   │   │   │   ├── notifications.service.ts
│   │   │   │   └── notifications.module.ts
│   │   │   │
│   │   │   ├── dashboard/
│   │   │   │   ├── dto/
│   │   │   │   ├── dashboard.controller.ts
│   │   │   │   ├── dashboard.service.ts
│   │   │   │   └── dashboard.module.ts
│   │   │   │
│   │   │   ├── reports/
│   │   │   │   ├── dto/
│   │   │   │   ├── reports.controller.ts
│   │   │   │   ├── reports.service.ts
│   │   │   │   └── reports.module.ts
│   │   │   │
│   │   │   ├── audit-logs/
│   │   │   │   ├── dto/
│   │   │   │   ├── entities/
│   │   │   │   ├── audit-logs.controller.ts
│   │   │   │   ├── audit-logs.service.ts
│   │   │   │   └── audit-logs.module.ts
│   │   │   │
│   │   │   └── health/
│   │   │       ├── health.controller.ts
│   │   │       └── health.module.ts
│   │   │
│   │   └── jobs/
│   │       ├── overdue-ticket.job.ts
│   │       └── notification-cleanup.job.ts
│   │
│   ├── test/
│   │   ├── unit/
│   │   ├── integration/
│   │   └── e2e/
│   └── uploads/                       # local dev only; production should use proper storage
│
└── .github/
    └── workflows/
        ├── frontend-ci.yml
        ├── backend-ci.yml
        └── lint-test.yml
```

## 5. Nguyên tắc bắt buộc khi dùng structure này

1. Không tạo thư mục chung chung kiểu `misc/`, `helpers/`, `temp/` nếu chưa rõ purpose.
2. Chỉ đưa code vào `shared/` khi nó thật sự dùng bởi nhiều feature.
3. Không để business logic quan trọng trong UI page file.
4. Không để toàn bộ DTO / validation / types vào một chỗ global nếu chúng chỉ thuộc một feature.
5. Unit test colocate gần source nếu framework cho phép; e2e để riêng.
6. Mỗi feature phải có boundary rõ: API, types, UI, hooks, validation.
7. Cây thư mục phải phản ánh đúng quyền truy cập theo role và đúng workflow của nghiệp vụ.

## 7. Short recommendation for implementation

Nếu các bạn chưa chốt stack, lựa chọn an toàn cho đồ án này là:

- **Frontend**: React + TypeScript
- **Backend**: NestJS + TypeScript
- **Database**: PostgreSQL
- **Storage**: local filesystem ở môi trường dev, object storage nếu nâng cấp

Lý do:

- NestJS rất hợp với tư duy module + RBAC + validation + REST API
- React phù hợp UI dashboard, request form, status tracking
- PostgreSQL phù hợp dữ liệu workflow + quan hệ chặt + báo cáo

Tuy nhiên, ngay cả khi đổi sang stack khác như Laravel, Spring Boot, Angular, Vue, Next.js, cây thư mục này vẫn giữ nguyên được **boundary nghiệp vụ** và chỉ cần đổi nhẹ naming convention.

## 8. Tóm tắt 1 câu

**Một folder structure chuyên nghiệp, tối ưu và thật tốt là folder structure làm lộ rõ architecture, feature boundaries, workflow và trách nhiệm của từng phần code — để team đọc nhanh, sửa an toàn, mở rộng dễ, và ít xung đột khi phát triển.**
