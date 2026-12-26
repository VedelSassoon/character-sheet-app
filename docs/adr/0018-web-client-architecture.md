# ADR-0018: Web client: framework-free core, then React

- **Status:** Accepted
- **Date:** 2026-12-26

## Context and problem statement

The web client starts small (accounts, character list, campaigns) and grows into a full sheet editor. API access, sign-in and validation must not be coupled to a UI framework. Game rules must never be reimplemented in the client.

## Decision drivers

- Core logic that survives a UI framework change
- Type safety against the API contract
- Strict security headers

## Considered options

1. Vite + TypeScript with a DOM-free `core` and a thin UI layer. React before the sheet editor
2. React from day one
3. Vue

## Decision outcome

Chosen option: **option 1**.

**Tooling**
- Vite, TypeScript `strict`, ESLint/Prettier, Vitest.

**Hosting**
- The Vite build is packaged into the BFF image and served by the BFF ([ADR-0005](0005-bff-hosts-web-client.md)).

**`src/web/src/core`** (no DOM APIs)
- `api/`: `openapi-fetch` with `openapi-typescript` types generated from the committed `openapi.json`.
- `auth/`: session client for the BFF (`/bff/user`, login and logout navigation). It never handles tokens.
- `validation/`: user-experience checks only.

**`src/web/src/ui`**
- A thin rendering layer. React replaces only this layer, before the sheet editor is built.

**Rules**
- No game math in the client. The API returns calculated values.
- Same origin only: the API is reached through the BFF at `/api`. CSP `default-src 'self'`. Every request sends `X-CSRF: 1`. No third-party scripts. Markdown sanitized.

### Consequences

- Good, because the move to React replaces only the UI layer, and API changes break the build rather than the running site.
- Bad, because the early UI layer is deliberately temporary.

### Confirmation

- A lint rule forbids DOM globals in `core/`.
- The CI contract gate.
- The CSP check.
