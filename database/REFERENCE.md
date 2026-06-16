# REFERENCE — Database Prototype Data

> **QUAN TRỌNG: Thư mục này là dữ liệu PROTOTYPE/THAM CHIẾU, không phải seed chính thức.**

---

## Trạng thái

| Trạng thái | Mô tả |
|---|---|
| **Mục đích** | Dữ liệu mẫu prototype dùng để tham chiếu khi build canonical seeds |
| **Không được** | Import trực tiếp vào DB production hoặc dùng làm migration source |
| **Seed chính thức** | Nằm tại `backend/prisma/seed.ts` (tạo ở Slice 1) |

---

## Trạng thái từng file

| File | Trạng thái | Hành động |
|---|---|---|
| `roles.csv` | ⚠️ Lệch canonical — có `ADMIN`, thiếu `MANAGER` | Tham chiếu, regenerate trong seed |
| `request_statuses.csv` | ❌ Sai schema — có cột `request_id`, tên trạng thái dùng `Open`/`On Hold` | Tham chiếu, regenerate hoàn toàn |
| `priority_levels.csv` | ✅ Gần khớp canonical | Tham chiếu, seed lại theo schema SQL |
| `request_categories.csv` | ✅ Khớp business logic | Tham chiếu khi viết seed |
| `locations.csv` | ⚠️ Reference-only | Tham chiếu, tạo lại sample mới |
| `users.csv` | ⚠️ Prototype, không có password hash thật | Không dùng, tạo account demo mới |
| `maintenance_requests.csv` | 🔵 Prototype dữ liệu giả | Không dùng cho seed chính thức |
| `request_assignments.csv` | 🔵 Prototype | Không dùng |
| `work_logs.csv` | 🔵 Prototype | Không dùng |
| `status_history.csv` | 🔵 Prototype | Không dùng |
| `request_attachments.csv` | 🔵 Prototype | Không dùng |
| `request_comments.csv` | 🔵 Prototype | Không dùng |
| `notifications.csv` | 🔵 Prototype | Không dùng |
| `work_tags.csv` | 🔵 Ngoài scope V1 | Không implement |
| `has_work_tags.csv` | 🔵 Ngoài scope V1 | Không implement |
| `status_labels.csv` | 🔵 Ngoài scope V1 | Không implement |

---

## Legacy-to-Canonical mapping nhanh

### Roles

| Legacy (`roles.csv`) | Canonical |
|---|---|
| `ADMIN` (ADM) | Không map — không có role này trong scope V1 |
| `TECHNICIAN` (TCH) | `TECHNICIAN` |
| `EMPLOYEE` (EMP) | `EMPLOYEE` |
| _(thiếu)_ | **`MANAGER`** — phải thêm mới trong seed |

### Statuses (từ `request_statuses.csv`)

| Legacy label | Canonical code |
|---|---|
| `Open` | `Submitted` |
| _(không có)_ | `InReview` |
| `Assigned` | `Assigned` |
| `In Progress` | `InProgress` |
| `On Hold` | `OnHold` |
| `Resolved` | `Resolved` |
| `Closed` | `Closed` |
| _(không có)_ | `Rejected` |

Canonical status set đầy đủ: **Submitted, InReview, Assigned, InProgress, OnHold, Resolved, Closed, Rejected**

### Priorities

| Legacy code | Canonical name | SLA hours |
|---|---|---|
| `CRIT` | Critical | 4 |
| `HIGH` | High | 8 |
| `MED` | Medium | 24 |
| `LOW` | Low | 72 |
| `PLAN` | Planned | 168 |

---

## Seed chính thức sẽ được tạo tại Slice 1

Xem: `backend/prisma/seed.ts`  
Xem mapping đầy đủ: `Project/docs/audit/legacy-to-canonical-mapping.md` (tạo tại Slice 1)
