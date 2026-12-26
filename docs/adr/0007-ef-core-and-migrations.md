# ADR-0007: EF Core, with migrations as a release step

- **Status:** Accepted
- **Date:** 2026-12-26

## Context and problem statement

The schema will change often while the game rules are finalized. During a release, schema changes must be reviewable, applied with least privilege, and safe while the previous API revision is still serving traffic.

## Decision drivers

- Reviewable SQL
- No DDL rights for the runtime identity
- Zero-downtime releases
- Minimal database wake-ups

## Considered options

1. EF Core migrations, applied by migration bundle in the pipeline
2. EF Core `Database.Migrate()` at application startup
3. Hand-written SQL migrations (DbUp)

## Decision outcome

Chosen option: **EF Core migrations, applied by bundle as a dedicated pipeline step**, because it keeps DDL rights out of the runtime identity and makes every schema change reviewable.

**Mapping**
- Fluent configuration in Infrastructure. Normal columns for stable or queried data.
- A JSON column for evolving sheet sections.
- `rowversion` on aggregate roots.

**Pipeline**
- CI builds an `efbundle` and publishes an idempotent SQL script as a PR artifact for review.
- The release applies the bundle **before** the new API revision is activated, using the deploy identity.
- The step is skipped when no migration changed.

**Safety rules**
- Changes are backward compatible (expand, then contract). Renames and drops take two releases.
- Applied migrations are never edited.
- `Migrate()` at startup is allowed in local development only.

### Consequences

- Good, because the runtime identity can't change the schema, and every change has a reviewed SQL diff.
- Bad, because destructive changes take two releases.

### Confirmation

- CI publishes the SQL script.
- A lint step flags `DROP` and narrowing `ALTER` statements for explicit review.
- An architecture test confirms `Migrate()` is only called under the Development environment.
