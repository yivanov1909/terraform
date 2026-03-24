export const SCOPE_ITEMS = [
  { key: "mgmtGroups", label: "Management groups & policies", desc: "Hierarchy, Azure Policy, RBAC", group: "Platform core", exclusive: null },
  { key: "management", label: "Management subscription", desc: "Log Analytics, Automation, Sentinel", group: "Platform core", exclusive: null },
  { key: "identity", label: "Identity subscription", desc: "AD, domain controllers", group: "Platform core", exclusive: null },
  { key: "hub", label: "Hub network (hub-spoke)", desc: "Hub VNet, Firewall, Bastion, gateways", group: "Connectivity", exclusive: "vwan" },
  { key: "vwan", label: "Virtual WAN", desc: "vWAN hub, managed routing", group: "Connectivity", exclusive: "hub" },
  { key: "spokes", label: "Spoke landing zones", desc: "Workload subs, per-env config", group: "Workloads", exclusive: null },
];

export const SCOPE_PRESETS = [
  { label: "Full platform", scope: { mgmtGroups: true, hub: true, vwan: false, spokes: true, management: true, identity: true } },
  { label: "Hub only", scope: { mgmtGroups: false, hub: true, vwan: false, spokes: false, management: false, identity: false } },
  { label: "vWAN only", scope: { mgmtGroups: false, hub: false, vwan: true, spokes: false, management: false, identity: false } },
  { label: "Spokes only", scope: { mgmtGroups: false, hub: false, vwan: false, spokes: true, management: false, identity: false } },
  { label: "Hub + Spokes", scope: { mgmtGroups: false, hub: true, vwan: false, spokes: true, management: false, identity: false } },
];

export const DEFAULT_SCOPE = {
  mgmtGroups: true,
  hub: true,
  vwan: false,
  spokes: true,
  management: true,
  identity: true,
};