# Security policy

## Reporting a vulnerability

Report vulnerabilities privately through GitHub's **"Report a vulnerability"** button on this repository's Security tab (private vulnerability reporting). Don't open a public issue.

Please include:
- the affected endpoint, page or component
- steps to reproduce
- the impact you observed

Reports are acknowledged within 7 days.

## Supported versions

Only the version currently deployed from `main` is supported.

## Scope

**In scope:** the API, the web client, and the infrastructure and pipeline definitions in this repository.

**Out of scope:**
- denial-of-service through volume
- findings in third-party services (Microsoft Entra, Azure, GitHub) themselves
- social engineering

## Design references

- [Threat model](docs/security/threat-model.md)
- [Authorization model](docs/security/authorization.md)
