# ADR-0006: Azure SQL serverless with Entra-only access

- **Status:** Accepted
- **Date:** 2026-12-26

## Context and problem statement

The application needs a relational store for accounts, characters and campaigns, with transactions across aggregates. It must fit the budget and use no passwords.

## Decision drivers

- Cost: free at expected load, with a hard stop instead of overage
- Passwordless access from the application and the pipeline
- Familiar tooling (EF Core, SQL Server)

## Considered options

1. Azure SQL Database serverless free offer
2. Azure Database for PostgreSQL Flexible Server
3. Cosmos DB free tier

## Decision outcome

Chosen option: **Azure SQL Database serverless free offer**, because it's free within its monthly allowance (about 55 compute-hours at 0.5 vCore), pauses instead of billing overage, and supports Entra-only authentication.

**Database**
- Free offer, with `freeLimitExhaustionBehavior = AutoPause`.
- The minimum auto-pause delay.

**Access**
- Entra-only authentication. The Entra admin is the `sql-admins` group.
- The API's managed identity has `db_datareader` and `db_datawriter` only.
- Migrations run as the deploy identity ([ADR-0007](0007-ef-core-and-migrations.md)).
- An idempotent deployment script creates the identity's database user, because Terraform can't create contained users.

**Network**
- Public endpoint, TLS 1.2 minimum, "Allow Azure services".
- The pipeline adds and then removes a temporary firewall rule for the runner's IP.

**Protecting the allowance**
- Health checks, probes, uptime monitors and smoke tests never touch the database.
- Migrations run only when migration files change.

**Rejected alternatives**
- **PostgreSQL Flexible Server:** fixed monthly cost after any introductory credit.
- **Cosmos DB:** a weaker fit for relational invariants such as one GM per campaign.

### Consequences

- Good, because there's no database password anywhere and no overage billing.
- Bad, because resuming after a pause takes up to about 60 s (NFR-AVL-2), and data features stop if the allowance runs out (NFR-AVL-3).
- Bad, because "Allow Azure services" is broad. This is an accepted residual risk.

### Confirmation

- Terraform sets the free-offer properties. If `azurerm` doesn't support them, an `azapi` resource sets `useFreeLimit` and `freeLimitExhaustionBehavior`. Verify this when implementing.
- A SQL authentication-disabled flag in Terraform.
- An architecture test confirms the health endpoint has no database dependency.
