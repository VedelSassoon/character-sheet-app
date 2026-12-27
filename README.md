# Character Sheet App

Character sheets, campaign management and rules reference for a sci-fi d20 tabletop role-playing game.

Players manage their characters' stats, inventory and money. Gamemasters run campaigns and invite players. Anyone can browse the game rules and content catalog.

> **Status:** Early development. The solution skeleton and PR checks are in place, with no features yet. Architecture and decisions are documented under [`docs/`](docs/README.md).

## Features

| Area | Capability |
|---|---|
| Characters | Create and edit sheets. Values are calculated server-side from the game rules |
| Campaigns | One gamemaster per campaign. Invite links, membership, GM transfer |
| Visibility | Owner and GM see the full sheet. Other players see a summary |
| Rules reference | Public browsing of rules text and the content catalog (weapons, powers, species, classes) |
| Content administration *(phase 2)* | Content administrators add and retire content without code changes |
| Desktop clients *(phase 3)* | Native clients using the same API |

## Architecture

```mermaid
flowchart LR
    user([Player / GM / Visitor]) -->|session cookie| web[Web: BFF + web client<br/>Container Apps]
    desktop([Desktop client]) -->|bearer token| api
    web -->|OIDC code flow| idp[Entra External ID]
    web -->|internal, bearer token| api[API<br/>.NET 11 · Container Apps]
    api --> db[(Azure SQL<br/>serverless)]
    api --> content[[Game content<br/>versioned data]]
    api -.->|OpenTelemetry| ai[Application Insights]
```

| Layer          | Technology                                              |
| -------------- | ------------------------------------------------------- |
| API            | .NET 11, FastEndpoints, clean architecture, EF Core     |
| Data           | Azure SQL Database (serverless)                         |
| Web            | TypeScript + Vite (moving to React), served by an ASP.NET Core backend-for-frontend |
| Identity       | Microsoft Entra External ID; BFF cookie sessions for browsers, bearer tokens for the API |
| Hosting        | Azure Container Apps (BFF + web client, API)            |
| Infrastructure | Terraform                                               |
| CI/CD          | GitHub Actions with OIDC federation to Azure            |
| Observability  | OpenTelemetry → Application Insights                    |

## Repository layout

```
/src
  /Game.Domain            entities, value objects, game rules (no dependencies)
  /Game.Application       use cases, authorization, interfaces
  /Game.Infrastructure    EF Core, storage, external services
  /Game.Api               HTTP endpoints, composition root
  /Game.Bff               backend-for-frontend: sign-in, session, API forwarding, serves /web
  /Game.AppHost           local orchestration (Aspire)
  /Game.ServiceDefaults   telemetry, health, resilience defaults
  /web                    web client
/tests                    unit, integration, architecture tests
/content                  game content as versioned data
/infra                    Terraform (bootstrap + main)
/scripts                  build, test and deploy scripts used by CI
/docs                     architecture, decisions, security, product
```

## Local development

Requires the .NET SDK version in `global.json` and the Node.js version in `src/web/.nvmrc`.

```bash
dotnet tool restore
dotnet aspire run      # API, BFF and web client, with a telemetry dashboard. The site is at http://localhost:5200
```

The PR checks run the same scripts you can run locally: `scripts/dotnet.sh`, `scripts/web.sh`, `scripts/lint.sh` and `scripts/security.sh`. The last two need `shellcheck`, `actionlint`, `gitleaks` and `jq`.

## Documentation

Start at [docs/README.md](docs/README.md).

## Security

See [SECURITY.md](SECURITY.md) for how to report vulnerabilities.

## License

Copyright © 2026 Andrew LaChance. All rights reserved. The source is published for reference only. No license is granted to use, copy, modify or distribute it. See [LICENSE](LICENSE).
