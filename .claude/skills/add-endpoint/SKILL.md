---
name: add-endpoint
description: Add an API endpoint with its use case, authorization and tests. Use for any new or changed route under /api/v1.
---

# Add an endpoint

1. **Find its row** in `docs/security/authorization.md`. If there isn't one, stop: a maintainer must approve the permission first. The document and its tests change in the same PR.
2. **Tests first.** One integration test per cell, named `<RowId>_<Action>_<Relationship>_<Result>`. Also cover validation, unknown properties (`400`), and `If-Match` (`412`/`428`) for writes to an aggregate. Run them and see them fail.
3. **Domain.** Put any rule or invariant in `src/Game.Domain`.
4. **Use case** in `src/Game.Application/<Feature>/`. Load through a `[CallerScoped]` interface, then ask the authorization service, then act. A Stranger gets nothing back, which becomes `404`.
5. **Persistence** in `src/Game.Infrastructure`. Work out the caller's relationship in the same query. Filter lists inside the query. If the schema changes, use the `add-migration` skill.
6. **Endpoint** in `src/Game.Api/<Feature>/`: one FastEndpoints class with its own request and response types. It maps the request, calls the use case and maps the result, and has no authorization logic. Use a separate DTO per audience.
7. **Public endpoints only:** if the row is marked Public, call `AllowAnonymous()` and add the route to `PublicRoutes` in `EndpointSecurityTests`. Public endpoints never touch the database.
8. **Verify** with `scripts/dotnet.sh`.
