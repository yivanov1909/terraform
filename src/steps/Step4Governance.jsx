import { useMemo, useState } from "react";
import { useWizard } from "../context/WizardContext";
import { POLICIES, groupByCategory } from "../constants/policies";
import { Field } from "../components/Field";

const SEV_COLORS = {
  high: { bg: "#fef2f2", color: "#dc2626" },
  medium: { bg: "#fffbeb", color: "#d97706" },
  low: { bg: "#f0fdf4", color: "#16a34a" },
};

function PolicyRow({ policy, enabled, onToggle }) {
  const [expanded, setExpanded] = useState(false);
  const sev = SEV_COLORS[policy.severity] || SEV_COLORS.low;

  return (
    <div style={{ marginBottom: 4 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 0" }}>
        <input
          type="checkbox"
          checked={enabled}
          onChange={(e) => onToggle(e.target.checked)}
          style={{ cursor: "pointer" }}
        />
        <span
          onClick={() => setExpanded(!expanded)}
          style={{ fontSize: 13, cursor: "pointer", flex: 1 }}
        >
          {policy.name}
        </span>
        <span style={{
          fontSize: 10, fontWeight: 500, padding: "1px 6px", borderRadius: 4,
          background: sev.bg, color: sev.color,
        }}>
          {policy.severity}
        </span>
        <span style={{
          fontSize: 10, padding: "1px 6px", borderRadius: 4,
          background: "#eff6ff", color: "#2563eb",
        }}>
          {policy.scope}
        </span>
        <button
          onClick={() => setExpanded(!expanded)}
          style={{ fontSize: 11, background: "none", border: "none", cursor: "pointer", color: "#888" }}
        >
          {expanded ? "▾" : "▸"}
        </button>
      </div>

      {expanded && (
        <div style={{
          marginLeft: 28, marginBottom: 8, padding: "8px 12px",
          background: "#f5f5f4", borderRadius: 8, fontSize: 12,
        }}>
          <div style={{ display: "grid", gridTemplateColumns: "100px 1fr", gap: "4px 8px" }}>
            <span style={{ color: "#888" }}>Severity</span>
            <span style={{ fontWeight: 500, color: sev.color }}>{policy.severity}</span>
            <span style={{ color: "#888" }}>MG scope</span>
            <span>{policy.scope}</span>
            <span style={{ color: "#888" }}>Definition ID</span>
            <code style={{ fontSize: 10, wordBreak: "break-all", color: "#666" }}>
              {policy.definitionId}
            </code>
          </div>
          <div style={{ marginTop: 8, fontSize: 11, color: "#2563eb", fontStyle: "italic" }}>
            Can be changed in tfvars after deployment.
          </div>
        </div>
      )}
    </div>
  );
}

export default function Step4Governance() {
  const {
    policies, setPolicies,
    defenderEmail, setDefenderEmail,
    logEnabled, setLogEnabled, logRetention, setLogRetention,
  } = useWizard();

  const categories = useMemo(() => groupByCategory(POLICIES), []);
  const enabledCount = Object.values(policies).filter(Boolean).length;

  return (
    <div>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
        <h3 style={{ fontSize: 15, fontWeight: 500, margin: 0 }}>Governance</h3>
        <span style={{
          fontSize: 11, fontWeight: 500, padding: "2px 8px", borderRadius: 6,
          background: "#f0fdf4", color: "#16a34a",
        }}>
          {enabledCount} enabled
        </span>
      </div>
      <p style={{ fontSize: 13, color: "#888", margin: "0 0 4px" }}>
        CAF default policy set. Click ▸ on any policy to see details.
      </p>
      <p style={{ fontSize: 11, color: "#aaa", margin: "0 0 12px" }}>
        All policies can be modified in the generated tfvars after deployment.
      </p>

      {/* Policy list */}
      {Object.entries(categories).map(([cat, pols]) => (
        <div key={cat} style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 12, fontWeight: 500, color: "#888", marginBottom: 4 }}>{cat}</div>
          {pols.map((p) => (
            <PolicyRow
              key={p.id}
              policy={p}
              enabled={policies[p.id]}
              onToggle={(checked) => setPolicies({ ...policies, [p.id]: checked })}
            />
          ))}
        </div>
      ))}

      {/* Defender */}
      <h4 style={{ fontSize: 14, fontWeight: 500, margin: "16px 0 8px" }}>Defender for Cloud</h4>
      <Field label="Security contact email" hint="Alert notifications sent here">
        <input
          type="email"
          value={defenderEmail}
          onChange={(e) => setDefenderEmail(e.target.value)}
          placeholder="security@contoso.com"
        />
      </Field>

      {/* Monitoring */}
      <h4 style={{ fontSize: 14, fontWeight: 500, margin: "16px 0 8px" }}>Monitoring</h4>
      <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, cursor: "pointer", marginBottom: 8 }}>
        <input type="checkbox" checked={logEnabled} onChange={(e) => setLogEnabled(e.target.checked)} />
        Deploy Log Analytics workspace
      </label>
      {logEnabled && (
        <Field label="Retention (days)">
          <input
            type="number" min={30} max={730}
            value={logRetention}
            onChange={(e) => setLogRetention(Number(e.target.value))}
            style={{ width: 120 }}
          />
        </Field>
      )}
    </div>
  );
}