// ── src/generators/genEnvTfvars.js ──
import { genResourceBlock } from "./genResourceBlock";

// Helper: build generic label for multiple resources of same type
function buildLabel(baseLabel, index, total) {
  if (total <= 1) return baseLabel;
  return `${baseLabel}_${index + 1}`;
}

export function genEnvTfvars(env, state) {
  const { region1, addedResources, privateEndpointsAuto, privateLinkSubnetCidr, privateDns } = state;
  const L = [];

  L.push(`# Spoke Landing Zone — ${env.label}`);
  L.push(`# Environment: ${env.name}`);
  L.push("");
  L.push(`environment     = "${env.name}"`);
  L.push(`name_prefix     = "${env.prefix}"`);
  L.push(`location        = "${region1}"`);
  L.push(`subscription_id = "${env.subId || `<${env.name}-sub-id>`}"`);
  L.push("");

  L.push("# ── Resource Groups ──");
  L.push("resource_groups = {");
  (env.resourceGroups || []).forEach((rg) => {
    if (rg.key && rg.name) {
      L.push(`  ${rg.key} = {`);
      L.push(`    name     = "${rg.name}"`);
      L.push(`    location = "${region1}"`);
      L.push(`  }`);
    }
  });
  L.push("}");
  L.push("");

  L.push("# ── Networking ──");
  L.push(`spoke_vnet_name          = "${env.vnetName || "vnet-" + env.name + "-001"}"`);
  L.push(`spoke_vnet_address_space = ["${env.cidr}"]`);
  L.push(`hub_vnet_resource_id     = "${env.hubVnetId || "<hub-vnet-resource-id>"}"`);

  // Custom DNS servers — parse comma-separated string into list
  const dnsServers = (env.customDnsServers || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (dnsServers.length > 0) {
    L.push(`custom_dns_servers       = [${dnsServers.map((ip) => `"${ip}"`).join(", ")}]`);
  } else {
    L.push(`custom_dns_servers       = []`);
  }
  L.push("");

  L.push("spoke_subnets = {");
  (env.subnets || []).forEach((s) => {
    if (s.name && s.cidr) {
      L.push(`  ${s.name} = {`);
      L.push(`    name             = "${s.name}"`);
      L.push(`    address_prefixes = ["${s.cidr}"]`);
      if (s.delegation) {
        L.push(`    delegation = {`);
        L.push(`      name = "delegation"`);
        L.push(`      service_delegation = {`);
        L.push(`        name = "${s.delegation}"`);
        L.push(`      }`);
        L.push(`    }`);
      }
      L.push(`  }`);
    }
  });
  L.push("}");
  L.push("");

  L.push("# ── Policy ──");
  L.push(`enforce_strict_policies = ${env.strict}`);

  // Spoke-scoped resources — output names as tfvars variables
  const spokeRes = addedResources.filter((r) => r.scope === "spoke");
  if (spokeRes.length > 0) {
    L.push("");
    // Catalog IDs that have companion service plans
    const planCatalogIds = ["appservice", "webapp_container", "funcapp"];

    L.push("# ── Resource Names ──");

    // Count per catalogId for label generation
    const countByCatalog = {};
    spokeRes.forEach((r) => {
      countByCatalog[r.catalogId] = (countByCatalog[r.catalogId] || 0) + 1;
    });
    const indexByCatalog = {};

    spokeRes.forEach((r) => {
      if (!indexByCatalog[r.catalogId]) indexByCatalog[r.catalogId] = 0;
      const idx = indexByCatalog[r.catalogId]++;
      const total = countByCatalog[r.catalogId];
      const label = buildLabel(r.catalogId, idx, total);

      L.push(`${label}_name = "${r.instanceName}"`);

      // Companion plan name for app service types
      if (planCatalogIds.includes(r.catalogId)) {
        L.push(`${label}_plan_name = "${r.params.plan_name || "asp-" + r.instanceName}"`);
      }

      // NIC name for VMs
      if (r.catalogId === "vm") {
        L.push(`${label}_nic_name = "nic-${r.instanceName}"`);
      }

      // AKS dns prefix
      if (r.catalogId === "aks") {
        L.push(`${label}_dns_prefix = "${r.instanceName}"`);
      }
    });

    L.push("");
    L.push("# ── Resource Configuration ──");
    spokeRes.forEach((r) => {
      L.push(genResourceBlock(r));
      L.push("");
    });
  }

  // Spoke-to-hub peering
  L.push("");
  L.push("# ── VNet Peering (spoke-to-hub) ──");
  L.push("vnet_peering = {");
  L.push(`  name                         = "peer-${env.name}-to-hub"`);
  L.push(`  remote_vnet_resource_id      = "${env.hubVnetId || "<hub-vnet-resource-id>"}"`);
  L.push(`  allow_forwarded_traffic      = true`);
  L.push(`  use_remote_gateways          = true`);
  L.push(`  allow_virtual_network_access = true`);
  L.push("}");

  // Auto private endpoints
  if (privateEndpointsAuto && spokeRes.length > 0) {
    const peEntries = [];

    // Rebuild label mapping for PE names
    const countByCatalog2 = {};
    spokeRes.forEach((r) => {
      countByCatalog2[r.catalogId] = (countByCatalog2[r.catalogId] || 0) + 1;
    });
    const indexByCatalog2 = {};
    const labelMap = {};
    spokeRes.forEach((r) => {
      if (!indexByCatalog2[r.catalogId]) indexByCatalog2[r.catalogId] = 0;
      const idx = indexByCatalog2[r.catalogId]++;
      const total = countByCatalog2[r.catalogId];
      labelMap[r.instanceName] = buildLabel(r.catalogId, idx, total);
    });

    spokeRes.forEach((r) => {
      Object.entries(r.params).forEach(([key, val]) => {
        if (key.startsWith("pe_") && val === true) {
          const subresource = key.replace("pe_", "");
          peEntries.push({
            inst: r.instanceName,
            name: r.name,
            subresource,
            label: labelMap[r.instanceName],
          });
        }
      });
    });

    if (peEntries.length > 0) {
      L.push("");
      L.push("# ── Private Endpoints (auto-generated from resource config) ──");
      L.push(`private_endpoint_subnet_cidr = "${privateLinkSubnetCidr}"`);
      if (privateDns) L.push("private_dns_zone_groups_enabled = true");
      L.push("");

      // PE name variables
      peEntries.forEach((pe) => {
        const peLabel = `pe_${pe.label}_${pe.subresource}`;
        L.push(`${peLabel}_name = "pe-${pe.inst}-${pe.subresource}-${env.name}"`);
      });
      L.push("");

      L.push("private_endpoints = {");
      peEntries.forEach((pe) => {
        const peLabel = `pe_${pe.label}_${pe.subresource}`;
        L.push(`  ${peLabel} = {`);
        L.push(`    name          = "pe-${pe.inst}-${pe.subresource}-${env.name}"`);
        L.push(`    resource_name = "${pe.inst}"`);
        L.push(`    subresource   = "${pe.subresource}"`);
        L.push(`    dns_zone_group = ${privateDns}`);
        L.push(`  }`);
      });
      L.push("}");
    }
  }

  return L.join("\n");
}