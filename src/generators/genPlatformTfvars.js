// ── src/generators/genPlatformTfvars.js ──
import { genResourceBlock } from "./genResourceBlock";

// Helper: build generic label for multiple resources of same type
function buildLabel(baseLabel, index, total) {
  if (total <= 1) return baseLabel;
  return `${baseLabel}_${index + 1}`;
}

export function genPlatformTfvars(state) {
  const {
    scope, org, region1, region2, prefix, subMgmt, subConn, subIdent,
    defenderEmail, hubCidr, firewall, firewallSku, vwanSku, logEnabled,
    logRetention, addedResources, envs, privateEndpointsAuto,
    privateLinkService, privateLinkSubnetCidr, customPrivateEndpoints, privateDns
  } = state;

  const L = [];
  L.push("# Platform Landing Zone Configuration");
  L.push(`# Organization: ${org || "TBD"}`);
  L.push("");
  L.push(`starter_locations = ["${region1}"${region2 ? `, "${region2}"` : ""}]`);
  L.push("");

  // Subscriptions
  if (scope.management || scope.hub || scope.vwan || scope.identity) {
    L.push("subscription_placement = {");
    if (scope.management) {
      L.push(`  management = {`);
      L.push(`    subscription_id       = "${subMgmt || "<management-sub-id>"}"`);
      L.push(`    management_group_name = "management"`);
      L.push(`  }`);
    }
    if (scope.hub || scope.vwan) {
      L.push(`  connectivity = {`);
      L.push(`    subscription_id       = "${subConn || "<connectivity-sub-id>"}"`);
      L.push(`    management_group_name = "connectivity"`);
      L.push(`  }`);
    }
    if (scope.identity) {
      L.push(`  identity = {`);
      L.push(`    subscription_id       = "${subIdent || "<identity-sub-id>"}"`);
      L.push(`    management_group_name = "identity"`);
      L.push(`  }`);
    }
    L.push("}");
    L.push("");
  }

  L.push(`defender_email_security_contact = "${defenderEmail || "security@contoso.com"}"`);
  L.push("");

  // Hub networking
  if (scope.hub) {
    L.push("connectivity_type = \"hub_and_spoke_vnet\"");
    L.push("");
    L.push("hub_virtual_networks = {");
    L.push("  primary = {");
    L.push(`    name          = "vnet-hub-${region1}"`);
    L.push(`    address_space = ["${hubCidr}"]`);
    L.push(`    location      = "${region1}"`);
    if (firewall) {
      L.push("");
      L.push("    firewall = {");
      L.push(`      name     = "fw-hub-${region1}"`);
      L.push(`      sku_name = "AZFW_VNet"`);
      L.push(`      sku_tier = "${firewallSku}"`);
      L.push(`      zones    = ["1", "2", "3"]`);
      L.push("    }");
    }
    L.push("  }");
    L.push("}");
    L.push("");
  }

  // vWAN
  if (scope.vwan) {
    L.push("connectivity_type = \"virtual_wan\"");
    L.push("");
    L.push("virtual_wan = {");
    L.push(`  name = "vwan-${prefix}-${region1}"`);
    L.push(`  type = "${vwanSku}"`);
    L.push("}");
    L.push("");
  }

  // Monitoring
  if (logEnabled) {
    L.push(`log_analytics_workspace_retention_in_days = ${logRetention}`);
    L.push("");
  }

  // Platform-scoped resources — output names as tfvars + config blocks
  const platRes = addedResources.filter((r) => r.scope === "platform");
  if (platRes.length > 0) {
    // Count per catalogId for label generation
    const countByCatalog = {};
    platRes.forEach((r) => {
      countByCatalog[r.catalogId] = (countByCatalog[r.catalogId] || 0) + 1;
    });
    const indexByCatalog = {};
    const labelMap = {};

    // Catalog IDs that have companion service plans
    const planCatalogIds = ["appservice", "webapp_container", "funcapp"];

    L.push("# ── Platform Resource Names ──");
    platRes.forEach((r) => {
      if (!indexByCatalog[r.catalogId]) indexByCatalog[r.catalogId] = 0;
      const idx = indexByCatalog[r.catalogId]++;
      const total = countByCatalog[r.catalogId];
      const label = buildLabel(r.catalogId, idx, total);
      labelMap[r.instanceName] = label;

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

    L.push("# ── Additional platform resources ──");
    platRes.forEach((r) => {
      L.push(genResourceBlock(r));
      L.push("");
    });
  }

  // Hub-to-spoke peerings
  if (scope.hub && scope.spokes && envs.length > 0) {
    L.push("# ── VNet Peerings (hub-to-spoke, auto-configured) ──");
    L.push("vnet_peerings = {");
    envs.forEach((env) => {
      L.push(`  hub_to_${env.name} = {`);
      L.push(`    name                         = "peer-hub-to-${env.name}"`);
      L.push(`    remote_vnet_resource_id      = "<${env.name}-spoke-vnet-id>"`);
      L.push(`    allow_forwarded_traffic      = true`);
      L.push(`    allow_gateway_transit        = true`);
      L.push(`    allow_virtual_network_access = true`);
      L.push(`  }`);
    });
    L.push("}");
    L.push("");
  }

  // Private Link config
  if (privateEndpointsAuto || privateLinkService || customPrivateEndpoints.length > 0) {
    L.push("# ── Private Link ──");
    L.push(`private_endpoint_subnet_cidr = "${privateLinkSubnetCidr}"`);
    L.push("");

    if (privateDns) {
      L.push("private_dns_zone_groups_enabled = true");
      L.push("");
    }

    if (privateLinkService) {
      L.push("private_link_service = {");
      L.push(`  enabled     = true`);
      L.push(`  subnet_cidr = "${privateLinkSubnetCidr}"`);
      L.push("}");
      L.push("");
    }

    // Auto-generated PEs for platform resources (from PE toggles)
    if (privateEndpointsAuto && platRes.length > 0) {
      // Rebuild label mapping
      const countByCatalog2 = {};
      platRes.forEach((r) => {
        countByCatalog2[r.catalogId] = (countByCatalog2[r.catalogId] || 0) + 1;
      });
      const indexByCatalog2 = {};
      const labelMap2 = {};
      platRes.forEach((r) => {
        if (!indexByCatalog2[r.catalogId]) indexByCatalog2[r.catalogId] = 0;
        const idx = indexByCatalog2[r.catalogId]++;
        const total = countByCatalog2[r.catalogId];
        labelMap2[r.instanceName] = buildLabel(r.catalogId, idx, total);
      });

      const peEntries = [];
      platRes.forEach((r) => {
        Object.entries(r.params).forEach(([key, val]) => {
          if (key.startsWith("pe_") && val === true) {
            const subresource = key.replace("pe_", "");
            peEntries.push({
              inst: r.instanceName,
              subresource,
              label: labelMap2[r.instanceName],
            });
          }
        });
      });

      if (peEntries.length > 0) {
        L.push("# Auto-generated private endpoints for platform resources");

        // PE name variables
        peEntries.forEach((pe) => {
          const peLabel = `pe_${pe.label}_${pe.subresource}`;
          L.push(`${peLabel}_name = "pe-${pe.inst}-${pe.subresource}"`);
        });
        L.push("");

        L.push("platform_private_endpoints = {");
        peEntries.forEach((pe) => {
          const peLabel = `pe_${pe.label}_${pe.subresource}`;
          L.push(`  ${peLabel} = {`);
          L.push(`    name           = "pe-${pe.inst}-${pe.subresource}"`);
          L.push(`    resource_name  = "${pe.inst}"`);
          L.push(`    subresource    = "${pe.subresource}"`);
          L.push(`    dns_zone_group = true`);
          L.push(`  }`);
        });
        L.push("}");
        L.push("");
      }
    }

    // Custom private endpoints
    if (customPrivateEndpoints.length > 0) {
      L.push("# Custom private endpoints");
      L.push("custom_private_endpoints = {");
      customPrivateEndpoints.forEach((pe, i) => {
        const name = pe.name || `custom-pe-${i + 1}`;
        L.push(`  ${name} = {`);
        L.push(`    name               = "${name}"`);
        L.push(`    target_resource_id = "${pe.resourceId || "<resource-id>"}"`);
        L.push(`    subresource        = "${pe.subresource || "blob"}"`);
        if (pe.dnsZone) {
          L.push(`    private_dns_zone   = "${pe.dnsZone}"`);
        }
        L.push(`  }`);
      });
      L.push("}");
      L.push("");
    }
  }

  return L.join("\n");
}