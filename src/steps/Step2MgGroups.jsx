import { useWizard } from "../context/WizardContext";
import { MG_TEMPLATES } from "../constants/mgHierarchy";
import { RadioOption } from "../components/RadioOption";
import { TreeView } from "../components/TreeView";

export default function Step2MgGroups() {
  const { scope, mgTemplate, setMgTemplate, prefix } = useWizard();

  if (!scope.mgmtGroups) {
    return (
      <div>
        <h3 style={{ fontSize: 15, fontWeight: 500, margin: "0 0 8px" }}>Management groups</h3>
        <div style={{ padding: 20, borderRadius: 8, background: "#f5f5f4", fontSize: 13, color: "#888", textAlign: "center" }}>
          Not selected in deployment scope. Click Next to continue.
        </div>
      </div>
    );
  }

  return (
    <div>
      <h3 style={{ fontSize: 15, fontWeight: 500, margin: "0 0 4px" }}>Management group hierarchy</h3>
      <p style={{ fontSize: 13, color: "#888", margin: "0 0 12px" }}>
        Policy inheritance follows this hierarchy.
      </p>

      <div style={{ display: "grid", gap: 8, marginBottom: 16 }}>
        <RadioOption
          selected={mgTemplate === "default"}
          onClick={() => setMgTemplate("default")}
          label={MG_TEMPLATES.default.label}
          desc={MG_TEMPLATES.default.desc}
        />
        <RadioOption
          selected={mgTemplate === "simple"}
          onClick={() => setMgTemplate("simple")}
          label={MG_TEMPLATES.simple.label}
          desc={MG_TEMPLATES.simple.desc}
        />
      </div>

      <div style={{ background: "#f5f5f4", borderRadius: 10, padding: "12px 16px" }}>
        <div style={{ fontSize: 12, fontWeight: 500, color: "#888", marginBottom: 6 }}>Preview</div>
        <TreeView nodes={MG_TEMPLATES[mgTemplate].tree} prefix={prefix} />
      </div>
    </div>
  );
}