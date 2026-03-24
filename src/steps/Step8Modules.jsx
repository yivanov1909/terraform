import { useState } from "react";
import { useWizard } from "../context/WizardContext";
import { Field } from "../components/Field";

export default function Step8Modules() {
  const { scope, privateDns, modVersions, setModVersions, alzLibRef, setAlzLibRef } = useWizard();
  const [showAdv, setShowAdv] = useState(false);

  const mods = [];
  if (scope.mgmtGroups) mods.push({ key: "alz", label: "avm-ptn-alz", desc: "Management groups, policy, RBAC" });
  if (scope.management) mods.push({ key: "mgmt", label: "avm-ptn-management-alz", desc: "Log Analytics, Automation" });
  if (scope.hub) {
    mods.push({ key: "hubnet", label: "avm-ptn-hubnetworking", desc: "Hub VNet, subnets, peering" });
    mods.push({ key: "vnetgw", label: "avm-ptn-vnetgateway", desc: "VPN / ExpressRoute gateway" });
  }
  if (scope.vwan) mods.push({ key: "vwan", label: "avm-ptn-virtualwan", desc: "Virtual WAN hub, routing" });
  if (privateDns) mods.push({ key: "pdns", label: "avm-ptn-private-dns-zones", desc: "Private DNS for Private Link" });

  function updateVersion(key, value) {
    setModVersions({ ...modVersions, [key]: value });
  }

  return (
    <div>
      <h3 style={{ fontSize: 15, fontWeight: 500, margin: "0 0 4px" }}>AVM module versions</h3>
      <p style={{ fontSize: 13, color: "#888", margin: "0 0 12px" }}>
        Pre-configured with compatible defaults. Expand Advanced to override.
      </p>

      {/* Summary */}
      <div style={{ background: "#f5f5f4", borderRadius: 8, padding: "10px 14px", marginBottom: 12 }}>
        <div style={{ fontSize: 12, fontWeight: 500, color: "#888", marginBottom: 6 }}>
          Active modules (based on your scope)
        </div>
        {mods.map((m) => (
          <div key={m.key} style={{ display: "flex", justifyContent: "space-between", padding: "4px 0", fontSize: 13 }}>
            <span>
              {m.label} <span style={{ fontSize: 11, color: "#aaa" }}>— {m.desc}</span>
            </span>
            <code style={{ fontSize: 11, color: "#2563eb", background: "#eff6ff", padding: "1px 6px", borderRadius: 4 }}>
              v{modVersions[m.key] || "latest"}
            </code>
          </div>
        ))}
        <div style={{ display: "flex", justifyContent: "space-between", padding: "4px 0", fontSize: 13, marginTop: 4, borderTop: "1px solid #e5e5e3" }}>
          <span>ALZ library <span style={{ fontSize: 11, color: "#aaa" }}>— policy definitions & archetypes</span></span>
          <code style={{ fontSize: 11, color: "#2563eb", background: "#eff6ff", padding: "1px 6px", borderRadius: 4 }}>
            {alzLibRef}
          </code>
        </div>
        {mods.length === 0 && (
          <div style={{ fontSize: 12, color: "#aaa", padding: "8px 0" }}>No modules selected — adjust deployment scope in Step 1.</div>
        )}
      </div>

      {/* Advanced toggle */}
      <button
        onClick={() => setShowAdv(!showAdv)}
        style={{ fontSize: 12, background: "none", border: "1px solid #ddd", borderRadius: 6, padding: "4px 14px", cursor: "pointer", color: "#888" }}
      >
        {showAdv ? "▾" : "▸"} Advanced — override versions
      </button>

      {showAdv && (
        <div style={{ marginTop: 12, padding: "12px", border: "1px solid #ddd", borderRadius: 8 }}>
          <Field label="ALZ library reference" hint="Azure Landing Zones Library version">
            <input value={alzLibRef} onChange={(e) => setAlzRef(e.target.value)} style={{ fontFamily: "monospace", fontSize: 12, width: 200 }} />
          </Field>
          <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 8 }}>Module versions</div>
          {mods.map((m) => (
            <div key={m.key} style={{ display: "grid", gridTemplateColumns: "1fr 100px", gap: 8, alignItems: "center", marginBottom: 4 }}>
              <span style={{ fontSize: 12 }}>{m.label}</span>
              <input
                value={modVersions[m.key] || ""}
                onChange={(e) => updateVersion(m.key, e.target.value)}
                style={{ fontFamily: "monospace", fontSize: 12, height: 28, textAlign: "center" }}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}