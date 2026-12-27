terraform {
  required_version = "~> 1.17"

  required_providers {
    azurerm = {
      source  = "hashicorp/azurerm"
      version = "~> 5.0"
    }
    azuread = {
      source  = "hashicorp/azuread"
      version = "~> 3.0"
    }
  }

  backend "azurerm" {
    resource_group_name  = "rg-charsheet-tfstate"
    storage_account_name = "stcharsheettfstate"
    container_name       = "tfstate"
    key                  = "bootstrap.tfstate"
    use_azuread_auth     = true
  }
}

provider "azurerm" {
  features {}
  storage_use_azuread = true
}

locals {
  tags = {
    project    = "charsheet"
    env        = "shared"
    managed-by = "terraform"
  }
}

data "azurerm_client_config" "current" {}
data "azurerm_subscription" "current" {}

variable "location" {
  type        = string
  description = "Azure region for the bootstrap resources."
}

variable "budget_email" {
  type        = string
  description = "Recipient of budget alerts. Pass through TF_VAR_budget_email."
}

resource "azurerm_resource_group" "tfstate" {
  name     = "rg-charsheet-tfstate"
  location = var.location
  tags     = local.tags
}

resource "azurerm_storage_account" "tfstate" {
  name                            = "stcharsheettfstate"
  resource_group_name             = azurerm_resource_group.tfstate.name
  location                        = azurerm_resource_group.tfstate.location
  account_tier                    = "Standard"
  account_replication_type        = "LRS"
  min_tls_version                 = "TLS1_2"
  shared_access_key_enabled       = false
  allow_nested_items_to_be_public = false
  tags                            = local.tags

  blob_properties {
    versioning_enabled = true
    delete_retention_policy {
      days = 30
    }
    container_delete_retention_policy {
      days = 30
    }
  }
}

resource "azurerm_storage_container" "tfstate" {
  name                  = "tfstate"
  storage_account_id    = azurerm_storage_account.tfstate.id
  container_access_type = "private"
}

# Reading and writing state needs data-plane access. Owner alone doesn't grant it.
resource "azurerm_role_assignment" "me_state" {
  scope                = azurerm_storage_container.tfstate.id
  role_definition_name = "Storage Blob Data Contributor"
  principal_id         = data.azurerm_client_config.current.object_id
}

resource "azurerm_consumption_budget_subscription" "monthly" {
  name            = "budget-charsheet-monthly"
  subscription_id = data.azurerm_subscription.current.id
  amount          = 5
  time_grain      = "Monthly"

  time_period {
    start_date = "2027-01-01T00:00:00Z"
  }

  dynamic "notification" {
    for_each = {
      actual_1   = { threshold = 20, type = "Actual" }
      forecast_1 = { threshold = 20, type = "Forecasted" }
      actual_5   = { threshold = 100, type = "Actual" }
      forecast_5 = { threshold = 100, type = "Forecasted" }
    }
    content {
      enabled        = true
      threshold      = notification.value.threshold
      threshold_type = notification.value.type
      operator       = "GreaterThan"
      contact_emails = [var.budget_email]
    }
  }
}
