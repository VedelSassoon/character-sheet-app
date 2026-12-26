# ADR-0009: Campaign-scoped authorization model

- **Status:** Accepted
- **Date:** 2026-12-24

## Context and problem statement

The same account can be a GM in one campaign and a player in another, and roles change often (invites, transfers, removals). Characters must be visible in full to the owner and GM, and only in summary to other players. Mistakes here expose other users' data.

## Decision drivers

- Correct, immediately effective role changes
- No information leaks through status codes or DTOs
- Every rule testable

## Considered options

1. Campaign roles stored as memberships and looked up per request. Site roles as identity-provider app roles in the token. One central authorization service
2. All roles carried as token claims
3. Generic policy engine or ACL tables

## Decision outcome

Chosen option: **option 1**, because campaign roles are per-resource and change frequently. Token claims would be stale until the token refreshed. Site roles (`ContentAdmin`) are global and rarely change, so token claims fit them.

**Rules decided**
- **Ownership**
  - A character has one permanent owner and belongs to at most one campaign.
  - Owner and GM have full view and edit. Only the owner can delete.
  - Other players see a summary: name, species, class, current health, owner display name.
- **Campaign roles**
  - Exactly one GM, with transfer to a current player.
  - The GM can remove players. Removed or departing players' characters become standalone.
  - Deleting a campaign detaches its characters and never deletes them.
- **Status codes:** `404` when existence must not be revealed, `403` when the caller can know the resource exists.
- **Invites:** 256-bit random tokens, stored hashed, expiring, revocable, join-as-player only.

The full matrix is in [authorization.md](../security/authorization.md).

### Consequences

- Good, because role changes take effect on the next request, and all decisions are in one testable service.
- Bad, because every authorized request does a membership lookup. That's acceptable: the data is already being loaded.

### Confirmation

- An integration test for every matrix cell and edge case. Test names include the row IDs.
- Test E14 asserts the summary DTO's exact fields.
- `security-reviewer` checks diffs against the matrix.
