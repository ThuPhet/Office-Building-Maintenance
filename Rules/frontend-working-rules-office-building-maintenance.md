# FRONTEND WORKING RULES
## OFFICE BUILDING MAINTENANCE & REPAIR REQUEST MANAGEMENT SYSTEM

Version: 1.0  
Date: 2026-04-10  
Applies to: Toàn bộ frontend web UI của dự án, bao gồm routing, layout, pages, feature modules, shared UI, state, API integration, validation, accessibility, testing, review, và delivery.

---

## 1. Mục đích

Tài liệu này là **bộ rule frontend chính thức** để dev build toàn bộ frontend của dự án một cách:

- thống nhất;
- bám đúng workflow nghiệp vụ;
- bám đúng design đã được chốt;
- không code lan man;
- không tự bịa UI behavior;
- không vứt code lung tung;
- dễ review;
- dễ mở rộng;
- ít conflict với backend và working agreement.

Tài liệu này **không thay thế** working agreement của dự án. Nó là bản **frontend-specific** được build để dev đọc theo thứ tự từ đầu đến cuối và thực thi trực tiếp.

---

## 2. Cách hiểu từ khóa trong tài liệu này

- **BẮT BUỘC** = phải làm, không được bỏ qua.
- **KHÔNG ĐƯỢC** = bị cấm.
- **NÊN** = mặc định phải theo; chỉ lệch khi đã có decision rõ ràng.
- **CHỈ ĐƯỢC** = chỉ làm trong điều kiện đã nêu.

---

## 3. Nguyên tắc nền tảng

### Rule 3.1 — Consistency quan trọng hơn sở thích cá nhân
Khi có hai cách đều hợp lý, dev phải chọn cách **đã được dùng trong project**.

### Rule 3.2 — Frontend phải phản ánh đúng hệ thống, không tự phát minh hệ thống
Frontend là lớp trình bày và UX. Frontend **không phải** nơi tự định nghĩa lại workflow, RBAC, status transition, priority logic, hay data integrity.

### Rule 3.3 — Build theo feature/domain, deliver theo flow/screen
Frontend của dự án này **BẮT BUỘC** được tổ chức theo **feature/domain-first**, không tổ chức kiểu role-isolated codebase và cũng không tổ chức kiểu page-first hỗn loạn.

- **Code organization**: theo feature/domain.
- **Delivery / milestone**: theo flow/screen.

### Rule 3.4 — Không code ngoài scope V1
Không tự ý thêm:

- chat real-time;
- dark mode production nếu chưa chốt;
- auto assignment behavior mới;
- analytics ngoài design/spec;
- extra roles;
- extra workflow states;
- extra screens không có trong scope hoặc chưa được duyệt.

### Rule 3.5 — Không merge frontend “chạy được nhưng không thống nhất”
Không merge nếu:

- lệch Figma;
- lệch route naming;
- lệch status/priority mapping;
- lệch folder boundary;
- lệch API contract;
- thiếu loading / empty / error state;
- dùng hard-code tản mát cho master data;
- dùng mock logic trong production path.

---

## 4. Source of truth và thứ tự ưu tiên khi có mâu thuẫn

### Rule 4.1 — Thứ tự source of truth cho frontend
Khi triển khai frontend, thứ tự ưu tiên là:

1. **Proposal** — scope, role, workflow, business intent.
2. **UseCaseDescription** — behavior theo actor, precondition, alternative flow.
3. **API spec** — request/response contract và error cases.
4. **ERD + master data** — entity names, enum source, relationships.
5. **Working Agreement** — rule vận hành kỹ thuật toàn dự án.
6. **Folder Structure Proposal** — placement và boundary của source code.
7. **Figma** — layout, spacing, typography, visual hierarchy, interaction placement, component state đã được design.
8. **Tài liệu này** — rule frontend để thực thi thống nhất.

### Rule 4.2 — Figma là source of truth cho UI, nhưng không phải source of truth cho business enum
Figma **BẮT BUỘC** được dùng để chốt:

- layout;
- spacing;
- visual grouping;
- typography hierarchy;
- icon placement;
- form structure;
- CTA placement;
- component states đã được design.

Nhưng Figma **KHÔNG ĐƯỢC** tự động xem là source of truth cho:

- canonical status enum;
- RBAC logic;
- workflow transition;
- data ownership;
- backend validation;
- file policy.

### Rule 4.3 — Khi spec và Figma mâu thuẫn, không được tự đoán
Nếu Proposal / Use Case / API / ERD / Working Agreement / Figma mâu thuẫn nhau, dev phải:

1. dừng code phần mâu thuẫn đó;
2. mở issue hoặc decision note;
3. chốt lại source of truth;
4. chỉ code tiếp sau khi đã sync.

### Rule 4.4 — Ghi nhận rõ các điểm đang có nguy cơ lệch terminology
Hiện tại project có dấu hiệu lệch thuật ngữ giữa mockup và workflow docs, ví dụ:

- `New` vs `Submitted`
- `Triaged` vs `InReview`
- `Waiting Parts` vs `OnHold`
- screen label `My Tasks` vs route có thể là `assignments`

Frontend **KHÔNG ĐƯỢC** tạo thêm enum mới chỉ để khớp mockup. Canonical enum phải theo spec/master data/API đã chốt. Nếu UI copy cần khác enum code, phải map qua constant chuẩn.

---

## 5. Mô hình triển khai frontend chuẩn

### Rule 5.1 — Frontend phải build theo trình tự logic sau
Dev **BẮT BUỘC** đi theo delivery order dưới đây:

#### Wave 0 — Kickoff freeze trước khi code mạnh
Phải chốt tối thiểu:

- scope V1;
- role matrix;
- status transition matrix;
- screen inventory;
- API spec cho core flows;
- folder structure final;
- module ownership;
- Definition of Done.

#### Wave 1 — Foundation
Phải làm trước:

- app shell;
- auth flow cơ bản;
- route guards;
- role layouts;
- shared tokens;
- shared primitives;
- API client foundation;
- query/mutation foundation;
- error/loading/empty primitives.

#### Wave 2 — Employee core flow
Ưu tiên build:

- My Requests;
- Create Request;
- Request Detail;
- comment/attachment basics cho Employee.

Lý do: đây là flow tạo data đầu vào cho toàn hệ thống.

#### Wave 3 — Manager core operational flow
Ưu tiên build:

- Dashboard;
- Request Queue;
- Request Detail / Triage / Assign;
- All Requests.

Lý do: đây là nhánh triage + dispatch trung tâm của workflow.

#### Wave 4 — Technician execution flow
Ưu tiên build:

- Dashboard;
- Assigned Requests / My Tasks;
- Task Detail;
- work log / comment / evidence upload / resolve actions;
- Notifications.

#### Wave 5 — Manager secondary flow
Làm sau khi core workflow end-to-end đã chạy:

- Technicians list;
- Technician profile;
- Reports;
- Settings.

#### Wave 6 — Hardening
Cuối cùng mới hoàn thiện:

- responsive polish;
- a11y pass;
- visual polish;
- regression fixes;
- empty/error copy cleanup;
- screenshot review theo Figma.

### Rule 5.2 — Không build theo kiểu “code hết role A rồi mới nghĩ đến shared”
Không được làm theo cách:

- code Employee thành một khối riêng;
- code Manager thành một khối riêng;
- code Technician thành một khối riêng;
- duplicate component / logic lặp lại giữa 3 role.

### Rule 5.3 — Không build theo kiểu “xử lý từng màn hình rời rạc”
Mỗi màn hình chỉ là nơi compose:

- feature modules;
- shared UI;
- route data;
- permission gate;
- state handling.

Không được nhét business logic lớn trực tiếp vào page.

---

## 6. Figma handoff rules

### Rule 6.1 — Mỗi màn hình phải có link Figma cụ thể
Mỗi screen trong project **BẮT BUỘC** có:

- **1 master Figma file link** để tham chiếu tổng quan;
- **1 frame-specific link** cho đúng màn hình;
- nếu có, thêm **component section link** cho component dùng chung.

Chỉ gửi 1 link file tổng là **không đủ** cho dev code ổn định.

### Rule 6.2 — Chỉ code từ frame đã được duyệt/ready-for-dev
Nếu frame chưa rõ hoặc chưa được duyệt:

- không tự suy diễn khoảng cách;
- không tự đổi cấu trúc;
- không tự thiết kế responsive mới;
- không tự thêm component state chưa có quyết định.

### Rule 6.3 — Dev phải inspect, không được “ước lượng bằng mắt”
Khi code từ Figma, dev phải check tối thiểu:

- spacing;
- sizing;
- typography hierarchy;
- color/token usage;
- icon size;
- state variants;
- section notes / annotations;
- asset export cần thiết.

### Rule 6.4 — Không được tự bịa design
Các hành vi sau bị cấm nếu chưa sync:

- đổi vị trí CTA chính;
- đổi thứ tự section;
- đổi label chính trên UI;
- thêm icon/illustration khác;
- thay table bằng cards hoặc ngược lại;
- đổi pattern form inline thành modal hoặc ngược lại;
- đổi status badge style mỗi màn mỗi kiểu;
- thay đổi layout chỉ vì “thấy đẹp hơn”.

### Rule 6.5 — Sai khác cho phép
Sai khác nhỏ do browser/font rendering là chấp nhận được. Sai khác về:

- layout structure;
- spacing system;
- hierarchy;
- CTA emphasis;
- component state;
- data grouping;
- interaction path

là **không chấp nhận được** nếu chưa được duyệt.

### Rule 6.6 — PR có ảnh hưởng UI phải đính kèm evidence
Mọi PR có thay đổi UI phải có:

- screen ID;
- route;
- Figma frame link;
- screenshot hoặc video ngắn của UI thực tế;
- note các điểm khác biệt nếu có.

### Rule 6.7 — Nếu thiếu thiết kế responsive, không được tự mở rộng vô hạn
Nếu Figma chỉ có desktop:

- implement desktop first;
- responsive chỉ làm theo rule an toàn;
- mọi thay đổi lớn về reflow phải được duyệt.

Nếu Figma có tablet/mobile frame riêng, phải bám đúng frame tương ứng.

---

## 7. Screen registry chuẩn cho V1

> Ghi chú:
> - Cột **Figma Link** để trống cho PM/Designer điền.
> - Route dưới đây là **route chuẩn đề xuất cho V1 frontend**. Sau kickoff freeze, route không được đổi tự phát.
> - Nếu team chốt `:assignmentId` thay vì `:requestId` cho Technician detail, phải update đồng bộ router + API contract + docs trong cùng một thay đổi.

| Screen ID | Màn hình | Role | Route | Figma Link |
|---|---|---|---|---|
| PUB-001 | Landing Page | Public | `/` | https://www.figma.com/design/NJzYZ0qvx1vHItu3ZaCJUp/Developing-Office-Building-Maintenance---Repair-Requests?node-id=10-162&t=4foqhCy5RpEcqB9z-4|
| AUTH-001 | Login | Public / All | `/login` | https://www.figma.com/design/NJzYZ0qvx1vHItu3ZaCJUp/Developing-Office-Building-Maintenance---Repair-Requests?node-id=12-522&t=i9rKP6lX1psgYYpa-4 |
| AUTH-002 | Logout Action / Logout Page | All | `/logout` | |
| AUTH-003 | Account Registration Request | Public | `/register-request` | PDF fallback: `Project/Figma/Employee.pdf` |
| EMP-001 | My Requests | Employee | `/employee/requests` | https://www.figma.com/design/NJzYZ0qvx1vHItu3ZaCJUp/Developing-Office-Building-Maintenance---Repair-Requests?node-id=4-263&t=i9rKP6lX1psgYYpa-4 |
| EMP-002 | Create New Request | Employee | `/employee/requests/new` | https://www.figma.com/design/NJzYZ0qvx1vHItu3ZaCJUp/Developing-Office-Building-Maintenance---Repair-Requests?node-id=4-352&t=i9rKP6lX1psgYYpa-4 |
| EMP-003 | Request Detail / Progress | Employee | `/employee/requests/:requestId` | https://www.figma.com/design/NJzYZ0qvx1vHItu3ZaCJUp/Developing-Office-Building-Maintenance---Repair-Requests?node-id=4-418&t=i9rKP6lX1psgYYpa-4 |
| MGR-001 | Manager Dashboard | Manager | `/manager/dashboard` | https://www.figma.com/design/NJzYZ0qvx1vHItu3ZaCJUp/Developing-Office-Building-Maintenance---Repair-Requests?node-id=2-55&t=i9rKP6lX1psgYYpa-4 |
| MGR-002 | Manager Request Queue | Manager | `/manager/queue` | https://www.figma.com/design/NJzYZ0qvx1vHItu3ZaCJUp/Developing-Office-Building-Maintenance---Repair-Requests?node-id=2-397&t=i9rKP6lX1psgYYpa-4 |
| MGR-003 | All Maintenance Requests | Manager | `/manager/requests` | https://www.figma.com/design/NJzYZ0qvx1vHItu3ZaCJUp/Developing-Office-Building-Maintenance---Repair-Requests?node-id=2-878&t=i9rKP6lX1psgYYpa-4 |
| MGR-004 | Request Detail / Triage & Assignment | Manager | `/manager/requests/:requestId` | https://www.figma.com/design/NJzYZ0qvx1vHItu3ZaCJUp/Developing-Office-Building-Maintenance---Repair-Requests?node-id=2-672&t=i9rKP6lX1psgYYpa-4 |
| MGR-005 | Technicians List | Manager | `/manager/technicians` | https://www.figma.com/design/NJzYZ0qvx1vHItu3ZaCJUp/Developing-Office-Building-Maintenance---Repair-Requests?node-id=2-1116&t=i9rKP6lX1psgYYpa-4 |
| MGR-006 | Technician Profile | Manager | `/manager/technicians/:technicianId` | https://www.figma.com/design/NJzYZ0qvx1vHItu3ZaCJUp/Developing-Office-Building-Maintenance---Repair-Requests?node-id=2-1334&t=i9rKP6lX1psgYYpa-4 |
| MGR-007 | Maintenance Reports | Manager | `/manager/reports` | https://www.figma.com/design/NJzYZ0qvx1vHItu3ZaCJUp/Developing-Office-Building-Maintenance---Repair-Requests?node-id=2-1532&t=i9rKP6lX1psgYYpa-4 |
| MGR-008 | System Settings | Manager | `/manager/settings` | https://www.figma.com/design/NJzYZ0qvx1vHItu3ZaCJUp/Developing-Office-Building-Maintenance---Repair-Requests?node-id=2-1830&t=i9rKP6lX1psgYYpa-4 |
| MGR-009 | Registration Requests | Manager | `/manager/registration-requests` | PDF fallback: `Project/Figma/Manager.pdf` |
| MGR-010 | Registration Request Detail | Manager | `/manager/registration-requests/:id` | PDF fallback: `Project/Figma/Manager.pdf` |
| TECH-001 | Technician Dashboard | Technician | `/technician/dashboard` | https://www.figma.com/design/NJzYZ0qvx1vHItu3ZaCJUp/Developing-Office-Building-Maintenance---Repair-Requests?node-id=24-46&t=i9rKP6lX1psgYYpa-4 |
| TECH-002 | My Tasks / Assigned Requests | Technician | `/technician/assignments` | https://www.figma.com/design/NJzYZ0qvx1vHItu3ZaCJUp/Developing-Office-Building-Maintenance---Repair-Requests?node-id=29-46&t=i9rKP6lX1psgYYpa-4 |
| TECH-003 | Task Detail | Technician | `/technician/assignments/:requestId` | https://www.figma.com/design/NJzYZ0qvx1vHItu3ZaCJUp/Developing-Office-Building-Maintenance---Repair-Requests?node-id=29-910&t=i9rKP6lX1psgYYpa-4 |
| TECH-004 | Notifications Center | Technician | `/technician/notifications` | https://www.figma.com/design/NJzYZ0qvx1vHItu3ZaCJUp/Developing-Office-Building-Maintenance---Repair-Requests?node-id=30-1522&t=i9rKP6lX1psgYYpa-4 |
| TECH-005 | Technician Profile | Technician | `/technician/profile` | https://www.figma.com/design/NJzYZ0qvx1vHItu3ZaCJUp/Developing-Office-Building-Maintenance---Repair-Requests?node-id=30-2071&t=i9rKP6lX1psgYYpa-4 |
| PROF-001 | Shared Profile | All authenticated | `/profile` | PDF fallback: role-specific profile screen |

### Rule 7.1 — Không code màn hình ngoài registry nếu chưa được chốt
Nếu muốn thêm màn hình mới:

1. bổ sung vào registry;
2. thêm route;
3. thêm Figma frame;
4. chốt owner;
5. rồi mới code.

### Rule 7.2 — Tên screen, route, file name, component name phải bám registry
Không để xảy ra tình trạng:

- Figma gọi một kiểu;
- page file gọi kiểu khác;
- route gọi kiểu khác;
- PR gọi kiểu khác.

---

## 8. Frontend folder structure và boundary

### Rule 8.1 — Phải follow structure đã chốt
Frontend **BẮT BUỘC** theo cấu trúc:

```text
frontend/
└── src/
    ├── app/
    │   ├── router/
    │   ├── providers/
    │   ├── layouts/
    │   ├── store/
    │   └── guards/
    ├── pages/
    │   ├── auth/
    │   ├── employee/
    │   ├── manager/
    │   ├── technician/
    │   ├── errors/
    │   └── profile/
    ├── features/
    │   ├── auth/
    │   ├── requests/
    │   ├── triage/
    │   ├── assignments/
    │   ├── work-logs/
    │   ├── attachments/
    │   ├── comments/
    │   ├── notifications/
    │   ├── dashboard/
    │   ├── reports/
    │   └── master-data/
    └── shared/
        ├── ui/
        ├── constants/
        ├── lib/
        ├── hooks/
        ├── types/
        ├── utils/
        └── assets/
```

### Rule 8.2 — Ý nghĩa từng tầng

#### `app/`
Chỉ chứa cross-cutting app wiring:

- router;
- providers;
- layouts;
- auth guards;
- global store root;
- theme wiring.

#### `pages/`
Chỉ chứa page-level composition:

- route entry;
- page layout composition;
- section assembly;
- wiring giữa feature components;
- không chứa business logic nặng.

#### `features/`
Là nơi chứa logic theo domain/feature:

- `api/`
- `components/`
- `hooks/`
- `state/`
- `types/`
- `validation/`
- `mappers/` nếu cần
- `stories/` nếu team colocate stories theo feature

#### `shared/`
Chỉ chứa thứ thật sự generic và được dùng từ ít nhất 2 context rõ ràng.

### Rule 8.3 — Shared không được biến thành sọt rác
Không cho các thành phần sau vào `shared/` nếu còn mang nghiệp vụ riêng:

- `manager-triage-panel`
- `technician-work-log-form`
- `request-resolve-action`
- `assignment-history-panel`

Các component này phải ở feature gốc trước.

### Rule 8.4 — Shared promotion rule
Chỉ chuyển code vào `shared/` khi thỏa đủ:

1. đã dùng ở ít nhất 2 context rõ ràng;
2. tên đủ generic;
3. không phụ thuộc detail nghiệp vụ cũ;
4. API của component/hook đủ ổn định.

### Rule 8.5 — Folder bị cấm
Không tự tạo các folder mơ hồ như:

- `misc`
- `temp`
- `new`
- `final`
- `helper2`
- `common2`
- `components-old`

### Rule 8.6 — Naming conventions
BẮT BUỘC thống nhất:

- file/folder: `kebab-case`
- component/class/type chính: `PascalCase`
- function/variable/hook: `camelCase`
- constants: theo convention stack đã chốt nhưng phải nhất quán
- route path: lower-case, stable, noun-based

### Rule 8.7 — Một concept chính trên một file
Không nhồi nhiều component/service/mapping không liên quan vào cùng file.

### Rule 8.8 — File liên quan phải colocate
Ví dụ một feature component nên đặt gần:

- component;
- test;
- story;
- schema;
- hook;
- type;
- mapper.

---

## 9. Kiến trúc code frontend chuẩn

### Rule 9.1 — Page chỉ compose, không ôm business logic
Page component **KHÔNG ĐƯỢC**:

- gọi API trực tiếp bằng `fetch` / `axios` inline;
- tự viết status mapping;
- tự parse enum raw;
- tự validate form phức tạp;
- tự chứa logic transition workflow.

### Rule 9.2 — Mọi server interaction phải đi qua feature layer
Pattern tối thiểu:

- `features/<feature>/api/*.api.ts`
- `features/<feature>/hooks/use-*.ts`
- page gọi hook hoặc feature facade

### Rule 9.3 — Presentational component phải càng dumb càng tốt
Shared UI primitives và reusable display components phải ưu tiên:

- render theo props;
- không biết business rule;
- không biết endpoint;
- không biết role-specific transition.

### Rule 9.4 — Server state và UI state phải phân biệt rõ
- **Server state**: data từ API, cache, loading, refetch, mutation result.
- **UI state**: modal open, tab active, local draft, filter panel open, selected row.

Không đổ tất cả vào global store nếu không cần.

### Rule 9.5 — Global store chỉ dành cho cross-cutting client state
Ví dụ phù hợp:

- auth session summary;
- theme;
- layout/sidebar state;
- global notification badge summary nếu cần.

Không dùng global store cho:

- form draft cục bộ của một screen;
- table filter chỉ dùng ở một page;
- local modal state.

### Rule 9.6 — Import boundary phải rõ
- `pages/` có thể import từ `features/`, `shared/`, `app/`.
- `features/` có thể import từ `shared/`, và internal file cùng feature.
- feature A **KHÔNG NÊN** import internal file của feature B.
- nếu cần dùng chéo, B phải expose public interface rõ.

---

## 10. Design system, tokens, và component system

### Rule 10.1 — Design tokens là nguồn duy nhất cho design decisions lặp lại
Frontend **BẮT BUỘC** có token hoặc semantic constant cho tối thiểu:

- color;
- text color;
- background;
- border;
- spacing;
- radius;
- shadow;
- font size / line height;
- z-index;
- breakpoints.

### Rule 10.2 — Không hard-code raw values lặp lại trên màn hình
Không được rải rác khắp nơi các giá trị như:

- hex color lặp lại;
- `12px`, `16px`, `24px` tuỳ hứng;
- box-shadow copy/paste;
- border-radius khác nhau không có lý do;
- z-index ngẫu nhiên.

Nếu cần dùng lặp lại, phải đưa vào token/semantic constant.

### Rule 10.3 — Status / priority / SLA / role visual mapping phải centralize
Phải có **một nơi mapping duy nhất** cho:

- status label;
- status badge color;
- priority chip color;
- overdue/at-risk styling;
- role label nếu hiển thị.

### Rule 10.4 — Không render raw enum trực tiếp lên UI
Ví dụ:

- không render `IN_PROGRESS` trực tiếp;
- không render `ROLE_MANAGER` trực tiếp;
- không render status string từ API mà không qua mapping.

### Rule 10.5 — Base component set phải hoàn thiện trước khi build nhiều screen
Trước khi nhân rộng screen, tối thiểu phải có shared component cho:

- `AppShell`
- `Sidebar`
- `Topbar`
- `PageHeader`
- `Button`
- `Input`
- `Textarea`
- `Select`
- `DateInput` / `DatePicker` wrapper
- `Badge`
- `PriorityChip`
- `StatusBadge`
- `DataTable`
- `SearchField`
- `FilterBar`
- `EmptyState`
- `ErrorState`
- `LoadingSkeleton`
- `StatCard`
- `ConfirmDialog`
- `Toast / InlineAlert`
- `UploadArea`
- `CommentThread`
- `Timeline / ActivityList`

### Rule 10.6 — Reusable component phải có đủ states
Mỗi reusable component quan trọng phải có state tối thiểu nếu áp dụng:

- default;
- hover;
- focus;
- disabled;
- loading;
- error;
- empty/no-data;
- selected/active.

### Rule 10.7 — Ưu tiên component-driven development
Mọi UI phức tạp phải được tách theo thứ tự:

1. primitive/shared component;
2. composite component;
3. section;
4. page.

Không build page xong rồi mới cố rút component ra sau.

### Rule 10.8 — Story requirement
Nếu project có Storybook, các nhóm component sau **BẮT BUỘC** có stories:

- shared primitives;
- status/priority components;
- request card/list/table row;
- form fields;
- empty/error/loading states;
- manager triage panel;
- technician task action section;
- dashboard cards/charts wrappers nếu reusable.

---

## 11. Ngôn ngữ nghiệp vụ chuẩn cho frontend

### Rule 11.1 — Dùng đúng vocabulary chuẩn của dự án
Frontend phải thống nhất với vocabulary đã chốt:

- `Maintenance Request` hoặc `Request`
- `Ticket` chỉ dùng như display label nếu đã chấp nhận
- `requester` / `employee`
- `technician`
- `manager`
- `current_status`
- `status_history`
- `reported_category`
- `category`
- `reported_priority`
- `priority`
- `request_assignments`
- `work_logs`

### Rule 11.2 — Không dùng synonym lung tung trong code
Tránh mix:

- `ticket`, `request`, `issue`, `job`
- `staff`, `tech`, `worker`
- `admin`, `manager`, `facility-manager`

Nếu display label khác code-domain term, phải rõ ràng và có mapping.

### Rule 11.3 — Master data không được hard-code tản mát
Các danh mục như:

- roles;
- statuses;
- priorities;
- categories;
- locations

không được hard-code mỗi màn một kiểu.

### Rule 11.4 — Không lưu logic nghiệp vụ chỉ ở frontend
Frontend không được coi là nơi nắm logic chuẩn cho:

- status transition eligibility;
- due date calculation;
- priority weight;
- assignee eligibility;
- RBAC checks.

Frontend chỉ phản ánh spec/API và hỗ trợ UX.

---

## 12. Workflow và permission rules cho frontend

### Rule 12.1 — Frontend phải bám workflow chuẩn của dự án
Canonical workflow V1:

- `Submitted`
- `InReview`
- `Assigned`
- `InProgress`
- `OnHold`
- `Resolved`
- `Closed`
- `Rejected`
- `Reopen` / `Reopened` phải được chốt naming chính thức trước khi code enum

### Rule 12.2 — Các action phải bám role và current state
Tối thiểu:

- **Employee**: create request, xem request của mình.
- **Manager**: triage, set category/priority/due date, assign/reassign technician, close, reopen/reject theo spec.
- **Technician**: xem request được assign active, update work log, change working status hợp lệ, upload evidence, mark resolved.

### Rule 12.3 — Technician không được đóng ticket
Frontend **KHÔNG ĐƯỢC** hiển thị action đóng ticket cho Technician.

### Rule 12.4 — Close chỉ xuất hiện khi request đã Resolved
Nếu state không hợp lệ, action phải:

- không hiển thị; hoặc
- disabled + giải thích rõ.

### Rule 12.5 — Reassign không được làm mất history
Frontend manager reassign flow phải hỗ trợ đúng workflow, không ngụ ý overwrite assignment cũ.

### Rule 12.6 — Overdue phải hiển thị nhất quán
Một request được xem là overdue khi:

- có due date;
- đã quá due date;
- current state chưa terminal theo rule hệ thống.

Frontend phải dùng cùng logic hiển thị trên:

- dashboard;
- lists;
- detail pages;
- technician reminders;
- manager alerts.

### Rule 12.7 — Không dùng mockup label làm enum thật
Ví dụ nếu mockup dùng `Waiting Parts`, nhưng canonical enum chưa chốt như một status riêng, frontend không được tự tạo status mới trong code. Nếu business muốn giữ label này, phải chốt qua spec/master data trước.

### Rule 12.8 — Role-based visibility là BẮT BUỘC
- Employee chỉ thấy request của mình.
- Technician chỉ thao tác request có active assignment cho mình.
- Manager thấy và điều phối toàn bộ.

Frontend phải support đúng UX nhưng không được giả định client check là đủ. Backend vẫn là nơi chặn thật.

---

## 13. Routing, guards, và navigation

### Rule 13.1 — Route naming phải nhất quán
Route phải:

- lower-case;
- ổn định;
- không viết tắt khó hiểu;
- group theo role hoặc concern;
- giữ convention số nhiều/số ít rõ ràng.

### Rule 13.2 — Route guard là bắt buộc cho protected routes
BẮT BUỘC có:

- `require-auth`
- `require-role`
- forbidden page / redirect logic

### Rule 13.3 — Không dựa vào việc ẩn menu để coi như đã secure
Ẩn nút hoặc menu chỉ là UX. Mọi protected action vẫn phải xử lý response 401/403/404 từ backend đúng cách.

### Rule 13.4 — Menu/sidebar phải phản ánh đúng role layout
Không render menu Manager cho Technician hoặc ngược lại.

### Rule 13.5 — Active nav, page title, breadcrumb/back action phải nhất quán
Tất cả list/detail pages phải có:

- page title rõ;
- active nav highlight đúng;
- back action ổn định;
- route param handling nhất quán.

---

## 14. API integration rules cho frontend

### Rule 14.1 — API spec là hợp đồng chính thức
Không được:

- gọi endpoint “nghe miệng”;
- tự đoán response shape;
- tự bịa error code;
- đổi request payload local rồi hy vọng backend tự hiểu.

### Rule 14.2 — API client phải tập trung theo feature
Ví dụ:

- `features/requests/api/requests.api.ts`
- `features/triage/api/triage.api.ts`
- `features/assignments/api/assignments.api.ts`

Không gọi API trực tiếp trong JSX.

### Rule 14.3 — Tất cả list screens phải có query model rõ ràng
Nếu màn có search/filter/pagination/sort, phải chuẩn hóa:

- query params;
- default values;
- reset behavior;
- URL sync policy nếu team áp dụng.

### Rule 14.4 — Response parsing phải có typed mapping rõ
Không rải logic parse ở nhiều component.

### Rule 14.5 — Error handling phải thống nhất
Phân biệt tối thiểu:

- field validation error;
- business conflict;
- forbidden;
- not found;
- network/server error.

Mỗi loại phải có cách hiển thị chuẩn.

### Rule 14.6 — Server error không được nuốt im lặng
Mọi mutation quan trọng phải:

- hiện trạng thái loading;
- bắt lỗi;
- hiện message rõ;
- rollback UI nếu có optimistic UX.

### Rule 14.7 — Không dùng mock logic trong production path
Mock data chỉ được dùng trong:

- story;
- test;
- temporary dev mode có cờ rõ ràng.

Không hard-code analytics/dashboard values trong production build path.

---

## 15. List screens, tables, filters, và detail pages

### Rule 15.1 — List screen phải follow cùng một interaction pattern
Các màn như:

- Manager Request Queue;
- All Maintenance Requests;
- Technician Assigned Requests / My Tasks;
- Employee My Requests

phải thống nhất pattern tổng quát:

1. page title;
2. search field;
3. filter bar;
4. primary table/list;
5. row actions;
6. pagination / empty result / error state.

### Rule 15.2 — Search/filter placement phải thống nhất theo component chung
Không để mỗi màn tự tạo một kiểu filter UI khác nhau nếu cùng loại pattern.

### Rule 15.3 — Data table behavior phải đồng nhất
Tối thiểu thống nhất:

- column alignment;
- row action cell;
- badge cell style;
- empty table state;
- loading skeleton;
- pagination placement;
- responsive overflow behavior.

### Rule 15.4 — Detail page phải có section order rõ ràng
Đối với request/task detail, thứ tự section nên ổn định:

1. header / title / ID / status;
2. summary information;
3. due/SLA/priority/category/location;
4. description;
5. attachments/evidence;
6. timeline / status history / activity;
7. comments / communication;
8. role-specific action section.

### Rule 15.5 — Role-specific action section không được lẫn lộn
- Employee detail không có triage/assign controls.
- Manager detail có triage + assign/reassign + close/reopen controls theo state.
- Technician detail có work log / evidence / resolve controls theo state.

---

## 16. Forms, validation, và upload

### Rule 16.1 — Cùng loại form phải cùng validation pattern
BẮT BUỘC thống nhất:

- required marker;
- label placement;
- helper text;
- inline error text;
- submit loading state;
- disable/enable logic;
- success message pattern.

### Rule 16.2 — Form phải có label thật, không dùng placeholder thay label
Placeholder chỉ là hint phụ, không phải label chính.

### Rule 16.3 — Required field không được chỉ dựa vào màu
Nếu field là required, phải có indicator rõ ràng bằng text/ký hiệu + semantics phù hợp.

### Rule 16.4 — Error message phải mô tả được vấn đề
Không dùng error mơ hồ kiểu:

- `Invalid input`
- `Something went wrong`
- `Error`

Nếu lỗi ở field, phải chỉ ra field nào sai và sai thế nào.

### Rule 16.5 — Client-side validation chỉ để hỗ trợ UX
Validation thật vẫn do server enforce. Frontend phải map lỗi server về field/global state rõ ràng.

### Rule 16.6 — Validation schema phải nằm trong feature
Ví dụ:

- `features/auth/validation/login.schema.ts`
- `features/requests/validation/request.schema.ts`

Không viết validator rải trong page JSX.

### Rule 16.7 — Upload policy V1 phải thống nhất với backend
Mặc định V1:

- tối đa 3 file mỗi action upload;
- chỉ ảnh `.jpg`, `.jpeg`, `.png` trừ khi spec được mở rộng;
- size limit theo config server;
- frontend phải validate sớm để hỗ trợ UX nhưng backend mới là nguồn enforce.

### Rule 16.8 — Upload UX phải rõ ràng
Mọi upload UI phải thể hiện rõ:

- allowed file types;
- file count limit;
- max size nếu có;
- upload progress nếu áp dụng;
- rejected file reason;
- trạng thái thành công/thất bại.

### Rule 16.9 — Không submit form “im lặng”
Mọi submit phải có feedback rõ:

- loading;
- success;
- error.

---

## 17. UI states bắt buộc cho mọi màn chính

### Rule 17.1 — Mọi screen chính phải có đủ 4 state
BẮT BUỘC có:

- `loading`
- `empty`
- `error`
- `success/data`

### Rule 17.2 — Không được coi “không có dữ liệu” là lỗi
Empty state và error state là hai loại khác nhau.

### Rule 17.3 — Empty state phải có guidance
Empty state tốt phải có:

- title ngắn;
- mô tả 1 dòng;
- CTA nếu có hành động kế tiếp.

### Rule 17.4 — Error state phải retry được nếu phù hợp
List/detail pages nên có nút retry hoặc hành động phục hồi hợp lý.

### Rule 17.5 — Loading state phải phù hợp ngữ cảnh
- list/table: skeleton hoặc table placeholder;
- detail: summary skeleton + section skeleton;
- button action: button loading state;
- chart/report: card/chart placeholder.

---

## 18. Accessibility baseline bắt buộc cho V1

### Rule 18.1 — Keyboard focus phải nhìn thấy rõ
Không được remove focus ring mà không có replacement rõ ràng.

### Rule 18.2 — Mọi control tương tác phải có accessible name
Áp dụng cho:

- input;
- select;
- button;
- icon-only button;
- upload trigger;
- tabs;
- menu items.

### Rule 18.3 — Form phải có labels và instructions cần thiết
Những field có format hoặc điều kiện đặc biệt phải có instruction rõ.

### Rule 18.4 — Status/priority không được chỉ truyền đạt bằng màu
Nếu dùng màu cho status/priority, nên kèm text label, icon hoặc badge pattern rõ ràng.

### Rule 18.5 — Error phải được diễn đạt bằng text
Không được chỉ tô đỏ field mà không có message mô tả.

### Rule 18.6 — Modal/dialog phải có focus management chuẩn
Nếu dùng modal:

- focus vào modal khi mở;
- trap focus hợp lý;
- close bằng keyboard nếu phù hợp;
- return focus khi đóng.

### Rule 18.7 — Bảng dữ liệu phải giữ cấu trúc đọc được
- cột phải có header rõ;
- action cell phải có nhãn;
- row click không được làm mất khả năng dùng keyboard.

---

## 19. Responsive rules

### Rule 19.1 — Responsive chỉ được làm theo design constraints hoặc rule fallback đã chốt
Không tự đổi layout lớn nếu không có frame responsive tương ứng.

### Rule 19.2 — Sidebar collapse behavior phải thống nhất
Tất cả role layouts phải dùng cùng rule collapse/expand đã chốt.

### Rule 19.3 — Table overflow strategy phải thống nhất
Nếu table rộng:

- ưu tiên horizontal scroll hoặc responsive container rõ ràng;
- không tự ý cắt bỏ cột quan trọng;
- không ép thành card layout nếu chưa được duyệt.

### Rule 19.4 — Form reflow phải nhất quán
Nếu desktop là 2 cột, khi xuống màn hẹp phải có rule chuyển 1 cột rõ ràng và dùng chung.

### Rule 19.5 — Không phát minh mobile UX mới khi chưa có design
Nếu chưa có mobile frame, chỉ làm responsive ở mức an toàn để không vỡ layout và không phá flow.

---

## 20. Testing, stories, và QA

### Rule 20.1 — Frontend phải test các flow sống còn
BẮT BUỘC có coverage phù hợp cho:

- login;
- create request;
- request list/detail;
- manager triage;
- manager assign/reassign;
- technician update status + work log;
- technician resolve;
- manager close/reopen nếu scope dùng;
- attachment validation;
- role-based route access.

### Rule 20.2 — Shared component quan trọng phải có stories hoặc visual evidence tương đương
Ít nhất cho:

- button/input/select/textarea;
- status badge / priority chip;
- filter bar / search;
- data table;
- empty/error/loading;
- upload area;
- comment thread/timeline nếu reusable.

### Rule 20.3 — Bug fix nên có regression coverage
Nếu fix bug liên quan:

- workflow;
- permission;
- status mapping;
- route guard;
- upload validation

thì nên thêm test hoặc story tái hiện bug.

### Rule 20.4 — Không coi manual test qua loa là đủ cho reusable UI
Reusable UI phải ít nhất có story + manual verification rõ.

---

## 21. PR rules dành riêng cho frontend

### Rule 21.1 — PR phải nhỏ và review được
Một PR frontend lý tưởng chỉ nên bao phủ:

- một flow nhỏ; hoặc
- một screen cluster; hoặc
- một feature module rõ ràng.

### Rule 21.2 — PR UI phải tự mô tả được
Mọi PR UI phải có:

- screen IDs bị ảnh hưởng;
- routes bị ảnh hưởng;
- Figma frame links;
- screenshots/video;
- note về loading/empty/error states đã xử lý.

### Rule 21.3 — Không merge khi còn console log, commented dead code, hard-coded mock text production
Bị cấm merge.

### Rule 21.4 — PR đổi contract phải update spec trong cùng PR
Nếu frontend thay đổi theo contract mới, docs/spec phải đi cùng, không “để sau”.

### Rule 21.5 — PR có UI chênh Figma phải giải thích rõ
Nếu có chênh lệch do kỹ thuật hoặc do design quyết định mới, phải ghi rõ trong PR.

---

## 22. Definition of Done cho một frontend task

Một frontend task chỉ được coi là Done khi thỏa đủ các điều kiện áp dụng:

- route hoạt động đúng;
- role access đúng;
- UI bám đúng Figma frame được chỉ định;
- dùng đúng shared/component/tokens đã chốt;
- không hard-code master data tản mát;
- loading / empty / error / success đã có;
- validation và submit feedback đã có;
- a11y baseline không bị phá;
- code đặt đúng folder;
- screenshots hoặc visual evidence đã có;
- test/story phù hợp đã có;
- PR đã được review và approved.

Không chấp nhận Done theo kiểu:

- “UI tạm vậy đã”;
- “backend xong rồi frontend polish sau”;
- “màn này chưa có empty/error state nhưng merge trước”; 
- “component này để ở shared tạm cho tiện”.

---

## 23. Danh sách cấm cho frontend dev

Frontend dev **KHÔNG ĐƯỢC**:

1. tự thêm screen ngoài registry;
2. tự đổi route naming sau kickoff freeze;
3. tự tạo status mới trong code;
4. hard-code category/priority/status ở nhiều màn;
5. gọi API trực tiếp trong page component;
6. dùng raw enum lên UI;
7. để business logic nằm trong shared primitive;
8. copy-paste component gần giống thay vì tái sử dụng component chuẩn;
9. merge UI chưa đối chiếu Figma;
10. bỏ qua loading/empty/error states;
11. coi mockup label là canonical backend enum;
12. invent responsive layout lớn khi không có design;
13. để file/component vào sai folder boundary;
14. commit code “temporary” không có issue/ghi chú rõ;
15. dùng mock data trong production path.

---

## 24. Quy trình xử lý ambiguity / thiếu spec

Khi dev gặp trường hợp:

- Figma thiếu state;
- Figma thiếu responsive;
- Use Case và mockup lệch nhau;
- route param chưa chốt (`requestId` vs `assignmentId`);
- enum label mockup lệch canonical enum;
- API contract chưa có field cần thiết;
- component dùng chung chưa có variant tương ứng;

thì quy trình bắt buộc là:

1. không tự đoán rồi merge;
2. ghi rõ ambiguity trong issue hoặc decision note;
3. đề xuất 1 hướng xử lý ngắn, có impact rõ;
4. chốt source of truth;
5. cập nhật doc nếu cần;
6. mới code tiếp.

---

## 25. Bộ component/section nên hoàn thành trước khi scale nhiều màn

| Nhóm | Thành phần nên có trước | Ghi chú |
|---|---|---|
| App shell | sidebar, topbar, page container, page header | dùng chung cho manager / technician / employee nếu cùng shell |
| Inputs | input, textarea, select, date input, file upload trigger | cùng pattern validation |
| Feedback | badge, priority chip, inline alert, toast, loading skeleton, empty state, error state | dùng lại xuyên suốt |
| Data display | stat card, data table, search field, filter bar, pagination | dashboard/list screens |
| Collaboration | comment thread, timeline/activity list, attachment preview | detail screens |
| Actions | confirm dialog, destructive button pattern, submit button loading | assign/reject/resolve/close flows |

---

## 26. Tài liệu này được build dựa trên các nguồn sau

### Nguồn nội bộ của dự án
- `Proposal`
- `UseCaseDescription`
- `ERD_Content`
- `working-agreement-office-building-maintenance.md`
- `office-building-maintenance-folder-structure.md`
- Figma/mockup screens cho Employee / Manager / Technician

### Nguồn uy tín bên ngoài dùng để rút nguyên tắc thực hành
- **Figma Help Center**: Dev Mode, inspecting, ready-for-dev handoff
- **Storybook Docs**: component-driven development, stories as UI states, UI testing in isolation
- **Atlassian Design**: design tokens as single source of truth
- **W3C WAI**: labels, instructions, validation errors, keyboard focus, accessible forms
- **React Docs**: tách UI thành component và mô tả state rõ ràng từ mockup
- **Ian Sommerville — Software Engineering**: requirements, architecture, design, testing, evolution
- **Hassan Gomaa — Software Modeling and Design**: use case driven design, multiple views, architecture and quality attributes
- **UML/OOAD references**: vai trò của requirements, architecture, design, implementation, deployment trong mô hình hóa hệ thống

---

## 27. Kết luận thực thi ngắn gọn cho dev

Nếu phải nhớ ngắn gọn, dev chỉ cần nhớ đúng 10 ý này:

1. Build theo **feature/domain**, không build theo kiểu code lung tung theo màn.
2. Deliver theo **flow/screen** đã chốt trong registry.
3. Figma là source of truth cho UI; spec/API là source of truth cho behavior/data.
4. Không tự bịa design, route, status, role, hay workflow.
5. Page chỉ compose; business logic nằm ở feature layer.
6. Shared chỉ chứa thứ thật sự generic.
7. Status/priority/role mapping phải có **một nơi định nghĩa**.
8. Mọi screen chính phải có **loading / empty / error / success**.
9. Mọi PR UI phải có **screen ID + Figma link + screenshot**.
10. Gặp ambiguity: **dừng, hỏi, chốt, rồi mới code**.
