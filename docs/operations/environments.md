# Environments

This is the inventory of what exists. Procedures for creating and operating these resources are in the separate operations runbook.

## Environments

| Environment | Purpose | Hosting |
|---|---|---|
| `local` | Development | Aspire: SQL Server container, API, BFF and Vite dev server ([ADR-0017](../adr/0017-local-development-aspire.md)) |
| `test` | Automated tests | CI runners: Testcontainers SQL Server, test token issuer |
| `production` | Live service | Azure, one region |

A staging environment isn't planned. If one is added, it promotes the same image as production rather than rebuilding it.

## Production resources

**Naming:** `<type>-charsheet-<env>`. Every resource is tagged `project=charsheet`, `env`, `managed-by=terraform`.

| Resource | SKU / plan | Managed by |
|---|---|---|
| Resource group `rg-charsheet-prod` | n/a | Terraform (bootstrap), so that `gh-deploy` needs no rights outside it |
| Container Apps environment `cae-charsheet-prod` | Consumption only, no VNet | Terraform (main) |
| Container App `ca-charsheet-web-prod` (BFF + web client) | Min 0 / max 1 replicas. External ingress on `<web-host>` | Terraform (main); image set by the pipeline |
| Container App `ca-charsheet-api-prod` | Min 0 / max 1 replicas. External ingress on `<api-host>` | Terraform (main); image set by the pipeline |
| User-assigned identities `id-charsheet-web-prod`, `id-charsheet-api-prod` | n/a | Terraform (main) |
| Key Vault `kv-charsheet-prod` | Standard, RBAC authorization | Terraform (main). Holds the Data Protection wrapping key and, if needed, the BFF client certificate |
| Azure SQL logical server + database | Serverless General Purpose, free offer, auto-pause, pause when the allowance is used up | Terraform (main) |
| Log Analytics workspace + Application Insights | Pay-as-you-go with a daily cap | Terraform (main) |
| Storage account `stcharsheetprod` | Standard LRS. Containers: `dataprotection`, `content` (phase 2) | Terraform (main) |
| DNS records for `<web-host>` and `<api-host>` | CNAME + TXT verification at the domain registrar | Outside Azure |

## Foundation resources (bootstrap layer)

These must exist before the pipeline can run ([ADR-0012](../adr/0012-terraform.md)).

| Resource | Purpose |
|---|---|
| Resource group `rg-charsheet-tfstate` + storage account | Terraform remote state. Versioning, soft delete and Entra auth only |
| Resource group `rg-charsheet-ci` | Holds the two CI identities |
| Identity `gh-plan` (`id-charsheet-gh-plan`) | PR plan. Federated to `pull_request`. Reader + state locking |
| Identity `gh-deploy` (`id-charsheet-gh-deploy`) | Deployment. Federated to `environment:production`. Contributor on the app resource group, state access. May assign only Key Vault Crypto User and Storage Blob Data Contributor, and only to service principals |
| Entra group `sql-admins` | SQL Entra administrators: the maintainers and `gh-deploy` |
| Budget alerts | $1 and $5, actual and forecast |

## Identity provider

| Item | Purpose |
|---|---|
| Entra External ID tenant | Customer identities. Separate from the Azure subscription's tenant |
| App registration `charsheet-api` | Scope `access_as_user`; app role `ContentAdmin` |
| App registration `charsheet-web` | Confidential web client (the BFF). Redirect `https://<web-host>/signin-oidc` and localhost. Credential: managed-identity federation, or a certificate in Key Vault |
| User flow | Email with password or one-time code. No SMS |

## GitHub configuration

| Item | Value |
|---|---|
| Repository variables | `AZURE_TENANT_ID`, `AZURE_SUBSCRIPTION_ID`, `AZURE_CLIENT_ID_PLAN`, `AZURE_CLIENT_ID_DEPLOY`, `EXTERNAL_ID_*`, `WEB_HOST`, `API_HOST` (host names are never committed) |
| Repository secrets | **None** |
| Environment | `production`: deployments from `main` only, each approved by a maintainer |
| Ruleset on `main` | PR required, required status checks on an up-to-date branch, linear history, no force push, no deletion, no bypass. Code owner review is turned on when there's a second maintainer |
| Security features | Secret scanning with push protection, Dependabot, CodeQL, private vulnerability reporting |

## Backup and recovery

| Data | Mechanism | Objective |
|---|---|---|
| Database | Azure SQL automated backups, point-in-time restore (default retention) | RPO ≤ 15 min, RTO ≤ 24 h (NFR-REC-1) |
| Content | v1: Git history. Phase 2: versioned blobs with a `current` pointer | Rollback by pointer |
| Infrastructure | Terraform code + versioned state | Recreated from code |

## Cost controls

| Control | Setting |
|---|---|
| Budget alerts | $1 and $5 |
| Database | Pauses when the free allowance is used up. Never billed for overage |
| Container Apps | Max replicas capped, rate limiting in the API |
| Telemetry | Daily ingestion cap. Sampling |
| Monitoring | No synthetic checks against data endpoints |
