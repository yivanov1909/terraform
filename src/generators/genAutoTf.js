import { RESOURCE_CATALOG } from "../constants/resourceCatalog";

// Value transforms
const TRANSFORMS = {
  tier: (v) => (v || "").startsWith("Premium") ? "Premium" : "Standard",
  replication: (v) => (v || "").replace("Standard_", "").replace("Premium_", ""),
  allowDeny: (v) => v ? "Allow" : "Deny",
  gbToMb: (v) => (v || 32) * 1024,
  cosmosKind: (v) => v === "MongoDB" ? "MongoDB" : "GlobalDocumentDB",
  geoStorage: (v) => v ? "GeoRedundant" : "LocallyRedundant",
  apimSku: (v) => `${v}_0`,
};

function resolveAttrValue(attrDef, params, instanceName) {
  if (attrDef.literal) return attrDef.literal;
  if (attrDef.fromInstance) return instanceName;
  if (attrDef.fromParam) {
    let val = params[attrDef.fromParam];
    if (attrDef.transform && TRANSFORMS[attrDef.transform]) {
      val = TRANSFORMS[attrDef.transform](val);
    }
    return val;
  }
  return "";
}

function formatValue(val) {
  if (typeof val === "boolean") return val.toString();
  if (typeof val === "number") return val.toString();
  return `"${val}"`;
}

// Build a unique generic label from catalogId + index
// e.g. first storage => "storage", second => "storage_2"
function buildLabel(catalogId, index, total) {
  if (total <= 1) return catalogId;
  return `${catalogId}_${index + 1}`;
}

// Generate a single resource block
function genSingleResource(res, cat, label) {
  const tf = cat.tfResource;
  if (!tf || !tf.type) return null;

  const L = [];
  const os = res.params.os;
  let resType = tf.type;

  // Dynamic type based on OS
  if (tf.dynamicType && os) {
    resType = resType.replace("linux", os).replace("windows", os);
    if (cat.id === "appservice") {
      resType = os === "windows" ? "azurerm_windows_web_app" : "azurerm_linux_web_app";
    }
    if (cat.id === "vm") {
      resType = os === "windows" ? "azurerm_windows_virtual_machine" : "azurerm_linux_virtual_machine";
    }
  }

  // Companion resource (e.g., service plan for app service)
  if (tf.companionResource === "azurerm_service_plan") {
    const osType = (os === "linux" || !os) ? "Linux" : "Windows";
    const skuRaw = res.params.sku || "S1";
    const skuName = skuRaw.includes("|") ? skuRaw.split("|")[0] : skuRaw;
    L.push(`resource "azurerm_service_plan" "${label}_plan" {`);
    L.push(`  name                = var.${label}_plan_name`);
    L.push(`  location            = var.location`);
    L.push(`  resource_group_name = var.resource_group_name`);
    L.push(`  os_type             = "${osType}"`);
    L.push(`  sku_name            = "${skuName}"`);
    L.push(`}`);
    L.push(``);
  }

  L.push(`resource "${resType}" "${label}" {`);
  L.push(`  name                = var.${label}_name`);
  L.push(`  location            = var.location`);
  L.push(`  resource_group_name = azurerm_resource_group.spoke["${cat.category.toLowerCase()}"].name`);

  // Extra lines (e.g. tenant_id for Key Vault)
  if (tf.extraLines) {
    tf.extraLines.forEach((line) => L.push(line));
  }

  // Link to companion
  if (tf.companionResource === "azurerm_service_plan") {
    L.push(`  service_plan_id    = azurerm_service_plan.${label}_plan.id`);
  }

  // Attributes
  if (tf.attributes) {
    L.push(``);
    Object.entries(tf.attributes).forEach(([attrName, attrDef]) => {
      const val = resolveAttrValue(attrDef, res.params, res.instanceName);
      if (val !== undefined && val !== "") {
        L.push(`  ${attrName.padEnd(30)} = ${formatValue(val)}`);
      }
    });
  }

  // Nested blocks
  if (tf.blocks) {
    tf.blocks.forEach((block) => {
      L.push(``);
      L.push(`  ${block.name} {`);
      if (block.attrs) {
        Object.entries(block.attrs).forEach(([an, ad]) => {
          const v = resolveAttrValue(ad, res.params, res.instanceName);
          if (v !== undefined && v !== "") {
            L.push(`    ${an.padEnd(28)} = ${formatValue(v)}`);
          }
        });
      }
      L.push(`  }`);
    });
  }

  L.push(`}`);
  L.push(``);

  return L.join("\n");
}

// Generate .tf file for a group of resources by category
export function genCategoryTf(categoryName, resources) {
  if (resources.length === 0) return null;

  const L = [];
  const fileName = categoryName.toLowerCase().replace(/[^a-z0-9]/g, "");
  L.push(`# ── ${fileName}.tf ──`);
  L.push(`# ${categoryName} resources`);
  L.push(``);

  // Count resources per catalogId to determine if we need suffixes
  const countByCatalog = {};
  resources.forEach((res) => {
    countByCatalog[res.catalogId] = (countByCatalog[res.catalogId] || 0) + 1;
  });
  const indexByCatalog = {};

  // Add data blocks if needed by resources in this category
  const hasKeyvault = resources.some((r) => r.catalogId === "keyvault");
  if (hasKeyvault) {
    L.push(`data "azurerm_client_config" "current" {}`);
    L.push(``);
  }

  const hasFabric = resources.some((r) => r.catalogId === "fabric");
  const hasAdminEmail = resources.some((r) => r.params?.admin_email);
  if (hasFabric && hasAdminEmail) {
    // Fabric admin member requires the admin block
  }

  resources.forEach((res) => {
    const cat = RESOURCE_CATALOG.find((c) => c.id === res.catalogId);
    if (!cat) return;

    // Track index for this catalog type
    if (!indexByCatalog[res.catalogId]) indexByCatalog[res.catalogId] = 0;
    const idx = indexByCatalog[res.catalogId]++;
    const total = countByCatalog[res.catalogId];
    const label = buildLabel(res.catalogId, idx, total);

    const block = genSingleResource(res, cat, label);
    if (block) {
      L.push(block);
    } else {
      L.push(`# TODO: ${res.name} (${res.instanceName})`);
      L.push(`# Resource type: ${cat.tfResource?.type || "unknown"}`);
      L.push(`# Configure manually or add tfResource mapping to catalog`);
      L.push(``);
    }
  });

  return L.join("\n");
}

// Generate all .tf files grouped by category
export function genAllResourceTf(addedResources) {
  const groups = {};
  addedResources.forEach((res) => {
    const cat = RESOURCE_CATALOG.find((c) => c.id === res.catalogId);
    if (!cat) return;
    const category = cat.category;
    if (!groups[category]) groups[category] = [];
    groups[category].push(res);
  });

  const files = [];
  Object.entries(groups).forEach(([category, resources]) => {
    const fileName = category.toLowerCase().replace(/[^a-z0-9]/g, "") + ".tf";
    const content = genCategoryTf(category, resources);
    if (content) {
      files.push({ name: fileName, content });
    }
  });
  return files;
}