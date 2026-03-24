// ── src/generators/genResourceBlock.js ──
import { RESOURCE_CATALOG } from "../constants/resourceCatalog";

export function genResourceBlock(res) {
  const cat = RESOURCE_CATALOG.find((c) => c.id === res.catalogId);
  if (!cat) return "";
  const lines = [];

  // Special handling for App Service — generates plan + web app
  if (res.catalogId === "appservice") {
    const os = res.params.os || "windows";
    const runtime = res.params.runtime || "dotnet|v8.0";
    const runtimeParts = runtime.split("|");
    lines.push(`# ${res.name} (${res.instanceName})`);
    lines.push(`# Terraform: azurerm_service_plan + azurerm_${os}_web_app`);
    lines.push(`appservice_config = {`);
    lines.push(`  plan_name              = "${res.params.plan_name || "asp-webapp"}"`);
    lines.push(`  os_type                = "${os === "windows" ? "Windows" : "Linux"}"`);
    lines.push(`  sku_name               = "${res.params.sku || "S1"}"`);
    lines.push(`  webapp_name            = "${res.instanceName}"`);
    lines.push(`  runtime_stack          = "${runtimeParts[0]}"`);
    lines.push(`  runtime_version        = "${runtimeParts[1] || ""}"`);
    lines.push(`  always_on              = ${res.params.always_on}`);
    lines.push(`  vnet_integration       = ${res.params.vnet_integration}`);
    if (res.params.vnet_integration) {
      lines.push(`  integration_subnet     = "${res.params.vnet_integration_subnet || "snet-webapp"}"`);
    }
    lines.push(`  public_network_access  = ${res.params.public_access}`);
    lines.push(`  deployment_slots       = ${res.params.slots || 1}`);
    lines.push(`}`);
    return lines.join("\n");
  }

  // Default handling
  lines.push(`# ${res.name} (${res.instanceName})`);
  lines.push(`${res.catalogId}_config = {`);
  cat.params.forEach((p) => {
    const val = res.params[p.key];
    if (p.key.startsWith("pe_")) return; // PE toggles handled separately
    if (p.type === "bool" || p.type === "number") {
      lines.push(`  ${p.key} = ${val}`);
    } else {
      lines.push(`  ${p.key} = "${val}"`);
    }
  });
  lines.push("}");
  return lines.join("\n");
}