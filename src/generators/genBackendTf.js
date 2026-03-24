
// ── src/generators/genBackendTf.js ──
export function genBackendTf(state) {
  const { tfVersion, stateRg, stateName, stateContainer, stateKey, providerVersions, alzLibRef } = state;

  return `terraform {
  required_version = "${tfVersion}"

  backend "azurerm" {
    resource_group_name  = "${stateRg}"
    storage_account_name = "${stateName}"
    container_name       = "${stateContainer}"
    key                  = "${stateKey}"
  }

  required_providers {
    azurerm = {
      source  = "hashicorp/azurerm"
      version = "${providerVersions.azurerm}"
    }
    azapi = {
      source  = "azure/azapi"
      version = "${providerVersions.azapi}"
    }
    alz = {
      source  = "azure/alz"
      version = "${providerVersions.alz}"
    }
  }
}

provider "azurerm" {
  features {}
}

provider "alz" {
  library_references = [
    {
      path = "platform/alz"
      ref  = "${alzLibRef}"
    }
  ]
}`;
}