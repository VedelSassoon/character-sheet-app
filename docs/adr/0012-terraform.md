# ADR-0012: Terraform with a bootstrap layer

- **Status:** Accepted
- **Date:** 2026-12-26

## Context and problem statement

Every Azure resource must be defined in code, reviewed through PRs and applied only by the pipeline. The pipeline itself depends on resources (state storage, federated identities) that must exist first.

## Decision drivers

- Reviewable plans
- Detectable drift
- No pipeline credentials
- Tooling that isn't tied to one cloud vendor

## Considered options

1. Terraform (`azurerm`, `azapi`, `azuread`)
2. Bicep
3. Aspire / `azd`-generated infrastructure

## Decision outcome

Chosen option: **Terraform**, because of its explicit plan/apply workflow, mature CI integration and cross-cloud tooling.

**`infra/bootstrap`**
- Applied manually, once, by a maintainer. Its state is then migrated to the remote backend.
- Creates: state storage, `gh-plan` and `gh-deploy` identities with federated credentials, role assignments, the `sql-admins` group, budget alerts.

**`infra/main`**
- Applied only by CI. Per-environment values in `environments/<env>.tfvars`.

**State**
- Azure Storage with versioning and soft delete.
- Shared-key access disabled, `use_azuread_auth = true`, blob-lease locking.

**Images**
- The Container App ignores image changes in Terraform. The pipeline sets the image after migrations, which preserves the order infrastructure → schema → code.

**Conventions**
- `<type>-charsheet-<env>` naming, standard tags.
- `fmt`, `validate`, `tflint` and an IaC security scan run in CI.

### Consequences

- Good, because all infrastructure changes are visible as plans on PRs, and portal edits show up as drift.
- Bad, because the bootstrap layer and the External ID tenant need manual, privileged steps (documented in the operations runbook).
- Bad, because state can contain sensitive values, so access is limited to the deploy identities and maintainers.

### Confirmation

- The PR plan gate.
- No workstation holds deployment rights. Local `terraform apply` against production isn't possible without the bootstrap administrator's own session.
