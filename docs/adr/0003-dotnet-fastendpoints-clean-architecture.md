# ADR-0003: .NET 11, FastEndpoints and clean architecture

- **Status:** Accepted
- **Date:** 2026-12-24

## Context and problem statement

The API is the only place where business rules and authorization live. It serves the web client now and native desktop clients later. The domain is rich in rules (character calculations, campaign membership rules) and will grow.

## Decision drivers

- Rules and authorization live in one place, testable without HTTP.
- An endpoint structure that stays readable as the number of endpoints grows.
- Few dependencies.

## Considered options

1. .NET 11 + FastEndpoints + clean architecture with DDD aggregates
2. .NET 11 Minimal APIs with feature folders
3. ASP.NET Core MVC controllers

## Decision outcome

Chosen option: **.NET 11 + FastEndpoints + clean architecture**, because the REPR pattern (one class per request, endpoint and response) keeps endpoints small, and the layer boundaries keep rules independent of transport and persistence.

**Layers**
- `Game.Domain`: no dependencies.
- `Game.Application`: depends on Domain only. Use cases, the authorization service, interfaces.
- `Game.Infrastructure`: implements Application interfaces.
- `Game.Api`: composition root. Endpoints are thin.

**DDD**
- Aggregates: `Character` and `Campaign` (memberships and invites inside).
- Game content is data, not aggregates ([ADR-0011](0011-game-content-as-data.md)).

**Not used:** MediatR, generic repositories, AutoMapper. FastEndpoints' built-in command bus is used if a pipeline becomes necessary.

### Consequences

- Good, because use cases and authorization can be unit-tested without HTTP or a database.
- Bad, because .NET 11 is a standard-term support release (supported until about November 2028). An upgrade to .NET 12 LTS is planned after it ships.
- Bad, because FastEndpoints is a community library. Thin endpoints keep a move to plain Minimal APIs mechanical.

### Confirmation

- Architecture tests enforce the layer dependencies and that endpoints don't use `DbContext` directly ([ADR-0015](0015-testing-strategy.md)).
