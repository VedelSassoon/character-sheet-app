# Documentation

## How these docs are organized

| Kind | What it is | Where | How it changes |
|---|---|---|---|
| **Current state** | How the system is and must be built *today* | `product/`, `architecture/`, `security/`, `engineering/`, `operations/` | Edited in place, always current |
| **Decision history** | *Why* it is built that way | `adr/` | Append-only. Superseded records stay, marked as superseded |

**When they disagree, the current-state docs win.** Any PR that accepts or supersedes an ADR must update the affected current-state docs in the same PR ([ADR-0001](adr/0001-record-architecture-decisions.md)).

Operational procedures (step-by-step provisioning and deployment instructions) are kept in a separate operations runbook, not in this repository. This repository describes *what* exists and *why*. The runbook describes *how* to operate it.

## Map

### Product
- [Product overview](product/overview.md): purpose, users, scope, glossary
- [Requirements](product/requirements.md): functional and non-functional requirements
- [Game rules](product/game-rules.md): game rules specification (draft)

### Architecture
- [Architecture overview](architecture/overview.md): context, containers, deployment, cross-cutting concerns, failure modes
- [Domain model](architecture/domain-model.md): aggregates, invariants, persistence, game content
- [API conventions](architecture/api-conventions.md): paths, errors, concurrency, versioning

### Security
- [Authorization](security/authorization.md): permission matrix and the tests for it
- [Threat model](security/threat-model.md)

### Engineering
- [Development process](engineering/development-process.md): branching, reviews, quality gates, definition of done
- [AI-assisted development](engineering/ai-assisted-development.md): agent roles, guardrails, workflow

### Operations
- [Environments](operations/environments.md): environment inventory, identities, prerequisites, budgets, backups

### Decisions
- [Architecture decision records](adr/README.md)
