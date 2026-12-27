# src: .NET code

The root `CLAUDE.md` rules apply. This file adds what's specific to the .NET projects.

| Project | May reference |
|---|---|
| `Game.Domain` | Nothing: no projects, no packages |
| `Game.Application` | `Game.Domain` |
| `Game.Infrastructure` | `Game.Application` |
| `Game.Api` | `Game.Application`, `Game.Infrastructure`, `Game.ServiceDefaults` |
| `Game.Bff` | `Game.ServiceDefaults` |
| `Game.AppHost` | No projects: it starts the others by path |

`tests/Game.ArchitectureTests` enforces this. If one of its tests fails, fix the code, not the test.

- Use one folder per feature (`Characters/`, `Campaigns/`) in each layer.
- An endpoint is one FastEndpoints class. See the `add-endpoint` skill.
- FastEndpoints requires authentication unless an endpoint calls `AllowAnonymous()`. `EndpointSecurityTests` lists the public routes.
- `Game.Bff` returns `401` for `/api/**` and `/bff/**` until sign-in exists. They must never fall through to the web client's HTML.
- `Game.AppHost` is for local development only. No deployment or publish configuration.
- Package versions live in `/Directory.Packages.props`. Commit the changed `packages.lock.json` files.
- Warnings are errors. Fix the cause instead of suppressing them.

```bash
scripts/dotnet.sh          # restore, build, format check, tests
dotnet aspire run          # start everything locally
```
