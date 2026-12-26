# ADR-0005: A backend-for-frontend hosts the web client

- **Status:** Accepted
- **Date:** 2026-12-24

## Context and problem statement

The browser must never hold access or refresh tokens (NFR-SEC-5, [ADR-0008](0008-identity-entra-external-id.md)). A backend-for-frontend (BFF) does the sign-in on the server and gives the browser only a session cookie. For that cookie to be `SameSite=Strict` without credentialed CORS, the web client and the BFF should share one origin.

## Decision drivers

- One origin for browser traffic: strict cookies, no CORS
- No tokens in the browser
- Fits the budget (NFR-CST-1)
- The API stays a plain bearer-token resource server for desktop clients

## Considered options

1. A BFF on Container Apps that also serves the built web client (one origin)
2. Static Web Apps for the web client, plus a BFF on a sibling subdomain (same site, different origin)
3. Static Web Apps Standard with a linked backend

## Decision outcome

Chosen option: **option 1**. A single ASP.NET Core BFF (`src/Game.Bff`) on Container Apps serves the static web client and handles authentication. It forwards API calls with YARP.

| Host | Served by | Ingress |
|---|---|---|
| `<web-host>` | BFF: web client assets, `/bff/*`, `/api/*` (forwarded) | External |
| `<api-host>` | API: desktop clients | External |
| BFF → API | Container Apps environment internal networking | Internal |

**Routes**
- `/bff/login`: starts sign-in. Return URLs must be local.
- `/bff/logout`: POST only, CSRF header required.
- `/bff/user`: returns session claims for the UI, or `401`.
- `/api/**`: forwarded to the API with the session's access token.
- Everything else: static web client files, with an SPA fallback to `index.html`.

**Cookie and CSRF**
- The session cookie is `__Host-` prefixed, `HttpOnly`, `Secure` and `SameSite=Strict`.
- Every `/api/**` and `/bff/*` request (except login) must carry the header `X-CSRF: 1`. The BFF rejects requests without it.

**API calls**
- Unauthenticated `/api/**` calls return `401`, never a redirect. The client decides when to start sign-in.

**Startup and cold starts**
- The BFF is on the critical path for the first page load, so it's kept small, with no database access and ReadyToRun compilation.
- Invite links still work under `SameSite=Strict`. The static shell loads without the cookie, then same-site `fetch` calls carry it.

**Domain configuration**
- Production host names are configuration (GitHub variables → Terraform), not committed values. Both hosts use free Container Apps managed certificates.

**Rejected alternatives**
- **Option 2:** needs credentialed CORS between origins and a more complex CSRF setup.
- **Option 3:** costs about $9/month.

### Consequences

- Good, because the browser has no access to tokens, and the API needs no CORS policy at all (desktop clients aren't subject to CORS).
- Good, because local and production topologies match. In development, the BFF forwards to the Vite dev server ([ADR-0017](0017-local-development-aspire.md)).
- Bad, because there's no CDN for static assets, and the first page load after idle waits for the BFF to start.
- Bad, because there's one more service to deploy, monitor and secure.

### Confirmation

- BFF integration tests:
  - cookie attributes
  - a missing `X-CSRF` header gets rejected
  - `401` (not a redirect) on `/api/**`
  - the access token is forwarded and never appears in a response
  - login return URLs must be local
- CSP and security headers are asserted by a test against the BFF's responses.
