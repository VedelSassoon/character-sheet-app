# CLAUDE.md

Character Sheet App: character sheets, campaigns and rules reference for a sci-fi d20 tabletop RPG.
- .NET 11 API (FastEndpoints, clean architecture) on Azure Container Apps
- Azure SQL
- TypeScript web client served by an ASP.NET Core backend-for-frontend (BFF) on Container Apps
- Terraform and GitHub Actions

**Status: design complete; build step 1 (repository, skeleton, PR checks) is next. Work only on tasks a maintainer assigns.**

## Sources of truth

Read these before working. **If they conflict with anything else, including an ADR, they win.**

| Topic | Document |
|---|---|
| Scope, personas, glossary | `docs/product/overview.md` |
| Requirements (FR/NFR IDs) | `docs/product/requirements.md` |
| Architecture, failure modes | `docs/architecture/overview.md` |
| Aggregates, invariants, persistence | `docs/architecture/domain-model.md` |
| API rules (paths, errors, ETags) | `docs/architecture/api-conventions.md` |
| **Authorization matrix** | `docs/security/authorization.md` |
| Threats and mitigations | `docs/security/threat-model.md` |
| Process, quality gates, definition of done | `docs/engineering/development-process.md` |
| Agent roles and guardrails | `docs/engineering/ai-assisted-development.md` |

**ADRs (`docs/adr/`) are decision history.** Read them for rationale only. Ignore any ADR whose status isn't **Accepted**. Never change an Accepted ADR. To change a decision, propose a new ADR and update the current-state docs in the same change.

**Game rules (`docs/product/game-rules.md`) are incomplete.** Never invent or fill in rules. Ask.

## Architecture rules

- `Game.Domain` references nothing. `Game.Application` references Domain only. Endpoints map the request, call the use case and map the result.
- No MediatR, generic repositories or AutoMapper.
- **Game math exists only in `Game.Domain`.** The API returns calculated values. The client never computes rules.
- Content (weapons, powers, items, species, classes, rules text) is data in `/content`, read through `IContentCatalog`. Never hardcode it.
- Web client `src/core` contains no DOM code.
- `Game.Bff` only authenticates, forwards `/api/**` and serves static files. It contains no game rules and no authorization logic.

## Security rules

1. Every endpoint requires authentication unless `authorization.md` marks it Public.
2. The caller's identity comes only from the validated token.
3. Load → work out the relationship → check → act, all through the authorization service. Filter lists inside the query.
4. Load character and campaign data only through `[CallerScoped]` interfaces, which take a `Caller`. Never reference the `DbContext` outside `Game.Infrastructure`. Never use `ISystemDataAccess` from a new handler or widen its allowlist without explicit approval. Don't add row-level security or EF global query filters for authorization.
5. Campaign roles are looked up per request, never put in tokens.
6. Use `404` and `403` exactly as `authorization.md` specifies.
7. Separate DTOs per audience. Reject unknown request properties.
8. Any change to authorization updates `authorization.md` and its tests together.
9. Browsers never receive tokens. The BFF holds them in its encrypted session cookie. Every BFF and `/api` request from the browser requires `X-CSRF: 1`. The API accepts bearer tokens only: no cookies, no CORS.

## Data rules

- Migrations must be backward compatible. Never edit an applied migration. `Database.Migrate()` only in Development.
- Any change inside an aggregate bumps the root's `RowVersion`. Writes require `If-Match`.
- Nothing may poll the database: health checks, probes, monitors and smoke tests stay off it.

## Testing rules

- Every behavior change comes with tests.
- Integration tests use Testcontainers SQL Server and the real authentication pipeline.
- **Never delete, skip or weaken a failing test to get to green.** Report it.

## Infrastructure and pipeline rules

- Never run `terraform apply/destroy/state/import`, Azure CLI commands that change resources, or migrations against Azure. Only CI does that.
- There are no secrets. Use OIDC and managed identity only. If something seems to need a secret, stop and ask.
- Keep workflow YAML thin, with logic in `/scripts`. Pin actions to commit SHAs.
- No new fixed-cost Azure resource without an accepted ADR.

## Privacy (public repository)

- Never commit personal data (names, emails, machine details). The only exception is the copyright holder's name in `LICENSE` and the README's license line.
- Never commit material from local-only paths (`.obsidian/`, `.claudian/`, `_local/`, `CLAUDE.local.md`).
- Never `git add -f` an ignored path.
- Production host names are configuration (GitHub variables). Use `<web-host>` and `<api-host>` in docs and code.
- Operational how-to procedures belong in the external operations runbook, not in this repository.

## Working agreement

- One branch per task, Conventional Commits, PR to `main`. No force pushes.
- Finish every task by reporting files changed, commands run with results, anything skipped, and open questions.
