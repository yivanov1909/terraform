import { useWizard } from "../context/WizardContext";

export default function Step5Review() {
  const {
    scope, org, prefix, region1, region2, naming, mgTemplate,
    hubCidr, firewall, firewallSku, vpnGw, erGw, bastion, ddos, privateDns,
    vwanSku, policies, defenderEmail, logEnabled, logRetention,
    envs, addedResources,
  } = useWizard();

  const polCount = Object.values(policies).filter(Boolean).length;

  const rows = [];

  // Scope
  const scopeLabels = [];
  if (scope.mgmtGroups) scopeLabels.push("Mgmt groups");
  if (scope.management) scopeLabels.push("Mgmt sub");
  if (scope.identity) scopeLabels.push("Identity sub");
  if (scope.hub) scopeLabels.push("Hub network");
  if (scope.vwan) scopeLabels.push("Virtual WAN");
  if (scope.spokes) scopeLabels.push("Spokes");
  rows.push(["Scope", scopeLabels.join(", ") || "None"]);

  // Org
  rows.push(["Organization", org || "—"]);
  rows.push(["MG prefix", prefix]);
  rows.push(["Primary region", region1]);
  if (region2) rows.push(["Secondary region", region2]);
  rows.push(["Naming", naming === "caf" ? "CAF recommended" : "Custom"]);

  // MG
  if (scope.mgmtGroups) rows.push(["MG hierarchy", mgTemplate === "default" ? "CAF default" : "Simplified"]);

  // Networking
  if (scope.hub) {
    rows.push(["Topology", "Hub and spoke"]);
    rows.push(["Hub CIDR", hubCidr]);
    rows.push(["Firewall", firewall ? firewallSku : "Off"]);
    rows.push(["Bastion", bastion ? "On" : "Off"]);
    rows.push(["VPN Gateway", vpnGw ? "On" : "Off"]);
    rows.push(["ExpressRoute", erGw ? "On" : "Off"]);
    rows.push(["DDoS Protection", ddos ? "On" : "Off"]);
    rows.push(["Private DNS", privateDns ? "On" : "Off"]);
  }
  if (scope.vwan) {
    rows.push(["Topology", "Virtual WAN"]);
    rows.push(["vWAN SKU", vwanSku]);
    rows.push(["Firewall", firewall ? "On" : "Off"]);
    rows.push(["VPN Gateway", vpnGw ? "On" : "Off"]);
    rows.push(["ExpressRoute", erGw ? "On" : "Off"]);
  }

  // Governance
  rows.push(["Policies enabled", String(polCount)]);
  rows.push(["Defender email", defenderEmail || "—"]);
  rows.push(["Log Analytics", logEnabled ? `${logRetention}d retention` : "Off"]);

  // Envs & resources
  if (scope.spokes) rows.push(["Environments", envs.map((e) => e.name).join(", ")]);
  if (addedResources.length > 0) rows.push(["Resources", addedResources.map((r) => r.name).join(", ")]);

  return (
    <div>
      <h3 style={{ fontSize: 15, fontWeight: 500, margin: "0 0 12px" }}>Phase 0 & 1 review</h3>

      <div style={{ background: "#f5f5f4", borderRadius: 10, padding: "12px 16px" }}>
        {rows.map(([key, val], i) => (
          <div
            key={i}
            style={{
              display: "flex", justifyContent: "space-between", padding: "5px 0",
              borderBottom: i < rows.length - 1 ? "1px solid #e5e5e3" : "none",
              fontSize: 13,
            }}
          >
            <span style={{ color: "#888" }}>{key}</span>
            <span style={{ fontWeight: 500, textAlign: "right", maxWidth: "60%", wordBreak: "break-word" }}>
              {val}
            </span>
          </div>
        ))}
      </div>

      <div style={{ marginTop: 12, padding: "10px 14px", borderRadius: 8, background: "#eff6ff", fontSize: 13, color: "#2563eb" }}>
        Click Next to start Phase 2 — module configuration, subscriptions, and code generation.
      </div>
    </div>
  );
}