import { useWizard } from "../context/WizardContext";
import { Field } from "../components/Field";

export default function Step9State() {
  const {
    stateRg, setStateRg, stateName, setStateName,
    stateContainer, setStateContainer, stateKey, setStateKey,
    tfVersion, setTfVersion, providerVersions, setProviderVersions,
  } = useWizard();

  function updateProvider(key, value) {
    setProviderVersions({ ...providerVersions, [key]: value });
  }

  return (
    <div>
      <h3 style={{ fontSize: 15, fontWeight: 500, margin: "0 0 4px" }}>State backend & providers</h3>
      <p style={{ fontSize: 13, color: "#888", margin: "0 0 12px" }}>
        Configure Azure Storage for Terraform remote state.
      </p>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        <Field label="Resource group">
          <input value={stateRg} onChange={(e) => setStateRg(e.target.value)} style={{ fontSize: 12 }} />
        </Field>
        <Field label="Storage account">
          <input
            value={stateName}
            onChange={(e) => setStateName(e.target.value.toLowerCase().replace(/[^a-z0-9]/g, ""))}
            style={{ fontSize: 12, fontFamily: "monospace" }}
          />
        </Field>
        <Field label="Container">
          <input value={stateContainer} onChange={(e) => setStateContainer(e.target.value)} style={{ fontSize: 12 }} />
        </Field>
        <Field label="State key">
          <input value={stateKey} onChange={(e) => setStateKey(e.target.value)} style={{ fontSize: 12, fontFamily: "monospace" }} />
        </Field>
      </div>

      <h4 style={{ fontSize: 14, fontWeight: 500, margin: "20px 0 8px" }}>Terraform & provider versions</h4>

      <Field label="Terraform version">
        <input value={tfVersion} onChange={(e) => setTfVersion(e.target.value)} style={{ fontSize: 12, fontFamily: "monospace", width: 200 }} />
      </Field>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 6 }}>
        {Object.entries(providerVersions).map(([key, val]) => (
          <div key={key}>
            <div style={{ fontSize: 11, color: "#888", marginBottom: 2 }}>{key}</div>
            <input
              value={val}
              onChange={(e) => updateProvider(key, e.target.value)}
              style={{ fontSize: 12, fontFamily: "monospace", height: 28 }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}