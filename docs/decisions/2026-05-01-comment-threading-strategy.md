# Decision Note: Comment Threading Strategy

Date: 2026-05-01  
Author: Codex  
Status: `accepted`  
Supersedes: none  
Superseded by: none

## Context

The schema supports `parent_comment_id`, but V1 does not need unbounded nesting, edit, or delete flows.

## Decision

Comments support one reply level. A reply must target a top-level parent on the same request. Reply-to-reply returns `422 INVALID_REPLY_TARGET`.

Edit/delete are not implemented in Slice 8, and `is_edited` remains future-ready schema state.

## Impact

The UI hides reply affordance on replies. Backend remains the source of truth and rejects invalid parent targets.
