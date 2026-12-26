# ADR-0001: Record architecture decisions

- **Status:** Accepted
- **Date:** 2026-12-24

## Context and problem statement

Decisions need to be traceable: what was decided, why, and what was rejected. Both engineers and coding agents work from the documentation. A growing log of decisions, some of them superseded, must not be mistaken for current instructions.

## Decision drivers

- Decisions are reviewed and versioned with the code they shape.
- There's one unambiguous source of current truth.
- Agents mustn't act on outdated decisions.

## Considered options

1. ADRs in the repository, plus separate current-state documentation
2. ADRs only, treated as the specification
3. Decisions recorded in an external wiki

## Decision outcome

Chosen option: **ADRs in the repository (`docs/adr/`, MADR format) plus separate current-state documentation**, because it keeps history and current truth apart while versioning both with the code.

- An ADR is proposed by pull request. Merging accepts it.
- The accepting PR also updates the affected current-state docs and `CLAUDE.md`.
- Accepted ADRs are immutable apart from their status. Changes are made by superseding.

### Consequences

- Good, because reviewers and agents read one current description of the system.
- Good, because decision history is permanent and traceable to the PRs that made each decision.
- Bad, because every decision PR carries extra documentation work.

### Confirmation

- PR review checks that a PR adding an ADR also updates the docs it affects (a definition-of-done item).
- `CLAUDE.md` tells agents to rely on current-state docs and to ignore ADRs that aren't Accepted.
