# ADR-0002: Consumption-based hosting within a fixed budget

- **Status:** Accepted
- **Date:** 2026-12-24

## Context and problem statement

Expected load is low (NFR-SCL-1) and the operating budget is a hard $5/month, with a $0 target (NFR-CST-1). Many standard Azure building blocks bill a fixed monthly amount whether or not they're used. Examples: Container Registry, App Service plans, provisioned SQL, Front Door, API Management, private endpoints, NAT gateways and paid Defender plans.

## Decision drivers

- Cost must scale to zero at zero usage.
- There must be a hard stop instead of a surprise bill.
- Use managed PaaS services. No VMs.

## Considered options

1. Consumption and free-tier services only, with fixed-cost resources allowed only by ADR
2. Smallest fixed-price tiers (App Service B1, Basic ACR, provisioned SQL)
3. Kubernetes (AKS)

## Decision outcome

Chosen option: **consumption and free-tier services only**, because it's the only option that meets NFR-CST-1 at expected load.

| Service | Plan | Free allowance (as of writing) |
|---|---|---|
| Container Apps (BFF + web client, API) | Consumption, scale to zero | 180,000 vCPU-s, 360,000 GiB-s, 2M requests/month, shared by both apps |
| Key Vault | Standard, per operation | Not free; fractions of a cent at expected volume |
| Storage (Data Protection keys, state, content) | Standard LRS | Not free; cents per month |
| Azure SQL Database | Serverless free offer, pauses when the allowance is used up | 100,000 vCore-s, 32 GB/month |
| Entra External ID | Core | 50,000 monthly active users (no SMS add-on) |
| Log Analytics / App Insights | Pay-as-you-go with a daily cap | 5 GB ingestion/month |

### Consequences

- Good, because idle cost is about zero, and the database stops instead of billing overage.
- Bad, because of cold starts (NFR-AVL-2), and data features are unavailable if the monthly database allowance runs out.
- Bad, because private networking, WAF and multi-region are deferred. These are accepted residual risks in the [threat model](../security/threat-model.md).

### Confirmation

- Budget alerts at $1 and $5.
- The IaC scan and PR review reject fixed-cost SKUs without an ADR (definition of done).
- Monthly cost review in Cost Management.
