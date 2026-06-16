# Decision Note: Manager Settings Read-Only

Date: 2026-05-01  
Author: Codex  
Status: `accepted`  

## Context

Managers need visibility into canonical master data and upload/workflow rules, but Slice 9 explicitly excludes editing settings.

## Decision

Expose `GET /manager/settings` and render all settings as read-only tables/summary text. The page includes an explicit message that editing is unavailable in V1 core.

## Impact

The UI does not imply write capability or invent business behavior outside backend support.
