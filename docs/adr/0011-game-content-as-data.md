# ADR-0011: Core rules as code, game content as data

- **Status:** Accepted
- **Date:** 2026-12-24

## Context and problem statement

The core rules (damage types, attack resolution, armor and shields) are fixed. Content built on those rules (weapons, powers, items, species, classes, rules text) will grow. In phase 2, non-developers must be able to change it without a release (FR-REF-3). Reference browsing must be public and must work while the database is paused (FR-REF-1, FR-REF-2).

## Decision drivers

- Game math in exactly one place (C#)
- Content changes without a release (phase 2)
- Reference reads independent of the database
- One validation path for every content source

## Considered options

1. A closed set of mechanics in code, content as versioned data. v1 in the repo; phase 2 in Blob Storage snapshots
2. Content in Azure SQL with an admin UI
3. Content in the repo, edited through a Git-backed CMS (admin edits open PRs)

## Decision outcome

Chosen option: **option 1**, because reads never touch SQL, costs stay at about zero, and content is validated the same way whatever its source.

**Mechanics and content**
- `Game.Domain` defines the mechanics. Content schemas may use only those mechanics. A new mechanic requires a code change and an ADR.
- Content IDs are stable slugs, never reused. Referenced entries are retired, not deleted.
- Characters reference content by ID. **Values are live**: characters always reflect current content.

**One validator** serves CI now and the admin API later.

**Access:** application code reads content only through `IContentCatalog`.

**v1 storage**
- `/content` in the repository, copied into the image and loaded at startup.
- Served publicly with `ETag` and `Cache-Control`.

**Phase 2 storage**
- Versioned snapshots in Blob Storage, with a `current` pointer.
- The blob ETag handles concurrent publishes. Rollback moves the pointer.
- Admins draft, then publish. Admin endpoints require the `ContentAdmin` role.

**Display:** content Markdown is sanitized before rendering.

**Rejected alternatives**
- **SQL:** every public read would wake the database.
- **Git-backed CMS:** publishing needs a deploy, and admins need GitHub accounts. It remains a fallback.

### Consequences

- Good, because the rules engine stays authoritative, and reference stays available when the database is down.
- Bad, because live values mean a content edit changes every character holding that entry immediately. Draft → publish is the review point.
- Bad, because content schemas depend on unresolved [game rules](../product/game-rules.md#open-questions).

### Confirmation

- The CI content validation gate.
- An architecture test confirms content endpoints don't depend on `DbContext`.
- Authorization row R1.
