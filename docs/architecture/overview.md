# Architecture overview

Current-state description. Rationale is in the linked ADRs.

## System context

```mermaid
flowchart TB
    visitor([Visitor]) --> web
    player([Player / GM]) --> web
    admin([Content admin]) --> web
    desktop([Desktop client<br/>phase 3]) --> api
    web[Character Sheet App<br/>web: BFF + web client] --> api[Character Sheet App<br/>API]
    web --> idp[Microsoft Entra External ID]
    desktop --> idp
    api -.->|token validation keys| idp
    gh[GitHub Actions] -->|OIDC| azure[Azure Resource Manager]
```

| External system | Purpose |
|---|---|
| Microsoft Entra External ID | Sign-up, sign-in, token issuance ([ADR-0008](../adr/0008-identity-entra-external-id.md)) |
| GitHub | Source, CI/CD, container registry (GHCR) |
| Azure | Hosting, data, secrets, telemetry |

## Containers

```mermaid
flowchart LR
    browser[Browser] -->|"HTTPS, session cookie<br/>&lt;web-host&gt;"| bff[BFF + web client<br/>Container Apps]
    bff -->|"internal, bearer token"| api[API<br/>Container Apps]
    desktop[Desktop client] -->|"HTTPS, bearer token<br/>&lt;api-host&gt;"| api
    bff -->|OIDC code flow| idp[Entra External ID]
    bff -->|managed identity| kv[Key Vault]
    bff -->|managed identity| dp[(Blob: Data Protection keys)]
    api -->|managed identity| sql[(Azure SQL<br/>serverless)]
    api -->|loaded at startup| content[[Content catalog<br/>v1: in image<br/>phase 2: Blob]]
    bff -.-> appi[Application Insights]
    api -.-> appi
```

| Container | Technology | Responsibility | ADR |
|---|---|---|---|
| BFF + web client | ASP.NET Core, OpenID Connect + cookie auth, YARP. Serves the Vite/TypeScript build. Container Apps | Sign-in, browser session, CSRF checks, forwarding `/api/**` with tokens, serving static assets | [0005](../adr/0005-bff-hosts-web-client.md), [0008](../adr/0008-identity-entra-external-id.md), [0018](../adr/0018-web-client-architecture.md) |
| API | .NET 11, FastEndpoints. Container Apps (Consumption, scale to zero) | Business rules, authorization, calculated values. Bearer tokens only | [0003](../adr/0003-dotnet-fastendpoints-clean-architecture.md), [0004](../adr/0004-container-apps-for-api.md) |
| Database | Azure SQL Database, serverless free offer | Accounts, characters, campaigns | [0006](../adr/0006-azure-sql-serverless.md) |
| Content catalog | Versioned JSON/Markdown | Rules text and game content | [0011](../adr/0011-game-content-as-data.md) |
| Key Vault | Standard | BFF credential (if needed), Data Protection key-wrapping key | [0008](../adr/0008-identity-entra-external-id.md) |
| Telemetry | Application Insights (workspace-based) | Traces, metrics, logs | [0016](../adr/0016-observability.md) |

## API internal structure

```mermaid
flowchart TB
    api[Game.Api<br/>endpoints, composition root] --> app[Game.Application<br/>use cases, authorization, interfaces]
    infra[Game.Infrastructure<br/>EF Core, storage] --> app
    app --> domain[Game.Domain<br/>aggregates, core rules]
    api --> infra
```

- `Game.Domain` has no dependencies.
- `Game.Application` depends on Domain only.
- Endpoints map the request, call the use case and map the result.
- `Game.Bff` references none of these. It knows nothing about game rules or authorization.
- Character and campaign data is reached only through caller-scoped interfaces. Only Infrastructure touches the `DbContext` ([ADR-0019](../adr/0019-caller-scoped-data-access-instead-of-rls.md)).
- Architecture tests enforce these rules ([ADR-0015](../adr/0015-testing-strategy.md)).

## Request flows

### Sign-in (browser)

1. The web client calls `GET /bff/user` and gets `401`. It shows a "Sign in" button.
2. The user selects it, and the client navigates to `/bff/login?returnUrl=/campaigns`. The BFF only accepts local return URLs.
3. The BFF redirects to Entra External ID (authorization code + PKCE). The user signs in.
4. Entra redirects to `/signin-oidc`. The BFF exchanges the code using its credential, and stores the tokens in the encrypted `__Host-` session cookie.
5. The browser returns to `/campaigns`. `GET /bff/user` now returns the display name. No token ever reaches the browser.

### Authenticated write (browser)

1. The web client sends `PATCH /api/v1/characters/{id}` to `<web-host>`, with `X-CSRF: 1` and `If-Match`. The cookie is sent automatically.
2. The BFF validates the session and the CSRF header. If either fails → `401` or `400`. It refreshes the access token if it's close to expiry.
3. The BFF forwards the request to the API over internal ingress, with `Authorization: Bearer …`.
4. The API validates the JWT: issuer, audience, signature, lifetime and the `access_as_user` scope. Failure → `401`.
5. The API resolves `UserId` from the `tid` + `oid` claims. The profile is created on first request.
6. The use case calls `ICharacterQueries.FindAsync(id, caller)`. One query returns the character together with the caller's relationship, or nothing for a Stranger → `404`.
7. The authorization service applies the [matrix](../security/authorization.md) to that relationship. Failure → `403`.
8. The domain applies the change and recalculates derived values. EF Core checks the row version. A stale version → `412`.
9. `200` with the full DTO and a new `ETag`, passed back through the BFF.

Desktop clients follow steps 4–9 directly against `<api-host>`, with tokens they obtained themselves (PKCE).

## Deployment topology

One production environment in a single Azure region. Hosts:
- `<web-host>`: the BFF and web client.
- `<api-host>`: the API, for desktop clients.

Both are custom domains with managed certificates. The actual host names are configuration, not committed values. See [environments](../operations/environments.md).

| Concern | Approach | ADR |
|---|---|---|
| Infrastructure | Terraform. Bootstrap layer plus main layer | [0012](../adr/0012-terraform.md) |
| Pipeline | GitHub Actions. OIDC to Azure, no stored credentials | [0013](../adr/0013-ci-cd-github-actions.md) |
| Artifacts | Two images per commit (`api`, `web`), tagged with the commit SHA, public on GHCR | [0014](../adr/0014-public-source-and-images.md) |
| Release order | infrastructure → database migrations → API revision → web (BFF) revision → smoke test | [0007](../adr/0007-ef-core-and-migrations.md), [0013](../adr/0013-ci-cd-github-actions.md) |

## Cross-cutting concerns

| Concern | Approach |
|---|---|
| Configuration | Environment variables on each Container App. Host names come from GitHub variables through Terraform |
| Secrets | None in code or the pipeline. The only possible credential (the BFF's client certificate) lives in Key Vault ([ADR-0008](../adr/0008-identity-entra-external-id.md)) |
| Service identity | User-assigned managed identities, one for the API and one for the BFF |
| Browser security | One origin. `__Host-` session cookie (`HttpOnly`, `Secure`, `SameSite=Strict`). `X-CSRF` header required. Strict CSP: `default-src 'self'` |
| CORS | **None.** The browser only talks to its own origin. Desktop clients aren't subject to CORS |
| Sessions | Tokens in the encrypted, chunked cookie. Data Protection keys in Blob Storage, wrapped by Key Vault, so sessions survive scale-to-zero |
| Rate limiting | ASP.NET Core rate limiter in both the BFF and the API, per user and per IP. `429` with `Retry-After` |
| Resilience | EF Core retry sized to cover a database resume. `503` with `Retry-After` if retries run out |
| Health | `/health/live` on both services. A process check only, never touches the database |
| Concurrency | Row version → `ETag` / `If-Match` ([ADR-0010](../adr/0010-optimistic-concurrency.md)) |
| Observability | OpenTelemetry with W3C trace context through browser → BFF → API → database ([ADR-0016](../adr/0016-observability.md)) |

## Known failure modes

| Condition | Symptom | Designed behavior |
|---|---|---|
| BFF scaled to zero | First page load takes seconds | The BFF starts quickly (ReadyToRun, no database). The browser shows normal page loading |
| API scaled to zero | First data request takes seconds | The client shows a waiting state |
| Database paused | First data request takes up to about 60 s | EF retries. The client shows "waking up". `503` + `Retry-After` if the resume runs longer |
| Monthly database allowance used up | Data features unavailable until the next month | Rules and content stay available (NFR-AVL-3). The client shows a maintenance message |
| Data Protection keys unreachable | Sessions can't be read, so users must sign in again | Keys are stored and wrapped in Azure. Startup fails fast if they're inaccessible |
| Telemetry daily cap reached | No telemetry until the next day | The application isn't affected |
| Identity provider outage | Sign-in and token refresh fail | Existing sessions work until their access tokens expire. Public reference stays available |
