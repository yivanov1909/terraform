import { useWizard } from "../context/WizardContext";
import { Field } from "../components/Field";

export default function Step6Subs() {
  const { scope, subMgmt, setSubMgmt, subConn, setSubConn, subIdent, setSubIdent } = useWizard();

  const needsAny = scope.management || scope.hub || scope.vwan || scope.identity;

  return (
    <div>
      <h3 style={{ fontSize: 15, fontWeight: 500, margin: "0 0 4px" }}>Subscriptions</h3>
      <p style={{ fontSize: 13, color: "#888", margin: "0 0 12px" }}>
        Map Azure subscriptions to platform management groups. Only showing fields for your selected scope.
      </p>

      {scope.management && (
        <Field label="Management subscription ID" hint="Hosts Log Analytics, Automation, Sentinel">
          <input
            value={subMgmt}
            onChange={(e) => setSubMgmt(e.target.value)}
            placeholder="00000000-0000-0000-0000-000000000000"
            style={{ fontFamily: "monospace", fontSize: 12 }}
          />
        </Field>
      )}

      {(scope.hub || scope.vwan) && (
        <Field label="Connectivity subscription ID" hint="Hosts hub/vWAN, Firewall, DNS, gateways">
          <input
            value={subConn}
            onChange={(e) => setSubConn(e.target.value)}
            placeholder="00000000-0000-0000-0000-000000000000"
            style={{ fontFamily: "monospace", fontSize: 12 }}
          />
        </Field>
      )}

      {scope.identity && (
        <Field label="Identity subscription ID" hint="Hosts domain controllers, AD Connect">
          <input
            value={subIdent}
            onChange={(e) => setSubIdent(e.target.value)}
            placeholder="00000000-0000-0000-0000-000000000000"
            style={{ fontFamily: "monospace", fontSize: 12 }}
          />
        </Field>
      )}

      {!needsAny && (
        <div style={{ padding: 20, borderRadius: 8, background: "#f5f5f4", fontSize: 13, color: "#888", textAlign: "center" }}>
          No platform subscriptions needed for your scope. Spoke subscriptions are configured in the Environments step.
        </div>
      )}

      <div style={{ marginTop: 16, padding: "10px 14px", borderRadius: 8, background: "#f5f5f4", fontSize: 12, color: "#888" }}>
        Spoke environment subscriptions are configured in the next step. Leave fields blank if IDs are not yet available — placeholders will be used in the generated code.
      </div>
    </div>
  );
}