# Architecture decision records

Decision history, in [MADR](https://adr.github.io/madr/) format. For how the system works **now**, read the current-state docs ([docs/README.md](../README.md)). They win any disagreement.

## Process

- A new ADR is proposed in a pull request with status **Proposed**. **Merging that PR accepts it**, and the status is set to **Accepted** in the same PR.
- The same PR updates every current-state doc the decision affects ([ADR-0001](0001-record-architecture-decisions.md)).
- An Accepted ADR is never edited except for its status line. To change a decision, write a new ADR that supersedes it. Mark the old one `Superseded by ADR-NNNN` and add a banner at the top.
- Each ADR's **Confirmation** section says how the decision is enforced.
- Agents follow current-state docs and `CLAUDE.md`. They read ADRs for rationale only, and **ignore any ADR that isn't Accepted**.

## Index

| ADR | Title | Status |
|---|---|---|
| [0001](0001-record-architecture-decisions.md) | Record architecture decisions | Accepted |
| [0002](0002-consumption-based-hosting-within-budget.md) | Consumption-based hosting within a fixed budget | Accepted |
| [0003](0003-dotnet-fastendpoints-clean-architecture.md) | .NET 11, FastEndpoints and clean architecture | Accepted |
| [0004](0004-container-apps-for-api.md) | Azure Container Apps for the API | Accepted |
| [0005](0005-bff-hosts-web-client.md) | A backend-for-frontend hosts the web client | Accepted |
| [0006](0006-azure-sql-serverless.md) | Azure SQL serverless with Entra-only access | Accepted |
| [0007](0007-ef-core-and-migrations.md) | EF Core, with migrations as a release step | Accepted |
| [0008](0008-identity-entra-external-id.md) | Entra External ID with a backend-for-frontend for browsers | Accepted |
| [0009](0009-authorization-model.md) | Campaign-scoped authorization model | Accepted |
| [0010](0010-optimistic-concurrency.md) | Optimistic concurrency with ETags | Accepted |
| [0011](0011-game-content-as-data.md) | Core rules as code, game content as data | Accepted |
| [0012](0012-terraform.md) | Terraform with a bootstrap layer | Accepted |
| [0013](0013-ci-cd-github-actions.md) | GitHub Actions with OIDC federation | Accepted |
| [0014](0014-public-source-and-images.md) | Public source and container images, all rights reserved | Accepted |
| [0015](0015-testing-strategy.md) | Testing strategy | Accepted |
| [0016](0016-observability.md) | OpenTelemetry with a capped telemetry budget | Accepted |
| [0017](0017-local-development-aspire.md) | Aspire for local orchestration only | Accepted |
| [0018](0018-web-client-architecture.md) | Web client: framework-free core, then React | Accepted |
| [0019](0019-caller-scoped-data-access-instead-of-rls.md) | Caller-scoped data access instead of row-level security | Accepted |

## Template

```markdown
# ADR-NNNN: Title

- **Status:** Proposed
- **Date:** YYYY-MM-DD

## Context and problem statement
## Decision drivers
## Considered options
## Decision outcome
Chosen option: "…", because …
### Consequences
- Good, because …
- Bad, because …
### Confirmation
How compliance is verified (test, CI gate, hook, review).
```
