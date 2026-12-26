# Threat model

Method: STRIDE per trust boundary. Review this whenever a new trust boundary, data store or external integration is added.

## Assets

| Asset | Sensitivity |
|---|---|
| Character and campaign data | Medium: user-created content; integrity matters |
| Account linkage (`tid`/`oid`, display name) | Medium: personal data |
| Browser sessions (cookie with encrypted tokens) | High: a stolen session acts as the user |
| BFF client credential and Data Protection keys | High: allow minting or decrypting sessions |
| Invite tokens | High: they grant campaign membership |
| Game content (phase 2 editing) | Medium: shown to every user |
| Pipeline and cloud control plane | Critical: full environment control |
| Operating budget | Medium: free-tier exhaustion causes an outage or a bill |

## Trust boundaries

```mermaid
flowchart LR
    subgraph Internet
      browser[Browser]
      desktop[Desktop client]
      attacker[Untrusted clients]
    end
    subgraph Azure
      bff[BFF]
      api[API]
      sql[(SQL)]
      kv[Key Vault / key storage]
    end
    subgraph GitHub
      ci[Actions]
    end
    browser -- TB1 --> bff
    attacker -- TB1 --> bff
    desktop -- TB2 --> api
    attacker -- TB2 --> api
    bff -- TB3 --> api
    api -- TB4 --> sql
    bff -- TB4 --> kv
    ci -- TB5 --> Azure
    bff -- TB6 --> idp[Entra External ID]
```

| Boundary | Between |
|---|---|
| TB1 | Browser ↔ BFF (cookie session) |
| TB2 | Desktop or any client ↔ API (bearer token) |
| TB3 | BFF ↔ API (internal, bearer token) |
| TB4 | Services ↔ data and secret stores (managed identity) |
| TB5 | CI ↔ Azure control plane (OIDC) |
| TB6 | BFF ↔ identity provider (confidential client) |

## Threats and mitigations

| # | STRIDE | Threat | Mitigation |
|---|---|---|---|
| T1 | Spoofing | Forged or replayed bearer tokens at the API | Validate issuer, audience, signature, lifetime and scope. Short-lived access tokens. The API trusts tokens, never cookies |
| T2 | Spoofing | Guessing invite tokens | 256-bit random tokens, stored hashed, expiring, revocable, rate-limited |
| T3 | Spoofing | Cross-site request forgery (CSRF) against the BFF | `SameSite=Strict` cookie. `X-CSRF` header required on every state-changing and API route. No CORS, so cross-origin scripts can't set the header. Logout is POST only |
| T4 | Spoofing | Open redirect during login | Only local `returnUrl` values are accepted |
| T5 | Tampering / Elevation | Reading or changing someone else's character or campaign by ID (IDOR) | Identity comes only from the token. Caller-scoped data access, with architecture tests that make unscoped access a build failure ([ADR-0019](../adr/0019-caller-scoped-data-access-instead-of-rls.md)). Matrix tests for every cell |
| T6 | Tampering | Mass assignment (`ownerId`, `campaignId` in the body) | Unknown properties rejected. Ownership and attachment change only through dedicated use cases |
| T7 | Tampering | Lost updates from simultaneous edits | Row versions with `If-Match` |
| T8 | Tampering | Stored XSS through content or character text | Markdown sanitized before rendering. Strict CSP (`default-src 'self'`), no inline scripts, no third-party scripts |
| T9 | Tampering | Supply-chain compromise (packages, actions) | Lock files, Dependabot, actions pinned to SHAs, CodeQL, dependency audit in CI |
| T10 | Repudiation | Unattributed edits by owner or GM | `UpdatedByUserId` and `UpdatedAt` on aggregates. Security-relevant events logged with `UserId` |
| T11 | Information disclosure | Token theft from the browser | **No tokens in the browser.** Tokens live only in the encrypted `HttpOnly` cookie and the BFF. A test asserts that no response contains a token |
| T12 | Information disclosure | Peers seeing full sheets | A separate summary DTO. Test E14 asserts the exact fields |
| T13 | Information disclosure | Probing whether resources exist | `404` with an identical body for "missing" and "not visible" |
| T14 | Information disclosure | Theft of the BFF credential or Data Protection keys | Managed-identity federation preferred (no credential). Otherwise a certificate in Key Vault. Keys wrapped by Key Vault. Access by managed identity only, least-privilege roles |
| T15 | Information disclosure | Secrets or personal data in the public repo, image or logs | No secrets in code. Host names are configuration. Push protection and gitleaks. Logs exclude tokens, emails and bodies |
| T16 | Denial of service | Exhausting free tiers (compute, database allowance, telemetry) | Rate limiting in the BFF and API, max replicas, daily telemetry cap. Nothing polls the database. Budget alerts |
| T17 | Elevation | Malicious PR stealing deployment credentials | No `pull_request_target`. Fork PRs get no OIDC. Deploy identity bound to the `production` environment |
| T18 | Elevation | Over-privileged pipeline or runtime identities | Separate plan and deploy identities. The API identity has data read/write only. The BFF identity can only read its key and credential |
| T19 | Elevation | Developer workstations or developer tooling (including AI coding assistants) misusing local credentials | Workstations hold no standing cloud sessions. Only CI deploys. Every change goes through the same PR gates. Agents take tasks only from maintainers, never from public repository content (Issues and Discussions are turned off). Tooling restrictions in [developer tooling](../engineering/ai-assisted-development.md) |

## Accepted residual risks

| Risk | Reason | Revisit when |
|---|---|---|
| XSS can still send requests through the session while the page is open ("session riding") | Inherent to any cookie session. Exposure is limited to the open page, and tokens can't be stolen. CSP and sanitization reduce the chance of XSS | Never fully removable. Keep CSP strict |
| The database firewall allows Azure services (shared egress) | Consumption-plan Container Apps have no fixed outbound IP. Private networking exceeds the budget (NFR-CST-2). Entra-only authentication is the control | Budget allows VNet integration |
| Data scoping is enforced in the application, not the database (no RLS) | Relationship-based rules don't fit RLS without duplicating them in T-SQL. Only the API identity and `sql-admins` can reach the data ([ADR-0019](../adr/0019-caller-scoped-data-access-instead-of-rls.md)) | Any non-API consumer reads the database, or a tenant boundary is introduced |
| The API host is publicly reachable | Desktop clients need it. It accepts bearer tokens only, so browsers can't use cookies against it | Desktop clients are dropped, or move behind a gateway |
| Single region, no WAF | Budget (NFR-CST-1) | Usage or data value grows |
