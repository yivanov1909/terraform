import { useWizard } from "../context/WizardContext";
import { REGIONS } from "../constants/regions";
import { Field } from "../components/Field";
import { RadioOption } from "../components/RadioOption";

export default function Step1Org() {
  const { org, setOrg, prefix, setPrefix, region1, setRegion1, region2, setRegion2, naming, setNaming } = useWizard();

  return (
    <div>
      <h3 style={{ fontSize: 15, fontWeight: 500, margin: "0 0 12px" }}>Organization details</h3>

      <Field label="Organization name" hint="Used in resource tags and documentation">
        <input value={org} onChange={(e) => setOrg(e.target.value)} placeholder="e.g. Contoso" />
      </Field>

      <Field label="Management group prefix" hint="Lowercase alphanumeric, used as root MG name">
        <input
          value={prefix}
          onChange={(e) => setPrefix(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
          placeholder="alz"
        />
      </Field>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <Field label="Primary region">
          <select value={region1} onChange={(e) => setRegion1(e.target.value)}>
            {REGIONS.map((r) => <option key={r}>{r}</option>)}
          </select>
        </Field>
        <Field label="Secondary region">
          <select value={region2} onChange={(e) => setRegion2(e.target.value)}>
            <option value="">None</option>
            {REGIONS.filter((r) => r !== region1).map((r) => <option key={r}>{r}</option>)}
          </select>
        </Field>
      </div>

      <Field label="Naming convention">
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          <RadioOption selected={naming === "caf"} onClick={() => setNaming("caf")} label="CAF recommended" desc="rg-{workload}-{env}-{region}" />
          <RadioOption selected={naming === "custom"} onClick={() => setNaming("custom")} label="Custom" desc="Define own patterns" />
        </div>
      </Field>
    </div>
  );
}