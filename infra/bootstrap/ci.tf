# Identities that GitHub Actions uses through OIDC. No secrets are stored.

locals {
  # GitHub's immutable subject format: owner and repository names with their IDs.
  github_subject = "repo:VedelSassoon@9083774/character-sheet-app@1512859121"

  # The only roles gh-deploy may assign, and only to service principals.
  assignable_role_ids = join(", ", [for r in data.azurerm_role_definition.assignable : r.role_definition_id])
}

data "azurerm_role_definition" "assignable" {
  for_each = toset(["Key Vault Crypto User", "Storage Blob Data Contributor"])
  name     = each.value
}

resource "azurerm_resource_group" "ci" {
  name     = "rg-charsheet-ci"
  location = var.location
  tags     = local.tags
}

# Created here because gh-deploy gets rights on this group only, so it can't create it.
resource "azurerm_resource_group" "prod" {
  name     = "rg-charsheet-prod"
  location = var.location
  tags     = merge(local.tags, { env = "prod" })
}

resource "azurerm_user_assigned_identity" "gh_plan" {
  name                = "id-charsheet-gh-plan"
  resource_group_name = azurerm_resource_group.ci.name
  location            = azurerm_resource_group.ci.location
  tags                = local.tags
}

resource "azurerm_user_assigned_identity" "gh_deploy" {
  name                = "id-charsheet-gh-deploy"
  resource_group_name = azurerm_resource_group.ci.name
  location            = azurerm_resource_group.ci.location
  tags                = local.tags
}

resource "azurerm_federated_identity_credential" "gh_plan_pr" {
  name                      = "github-pull-request"
  user_assigned_identity_id = azurerm_user_assigned_identity.gh_plan.id
  issuer                    = "https://token.actions.githubusercontent.com"
  audience                  = ["api://AzureADTokenExchange"]
  subject                   = "${local.github_subject}:pull_request"
}

resource "azurerm_federated_identity_credential" "gh_deploy_production" {
  name                      = "github-production"
  user_assigned_identity_id = azurerm_user_assigned_identity.gh_deploy.id
  issuer                    = "https://token.actions.githubusercontent.com"
  audience                  = ["api://AzureADTokenExchange"]
  subject                   = "${local.github_subject}:environment:production"
}

resource "azurerm_role_assignment" "plan_reader" {
  scope                = data.azurerm_subscription.current.id
  role_definition_name = "Reader"
  principal_id         = azurerm_user_assigned_identity.gh_plan.principal_id
  principal_type       = "ServicePrincipal"
}

# Taking the state lock is a write.
resource "azurerm_role_assignment" "plan_state" {
  scope                = azurerm_storage_container.tfstate.id
  role_definition_name = "Storage Blob Data Contributor"
  principal_id         = azurerm_user_assigned_identity.gh_plan.principal_id
  principal_type       = "ServicePrincipal"
}

resource "azurerm_role_assignment" "deploy_state" {
  scope                = azurerm_storage_container.tfstate.id
  role_definition_name = "Storage Blob Data Contributor"
  principal_id         = azurerm_user_assigned_identity.gh_deploy.principal_id
  principal_type       = "ServicePrincipal"
}

resource "azurerm_role_assignment" "deploy_contributor" {
  scope                = azurerm_resource_group.prod.id
  role_definition_name = "Contributor"
  principal_id         = azurerm_user_assigned_identity.gh_deploy.principal_id
  principal_type       = "ServicePrincipal"
}

resource "azurerm_role_assignment" "deploy_rbac_admin" {
  scope                = azurerm_resource_group.prod.id
  role_definition_name = "Role Based Access Control Administrator"
  principal_id         = azurerm_user_assigned_identity.gh_deploy.principal_id
  principal_type       = "ServicePrincipal"
  condition_version    = "2.0"
  condition            = <<-EOT
    (
      (!(ActionMatches{'Microsoft.Authorization/roleAssignments/write'}))
      OR
      (
        @Request[Microsoft.Authorization/roleAssignments:RoleDefinitionId] ForAnyOfAnyValues:GuidEquals {${local.assignable_role_ids}}
        AND
        @Request[Microsoft.Authorization/roleAssignments:PrincipalType] ForAnyOfAnyValues:StringEqualsIgnoreCase {'ServicePrincipal'}
      )
    )
    AND
    (
      (!(ActionMatches{'Microsoft.Authorization/roleAssignments/delete'}))
      OR
      (
        @Resource[Microsoft.Authorization/roleAssignments:RoleDefinitionId] ForAnyOfAnyValues:GuidEquals {${local.assignable_role_ids}}
        AND
        @Resource[Microsoft.Authorization/roleAssignments:PrincipalType] ForAnyOfAnyValues:StringEqualsIgnoreCase {'ServicePrincipal'}
      )
    )
  EOT
}

# SQL Entra administrators: the maintainer and gh-deploy.
resource "azuread_group" "sql_admins" {
  display_name     = "sql-admins"
  security_enabled = true
  owners           = [data.azurerm_client_config.current.object_id]
  members = [
    data.azurerm_client_config.current.object_id,
    azurerm_user_assigned_identity.gh_deploy.principal_id,
  ]
}

output "gh_plan_client_id" {
  value = azurerm_user_assigned_identity.gh_plan.client_id
}

output "gh_deploy_client_id" {
  value = azurerm_user_assigned_identity.gh_deploy.client_id
}
