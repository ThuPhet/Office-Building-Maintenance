# WORKING AGREEMENT
## OFFICE BUILDING MAINTENANCE & REPAIR REQUEST MANAGEMENT SYSTEM

Version: 1.0  
Date: 2026-04-04  
Applies to: All code, database, API, UI, documentation, tests, and Git workflow in this project.

---

## 1. Mục đích

Tài liệu này là **bộ rule vận hành kỹ thuật** để dev có thể build dự án một cách:

- thống nhất;
- logic;
- ít conflict;
- dễ review;
- dễ mở rộng;
- không bị “mỗi người một kiểu”.

---

## 2. Nguyên tắc nền tảng

### Rule 2.1 — Consistency quan trọng hơn sở thích cá nhân
Khi có hai cách đều hợp lý, chọn cách **đã dùng trong project** thay vì cách cá nhân thích hơn.

### Rule 2.2 — Không có “ngầm hiểu”
Mọi thứ ảnh hưởng đến nhiều chỗ trong hệ thống phải được viết ra thành rule, spec, doc hoặc issue.

### Rule 2.3 — Backend là nơi thực thi luật
Frontend giúp UX. **Backend mới là nơi enforce validation, RBAC, workflow, business rules và data integrity.**

### Rule 2.4 — Một thay đổi có nhiều ảnh hưởng phải được cập nhật đồng thời
Nếu đổi workflow, state, field, endpoint, naming hoặc UI behavior, PR phải update đủ các artifact liên quan.

### Rule 2.5 — Không merge code “chạy được nhưng chưa thống nhất”
Code không được merge nếu phá naming, boundary, flow, contract hoặc source of truth.

### Rule 2.6 — “Nhỏ, rõ, review được”
Ưu tiên task nhỏ, PR nhỏ, commit rõ ràng, diff dễ đọc.

---

## 3. Phạm vi áp dụng của agreement này

Agreement này áp dụng cho toàn bộ dự án web, bao gồm:

- frontend;
- backend;
- database schema + migration;
- file upload handling;
- API contract;
- docs;
- test;
- Git workflow.

Agreement này được build theo định hướng đã có trong project:

- hệ thống là **monolithic 3-layer**: presentation, application, data;
- có các module cốt lõi: Auth & RBAC, Request Management, Triage & SLA, Assignment & Scheduling, Commenting, Notification, Reporting/Dashboard, Configuration, Data Access;
- workflow xoay quanh ticket/request, assignment, status history, work log, attachment, comment, notification;
- có 3 role chính: Employee, Technician, Manager.

---

## 4. Source of Truth theo từng mối quan tâm

Đây là rule cực quan trọng.

### Rule 4.1 — Mỗi concern chỉ có **một nguồn sự thật chính**

| Concern | Source of Truth | Ghi chú |
|---|---|---|
| Scope, mục tiêu, out-of-scope | `Proposal` | Không tự thêm feature ngoài scope V1 |
| Business workflow, actor behavior | `Proposal` + `UseCaseDescription` | Dùng để chốt behavior, không đoán |
| Data model | `ERD_Content` + migrations | ERD và migration phải khớp nhau |
| API contract | `openapi.yaml` hoặc `docs/api/*.md` | Frontend và backend cùng theo |
| Folder structure | `office-building-maintenance-folder-structure.md` | Không tự phát sinh folder lung tung |
| Rule vận hành team | Tài liệu này | Tài liệu này là luật làm việc |
| UI behavior đã chốt | `docs/ui/*` hoặc wireframe | Không tự đổi UX cross-cutting mà không sync |

### Rule 4.2 — Không dùng code làm source of truth khi concern đó đã có spec
Ví dụ:
- workflow không lấy theo “service đang viết thế nào” mà lấy theo Proposal + Use Case + status matrix;
- API không lấy theo controller hiện có mà lấy theo API spec;
- DB không lấy theo ORM model lẻ mà lấy theo migration + ERD.

### Rule 4.3 — Nếu source of truth mâu thuẫn nhau, **dừng merge**
Khi Proposal, ERD, API spec và code mâu thuẫn:
1. không đoán;
2. không merge “tạm”; 
3. tạo issue hoặc decision note;
4. chốt lại trước rồi mới code tiếp.

---

## 5. Kiến trúc chuẩn của dự án

### Rule 5.1 — Kiến trúc tổng thể
Dự án này đi theo hướng **web monolith có module rõ ràng**.

### Rule 5.2 — 3 layer phải được tôn trọng

- **Presentation layer**: route, page, component, form, view-model, UI state.
- **Application layer**: service/use-case, validation orchestration, workflow, RBAC, policy, notification trigger.
- **Data layer**: repository/ORM/data access, query, migration, seed, file storage adapter.

### Rule 5.3 — Không nhảy cóc qua layer

Không cho phép:
- component gọi DB trực tiếp;
- controller viết query business phức tạp;
- UI tự suy diễn permission thay backend;
- module khác truy cập thẳng repository nội bộ của module khác.

### Rule 5.4 — Module boundary phải rõ
Các module chuẩn:

- `auth`
- `users`
- `requests`
- `triage`
- `assignments`
- `work-logs`
- `attachments`
- `comments`
- `notifications`
- `dashboard`
- `master-data` (`locations`, `categories`, `priorities`, `statuses`, `roles`)
- `common`

### Rule 5.5 — Shared/common chỉ chứa thứ thực sự dùng chung
Chỉ đưa vào `common` khi thỏa **cả 2 điều kiện**:
1. được dùng từ 2 module trở lên;
2. không mang nghĩa nghiệp vụ riêng của một module.

Nếu chưa chắc, để trong module gốc trước.

### Rule 5.6 — Public interface của module phải rõ
Một module chỉ nên expose:
- service/public function thực sự cần dùng từ ngoài;
- DTO/type thật sự shared;
- constants/enum đã chốt dùng chung.

Mọi thứ còn lại là internal.

---

## 6. Quy tắc chia việc giữa 2 dev

### Rule 6.1 — Chia việc theo **feature boundary**, không chia mơ hồ
Khuyến nghị mặc định cho team 2 người:

#### Dev A — Primary owner
- Auth & login UI flow
- Employee features:
  - submit request
  - track my requests
  - request detail (employee view)
  - employee comments
  - attachment upload UI
- shared UI shell, navigation, base components

#### Dev B — Primary owner
- Manager & Technician features:
  - triage
  - assign / reassign
  - update status
  - work logs
  - resolve / close / reopen
  - dashboard
  - notifications
- database migrations / seeds / core backend workflow

#### Shared ownership
- API contract
- ERD review
- coding conventions
- CI/lint/test setup
- PR review
- docs update

### Rule 6.2 — Ownership là “chịu trách nhiệm chính”, không phải độc quyền sửa
Người khác vẫn có thể sửa phần đó nếu:
- có issue/PR rõ ràng;
- báo owner trước;
- owner review trước merge.

---

## 7. Ngôn ngữ nghiệp vụ chuẩn

### Rule 7.1 — Từ vựng chuẩn phải dùng nhất quán

| Khái niệm | Tên chuẩn |
|---|---|
| Đối tượng nghiệp vụ trung tâm | `Maintenance Request` hoặc `Request` |
| Tên hiển thị ngoài UI | `Ticket` là acceptable, nhưng code/domain ưu tiên `request` |
| Người gửi yêu cầu | `requester` / `employee` |
| Người xử lý kỹ thuật | `technician` |
| Người điều phối/quản lý | `manager` |
| Trạng thái hiện tại | `current_status` |
| Lịch sử trạng thái | `status_history` |
| Category do Employee nhập | `reported_category` |
| Category sau triage | `category` |
| Priority do Employee đề xuất | `reported_priority` |
| Priority sau triage | `priority` |
| Lịch sử phân công | `request_assignments` |
| Nhật ký công việc | `work_logs` |

### Rule 7.2 — Không dùng synonym lung tung
Tránh mix các tên sau trong code nếu không có lý do đặc biệt:
- `ticket`, `request`, `issue`, `job` dùng lẫn lộn;
- `staff`, `tech`, `worker` thay cho `technician`;
- `admin`, `manager`, `facility-manager` không thống nhất.

### Rule 7.3 — Một enum thì một nguồn định nghĩa
Status, priority code, role code phải có một định nghĩa chuẩn dùng xuyên suốt backend, frontend và test seed.

---

## 8. Workflow và business rule thống nhất

### Rule 8.1 — Status set chuẩn
Status chuẩn của dự án:

- `Submitted`
- `InReview`
- `Assigned`
- `InProgress`
- `OnHold`
- `Resolved`
- `Closed`
- `Rejected`
- `Reopen`

### Rule 8.2 — Không tự phát sinh status mới trong code
Nếu muốn thêm status mới, phải update đồng thời:
- Proposal/business rule note;
- ERD/master data seed;
- API spec;
- frontend mapping/status badge;
- test.

### Rule 8.3 — Transition phải theo ma trận đã chốt
Ma trận mặc định cho V1:

| Action | Actor | From | To | Bắt buộc side effect |
|---|---|---|---|---|
| Submit request | Employee | — | Submitted | tạo request, history, attachments hợp lệ |
| Review / triage | Manager | Submitted | InReview hoặc Rejected | chuẩn hóa category/priority, set due date, history |
| Assign | Manager | InReview | Assigned | tạo active assignment, history, notify technician |
| Start work | Technician | Assigned | InProgress | history, optional work log |
| Put on hold | Technician | InProgress | OnHold | note + history |
| Resume work | Technician | OnHold | InProgress | history |
| Resolve | Technician | InProgress / OnHold | Resolved | history, evidence/attachments nếu có |
| Close | Manager | Resolved | Closed | history, notify requester |
| Reassign | Manager | Assigned / InProgress / OnHold | Assigned | close old assignment, create new assignment, history |
| Reopen | Manager | Resolved / Closed | InReview hoặc Assigned | history, reason, next operational state rõ ràng |

### Rule 8.4 — Close chỉ hợp lệ khi request đã Resolved
Không code ngoại lệ ngầm.

### Rule 8.5 — Technician chỉ thao tác trên ticket mình đang là assignee active
Không cho phép technician sửa ticket không thuộc active assignment của mình.

### Rule 8.6 — Mỗi lần đổi trạng thái phải ghi history trong **cùng transaction**
Request state và `status_history` phải thành công hoặc rollback cùng nhau.

### Rule 8.7 — Reassign không được overwrite assignment cũ
Reassign phải:
1. đóng assignment cũ;
2. lưu lý do;
3. tạo assignment mới;
4. cập nhật active assignment;
5. ghi history.

### Rule 8.8 — Overdue là logic chuẩn toàn hệ thống
Một request được xem là overdue khi:
- có `due_at`;
- thời điểm hiện tại vượt `due_at`;
- status hiện tại chưa terminal theo rule V1.

---

## 9. Quy tắc dữ liệu và database

### Rule 9.1 — Migration là bắt buộc cho mọi thay đổi schema
Không sửa schema thủ công trong shared database rồi “để sau đồng bộ code”.

### Rule 9.2 — ERD và migration phải khớp
Nếu đổi bảng/cột/constraint/index:
- update migration;
- update ERD;
- update seed/test fixtures nếu cần.

### Rule 9.3 — Naming chuẩn cho DB
- table: `snake_case`, số nhiều nếu đã chọn số nhiều (`maintenance_requests`, `request_assignments`)
- cột foreign key: `<entity>_id`
- timestamp: `created_at`, `updated_at`
- boolean: `is_*`
- codes: `*_code`

### Rule 9.4 — Không xóa hard-delete nếu chưa chốt rõ
V1 chỉ hard-delete khi đó là master data chưa dùng hoặc dữ liệu test. Với dữ liệu workflow, ưu tiên khóa trạng thái hoặc deactivation hơn là xóa tùy tiện.

### Rule 9.5 — Master data phải có seed chuẩn
Seed bắt buộc cho:
- roles;
- statuses;
- priorities;
- request categories;
- sample locations.

### Rule 9.6 — Không lưu logic nghiệp vụ chỉ ở frontend
Ví dụ:
- priority weight;
- due date calculation;
- status transition eligibility;
- RBAC checks.

---

## 10. API contract rules

### Rule 10.1 — API spec là hợp đồng chính thức giữa frontend và backend
Không được:
- frontend gọi endpoint “nghe backend nói miệng”; 
- backend đổi request/response shape mà không update spec.

### Rule 10.2 — Tất cả endpoint nghiệp vụ phải được mô tả
Ít nhất phải có:
- method;
- path;
- auth requirement;
- request params/body;
- response body;
- error cases chính.

### Rule 10.3 — Version prefix chuẩn
API nội bộ V1 dùng prefix:

```txt
/api/v1
```

### Rule 10.4 — Response shape phải nhất quán
Khuyến nghị chuẩn:

#### Success
```json
{
  "success": true,
  "data": {},
  "meta": {}
}
```

#### Error
```json
{
  "success": false,
  "error": {
    "code": "REQUEST_NOT_ASSIGNABLE",
    "message": "Request is not assignable in current state",
    "details": []
  }
}
```

### Rule 10.5 — HTTP status code phải dùng đúng nghĩa
Tối thiểu thống nhất:
- `200` OK
- `201` Created
- `400` Bad Request
- `401` Unauthorized
- `403` Forbidden
- `404` Not Found
- `409` Conflict
- `422` Unprocessable Entity (nếu dùng)
- `500` Internal Server Error

### Rule 10.6 — Enum trong API phải map đúng enum chuẩn của hệ thống
Không được để frontend tự đoán label từ string backend trả ra mà không có mapping thống nhất.

### Rule 10.7 — PR đổi contract phải update spec trong cùng PR
Không tách “để sau viết docs”.

---

## 11. Validation rules

### Rule 11.1 — Validation client-side chỉ để hỗ trợ UX
Validation thật phải chạy ở server-side.

### Rule 11.2 — Dùng allowlist, không dùng denylist làm chính
Mọi input quan trọng phải được validate theo:
- type;
- required/optional;
- length;
- allowed values;
- semantic business rules.

### Rule 11.3 — Validate ở đầu luồng xử lý
Input phải được kiểm tra sớm nhất có thể, trước khi đi sâu vào workflow và trước khi persist DB.

### Rule 11.4 — Semantic validation là bắt buộc cho business rules
Ví dụ:
- `due_at` không được trước `created_at`;
- chỉ Manager mới triage/assign/close;
- Technician phải là assignee active;
- close chỉ từ `Resolved`.

---

## 12. Security rules

### Rule 12.1 — Không tin bất kỳ dữ liệu nào từ client
Không trust:
- role;
- requester id;
- technician id;
- status hiện tại;
- file type;
- permission flags.

### Rule 12.2 — RBAC phải enforce ở server cho mọi protected action
Frontend có thể ẩn nút, nhưng backend vẫn phải chặn.

### Rule 12.3 — File upload phải bị giới hạn chặt
V1 mặc định chỉ cho phép ảnh:
- `.jpg`
- `.jpeg`
- `.png`

Nếu muốn mở rộng thêm file type, phải có decision riêng.

### Rule 12.4 — Rule upload V1
- tối đa 3 file / request upload action;
- max size theo config server;
- validate extension;
- không trust `Content-Type` client gửi;
- đổi tên file bằng tên do server sinh ra;
- không dùng filename do user nhập làm storage path;
- lưu ngoài webroot hoặc qua storage adapter an toàn;
- chỉ user có quyền mới upload được;
- response không để lộ storage internals.

### Rule 12.5 — Secrets không commit vào repo
- `.env` thật: không commit
- `.env.example`: commit
- config thay đổi theo môi trường phải đi qua env vars

### Rule 12.6 — Không hard-code credential, token, connection string
Kể cả trong file test nếu có thể tránh.

---

## 13. Quy tắc UI/UX thống nhất

### Rule 13.1 — Cùng một status phải cùng một label, badge, màu
Ví dụ:
- Submitted
- In Review
- Assigned
- In Progress
- On Hold
- Resolved
- Closed
- Rejected
- Reopened

Frontend phải có một nơi mapping duy nhất cho label + màu + icon.

### Rule 13.2 — Cùng một loại form phải dùng cùng pattern validation
- required field marker giống nhau;
- inline error giống nhau;
- button state loading giống nhau;
- toast/message pattern giống nhau.

### Rule 13.3 — Mọi screen chính phải có đủ 4 state
- loading
- empty
- error
- success/data

### Rule 13.4 — Route naming phải nhất quán
Ví dụ:
- `/login`
- `/employee/requests`
- `/employee/requests/:id`
- `/manager/queue`
- `/manager/requests/:id`
- `/technician/assignments`

### Rule 13.5 — Không render raw enum trực tiếp lên UI
Phải dùng mapping function/constant chuẩn.

---

## 14. Folder structure và naming conventions

### Rule 14.1 — Follow folder structure đã chốt
Không tự tạo các folder mơ hồ như:
- `misc`
- `temp`
- `new`
- `final`
- `test2`
- `helper2`

### Rule 14.2 — Ưu tiên feature-first
Tổ chức code theo feature/module trước, technical type sau.

### Rule 14.3 — File liên quan phải colocate
Ví dụ component + test + style + type gần nhau nếu thuộc cùng một feature.

### Rule 14.4 — Một concept chính trên một file
Không nhồi nhiều class/service/component không liên quan vào cùng file.

### Rule 14.5 — Naming chuẩn
- file/folder: `kebab-case`
- class: `PascalCase`
- function/variable: `camelCase`
- enum/value object: theo convention ngôn ngữ đang dùng nhưng phải thống nhất

### Rule 14.6 — Shared promotion rule
Code chỉ được chuyển vào `shared` / `common` sau khi:
1. đã được dùng ít nhất ở 2 context rõ ràng;
2. tên gọi đủ generic;
3. không còn phụ thuộc chi tiết nghiệp vụ của module cũ.

---

## 15. Testing strategy

### Rule 15.1 — Tối thiểu phải test các luồng sống còn
Bắt buộc có test cho:
- create request;
- triage request;
- assign/reassign technician;
- technician update status + work log;
- manager close request;
- RBAC cho endpoint nhạy cảm;
- attachment validation cơ bản.

### Rule 15.2 — Test gần code
Unit test để cạnh code-under-test nếu stack hỗ trợ rõ ràng.

### Rule 15.3 — PR thay logic quan trọng phải có test hoặc lý do rõ ràng vì sao chưa có
Không chấp nhận “để sau viết test” cho flow trọng yếu nếu không có đồng thuận của cả 2 dev.

### Rule 15.4 — Bug fix nên có regression test nếu khả thi
Nếu sửa lỗi workflow hoặc permission, ưu tiên thêm test để tránh tái phát.

---

## 16. Git workflow rules

### Rule 16.1 — Không push trực tiếp vào `main`
Mọi thay đổi đi qua branch + PR.

### Rule 16.2 — Branch naming chuẩn

```txt
feat/<area>-<short-description>
fix/<area>-<short-description>
chore/<area>-<short-description>
docs/<area>-<short-description>
refactor/<area>-<short-description>
test/<area>-<short-description>
```

Ví dụ:

```txt
feat/requests-submit-flow
fix/assignments-history-bug
docs/api-request-endpoints
```

### Rule 16.3 — Commit message theo Conventional Commits
Ví dụ:

```txt
feat(requests): add employee submit request flow
fix(assignments): close previous assignment on reassign
docs(agreement): add PR review checklist
```

### Rule 16.4 — Một issue chính, một PR chính
Tránh gom 4–5 concern khác nhau vào cùng một PR lớn.

### Rule 16.5 — PR phải review được
Target lý tưởng:
- nhỏ;
- focused;
- diff đọc được trong 10–20 phút.

### Rule 16.6 — PR checklist tối thiểu
Trước khi mở PR, author phải tự check:
- code chạy local;
- lint pass;
- test pass hoặc đã ghi rõ chưa có test;
- docs/spec liên quan đã update;
- không còn debug code / console thừa;
- không commit secret;
- migration chạy được nếu có.

### Rule 16.7 — Mỗi PR cần 1 approval từ dev còn lại
Author không tự approve PR của mình.

### Rule 16.8 — Nếu code thay đổi đáng kể sau review, phải re-request review
Stale review không được xem là đủ an toàn.

### Rule 16.9 — Ưu tiên squash merge
Mục tiêu là giữ history sạch, dễ đọc, dễ revert.

### Rule 16.10 — `main` nên được protected
Khuyến nghị bật:
- require PR review before merge;
- require status checks;
- require conversation resolution;
- dismiss stale approvals;
- require linear history.

---

## 17. Code review rules

### Rule 17.1 — Review không chỉ nhìn syntax
Reviewer phải check cả:
- đúng scope;
- đúng workflow;
- đúng RBAC;
- đúng contract;
- đúng naming;
- đúng folder boundary;
- đúng migration/history side effects.

### Rule 17.2 — Reviewer dùng checklist này

#### Business
- logic có đúng Proposal/Use Case không?
- transition có đúng status matrix không?
- role có đúng quyền không?

#### Data
- có làm lệch ERD không?
- có thiếu migration/seed không?
- có ghi history/assignment đúng không?

#### API
- response shape có đúng spec không?
- status code có hợp lý không?
- validation có đủ chưa?

#### Frontend
- UI có đúng mapping/status label không?
- loading/error/empty state có đủ không?
- có hard-code text/enum không?

#### Maintainability
- code có bị duplication rõ ràng không?
- boundary module có bị phá không?
- file đặt có đúng chỗ không?

### Rule 17.3 — Comment review phải actionable
Không comment kiểu mơ hồ như “cái này chưa hay”. Phải nói rõ:
- vấn đề là gì;
- ảnh hưởng ở đâu;
- đề xuất sửa gì.

---

## 18. Definition of Done

Một task chỉ được coi là Done khi thỏa **tất cả** điều kiện áp dụng:

1. code chạy local;
2. pass lint/format/type check;
3. pass test liên quan hoặc đã ghi chú rõ lý do chưa có;
4. không phá workflow/RBAC;
5. API spec cập nhật nếu đổi contract;
6. migration + seed cập nhật nếu đổi schema/master data;
7. doc liên quan cập nhật nếu đổi behavior;
8. đã được review;
9. đã merge đúng workflow.

Không chấp nhận Done theo kiểu “backend xong rồi, frontend làm sau” nếu task đó bản chất là contract hoàn chỉnh cần cả hai phía.

---

## 19. Change management rules

### Rule 19.1 — Các thay đổi sau đây bắt buộc phải có decision note ngắn trước khi code
- đổi workflow/status;
- đổi ERD;
- đổi API response shape dùng ở nhiều nơi;
- đổi folder structure;
- thêm module shared/common lớn;
- đổi auth/permission model;
- mở rộng file upload type.

### Rule 19.2 — Format decision note
Tạo file trong:

```txt
docs/decisions/YYYY-MM-DD-<topic>.md
```

Tối thiểu gồm:
- context;
- decision;
- impact;
- files/modules affected.

### Rule 19.3 — PR thay spec phải update spec trong cùng PR
Không tách “PR code” và “PR docs” nếu chúng là một thay đổi logic duy nhất.

### Rule 19.4 — Không tự thêm feature ngoài V1 scope
Nếu muốn thêm feature ngoài scope, phải:
1. mở issue;
2. đánh giá impact;
3. cả 2 dev đồng ý;
4. chỉ merge sau khi không phá timeline chính.

---

## 20. Environment và vận hành local

### Rule 20.1 — Môi trường local phải tái tạo được
Repo phải có tối thiểu:
- `README.md`
- script cài dependencies
- script run dev
- script migrate
- script seed
- `.env.example`

### Rule 20.2 — Mọi dev phải chạy cùng major version tooling đã chốt
Tối thiểu chốt:
- runtime version;
- package manager;
- database engine/version;
- migration tool;
- test command.

### Rule 20.3 — Không sửa `.env.example` mà không báo dev còn lại
Vì đây là contract vận hành local.

---

## 21. Giao tiếp và nhịp làm việc

### Rule 21.1 — Daily async update
Mỗi ngày, mỗi dev gửi 3 dòng:
- hôm qua làm gì;
- hôm nay làm gì;
- đang bị block gì.

### Rule 21.2 — Trước khi sửa cross-cutting concern phải sync ngắn
Cross-cutting concern gồm:
- auth;
- status workflow;
- shared UI;
- API contract dùng ở nhiều màn;
- migration ảnh hưởng nhiều module.

Khuyến nghị sync 10–15 phút trước khi code.

### Rule 21.3 — Không im lặng sửa phần người kia đang owner
Phải báo trước trong issue, chat hoặc PR note.

### Rule 21.4 — Mọi blocker > 1 ngày phải được nêu ra
Không ôm bug/ambiguity quá lâu rồi tới deadline mới nói.

---

## 22. Quy tắc giải quyết conflict

### Rule 22.1 — Conflict ưu tiên giải bằng source of truth
Thứ tự xử lý:
1. check Proposal / Use Case / ERD / API spec/ và các tài liệu liên quan khác của dự án;
2. check working agreement;
3. nếu vẫn mơ hồ, tạo decision note;
4. chốt trước khi merge.

### Rule 22.2 — Không “thắng thua bằng code đã viết nhiều hơn”
Không vì ai code trước thì quyết định của người đó mặc nhiên đúng.

### Rule 22.3 — Khi có 2 cách đều hợp lý, chọn cách ít phá hiện trạng hơn
Ưu tiên:
- ít refactor diện rộng;
- ít phá contract;
- ít tăng coupling;
- dễ test hơn;
- dễ explain hơn.

---

## 23. Quy tắc riêng cho dự án này

### Rule 23.1 — Business-critical invariants
Các invariant sau là không được phá:

- Employee chỉ thấy request của chính mình.
- Technician chỉ thao tác request mình được assign active.
- Manager thấy và điều phối toàn bộ.
- `status_history` là bắt buộc cho mọi state change.
- `request_assignments` phải giữ lịch sử đầy đủ.
- `maintenance_requests.current_status` là snapshot hiện tại; không thay thế lịch sử.
- Attachments phải gắn với request và có `uploaded_by_user_id`.
- Dashboard phải dựa trên dữ liệu chuẩn, không hard-code mock logic vào production path.

### Rule 23.2 — Master data không được hard-code tản mát
Các danh mục như:
- roles
- statuses
- priorities
- categories
- locations

phải có nguồn dữ liệu chuẩn và mapping chuẩn, không hard-code mỗi màn một kiểu.

### Rule 23.3 — Với reopen flow, phải log rõ reason
Không reopen im lặng.

### Rule 23.4 — Với attachment flow, UI và backend phải cùng policy
Ví dụ số file, file type, max size phải cùng một rule đã chốt, không lệch nhau.

---

## 24. Checklist kickoff trước khi code mạnh

Cả 2 dev phải cùng xác nhận các mục sau đã chốt:

- [ ] Scope V1
- [ ] Role matrix
- [ ] Status transition matrix
- [ ] ERD final V1
- [ ] API spec cho các flow chính
- [ ] Folder structure final
- [ ] Module ownership
- [ ] Git workflow
- [ ] Definition of Done
- [ ] Local setup guide

---

## 25. Checklist mở PR

- [ ] Branch name đúng convention
- [ ] Commit message đúng convention
- [ ] Task/issue link rõ
- [ ] Scope PR tập trung
- [ ] Lint pass
- [ ] Test pass hoặc giải thích rõ
- [ ] Không còn debug log / commented dead code
- [ ] Docs/spec đã update nếu cần
- [ ] Migration/seed đã update nếu cần
- [ ] Chụp màn hình hoặc mô tả UI nếu PR có ảnh hưởng frontend
- [ ] Đã self-review trước khi request review

---

## 26. Checklist review PR

- [ ] Có đúng source of truth không?
- [ ] Có phá module boundary không?
- [ ] Có phá workflow/RBAC không?
- [ ] Có ghi history/assignment đúng không?
- [ ] Có validation server-side không?
- [ ] Có xử lý error state đúng không?
- [ ] Có naming/folder placement hợp lý không?
- [ ] Có update docs/spec liên quan không?
- [ ] Có test đủ cho logic mới không?
- [ ] Có safe để merge không?

---

## 27. References used to build this agreement

This agreement was informed by the following official or authoritative references:

1. Angular Style Guide — https://angular.dev/style-guide
2. Next.js Project Structure & Organization — https://nextjs.org/docs/app/getting-started/project-structure
3. NestJS Modules — https://docs.nestjs.com/modules
4. NestJS Workspaces / Standard vs Monorepo — https://docs.nestjs.com/cli/monorepo
5. GitHub Docs: About pull request reviews — https://docs.github.com/articles/about-pull-request-reviews
6. GitHub Docs: Managing protected branches / branch protection rules — https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches
7. OpenAPI Specification — https://spec.openapis.org/oas/latest
8. Conventional Commits 1.0.0 — https://www.conventionalcommits.org/en/v1.0.0/
9. OWASP Input Validation Cheat Sheet — https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html
10. OWASP File Upload Cheat Sheet — https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html
11. The Twelve-Factor App: Config — https://www.12factor.net/config

---

## 28. Final note

Nếu có mâu thuẫn giữa:
- tốc độ cá nhân và tính thống nhất của dự án,
- sở thích cá nhân và boundary của hệ thống,
- “code cho xong” và “code để maintain được”,

thì project này **ưu tiên tính thống nhất, khả năng review, khả năng maintain và sự rõ ràng của workflow**.

Đây là một dự án hệ thống thông tin có workflow, RBAC, status history, assignment history và dashboard. Nếu không giữ được rule ngay từ đầu, code sẽ rất nhanh bị rối.
