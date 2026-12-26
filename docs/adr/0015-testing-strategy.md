# ADR-0015: Testing strategy

- **Status:** Accepted
- **Date:** 2026-12-26

## Context and problem statement

Most code is written by agents. Correctness, and especially authorization, must be proven by tests that exercise the real stack. Mocks can hide gaps in authentication and SQL behavior.

## Decision drivers

- Confidence in authorization (NFR-SEC-4)
- Real SQL behavior, including the JSON column, `rowversion` and filtered indexes
- Fast feedback

## Considered options

1. A layered suite: unit tests, plus integration tests against real SQL Server in containers, plus architecture and contract tests
2. Unit tests with EF Core's in-memory provider
3. Tests against a shared cloud database

## Decision outcome

Chosen option: **option 1**.

| Layer | Tooling | Scope |
|---|---|---|
| Unit | xUnit v3, Vitest | Domain rules, use cases, web client core |
| Integration | `WebApplicationFactory`, `Testcontainers.MsSql`, Respawn | Real HTTP, real JWT validation and SQL Server. Never the in-memory provider, never Azure |
| BFF | `WebApplicationFactory` with a stub OIDC provider and stub upstream API | Cookie attributes, CSRF header enforcement, `401` without redirect on `/api/**`, token forwarding and refresh, no tokens in responses, local-only return URLs, security headers |
| Authorization | Integration | One test per row and cell in [authorization.md](../security/authorization.md) |
| Architecture | NetArchTest or ArchUnitNET, plus reflection tests | Layer rules and forbidden dependencies. Caller-scoped data access ([ADR-0019](0019-caller-scoped-data-access-instead-of-rls.md)): no `DbContext` outside Infrastructure, a `Caller` parameter on every `[CallerScoped]` method, and `ISystemDataAccess` only in allowlisted handlers |
| Contract | OpenAPI diff | Committed spec and types up to date |
| Content | Content validator | All of `/content` |
| End to end *(phase 2)* | Playwright | Critical user journeys against the local stack |

**Test authentication**
- Tests mint JWTs signed with a test key, which is trusted only in the `Testing` environment.
- The full authentication and authorization pipeline runs.

### Consequences

- Good, because authorization and persistence behavior are proven against real components.
- Bad, because the suite is slower. On Apple Silicon, the x64-only SQL Server image needs Rosetta emulation.

### Confirmation

- The CI gates.
- The authorization test count must match the matrix (a checked list of row IDs).
- Coverage is reported (not gated at first).
