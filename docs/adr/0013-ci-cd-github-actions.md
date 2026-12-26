# ADR-0013: GitHub Actions with OIDC federation

- **Status:** Accepted
- **Date:** 2026-12-26

## Context and problem statement

Every change needs the same automated gates. Releases must deploy infrastructure, schema and code in a safe order, with no stored cloud credentials (NFR-SEC-3).

## Decision drivers

- No long-lived secrets
- Least-privilege pipeline identities
- Reproducible scripts
- Safe for a public repository

## Considered options

1. GitHub Actions with OIDC federation to Azure
2. GitHub Actions with a service principal secret
3. Azure DevOps Pipelines

## Decision outcome

Chosen option: **GitHub Actions with OIDC federation**. Azure trusts short-lived GitHub-issued tokens for specific subjects, so no credential is ever stored.

**PR workflow:** the quality gates in [development process](../engineering/development-process.md#quality-gates-ci-on-every-pr), plus `terraform plan` as `gh-plan` (subject: `pull_request`).

**Release workflow (merge to `main`, environment `production`, identity `gh-deploy`)**
1. Build the `api` and `web` images (the `web` image is the BFF with the built web client inside), tag both with the commit SHA, and push them to GHCR.
2. `terraform apply`.
3. Apply migrations, if any changed.
4. Activate the new API revision, then the new web (BFF) revision.
5. Run smoke tests against endpoints that don't touch the database. Reactivate the previous revisions on failure.

**Hardening**
- Workflow YAML stays thin. Logic lives in `/scripts` (`set -euo pipefail`).
- Actions pinned to commit SHAs.
- Minimal `permissions:` per job.
- No `pull_request_target`. Fork PRs get no OIDC.
- A deploy concurrency group, so releases never overlap.
- If environments are added, the same image is promoted, never rebuilt.

### Consequences

- Good, because there's nothing to rotate or leak, and plans and deployments use different privileges.
- Bad, because the first run depends on the bootstrap layer ([ADR-0012](0012-terraform.md)).

### Confirmation

- The repository has zero Actions secrets.
- A CI lint (`actionlint`, plus a check for unpinned actions).
- The branch ruleset requires every gate.
