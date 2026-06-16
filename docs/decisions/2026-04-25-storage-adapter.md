# Request Attachment Storage Adapter

Status: accepted

## Context

Slice 3 introduces request evidence uploads. V1 must be local-dev friendly but should not bake filesystem logic into request business code.

## Options considered

- Write directly from `RequestsService`: fastest, but couples workflow logic to local disk.
- Store files in database: simple backup story but poor fit for binary images and future cloud storage.
- `StorageAdapter` interface with local filesystem implementation: keeps request service storage-agnostic.

## Decision

Introduce `StorageAdapter` and bind it to `LocalFsStorageAdapter` in `StorageModule`. Files are stored below `UPLOAD_DIR` as relative paths using `requests/{requestId}/{uuid}.{ext}`. The business service stores only metadata and the relative stored path.

## Impact

- Upload validation is enforced before storage.
- If database transaction fails after a file write, saved files are removed best-effort.
- Future S3/cloud storage can replace the adapter without changing request creation logic.

## Files/modules affected

- `apps/backend/src/common/storage/*`
- `apps/backend/src/common/upload/*`
- `apps/backend/src/modules/requests/requests.service.ts`
- `apps/backend/.env.example`
