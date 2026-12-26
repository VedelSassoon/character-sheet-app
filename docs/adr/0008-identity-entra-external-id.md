# ADR-0008: Entra External ID with a backend-for-frontend for browsers

- **Status:** Accepted
- **Date:** 2026-12-24

## Context and problem statement

Users must sign up and sign in without the application handling passwords (FR-ACC-1). The browser client must not hold tokens. Native desktop clients, planned for later, call the same API. Current guidance for browser-based OAuth applications ranks a backend-for-frontend as the most secure architecture, because it keeps tokens out of reach of browser JavaScript.

## Decision drivers

- No password handling
- No tokens in the browser (NFR-SEC-5)
- One API contract for web and desktop
- Cost within the free tier
- As few credentials as possible (NFR-SEC-3)

## Considered options

1. Entra External ID. **Browser:** BFF as a confidential client with a cookie session. **Desktop:** public clients with PKCE. **API:** bearer tokens
2. Entra External ID with an SPA public client (MSAL, tokens in browser memory)
3. Auth0 with the same BFF architecture

## Decision outcome

Chosen option: **option 1**.

**Identity provider:** Entra External ID, in an external tenant separate from the subscription's workforce tenant.
- Free up to 50,000 monthly active users.
- User flow: email with password or one-time code. No SMS.

**App registrations**

| Registration | Type | Purpose |
|---|---|---|
| `charsheet-api` | Resource | Exposes scope `access_as_user` and app role `ContentAdmin` |
| `charsheet-web` | Confidential web client (the BFF) | Redirect `https://<web-host>/signin-oidc`, plus localhost |
| `charsheet-desktop-*` *(phase 3)* | Public clients | Authorization code + PKCE. Tokens in OS secure storage |

**BFF credential**
- Preferred: the BFF's managed identity as a federated credential on `charsheet-web`, so no secret exists. *Verify this is supported across tenants for external tenants.*
- Fallback: a certificate in Key Vault, read through the managed identity and rotated by policy. Never a client secret string.

**BFF session**
- ASP.NET Core OpenID Connect and cookie authentication, authorization code flow with PKCE.
- Tokens are kept in the encrypted, chunked auth cookie, so no server-side session store is needed (and the database isn't woken).
- Session lifetime: 1 hour idle (sliding), 12 hours maximum.
- Access tokens are refreshed by the BFF before they're forwarded.

**Data Protection keys**
- Persisted to Blob Storage and wrapped by a Key Vault key, so sessions survive restarts and scale-to-zero.

**API:** a resource server only.
- Validates issuer, audience, signature, lifetime and the `access_as_user` scope.
- Maps the `tid` + `oid` claims to an internal `UserId`.
- No cookies, no CORS.

**Sign-in domain**
- The sign-in pages are served from the tenant's `ciamlogin.com` domain. A custom sign-in domain requires Azure Front Door, which conflicts with NFR-CST-2.

**Rejected alternatives**
- **Option 2:** tokens are reachable by any script running in the page.
- **Option 3:** equivalent architecture, and a free custom sign-in domain. Rejected to keep identity, hosting and governance on one platform.

### Consequences

- Good, because there are no tokens in the browser, the API contract is identical for every client, and a BFF compromise can't change the API's authorization rules.
- Bad, because a confidential client needs a credential. NFR-SEC-3 allows exactly this one exception, held in Key Vault, and only if managed-identity federation isn't available.
- Bad, because more components hold sessions: the BFF, Key Vault and Data Protection key storage.
- Bad, because the external tenant and its app registrations are provisioned outside Terraform at first.

### Confirmation

- API integration test E13 (wrong audience, wrong issuer, expired → `401`).
- BFF integration tests ([ADR-0005](0005-bff-hosts-web-client.md)).
- A test asserts that no BFF response body or header contains a token.
- Verify before phase 2 that the `roles` claim is issued in External ID access tokens.
