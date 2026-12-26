# ADR-0014: Public source and container images, all rights reserved

- **Status:** Accepted
- **Date:** 2026-12-24

## Context and problem statement

Container Apps can pull without credentials only from a public registry. Its managed-identity pull works only with Azure Container Registry, which has a fixed monthly cost. On GitHub's free plan, branch rulesets, unlimited Actions minutes, CodeQL and secret push protection require a public repository.

## Decision drivers

- No registry credentials (NFR-SEC-3)
- Enforced branch protection
- Budget (NFR-CST-1)
- Source not licensed for reuse

## Considered options

1. Public repository, public GHCR images, all rights reserved
2. Private repository with a paid GitHub plan (about $4/month), public image
3. Private repository and image with Azure Container Registry

## Decision outcome

Chosen option: **option 1**, because it meets every driver at no cost.

**Licensing**
- `LICENSE` states "All rights reserved". The source is published for reference only.
- GitHub's terms still allow viewing and forking on GitHub.
- Outside contributions aren't accepted.

**Exposure rules**
- No secrets exist by design. Tenant, client and subscription IDs are identifiers, stored as repository variables.
- Configuration is set on the Container App, never baked into the image.
- Commits use `noreply` addresses. No personal data or local-only material is committed.

### Consequences

- Good, because there's no registry credential, and all GitHub security features are free.
- Bad, because the source and the image can be inspected by anyone. The design assumes this: security depends on no secrets existing, not on hiding code.

### Confirmation

- Secret scanning with push protection.
- gitleaks in CI.
- `.gitignore` covers local-only paths.
- The definition-of-done check for personal data.
