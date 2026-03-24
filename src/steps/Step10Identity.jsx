import { useState } from "react";
import { useWizard } from "../context/WizardContext";
import { Field } from "../components/Field";

export default function Step10Identity() {
  const {
    wifEnabled, setWifEnabled, spnName, setSpnName,
    adoOrg, setAdoOrg, adoProject, setAdoProject, wifIssuer, setWifIssuer,
    scope, subMgmt, subConn, envs, stateRg, stateName, region1, prefix,
  } = useWizard();

  const [reqFmt, setReqFmt] = useState("email");
  const [reqTo, setReqTo] = useState("");
  const [reqFrom, setReqFrom] = useState("");
  const [copied, setCopied] = useState(null);

  const issuer = wifIssuer || (adoOrg ? `https://vstoken.dev.azure.com/${adoOrg}` : "https://vstoken.dev.azure.com/{org}");

  const REQS = [
    { id: "spn", title: "App Registration / SPN", assignTo: "Identity Admin", priority: "High",
      details: [`Name: ${spnName}`, `Auth: ${wifEnabled ? "Workload Identity Federation" : "Client Secret"}`] },
    { id: "wif", title: "Federated Credential", assignTo: "Identity Admin", priority: "High",
      details: [`App: ${spnName}`, `Issuer: ${issuer}`, `Subject: sc://${adoOrg || "{org}"}/${adoProject || "{project}"}//azure-landing-zone`] },
    { id: "rbac", title: "Owner Role at MG Scope", assignTo: "IAM Admin", priority: "High",
      details: [`Principal: ${spnName}`, `Role: Owner`, `Scope: Tenant Root MG (${prefix})`] },
    { id: "ado", title: "ADO Service Connection", assignTo: "DevOps Admin", priority: "Medium",
      details: [`Org: ${adoOrg || "TBD"}`, `Project: ${adoProject || "TBD"}`, `Auth: ${wifEnabled ? "WIF" : "Secret"}`] },
    { id: "st", title: "TF State Storage Account", assignTo: "Infra Admin", priority: "Medium",
      details: [`RG: ${stateRg}`, `Account: ${stateName}`, `Region: ${region1}`, `RBAC: Grant ${spnName} Blob Data Contributor`] },
    { id: "sub", title: "Subscription Provisioning", assignTo: "Billing Admin", priority: "High",
      details: [
        ...(scope.management ? [`Management: ${subMgmt || "TBD"}`] : []),
        ...(scope.hub || scope.vwan ? [`Connectivity: ${subConn || "TBD"}`] : []),
        ...envs.map((e) => `${e.label}: ${e.subId || "TBD"}`),
      ] },
  ];

  function genEmail(req) {
    return `To: ${reqTo || req.assignTo}\nSubject: [ALZ Request] ${req.title}\n\nHi,\n\nWe are deploying an Azure Landing Zone and require:\n\n${req.title}\n${"-".repeat(40)}\n${req.details.map((d) => `  - ${d}`).join("\n")}\n\nPriority: ${req.priority}\n\nThank you,\n${reqFrom || "Platform Team"}`;
  }

  function genAdo(req) {
    return JSON.stringify({ title: `[ALZ] ${req.title}`, type: "Task", priority: req.priority === "High" ? 1 : 2, assignedTo: req.assignTo, description: req.details.join("\n") }, null, 2);
  }

  function copy(text, id) {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(id);
      setTimeout(() => setCopied(null), 2000);
    });
  }

  return (
    <div>
      <h3 style={{ fontSize: 15, fontWeight: 500, margin: "0 0 4px" }}>Identity & admin requests</h3>
      <p style={{ fontSize: 13, color: "#888", margin: "0 0 12px" }}>
        Configure service principal and generate approval requests.
      </p>

      {/* WIF toggle */}
      <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, cursor: "pointer", marginBottom: 12 }}>
        <input type="checkbox" checked={wifEnabled} onChange={(e) => setWifEnabled(e.target.checked)} />
        <span style={{ fontWeight: 500 }}>Workload identity federation</span>
        <span style={{ fontSize: 11, color: "#888" }}>(recommended)</span>
      </label>

      {/* SPN fields */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 16 }}>
        <Field label="SPN display name">
          <input value={spnName} onChange={(e) => setSpnName(e.target.value)} style={{ fontSize: 12 }} />
        </Field>
        <Field label="ADO organization">
          <input value={adoOrg} onChange={(e) => setAdoOrg(e.target.value)} placeholder="my-org" style={{ fontSize: 12 }} />
        </Field>
        <Field label="ADO project">
          <input value={adoProject} onChange={(e) => setAdoProject(e.target.value)} placeholder="alz-platform" style={{ fontSize: 12 }} />
        </Field>
        <Field label="Issuer URL" hint="Auto-filled if blank">
          <input value={wifIssuer} onChange={(e) => setWifIssuer(e.target.value)} placeholder="auto" style={{ fontSize: 11, fontFamily: "monospace" }} />
        </Field>
      </div>

      {/* Admin requests */}
      <div style={{ borderTop: "1px solid #ddd", paddingTop: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
          <span style={{ fontSize: 14, fontWeight: 500 }}>Admin requests</span>
          <div style={{ display: "flex", gap: 4 }}>
            {["email", "ado"].map((f) => (
              <button key={f} onClick={() => setReqFmt(f)} style={{
                fontSize: 11, padding: "3px 10px", borderRadius: 6, cursor: "pointer",
                background: reqFmt === f ? "#2563eb" : "transparent",
                color: reqFmt === f ? "#fff" : "#888",
                border: reqFmt === f ? "none" : "1px solid #ddd",
              }}>
                {f === "email" ? "Email" : "ADO Work Item"}
              </button>
            ))}
          </div>
        </div>

        {reqFmt === "email" && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 8 }}>
            <Field label="Your name / team">
              <input value={reqFrom} onChange={(e) => setReqFrom(e.target.value)} placeholder="Platform Team" style={{ fontSize: 12 }} />
            </Field>
            <Field label="Default recipient">
              <input value={reqTo} onChange={(e) => setReqTo(e.target.value)} placeholder="admins@contoso.com" style={{ fontSize: 12 }} />
            </Field>
          </div>
        )}

        {/* Request cards */}
        {REQS.map((req) => (
          <div key={req.id} style={{ border: "1px solid #ddd", borderRadius: 8, padding: "8px 12px", marginBottom: 4, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <span style={{ fontSize: 13, fontWeight: 500 }}>{req.title}</span>{" "}
              <span style={{ fontSize: 10, color: req.priority === "High" ? "#dc2626" : "#2563eb" }}>{req.priority}</span>
              <div style={{ fontSize: 11, color: "#888" }}>{req.assignTo}</div>
            </div>
            <button
              onClick={() => copy(reqFmt === "email" ? genEmail(req) : genAdo(req), req.id)}
              style={{
                fontSize: 11, padding: "4px 12px", borderRadius: 6, cursor: "pointer", whiteSpace: "nowrap",
                background: copied === req.id ? "#16a34a" : "transparent",
                color: copied === req.id ? "#fff" : "#2563eb",
                border: copied === req.id ? "none" : "1px solid #ddd",
                transition: "all 0.2s",
              }}
            >
              {copied === req.id ? "Copied!" : "Copy"}
            </button>
          </div>
        ))}

        {/* Copy all */}
        <button
          onClick={() => {
            const all = REQS.map((r) => (reqFmt === "email" ? genEmail(r) : genAdo(r))).join("\n\n" + "=".repeat(50) + "\n\n");
            copy(all, "all");
          }}
          style={{
            width: "100%", marginTop: 8, padding: "8px", fontSize: 12, borderRadius: 8,
            border: "none", cursor: "pointer", fontWeight: 500,
            background: copied === "all" ? "#16a34a" : "#2563eb", color: "#fff",
          }}
        >
          {copied === "all" ? "All copied!" : `Copy all ${REQS.length} requests`}
        </button>
      </div>
    </div>
  );
}