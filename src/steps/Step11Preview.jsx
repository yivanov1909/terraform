import { useState } from "react";
import { useWizard } from "../context/WizardContext";
import { genPlatformTfvars } from "../generators/genPlatformTfvars";
import { genEnvTfvars } from "../generators/genEnvTfvars";
import { genBackendTf } from "../generators/genBackendTf";

export default function Step11Preview() {
  const state = useWizard();
  const { envs } = state;

  const tabs = [
    "platform-landing-zone.tfvars",
    ...envs.map((e) => `${e.name}.tfvars`),
    "backend.tf",
  ];

  const [activeTab, setActiveTab] = useState(tabs[0]);

  function getContent() {
    if (activeTab === "platform-landing-zone.tfvars") return genPlatformTfvars(state);
    if (activeTab === "backend.tf") return genBackendTf(state);
    const env = envs.find((e) => `${e.name}.tfvars` === activeTab);
    if (env) return genEnvTfvars(env, state);
    return "";
  }

  return (
    <div>
      <h3 style={{ fontSize: 15, fontWeight: 500, margin: "0 0 4px" }}>Tfvars preview</h3>
      <p style={{ fontSize: 13, color: "#888", margin: "0 0 12px" }}>
        Review generated configuration files. Go back to edit values.
      </p>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 4, marginBottom: 8, flexWrap: "wrap" }}>
        {tabs.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            style={{
              fontSize: 11, padding: "3px 10px", borderRadius: 6, cursor: "pointer",
              fontFamily: "monospace",
              background: activeTab === tab ? "#2563eb" : "transparent",
              color: activeTab === tab ? "#fff" : "#888",
              border: activeTab === tab ? "none" : "1px solid #ddd",
            }}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Code preview */}
      <div style={{ background: "#f5f5f4", borderRadius: 10, padding: "12px 16px", maxHeight: 420, overflow: "auto" }}>
        <pre style={{ fontFamily: "monospace", fontSize: 11, whiteSpace: "pre-wrap", margin: 0, lineHeight: 1.6 }}>
          {getContent()}
        </pre>
      </div>

      {/* Summary */}
      <div style={{ marginTop: 12, padding: "10px 14px", borderRadius: 8, background: "#eff6ff", fontSize: 13, color: "#2563eb" }}>
        Phase 2 complete. {envs.length} environment files + platform config + backend generated.
      </div>
    </div>
  );
}