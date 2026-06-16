# Manager Settings API

Base path: `/api/v1`

All endpoints require a Bearer access token with role `MANAGER`.

## GET `/manager/settings`

Returns the backend-backed MGR-008 settings payload:

- reference data: `statuses`, `priorities`, `categories`, `locations`, `roles`
- policy data: `upload`, `workflow.terminalStatuses`
- interactive config: `systemConfiguration.defaultPriorityCode`, `systemConfiguration.technicianWorkloadLimit`
- current-user UI preferences: `appearance.themeMode`, `appearance.language`, `appearance.timeZone`
- backend capability flags for supported and unsupported actions

Unsupported V1 actions are explicit capabilities: backup/restore and auto-assignment are returned as disabled.

## PATCH `/manager/settings/system-configuration`

Updates the supported singleton system configuration.

Request fields:

- `defaultPriorityCode`: active priority code, for example `MED`
- `technicianWorkloadLimit`: integer `1..20`

The backend applies `defaultPriorityCode` when an employee creates a request without a reported priority. `technicianWorkloadLimit` drives technician workload banding.

## PATCH `/manager/settings/appearance`

Upserts the current manager UI preferences:

- `themeMode`: only `SYSTEM_LIGHT` is currently supported
- `language`: persisted locale string
- `timeZone`: persisted IANA timezone string

## GET `/manager/settings/export`

Returns a `text/csv` export of manager-visible request/system data.

Common errors: `400 VALIDATION_ERROR`, `401 UNAUTHORIZED`, `403 FORBIDDEN`.
