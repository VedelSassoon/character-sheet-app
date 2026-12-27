# src/web: web client

The root `CLAUDE.md` rules apply. This file adds what's specific to the web client.

- `src/core`: API access, session and validation. No DOM APIs and no imports from `src/ui`. ESLint enforces both.
- `src/ui`: a thin rendering layer. React replaces only this folder later, so keep logic out of it.
- No game math. Show the values that the API returns.
- Send every request through `send` in `src/core/http.ts`, which adds `X-CSRF: 1`. Same-origin paths only: `/api/**` and `/bff/**`.
- The client never sees tokens. Don't store session data in `localStorage` or `sessionStorage`.
- The CSP is `default-src 'self'`: no inline scripts or styles, no third-party assets. Sanitize Markdown before rendering it.
- Validation here is for user experience only. The API decides.
- Unit tests sit next to the code as `*.test.ts`.

```bash
../../scripts/web.sh       # install, type check, lint, format check, tests, build
```
