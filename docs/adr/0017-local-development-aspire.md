# ADR-0017: Aspire for local orchestration only

- **Status:** Accepted
- **Date:** 2026-12-26

## Context and problem statement

Local development needs the database, API and web client running together, with telemetry visible, in one command.

## Decision drivers

- One-command startup
- A local telemetry dashboard
- No overlap with the Terraform-owned deployment

## Considered options

1. Aspire AppHost for local orchestration only
2. Docker Compose
3. Aspire for both local orchestration and deployment (`azd`)

## Decision outcome

Chosen option: **Aspire for local orchestration only**, because it starts SQL Server, the API, the BFF and the Vite dev server together with a built-in OpenTelemetry dashboard. In development, the BFF forwards non-API requests to the Vite dev server, so the browser sees one origin with hot reload, the same as in production ([ADR-0005](0005-bff-hosts-web-client.md)). Deployment stays with Terraform ([ADR-0012](0012-terraform.md)).

- `src/Game.AppHost` and `src/Game.ServiceDefaults`.
- Locally, the database migrates on startup (Development only).
- Sign-in goes through the BFF against the real External ID tenant, with localhost redirect URIs on `charsheet-web`.

### Consequences

- Good, because onboarding is one command, and the local telemetry matches production.
- Bad, because there are two ways to describe the system (AppHost and Terraform). They're kept consistent through review.

### Confirmation

- AppHost code contains no deployment or publish configuration (code review).
