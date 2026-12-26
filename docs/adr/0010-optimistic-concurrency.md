# ADR-0010: Optimistic concurrency with ETags

- **Status:** Accepted
- **Date:** 2026-12-24

## Context and problem statement

A character's owner and its GM can edit the same sheet at the same time. Without detection, the last write silently wins. Offline clients and sync are out of scope.

## Decision drivers

- No silent lost updates (FR-CHR-6)
- A standard HTTP mechanism that desktop clients can also use

## Considered options

1. `rowversion` exposed as `ETag`, with `If-Match` required on writes
2. Pessimistic locking (edit locks)
3. Last write wins

## Decision outcome

Chosen option: **`rowversion` + `ETag`/`If-Match`**, because it's standard HTTP, needs no lock management, and maps directly to EF Core concurrency tokens.

- GET returns an `ETag`. PUT, PATCH and DELETE require `If-Match`.
- Missing → `428`. Stale → `412`.
- Changes to child entities update the aggregate root's `UpdatedAt`, so its `RowVersion` changes too.
- The client shows a conflict message and reloads. There's no automatic merge.

### Consequences

- Good, because conflicts are always detected and reported.
- Bad, because clients must keep track of ETags. The generated client helps.

### Confirmation

- Integration test E11.
- A unit test confirms that child changes bump the root version.
