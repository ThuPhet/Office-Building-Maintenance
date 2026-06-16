# Decision Note: Technician Workload Bands

Date: 2026-05-01  
Author: Codex  
Status: `accepted`  

## Context

Manager technician views need a compact workload signal without adding new schema fields.

## Decision

Compute workload from active assignment count:

- `idle`: 0
- `balanced`: 1-2
- `busy`: 3-5
- `overloaded`: 6 or more

The UI always shows the numeric active task count next to the band in list/profile context.

## Impact

No `skills` or `availability` prototype-only fields are introduced.
