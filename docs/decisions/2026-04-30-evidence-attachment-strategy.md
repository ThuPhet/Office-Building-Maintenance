# Evidence Attachment Strategy for S6

## Context

Technicians must provide visual evidence before marking a task resolved. The schema already has `request_attachments.attachment_type`, so Slice 6 should avoid a migration unless the existing model is insufficient.

## Decision

- Technician evidence uses the existing `request_attachments` table.
- `attachment_type` is namespaced:
  - `TECHNICIAN_EVIDENCE_BEFORE`
  - `TECHNICIAN_EVIDENCE_AFTER`
  - `TECHNICIAN_EVIDENCE_OTHER`
- Evidence upload is allowed only for active assignees while status is `Assigned`, `InProgress`, or `OnHold`.
- Resolve requires at least one attachment whose type starts with `TECHNICIAN_EVIDENCE`.
- Upload policy remains the V1 policy: up to 3 JPG/JPEG/PNG files, max 5MB each by server config.

## Impact

Affected modules: backend `attachments`, `requests`; frontend `features/attachments`, shared `FilePicker`.

## Status

Status: accepted
