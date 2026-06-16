# Decision Note: Close/Reopen UX

Date: 2026-04-30  
Author: Codex  
Status: `accepted`  
Supersedes: none  
Superseded by: none

---

## Context

Manager request detail needs a verification section that supports final close and reopen. The UX must match existing modal patterns for reject and technician resolve while keeping business eligibility server-driven.

## Options considered

### Option A: Inline textareas inside the detail page

- Pros: Fewer clicks.
- Cons: Adds persistent form noise to MGR-004 and mixes action state into the page.

### Option B: Modal per action

- Pros: Matches existing reject/resolve patterns, keeps the detail page scannable, and supports focus restoration.
- Cons: Requires one extra click before submit.

### Option C: Icon-only actions

- Pros: Compact.
- Cons: Too ambiguous for destructive close/reopen actions.

## Decision

**Decision:** Use one modal for Close and one modal for Reopen. Close has optional `closingNote` with blank allowed or 5 to 1000 characters. Reopen requires `reason` from 5 to 1000 characters.

## Impact

MGR-004 now renders a Verification card after Assignment and before Timeline. The card renders Close/Reopen only from backend permissions.

## Files / modules affected

- `Project/apps/frontend/src/features/closeout/components/verification-panel.tsx`
- `Project/apps/frontend/src/features/closeout/components/close-modal.tsx`
- `Project/apps/frontend/src/features/closeout/components/reopen-modal.tsx`
- `Project/apps/frontend/src/pages/manager/manager-request-detail-page.tsx`

## Review notes

Figma MCP could not access the source file during implementation; `Project/Figma/Manager.pdf` page 6 was used as FG-FALLBACK for section order and card hierarchy.
