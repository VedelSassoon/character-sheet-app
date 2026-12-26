# API conventions

Applies to every endpoint. The endpoint list itself lives in the [authorization matrix](../security/authorization.md).

## Paths and versioning

- Base path: `/api/v1`. The version is in the path because desktop clients ship on their own schedule.
- Additive changes (new endpoints, new optional fields) don't change the version.
- Breaking changes introduce `/api/v2` alongside v1 until clients have migrated.
- Use plural resource nouns, and nest only for ownership: `/campaigns/{id}/invites`.
- `me` means the caller: `/me`, `/campaigns/{id}/members/me`.

## Backend-for-frontend routes

The BFF on `<web-host>` exposes these to the browser. They aren't part of the API contract.

| Route | Purpose |
|---|---|
| `GET /bff/login?returnUrl=…` | Starts sign-in. `returnUrl` must be local |
| `POST /bff/logout` | Ends the session and signs out at the identity provider |
| `GET /bff/user` | Current user's display name and site roles, or `401` |
| `/api/**` | Forwarded unchanged to the API, with the bearer token added |

- Every browser request to `/bff/*` (except login) and `/api/**` must send `X-CSRF: 1`.
- Without a session, `/api/**` returns `401`, never a redirect.

## Representation

- JSON with camelCase property names.
- Timestamps in ISO 8601 UTC.
- IDs are GUID v7 strings. Content IDs are slugs.
- Separate DTOs per audience. For example, `CharacterSummary` and `CharacterSheet` are distinct types, never one type with fields left out.
- Unknown request properties are rejected (`400`), so clients can't send fields like `ownerId`.

## Errors

- Use [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457) problem details (`application/problem+json`), and include `traceId`.
- Validation errors return `400` with an `errors` object keyed by field.
- "Doesn't exist" and "not allowed to know it exists" return an identical `404` body.

| Status | Meaning |
|---|---|
| 400 | Validation failed |
| 401 | Missing or invalid token |
| 403 | The resource is visible to the caller, but the action isn't allowed |
| 404 | Not found, or not visible to the caller |
| 409 | A business rule conflict |
| 412 | `If-Match` is stale |
| 428 | `If-Match` is required but missing |
| 429 | Rate limited. Includes `Retry-After` |
| 503 | A dependency is resuming. Includes `Retry-After` |

## Concurrency

- GET on an aggregate returns an `ETag`.
- PUT, PATCH and DELETE on aggregates require `If-Match` ([ADR-0010](../adr/0010-optimistic-concurrency.md)).

## Caching

- Public content and rules endpoints send `ETag` and `Cache-Control: public, max-age=300`.
- Authenticated responses send `Cache-Control: no-store`.

## Lists

- Lists are filtered to what the caller may see, inside the database query.
- Unpaginated in v1, with a hard server-side cap. Pagination, when added, uses `limit` + an opaque `continuationToken`.

## Contract

- The OpenAPI document is generated from the endpoints at build time and committed as `openapi.json`.
- The TypeScript client types are generated from it. CI fails if either is out of date.
