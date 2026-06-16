# Ticket Number Strategy

Status: accepted

## Context

Slice 3 needs Employee request creation to produce human-readable, unique ticket numbers under concurrent submissions.

## Options considered

- Timestamp/random suffix: simple but not sequential and harder for business users to read.
- Count existing rows per year: easy to understand but unsafe under concurrent submit.
- Counter table inside the same transaction: slightly more schema, but atomic and explicit.

## Decision

Use `app_sequences` with one row per ticket-year counter. `TicketSequenceService.nextTicketNo(tx)` increments `ticket_no_YYYY` inside the request creation transaction and returns `REQ-YYYY-NNNNNN`.

## Impact

- Adds Prisma model/table `AppSequence`.
- Request creation must call ticket generation inside the same `prisma.$transaction`.
- Seed sets the yearly sequence to at least the seeded demo request count to avoid collisions.

## Files/modules affected

- `apps/backend/prisma/schema.prisma`
- `apps/backend/prisma/migrations/0003_add_app_sequences/migration.sql`
- `apps/backend/src/modules/requests/ticket-sequence.service.ts`
- `apps/backend/src/modules/requests/requests.service.ts`
