# ADR-0004: Azure Container Apps for the API

- **Status:** Accepted
- **Date:** 2026-12-24

## Context and problem statement

The API needs managed hosting that scales to zero within the budget ([ADR-0002](0002-consumption-based-hosting-within-budget.md)). It also needs immutable, per-commit artifacts and fast rollback.

## Decision drivers

- Cost at idle and at expected load
- Immutable artifacts that are portable across environments
- Rollback without a rebuild
- Custom domain support

## Considered options

1. Azure Container Apps (Consumption) running a container image
2. Azure App Service Free (F1) with zip deployment
3. Azure Functions (Flex Consumption)
4. AKS

## Decision outcome

Chosen option: **Azure Container Apps, Consumption plan**, because it scales to zero within a large monthly free grant, runs the same image everywhere, and has revision-based rollback.

**Configuration**
- A Consumption-only environment, no VNet.
- Min 0 / max 1 replicas.
- External HTTPS ingress.
- A user-assigned managed identity.

**Image**
- Built with .NET SDK container publishing, tagged with the commit SHA, pulled anonymously from public GHCR ([ADR-0014](0014-public-source-and-images.md)).

**Rejected alternatives**
- **App Service F1:** no image or registry needed, but it has a hard daily CPU quota that stops the app when used up, no custom domains on Free, and no deployment slots. Paid tiers cost about $13/month or more.
- **Functions:** a different hosting model, incompatible with the FastEndpoints design.
- **AKS:** has a fixed monthly cost and operational overhead.

### Consequences

- Good, because the same image runs locally, in CI and in Azure.
- Good, because rollback means reactivating the previous revision.
- Bad, because of cold starts after idle (NFR-AVL-2).
- Bad, because there's no fixed outbound IP, so the database firewall must admit Azure services ([ADR-0006](0006-azure-sql-serverless.md)).

### Confirmation

- Terraform defines the environment and app with `min_replicas = 0`.
- The smoke test runs after each deployment.
