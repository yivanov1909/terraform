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

// Generate a single resource block
function genSingleResource(res, cat) {
  const tf = cat.tfResource;
  if (!tf || !tf.type) return null;

  const L = [];
  const os = res.params.os;
  let resType = tf.type;

  // Dynamic type based on OS (e.g., linux_virtual_machine vs windows_virtual_machine)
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
    L.push(`resource "azurerm_service_plan" "${res.instanceName}_plan" {`);
    L.push(`  name                = "${res.params.plan_name || tf.namePrefix + "-plan-" + res.instanceName}"`);
    L.push(`  location            = var.location`);
    L.push(`  resource_group_name = var.resource_group_name`);
    L.push(`  os_type             = "${osType}"`);
    L.push(`  sku_name            = "${res.params.sku || "S1"}"`);
    L.push(`}`);
    L.push(``);
  }

  L.push(`resource "${resType}" "${res.instanceName}" {`);
  L.push(`  name                = "${tf.namePrefix}-\${var.prefix}-${res.instanceName}"`);
  L.push(`  location            = var.location`);
  L.push(`  resource_group_name = azurerm_resource_group.spoke["${cat.category.toLowerCase()}"].name`);

  // Extra lines (e.g. tenant_id for Key Vault)
  if (tf.extraLines) {
    tf.extraLines.forEach((line) => L.push(line));
  }

  // Link to companion
  if (tf.companionResource === "azurerm_service_plan") {
    L.push(`  service_plan_id     = azurerm_service_plan.${res.instanceName}_plan.id`);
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

  resources.forEach((res) => {
    const cat = RESOURCE_CATALOG.find((c) => c.id === res.catalogId);
    if (!cat) return;

    const block = genSingleResource(res, cat);
    if (block) {
      L.push(block);
    } else {
      // Fallback: output as commented placeholder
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