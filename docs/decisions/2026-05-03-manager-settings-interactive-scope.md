# Decision Note: Manager Settings Interactive Scope

Date: 2026-05-03

## Context

The original Slice 9 decision made `/manager/settings` read-only. MGR-008 now requires a backend-backed settings page that matches the six-card design while avoiding unsupported or high-risk system actions.

## Decision

Supersede the read-only UI with an interactive safe subset:

- profile, avatar, and password reuse existing auth endpoints
- notification preferences add event-group fields for MGR-008
- system configuration persists `defaultPriorityCode` and `technicianWorkloadLimit`
- appearance persists user-scoped `SYSTEM_LIGHT`, language, and timezone
- CSV export is manager-only
- backup, restore, and auto-assignment execution remain unsupported and are exposed as disabled backend capabilities

## Impact

Backend remains authoritative for RBAC, validation, persistence, notification suppression, default priority application, technician workload banding, and unsupported action flags. The frontend renders disabled controls from API capabilities instead of hard-coding assumptions.
