# Development process

## Branching and commits

- **Trunk-based:** `main` is always deployable. Work happens on short-lived branches (`feat/…`, `fix/…`, `docs/…`, `infra/…`).
- **Conventional Commits:** `feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `build:`, `ci:`, `chore:`.
- Commits use the GitHub `noreply` address.
- `main` accepts changes only through pull requests. No direct pushes, no force pushes, linear history.

## Pull requests

Every PR, whoever or whatever wrote it, follows this process:

1. Small and focused. One concern per PR.
2. The description links the requirement (`FR-…`/`NFR-…`), the feature spec or the ADR.
3. All quality gates pass.
4. A maintainer reviews the diff before merging. Approval by a code owner (`CODEOWNERS`) becomes required when there's a second maintainer, because GitHub doesn't let authors approve their own PRs.

## Quality gates (CI on every PR)

| Gate | Tooling |
|---|---|
| Build | `dotnet build` (warnings as errors), `vite build` |
| Format and lint | `dotnet format --verify-no-changes`, ESLint/Prettier, `terraform fmt -check`, `tflint`, `shellcheck`, `actionlint` |
| Unit tests | xUnit, Vitest |
| Integration tests | `WebApplicationFactory` + Testcontainers (SQL Server) |
| Architecture tests | Layer dependency rules |
| Contract | `openapi.json` and the generated TypeScript types are up to date |
| Content | All of `/content` validates |
| Security | CodeQL, dependency audit, secret scanning (push protection + gitleaks), IaC scan |
| Infrastructure plan | `terraform plan` posted to the PR |

The gates run from `.github/workflows/pr.yml`, through the scripts in `/scripts`. CodeQL and push protection run through the repository's GitHub settings instead. These gates are added together with the code they check:

| Not active yet | Added with |
|---|---|
| Testcontainers (SQL Server) in integration tests | The database |
| Caller-scoped data access tests ([ADR-0019](../adr/0019-caller-scoped-data-access-instead-of-rls.md)) and the `Migrate()` test ([ADR-0007](../adr/0007-ef-core-and-migrations.md)) | The database and the first caller-scoped interface |
| Contract | The first `/api/v1` endpoint |
| Content | The content schema |
| `terraform fmt`, `tflint`, IaC scan and infrastructure plan | The first Terraform code |
| Coverage report ([ADR-0015](../adr/0015-testing-strategy.md)) | The first feature |

## Definition of done

- [ ] Acceptance criteria are met, and the tests prove them.
- [ ] Any permission change is reflected in [authorization.md](../security/authorization.md), with a test per new cell.
- [ ] Current-state docs are updated for any behavior or architecture change.
- [ ] Any significant decision is recorded as an ADR in the same PR ([ADR-0001](../adr/0001-record-architecture-decisions.md)).
- [ ] Migrations are backward compatible ([ADR-0007](../adr/0007-ef-core-and-migrations.md)).
- [ ] No new fixed-cost Azure resource without an ADR (NFR-CST-2).
- [ ] No personal data, secrets or local-only material in the diff.

## Work tracking

- All work (features, bugs, technical debt and operational tasks) is tracked in the maintainers' **private** work tracker, outside this repository.
- **GitHub Issues, Projects, Discussions and Wiki are turned off.** The public repository doesn't accept outside input that the team doesn't use. Security reports go through private vulnerability reporting ([SECURITY.md](../../SECURITY.md)).
- Committed feature specs (`docs/features/`) are the shared reference. PR descriptions link the spec and the requirement IDs (`FR-…`/`NFR-…`).

## Feature specs

Features larger than a single endpoint get a spec at `docs/features/NNN-name.md` before implementation:
- the problem
- acceptance criteria
- endpoints
- affected authorization rows
- the test list
- open questions

## Releases

- Every merge to `main` starts a production deployment, which waits for a maintainer's approval ([ADR-0013](../adr/0013-ci-cd-github-actions.md)).
- The deployed image is identified by its commit SHA.
- Rollback means reactivating the previous Container Apps revision. Database changes are never rolled back. They're backward compatible instead.

## Dependencies

- Dependabot opens weekly updates for NuGet, the .NET SDK, npm, GitHub Actions and Terraform providers (`.github/dependabot.yml`).
- The CI tools in `scripts/install-ci-tools.sh` are updated by hand, together with their checksums.
- Lock files are committed: `packages.lock.json`, `package-lock.json`, `.terraform.lock.hcl`.

## Local-only material

These are never committed, and `.gitignore` enforces it:
- personal notes and planning material
- editor and assistant state (`.obsidian/`, `.claudian/`)
- `CLAUDE.local.md`
- `.claude/settings.local.json`
- `.env*`
- Terraform state

Operational how-to procedures live in the separate operations runbook.
