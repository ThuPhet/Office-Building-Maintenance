# Technician Tasks API

All endpoints use `/api/v1`, require a valid access token, and require role `TECHNICIAN`.
Technicians only see requests with an active assignment for their authenticated user id.

## GET `/technician/assignments`

Query params: `status`, `priorityId`, `page`, and `pageSize`.

Returns paginated active assignments with request summary, requester, and active assignment metadata.

## GET `/technician/assignments/:requestId`

Returns task detail with `activeAssignment`, requester attachments, technician evidence, work logs, status history, and server-derived action permissions:

```json
{
  "permissions": {
    "canStartWork": true,
    "canPutOnHold": false,
    "canResumeWork": false,
    "canAddWorkLog": true,
    "canUploadEvidence": true,
    "canResolve": false
  },
  "workLogs": [],
  "evidence": []
}
```

If the request is not actively assigned to the current technician, the endpoint returns `403` without exposing ownership details.

## POST `/technician/assignments/:requestId/work-logs`

Adds a technician work log. When `statusTransition` is present, the endpoint also updates request status and writes `status_history` in the same transaction.

Request body:

```json
{
  "logNote": "Started cooling diagnostics",
  "statusTransition": "START_WORK",
  "timeSpentMinutes": 20
}
```

Valid `statusTransition` values:

| Value | Required current status | New status |
|---|---|---|
| `START_WORK` | `Assigned` | `InProgress` |
| `PUT_ON_HOLD` | `InProgress` | `OnHold` |
| `RESUME_WORK` | `OnHold` | `InProgress` |

Validation:

- `logNote`: trimmed string, 5-1000 characters.
- `timeSpentMinutes`: optional integer, 0-1440.
- Without `statusTransition`, current status must be `Assigned`, `InProgress`, or `OnHold`.

Errors:

- `400 VALIDATION_ERROR` for invalid body fields.
- `403 FORBIDDEN` when the request is not actively assigned to the technician.
- `422 INVALID_STATUS_TRANSITION` when the requested transition is not allowed.

Notifications:

- Creates best-effort `WORK_STATUS_CHANGED` notifications for active managers only when the status changes.

## POST `/technician/assignments/:requestId/evidence`

Uploads technician evidence for an actively assigned task. The body is multipart form data:

| Field | Type | Required | Notes |
|---|---|---|---|
| `files` | file[] | yes | 1-3 images, JPG/JPEG/PNG, max 5MB each by server config |
| `label` | string | no | `BEFORE`, `AFTER`, or `OTHER`; defaults to `OTHER` |

The backend stores `RequestAttachment.attachmentType` as:

- `TECHNICIAN_EVIDENCE_BEFORE`
- `TECHNICIAN_EVIDENCE_AFTER`
- `TECHNICIAN_EVIDENCE_OTHER`

Allowed current statuses: `Assigned`, `InProgress`, `OnHold`.

Errors:

- `400 VALIDATION_ERROR` for file policy or label validation.
- `403 FORBIDDEN` when the request is not actively assigned to the technician.
- `422 EVIDENCE_NOT_ALLOWED` when current status does not allow evidence upload.

Response is the refreshed technician task detail.

## POST `/technician/assignments/:requestId/resolve`

Marks an actively assigned task resolved.

Request body:

```json
{
  "completionNote": "Replaced relay and verified cooling"
}
```

Guards:

- Current status must be `InProgress`.
- At least one attachment with `attachmentType` starting `TECHNICIAN_EVIDENCE` must exist.
- `completionNote` is trimmed and must be 5-2000 characters.

Side effects:

- Updates request `InProgress -> Resolved`.
- Writes `status_history` with the completion note.
- Adds a work log entry prefixed with `Marked as Resolved:`.
- Creates best-effort `REQUEST_RESOLVED` notifications for active managers and the requester.

Errors:

- `400 VALIDATION_ERROR` for invalid body fields.
- `403 FORBIDDEN` when the request is not actively assigned to the technician.
- `422 REQUEST_NOT_RESOLVABLE` when current status is not `InProgress`.
- `422 RESOLVE_REQUIRES_EVIDENCE` when technician evidence is missing.
