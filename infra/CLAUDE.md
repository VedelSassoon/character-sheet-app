# infra: Terraform

The root `CLAUDE.md` rules apply. This file adds what's specific to Terraform. Read `docs/operations/environments.md` for the resource inventory.

- Two roots: `bootstrap/` (state, budgets, CI identities) and `main/` (the application).
- Allowed commands: `terraform fmt`, `terraform init -backend=false`, `terraform validate`, `tflint`. Never `plan`, `apply`, `destroy`, `state` or `import`: only CI uses the real state.
- Names follow `<type>-charsheet-<env>`. Tag every resource `project=charsheet`, `env`, `managed-by=terraform`.
- Tenant, subscription and host names are variables without defaults. Never commit real values.
- No secrets in code, variables or outputs. Use managed identity and OIDC.
- The pipeline sets container images, so Terraform ignores changes to them.
- A new fixed-cost resource needs an Accepted ADR.
- Commit `.terraform.lock.hcl`.
