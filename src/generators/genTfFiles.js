// Generates split .tf files per resource type

// ── Helper: build generic label for multiple resources of same type ──
function buildLabel(baseLabel, index, total) {
  if (total <= 1) return baseLabel;
  return `${baseLabel}_${index + 1}`;
}

export function genNetworkingTf(state) {
  const { scope, region1, hubCidr, subnets, firewall, firewallSku, bastion, ddos, privateDns, vpnGw, erGw, vwanSku, modVersions, envs, privateLinkSubnetCidr } = state;
  const L = [];
  L.push(`# ── networking.tf ──`);
  L.push(`# VNet, subnets, peering, NSGs, Firewall, Bastion`);
  L.push(``);

  if (scope.hub) {
    L.push(`# Hub Virtual Network`);
    L.push(`module "hub_networking" {`);
    L.push(`  source  = "Azure/avm-ptn-hubnetworking/azurerm"`);
    L.push(`  version = "${modVersions.hubnet || "0.8.0"}"`);
    L.push(``);
    L.push(`  hub_virtual_networks = {`);
    L.push(`    primary = {`);
    L.push(`      name                = "vnet-hub-\${var.location}"`);
    L.push(`      resource_group_name = "rg-connectivity-\${var.location}"`);
    L.push(`      location            = var.location`);
    L.push(`      address_space       = [var.hub_vnet_cidr]`);
    L.push(``);
    L.push(`      subnets = {`);
    subnets.forEach((s) => {
      if (s.name && s.cidr) {
        L.push(`        ${s.name} = {`);
        L.push(`          name             = "${s.name}"`);
        L.push(`          address_prefixes = ["${s.cidr}"]`);
        L.push(`        }`);
      }
    });
    L.push(`      }`);

    if (firewall) {
      L.push(``);
      L.push(`      firewall = {`);
      L.push(`        name     = "fw-hub-\${var.location}"`);
      L.push(`        sku_name = "AZFW_VNet"`);
      L.push(`        sku_tier = "${firewallSku}"`);
      L.push(`        zones    = ["1", "2", "3"]`);
      L.push(`      }`);
    }
    L.push(`    }`);
    L.push(`  }`);
    L.push(`}`);
    L.push(``);

    if (vpnGw || erGw) {
      L.push(`# VNet Gateway (VPN / ExpressRoute)`);
      L.push(`module "vnet_gateway" {`);
      L.push(`  source  = "Azure/avm-ptn-vnetgateway/azurerm"`);
      L.push(`  version = "${modVersions.vnetgw || "0.6.0"}"`);
      L.push(``);
      L.push(`  location           = var.location`);
      L.push(`  virtual_network_id = module.hub_networking.virtual_networks["primary"].id`);
      L.push(`}`);
      L.push(``);
    }

    if (bastion) {
      L.push(`# Azure Bastion`);
      L.push(`resource "azurerm_bastion_host" "bastion" {`);
      L.push(`  name                = var.bastion_name`);
      L.push(`  location            = var.location`);
      L.push(`  resource_group_name = "rg-connectivity-\${var.location}"`);
      L.push(`  sku                 = "Standard"`);
      L.push(``);
      L.push(`  ip_configuration {`);
      L.push(`    name                 = "bastion-ip-config"`);
      L.push(`    subnet_id            = module.hub_networking.virtual_networks["primary"].subnets["AzureBastionSubnet"].id`);
      L.push(`    public_ip_address_id = azurerm_public_ip.bastion.id`);
      L.push(`  }`);
      L.push(`}`);
      L.push(``);
      L.push(`resource "azurerm_public_ip" "bastion" {`);
      L.push(`  name                = var.bastion_pip_name`);
      L.push(`  location            = var.location`);
      L.push(`  resource_group_name = "rg-connectivity-\${var.location}"`);
      L.push(`  allocation_method   = "Static"`);
      L.push(`  sku                 = "Standard"`);
      L.push(`}`);
      L.push(``);
    }

    if (ddos) {
      L.push(`# DDoS Protection Plan`);
      L.push(`resource "azurerm_network_ddos_protection_plan" "ddos" {`);
      L.push(`  name                = var.ddos_plan_name`);
      L.push(`  location            = var.location`);
      L.push(`  resource_group_name = "rg-connectivity-\${var.location}"`);
      L.push(`}`);
      L.push(``);
    }
  }

  if (scope.vwan) {
    L.push(`# Virtual WAN`);
    L.push(`module "virtual_wan" {`);
    L.push(`  source  = "Azure/avm-ptn-virtualwan/azurerm"`);
    L.push(`  version = "${modVersions.vwan || "0.5.0"}"`);
    L.push(``);
    L.push(`  location    = var.location`);
    L.push(`  virtual_wan = {`);
    L.push(`    name = var.vwan_name`);
    L.push(`    type = "${vwanSku}"`);
    L.push(`  }`);
    L.push(`}`);
    L.push(``);
  }

  // Spoke VNets (per environment)
  if (scope.spokes) {
    L.push(`# ── Resource Groups ──`);
    L.push(`resource "azurerm_resource_group" "spoke" {`);
    L.push(`  for_each = var.resource_groups`);
    L.push(``);
    L.push(`  name     = each.value.name`);
    L.push(`  location = each.value.location`);
    L.push(`}`);
    L.push(``);

    L.push(`# ── Spoke VNet ──`);
    L.push(`resource "azurerm_virtual_network" "spoke" {`);
    L.push(`  name                = var.spoke_vnet_name`);
    L.push(`  location            = var.location`);
    L.push(`  resource_group_name = azurerm_resource_group.spoke["networking"].name`);
    L.push(`  address_space       = var.spoke_vnet_address_space`);
    L.push(`  dns_servers         = var.custom_dns_servers`);
    L.push(`}`);
    L.push(``);

    L.push(`resource "azurerm_subnet" "spoke" {`);
    L.push(`  for_each = var.spoke_subnets`);
    L.push(``);
    L.push(`  name                 = each.value.name`);
    L.push(`  resource_group_name  = azurerm_virtual_network.spoke.resource_group_name`);
    L.push(`  virtual_network_name = azurerm_virtual_network.spoke.name`);
    L.push(`  address_prefixes     = each.value.address_prefixes`);
    L.push(``);
    L.push(`  dynamic "delegation" {`);
    L.push(`    for_each = lookup(each.value, "delegation", null) != null ? [each.value.delegation] : []`);
    L.push(`    content {`);
    L.push(`      name = delegation.value.name`);
    L.push(`      service_delegation {`);
    L.push(`        name = delegation.value.service_delegation.name`);
    L.push(`      }`);
    L.push(`    }`);
    L.push(`  }`);
    L.push(`}`);
    L.push(``);

    L.push(`# ── Spoke-to-Hub Peering ──`);
    L.push(`resource "azurerm_virtual_network_peering" "spoke_to_hub" {`);
    L.push(`  name                      = "peer-\${var.environment}-to-hub"`);
    L.push(`  resource_group_name       = azurerm_virtual_network.spoke.resource_group_name`);
    L.push(`  virtual_network_name      = azurerm_virtual_network.spoke.name`);
    L.push(`  remote_virtual_network_id = var.hub_vnet_resource_id`);
    L.push(`  allow_forwarded_traffic   = true`);
    L.push(`  use_remote_gateways       = true`);
    L.push(`  allow_virtual_network_access = true`);
    L.push(`}`);
    L.push(``);

    L.push(`# ── NSG per subnet ──`);
    L.push(`resource "azurerm_network_security_group" "spoke" {`);
    L.push(`  for_each = var.spoke_subnets`);
    L.push(``);
    L.push(`  name                = "nsg-\${each.value.name}"`);
    L.push(`  location            = var.location`);
    L.push(`  resource_group_name = azurerm_resource_group.spoke["networking"].name`);
    L.push(`}`);
    L.push(``);

    L.push(`resource "azurerm_subnet_network_security_group_association" "spoke" {`);
    L.push(`  for_each = var.spoke_subnets`);
    L.push(``);
    L.push(`  subnet_id                 = azurerm_subnet.spoke[each.key].id`);
    L.push(`  network_security_group_id = azurerm_network_security_group.spoke[each.key].id`);
    L.push(`}`);
  }

  return L.join("\n");
}

export function genStorageTf(state) {
  const { addedResources } = state;
  const storages = addedResources.filter((r) => r.catalogId === "storage");
  if (storages.length === 0) return null;

  const L = [];
  L.push(`# ── storage.tf ──`);
  L.push(`# Storage accounts`);
  L.push(``);

  storages.forEach((r, idx) => {
    const label = buildLabel("storage", idx, storages.length);
    L.push(`resource "azurerm_storage_account" "${label}" {`);
    L.push(`  name                      = var.${label}_name`);
    L.push(`  resource_group_name       = var.resource_group_name`);
    L.push(`  location                  = var.location`);
    L.push(`  account_tier              = "${(r.params.sku || "Standard_LRS").startsWith("Premium") ? "Premium" : "Standard"}"`);
    L.push(`  account_replication_type  = "${(r.params.sku || "Standard_LRS").replace("Standard_", "").replace("Premium_", "")}"`);
    L.push(`  account_kind              = "${r.params.kind || "StorageV2"}"`);
    L.push(`  is_hns_enabled            = ${r.params.hns || false}`);
    L.push(`  public_network_access_enabled = ${r.params.public_access || false}`);
    L.push(``);
    L.push(`  network_rules {`);
    L.push(`    default_action = "${r.params.public_access ? "Allow" : "Deny"}"`);
    L.push(`  }`);
    L.push(`}`);
    L.push(``);
  });

  return L.join("\n");
}

export function genKeyvaultTf(state) {
  const { addedResources } = state;
  const kvs = addedResources.filter((r) => r.catalogId === "keyvault");
  if (kvs.length === 0) return null;

  const L = [];
  L.push(`# ── keyvault.tf ──`);
  L.push(`# Key Vaults`);
  L.push(``);
  L.push(`data "azurerm_client_config" "current" {}`);
  L.push(``);

  kvs.forEach((r, idx) => {
    const label = buildLabel("keyvault", idx, kvs.length);
    L.push(`resource "azurerm_key_vault" "${label}" {`);
    L.push(`  name                          = var.${label}_name`);
    L.push(`  location                      = var.location`);
    L.push(`  resource_group_name           = azurerm_resource_group.spoke["security"].name`);
    L.push(`  tenant_id                     = data.azurerm_client_config.current.tenant_id`);
    L.push(`  sku_name                      = "${r.params.sku || "standard"}"`);
    L.push(``);
    L.push(`  purge_protection_enabled      = ${r.params.purge_protection !== undefined ? r.params.purge_protection : true}`);
    L.push(`  enable_rbac_authorization     = ${r.params.rbac_auth !== undefined ? r.params.rbac_auth : true}`);
    L.push(`  public_network_access_enabled = ${r.params.public_access || false}`);
    L.push(``);
    L.push(`  network_acls {`);
    L.push(`    default_action = "${r.params.public_access ? "Allow" : "Deny"}"`);
    L.push(`    bypass         = "AzureServices"`);
    L.push(`  }`);
    L.push(`}`);
    L.push(``);
  });

  return L.join("\n");
}

export function genComputeTf(state) {
  const { addedResources } = state;
  const apps = addedResources.filter((r) => r.catalogId === "appservice");
  const vms = addedResources.filter((r) => r.catalogId === "vm");
  const aks = addedResources.filter((r) => r.catalogId === "aks");
  const webContainers = addedResources.filter((r) => r.catalogId === "webapp_container");
  const funcs = addedResources.filter((r) => r.catalogId === "funcapp");
  const all = [...apps, ...vms, ...aks, ...webContainers, ...funcs];
  if (all.length === 0) return null;

  const L = [];
  L.push(`# ── compute.tf ──`);
  L.push(`# App Service, VMs, AKS, Functions`);
  L.push(``);

  // ── App Services ──
  apps.forEach((r, idx) => {
    const label = buildLabel("appservice", idx, apps.length);
    const os = r.params.os || "windows";
    const osType = os === "windows" ? "Windows" : "Linux";
    const resourceType = os === "windows" ? "azurerm_windows_web_app" : "azurerm_linux_web_app";
    const publish = r.params.publish || "Code";
    const runtime = r.params.runtime || "none";
    const skuRaw = r.params.sku || "B1|Basic B1";
    const skuName = skuRaw.includes("|") ? skuRaw.split("|")[0] : skuRaw;
    const planMode = r.params.plan_mode || "Create new";
    const regionRef = r.params.region ? `"${r.params.region}"` : "var.location";

    // Runtime mapping
    const RUNTIME_MAP = {
      ".NET 8 (LTS)": { win: { stack: "dotnet", ver: "v8.0" }, linux: { ver: "8.0" } },
      "ASP.NET V4.8": { win: { stack: "aspnet", ver: "V4.8" }, linux: null },
      "ASP.NET V3.5": { win: { stack: "aspnet", ver: "V3.5" }, linux: null },
      "Java 25": { win: { stack: "java", ver: "25" }, linux: { ver: "25" } },
      "Java 21": { win: { stack: "java", ver: "21" }, linux: { ver: "21" } },
      "Java 17": { win: { stack: "java", ver: "17" }, linux: { ver: "17" } },
      "Java 11": { win: { stack: "java", ver: "11" }, linux: { ver: "11" } },
      "Java 8": { win: { stack: "java", ver: "1.8" }, linux: { ver: "8" } },
      "Node 24 LTS": { win: { stack: "node", ver: "~24" }, linux: { ver: "24-lts" } },
      "Node 22 LTS": { win: { stack: "node", ver: "~22" }, linux: { ver: "22-lts" } },
      "Node 20 LTS": { win: { stack: "node", ver: "~20" }, linux: { ver: "20-lts" } },
      "PHP 8.4": { win: { stack: "php", ver: "8.4" }, linux: { ver: "8.4" } },
      "PHP 8.3": { win: { stack: "php", ver: "8.3" }, linux: { ver: "8.3" } },
      "PHP 8.2": { win: { stack: "php", ver: "8.2" }, linux: { ver: "8.2" } },
      "Python 3.12": { win: null, linux: { ver: "3.12" } },
      "Python 3.11": { win: null, linux: { ver: "3.11" } },
    };

    // App Service Plan
    if (planMode === "Create new") {
      L.push(`# ── App Service Plan ──`);
      L.push(`resource "azurerm_service_plan" "${label}_plan" {`);
      L.push(`  name                = var.${label}_plan_name`);
      L.push(`  location            = ${regionRef}`);
      L.push(`  resource_group_name = azurerm_resource_group.spoke["compute"].name`);
      L.push(`  os_type             = "${osType}"`);
      L.push(`  sku_name            = "${skuName}"`);
      if (r.params.zone_redundancy) {
        L.push(`  zone_balancing_enabled = true`);
      }
      L.push(`}`);
      L.push(``);
    }

    // Web App
    L.push(`# ── Web App (${resourceType}) ──`);
    if (publish === "Container") {
      L.push(`# Publish: Container`);
    }
    L.push(`resource "${resourceType}" "${label}" {`);
    L.push(`  name                = var.${label}_name`);
    L.push(`  location            = ${regionRef}`);
    L.push(`  resource_group_name = azurerm_resource_group.spoke["compute"].name`);
    if (planMode === "Create new") {
      L.push(`  service_plan_id    = azurerm_service_plan.${label}_plan.id`);
    } else {
      L.push(`  service_plan_id    = "${r.params.plan_name || "<existing-plan-resource-id>"}"`);
    }
    L.push(``);
    L.push(`  https_only                    = ${r.params.https_only !== undefined ? r.params.https_only : true}`);
    L.push(`  client_affinity_enabled       = ${r.params.client_affinity !== undefined ? r.params.client_affinity : true}`);
    L.push(`  public_network_access_enabled = ${r.params.public_access !== undefined ? r.params.public_access : true}`);
    L.push(``);

    // Identity
    const identity = r.params.identity || "SystemAssigned";
    if (identity !== "None") {
      L.push(`  identity {`);
      L.push(`    type = "${identity}"`);
      L.push(`  }`);
      L.push(``);
    }

    // Site config
    L.push(`  site_config {`);
    L.push(`    http2_enabled = ${r.params.http2 || false}`);

    if (runtime !== "none" && publish === "Code") {
      const rm = RUNTIME_MAP[runtime];
      if (rm) {
        const osRm = os === "windows" ? rm.win : rm.linux;
        if (osRm) {
          L.push(``);
          L.push(`    application_stack {`);
          if (os === "windows") {
            if (osRm.stack === "dotnet") { L.push(`      current_stack = "dotnet"`); L.push(`      dotnet_version = "${osRm.ver}"`); }
            else if (osRm.stack === "aspnet") { L.push(`      current_stack = "dotnet"`); L.push(`      dotnet_version = "${osRm.ver}"`); }
            else if (osRm.stack === "node") { L.push(`      current_stack = "node"`); L.push(`      node_version = "${osRm.ver}"`); }
            else if (osRm.stack === "java") { L.push(`      current_stack = "java"`); L.push(`      java_version = "${osRm.ver}"`); }
            else if (osRm.stack === "php") { L.push(`      current_stack = "php"`); L.push(`      php_version = "${osRm.ver}"`); }
          } else {
            if (runtime.startsWith(".NET") || runtime.startsWith("ASP")) { L.push(`      dotnet_version = "${osRm.ver}"`); }
            else if (runtime.startsWith("Node")) { L.push(`      node_version = "${osRm.ver}"`); }
            else if (runtime.startsWith("Java")) { L.push(`      java_version = "${osRm.ver}"`); }
            else if (runtime.startsWith("PHP")) { L.push(`      php_version = "${osRm.ver}"`); }
            else if (runtime.startsWith("Python")) { L.push(`      python_version = "${osRm.ver}"`); }
          }
          L.push(`    }`);
        }
      }
    }
    if (publish === "Container") {
      L.push(``);
      L.push(`    # Container settings — configure after deployment`);
      L.push(`    # application_stack {`);
      L.push(`    #   docker_image_name  = "<image:tag>"`);
      L.push(`    #   docker_registry_url = "https://<registry>.azurecr.io"`);
      L.push(`    # }`);
    }
    if (r.params.outbound_vnet) {
      L.push(``);
      L.push(`    vnet_route_all_enabled = true`);
    }
    L.push(`  }`);

    // VNet integration
    if (r.params.vnet_integration && r.params.outbound_subnet) {
      L.push(``);
      L.push(`  virtual_network_subnet_id = azurerm_subnet.spoke["${r.params.outbound_subnet}"].id`);
    }
    L.push(`}`);
    L.push(``);
  });

  // ── VMs ──
  vms.forEach((r, idx) => {
    const label = buildLabel("vm", idx, vms.length);
    const os = r.params.os || "linux";
    const resType = os === "linux" ? "azurerm_linux_virtual_machine" : "azurerm_windows_virtual_machine";

    L.push(`# ── NIC ──`);
    L.push(`resource "azurerm_network_interface" "${label}_nic" {`);
    L.push(`  name                = var.${label}_nic_name`);
    L.push(`  location            = var.location`);
    L.push(`  resource_group_name = azurerm_resource_group.spoke["compute"].name`);
    L.push(``);
    L.push(`  ip_configuration {`);
    L.push(`    name                          = "internal"`);
    L.push(`    subnet_id                     = azurerm_subnet.spoke["snet-workload"].id`);
    L.push(`    private_ip_address_allocation = "Dynamic"`);
    L.push(`  }`);
    L.push(`}`);
    L.push(``);

    L.push(`# ── VM (${resType}) ──`);
    L.push(`resource "${resType}" "${label}" {`);
    L.push(`  name                = var.${label}_name`);
    L.push(`  location            = var.location`);
    L.push(`  resource_group_name = azurerm_resource_group.spoke["compute"].name`);
    L.push(`  size                = "${r.params.size || "Standard_D2s_v5"}"`);
    L.push(`  admin_username      = "azureadmin"`);
    L.push(``);
    L.push(`  network_interface_ids = [azurerm_network_interface.${label}_nic.id]`);
    L.push(``);
    L.push(`  os_disk {`);
    L.push(`    caching              = "ReadWrite"`);
    L.push(`    storage_account_type = "Premium_LRS"`);
    L.push(`  }`);
    L.push(``);
    L.push(`  source_image_reference {`);
    if (os === "linux") {
      L.push(`    publisher = "Canonical"`);
      L.push(`    offer     = "0001-com-ubuntu-server-jammy"`);
      L.push(`    sku       = "22_04-lts-gen2"`);
      L.push(`    version   = "latest"`);
    } else {
      L.push(`    publisher = "MicrosoftWindowsServer"`);
      L.push(`    offer     = "WindowsServer"`);
      L.push(`    sku       = "2022-Datacenter"`);
      L.push(`    version   = "latest"`);
    }
    L.push(`  }`);
    L.push(``);
    L.push(`  identity {`);
    L.push(`    type = "SystemAssigned"`);
    L.push(`  }`);
    L.push(`}`);
    L.push(``);
  });

  // ── AKS ──
  aks.forEach((r, idx) => {
    const label = buildLabel("aks", idx, aks.length);
    L.push(`# ── AKS Cluster ──`);
    L.push(`resource "azurerm_kubernetes_cluster" "${label}" {`);
    L.push(`  name                = var.${label}_name`);
    L.push(`  location            = var.location`);
    L.push(`  resource_group_name = azurerm_resource_group.spoke["compute"].name`);
    L.push(`  dns_prefix          = var.${label}_dns_prefix`);
    L.push(`  sku_tier            = "${r.params.tier || "Standard"}"`);
    L.push(``);
    L.push(`  default_node_pool {`);
    L.push(`    name           = "default"`);
    L.push(`    vm_size        = "${r.params.node_size || "Standard_D4s_v5"}"`);
    L.push(`    node_count     = ${r.params.node_count || 3}`);
    L.push(`    vnet_subnet_id = azurerm_subnet.spoke["snet-workload"].id`);
    L.push(`  }`);
    L.push(``);
    L.push(`  identity {`);
    L.push(`    type = "SystemAssigned"`);
    L.push(`  }`);
    L.push(``);
    L.push(`  network_profile {`);
    L.push(`    network_plugin = "azure"`);
    L.push(`  }`);
    L.push(`}`);
    L.push(``);
  });

  return L.join("\n");
}

export function genPrivateEndpointsTf(state) {
  const { addedResources, privateEndpointsAuto, privateLinkSubnetCidr, privateDns } = state;
  if (!privateEndpointsAuto) return null;

  const peEntries = [];
  addedResources.forEach((r) => {
    Object.entries(r.params).forEach(([key, val]) => {
      if (key.startsWith("pe_") && val === true) {
        peEntries.push({
          instanceName: r.instanceName,
          catalogId: r.catalogId,
          subresource: key.replace("pe_", ""),
        });
      }
    });
  });

  if (peEntries.length === 0) return null;

  const DNS_ZONES = {
    blob: "privatelink.blob.core.windows.net",
    dfs: "privatelink.dfs.core.windows.net",
    file: "privatelink.file.core.windows.net",
    table: "privatelink.table.core.windows.net",
    queue: "privatelink.queue.core.windows.net",
    vault: "privatelink.vaultcore.azure.net",
    sites: "privatelink.azurewebsites.net",
    sqlServer: "privatelink.database.windows.net",
    postgresqlServer: "privatelink.postgres.database.azure.com",
    registry: "privatelink.azurecr.io",
    Sql: "privatelink.documents.azure.com",
    redisCache: "privatelink.redis.cache.windows.net",
    namespace: "privatelink.servicebus.windows.net",
  };

  // Build label mapping: count resources per catalogId to get generic labels
  const countByCatalog = {};
  const indexByCatalog = {};
  addedResources.forEach((r) => {
    countByCatalog[r.catalogId] = (countByCatalog[r.catalogId] || 0) + 1;
  });
  const labelMap = {};
  addedResources.forEach((r) => {
    if (!indexByCatalog[r.catalogId]) indexByCatalog[r.catalogId] = 0;
    const idx = indexByCatalog[r.catalogId]++;
    const total = countByCatalog[r.catalogId];
    labelMap[r.instanceName] = buildLabel(r.catalogId, idx, total);
  });

  const L = [];
  L.push(`# ── privateendpoints.tf ──`);
  L.push(`# Private endpoints and DNS zone groups`);
  L.push(``);

  // DNS zones
  if (privateDns) {
    const usedZones = [...new Set(peEntries.map((pe) => DNS_ZONES[pe.subresource]).filter(Boolean))];
    L.push(`# Private DNS Zones`);
    usedZones.forEach((zone) => {
      const safeName = zone.replace(/\./g, "-");
      L.push(`resource "azurerm_private_dns_zone" "${safeName}" {`);
      L.push(`  name                = "${zone}"`);
      L.push(`  resource_group_name = var.resource_group_name`);
      L.push(`}`);
      L.push(``);
      L.push(`resource "azurerm_private_dns_zone_virtual_network_link" "${safeName}" {`);
      L.push(`  name                  = "link-\${var.environment}"`);
      L.push(`  resource_group_name   = var.resource_group_name`);
      L.push(`  private_dns_zone_name = azurerm_private_dns_zone.${safeName}.name`);
      L.push(`  virtual_network_id    = azurerm_virtual_network.spoke.id`);
      L.push(`}`);
      L.push(``);
    });
  }

  // Private endpoints — use generic labels for resource references
  peEntries.forEach((pe, idx) => {
    const peLabel = `pe_${labelMap[pe.instanceName] || pe.catalogId}_${pe.subresource}`;
    const dnsZone = DNS_ZONES[pe.subresource];
    const safeDnsName = dnsZone ? dnsZone.replace(/\./g, "-") : null;
    const resLabel = labelMap[pe.instanceName] || pe.catalogId;

    const resourceRefs = {
      storage: `azurerm_storage_account.${resLabel}.id`,
      keyvault: `azurerm_key_vault.${resLabel}.id`,
      appservice: `azurerm_windows_web_app.${resLabel}.id`,
      sql: `azurerm_mssql_server.${resLabel}.id`,
      psql: `azurerm_postgresql_flexible_server.${resLabel}.id`,
      acr: `azurerm_container_registry.${resLabel}.id`,
    };

    L.push(`resource "azurerm_private_endpoint" "${peLabel}" {`);
    L.push(`  name                = var.${peLabel}_name`);
    L.push(`  location            = var.location`);
    L.push(`  resource_group_name = var.resource_group_name`);
    L.push(`  subnet_id           = azurerm_subnet.spoke["snet-privateendpoints"].id`);
    L.push(``);
    L.push(`  private_service_connection {`);
    L.push(`    name                           = "\${var.${peLabel}_name}-conn"`);
    L.push(`    private_connection_resource_id  = ${resourceRefs[pe.catalogId] || `"<resource-id>"`}`);
    L.push(`    subresource_names              = ["${pe.subresource}"]`);
    L.push(`    is_manual_connection           = false`);
    L.push(`  }`);

    if (privateDns && safeDnsName) {
      L.push(``);
      L.push(`  private_dns_zone_group {`);
      L.push(`    name                 = "default"`);
      L.push(`    private_dns_zone_ids = [azurerm_private_dns_zone.${safeDnsName}.id]`);
      L.push(`  }`);
    }
    L.push(`}`);
    L.push(``);
  });

  return L.join("\n");
}

export function genMonitoringTf(state) {
  const { scope, logEnabled, modVersions } = state;
  if (!logEnabled && !scope.management) return null;

  const L = [];
  L.push(`# ── monitoring.tf ──`);
  L.push(`# Log Analytics, diagnostics`);
  L.push(``);

  if (scope.management) {
    L.push(`module "management" {`);
    L.push(`  source  = "Azure/avm-ptn-management-alz/azurerm"`);
    L.push(`  version = "${modVersions.mgmt || "0.4.0"}"`);
    L.push(``);
    L.push(`  location                                  = var.location`);
    L.push(`  resource_group_name                       = "rg-management-\${var.location}"`);
    L.push(`  log_analytics_workspace_name              = "law-\${var.prefix}-\${var.location}"`);
    L.push(`  automation_account_name                   = "aa-\${var.prefix}-\${var.location}"`);
    L.push(``);
    L.push(`  log_analytics_workspace_retention_in_days = var.log_retention_days`);
    L.push(`}`);
    L.push(``);
  }

  if (logEnabled && scope.spokes) {
    L.push(`# Diagnostic settings for spoke resources`);
    L.push(`# Configure log_analytics_workspace_id in tfvars to send diagnostics to central workspace`);
    L.push(``);
  }

  return L.join("\n");
}

export function genVariablesTf(state) {
  const { scope, region1, prefix, addedResources } = state;
  const L = [];
  L.push(`# ── variables.tf ──`);
  L.push(``);
  L.push(`variable "location" {`);
  L.push(`  description = "Primary Azure region"`);
  L.push(`  type        = string`);
  L.push(`  default     = "${region1}"`);
  L.push(`}`);
  L.push(``);
  L.push(`variable "prefix" {`);
  L.push(`  description = "Naming prefix"`);
  L.push(`  type        = string`);
  L.push(`  default     = "${prefix}"`);
  L.push(`}`);
  L.push(``);
  L.push(`variable "resource_group_name" {`);
  L.push(`  description = "Resource group for spoke resources"`);
  L.push(`  type        = string`);
  L.push(`  default     = ""`);
  L.push(`}`);
  L.push(``);

  if (scope.spokes) {
    L.push(`variable "environment" {`);
    L.push(`  description = "Environment name (dev, test, prod)"`);
    L.push(`  type        = string`);
    L.push(`}`);
    L.push(``);
    L.push(`variable "resource_groups" {`);
    L.push(`  description = "Map of resource groups by purpose"`);
    L.push(`  type = map(object({`);
    L.push(`    name     = string`);
    L.push(`    location = string`);
    L.push(`  }))`);
    L.push(`  default = {}`);
    L.push(`}`);
    L.push(``);
    L.push(`variable "spoke_vnet_name" {`);
    L.push(`  description = "Spoke VNet name"`);
    L.push(`  type        = string`);
    L.push(`}`);
    L.push(``);
    L.push(`variable "spoke_vnet_address_space" {`);
    L.push(`  description = "Spoke VNet address space"`);
    L.push(`  type        = list(string)`);
    L.push(`}`);
    L.push(``);
    L.push(`variable "spoke_subnets" {`);
    L.push(`  description = "Map of spoke subnets"`);
    L.push(`  type        = any`);
    L.push(`  default     = {}`);
    L.push(`}`);
    L.push(``);
    L.push(`variable "hub_vnet_resource_id" {`);
    L.push(`  description = "Resource ID of the hub VNet for peering"`);
    L.push(`  type        = string`);
    L.push(`  default     = ""`);
    L.push(`}`);
    L.push(``);
    L.push(`variable "custom_dns_servers" {`);
    L.push(`  description = "Custom DNS server IPs (e.g. hub Firewall or DNS Private Resolver inbound IP)"`);
    L.push(`  type        = list(string)`);
    L.push(`  default     = []`);
    L.push(`}`);
    L.push(``);
    L.push(`variable "log_retention_days" {`);
    L.push(`  description = "Log Analytics retention in days"`);
    L.push(`  type        = number`);
    L.push(`  default     = 30`);
    L.push(`}`);
    L.push(``);
  }

  if (scope.hub) {
    L.push(`variable "hub_vnet_cidr" {`);
    L.push(`  description = "Hub VNet address space"`);
    L.push(`  type        = string`);
    L.push(`  default     = "${state.hubCidr}"`);
    L.push(`}`);
    L.push(``);
  }

  if (scope.mgmtGroups) {
    L.push(`variable "subscription_placement" {`);
    L.push(`  description = "Subscription to management group mapping"`);
    L.push(`  type        = any`);
    L.push(`  default     = {}`);
    L.push(`}`);
    L.push(``);
  }

  // ── Resource name variables (driven from tfvars) ──
  if (addedResources && addedResources.length > 0) {
    L.push(`# ── Resource Names (provided via tfvars) ──`);
    L.push(``);

    // Count per catalogId for label generation
    const countByCatalog = {};
    addedResources.forEach((r) => {
      countByCatalog[r.catalogId] = (countByCatalog[r.catalogId] || 0) + 1;
    });
    const indexByCatalog = {};

    // Catalog IDs that have companion service plans
    const planCatalogIds = ["appservice", "webapp_container", "funcapp"];

    addedResources.forEach((r) => {
      if (!indexByCatalog[r.catalogId]) indexByCatalog[r.catalogId] = 0;
      const idx = indexByCatalog[r.catalogId]++;
      const total = countByCatalog[r.catalogId];
      const label = buildLabel(r.catalogId, idx, total);

      L.push(`variable "${label}_name" {`);
      L.push(`  description = "Name for ${r.name} resource"`);
      L.push(`  type        = string`);
      L.push(`}`);
      L.push(``);

      // Companion plan name variable for app service types
      if (planCatalogIds.includes(r.catalogId)) {
        L.push(`variable "${label}_plan_name" {`);
        L.push(`  description = "Name for ${r.name} service plan"`);
        L.push(`  type        = string`);
        L.push(`}`);
        L.push(``);
      }

      // NIC name variable for VMs
      if (r.catalogId === "vm") {
        L.push(`variable "${label}_nic_name" {`);
        L.push(`  description = "Name for ${r.name} network interface"`);
        L.push(`  type        = string`);
        L.push(`}`);
        L.push(``);
      }

      // AKS dns_prefix variable
      if (r.catalogId === "aks") {
        L.push(`variable "${label}_dns_prefix" {`);
        L.push(`  description = "DNS prefix for ${r.name} AKS cluster"`);
        L.push(`  type        = string`);
        L.push(`}`);
        L.push(``);
      }
    });

    // ── Private Endpoint name variables ──
    if (state.privateEndpointsAuto) {
      const peVars = [];
      const peCountByCatalog = {};
      addedResources.forEach((r) => {
        peCountByCatalog[r.catalogId] = (peCountByCatalog[r.catalogId] || 0) + 1;
      });
      const peIndexByCatalog = {};

      addedResources.forEach((r) => {
        if (!peIndexByCatalog[r.catalogId]) peIndexByCatalog[r.catalogId] = 0;
        const idx = peIndexByCatalog[r.catalogId]++;
        const total = peCountByCatalog[r.catalogId];
        const resLabel = buildLabel(r.catalogId, idx, total);

        Object.entries(r.params).forEach(([key, val]) => {
          if (key.startsWith("pe_") && val === true) {
            const subresource = key.replace("pe_", "");
            const peLabel = `pe_${resLabel}_${subresource}`;
            peVars.push({ peLabel, resName: r.name, subresource });
          }
        });
      });

      if (peVars.length > 0) {
        L.push(`# ── Private Endpoint Names (provided via tfvars) ──`);
        L.push(``);
        peVars.forEach((pe) => {
          L.push(`variable "${pe.peLabel}_name" {`);
          L.push(`  description = "Name for ${pe.resName} ${pe.subresource} private endpoint"`);
          L.push(`  type        = string`);
          L.push(`}`);
          L.push(``);
        });
      }
    }
  }

  return L.join("\n");
}

export function genOutputsTf(state) {
  const { scope } = state;
  const L = [];
  L.push(`# ── outputs.tf ──`);
  L.push(``);

  if (scope.spokes) {
    L.push(`output "spoke_vnet_id" {`);
    L.push(`  description = "Spoke VNet resource ID"`);
    L.push(`  value       = azurerm_virtual_network.spoke.id`);
    L.push(`}`);
    L.push(``);
    L.push(`output "spoke_subnet_ids" {`);
    L.push(`  description = "Map of spoke subnet IDs"`);
    L.push(`  value       = { for k, v in azurerm_subnet.spoke : k => v.id }`);
    L.push(`}`);
    L.push(``);
  }

  if (scope.hub) {
    L.push(`output "hub_vnet_id" {`);
    L.push(`  description = "Hub VNet resource ID"`);
    L.push(`  value       = module.hub_networking.virtual_networks["primary"].id`);
    L.push(`}`);
    L.push(``);
  }

  if (scope.mgmtGroups) {
    L.push(`output "management_group_ids" {`);
    L.push(`  description = "Management group resource IDs"`);
    L.push(`  value       = module.avm_ptn_alz.management_group_resource_ids`);
    L.push(`}`);
    L.push(``);
  }

  return L.join("\n");
}