import { useWizard } from "../context/WizardContext";
import { Field } from "../components/Field";
import { CheckCard } from "../components/CheckCard";

export default function Step3Network() {
  const {
    scope, hubCidr, setHubCidr, subnets, setSubnets,
    firewall, setFirewall, firewallSku, setFirewallSku,
    vpnGw, setVpnGw, erGw, setErGw,
    bastion, setBastion, ddos, setDdos,
    privateDns, setPrivateDns, vwanSku, setVwanSku,
    envs,
    privateEndpointsAuto, setPrivateEndpointsAuto,
    privateLinkService, setPrivateLinkService,
    privateLinkSubnetCidr, setPrivateLinkSubnetCidr,
    customPrivateEndpoints, setCustomPrivateEndpoints,
  } = useWizard();

  if (!scope.hub && !scope.vwan) {
    return (
      <div>
        <h3 style={{ fontSize: 15, fontWeight: 500, margin: "0 0 8px" }}>Networking</h3>
        <div style={{ padding: 20, borderRadius: 8, background: "#f5f5f4", fontSize: 13, color: "#888", textAlign: "center" }}>
          No connectivity selected in scope.
          {scope.spokes ? " Spokes will reference an existing hub/vWAN." : ""}
        </div>
      </div>
    );
  }

  function updateSubnet(index, field, value) {
    const next = subnets.slice();
    next[index] = { ...next[index], [field]: value };
    setSubnets(next);
  }

  function addCustomPE() {
    setCustomPrivateEndpoints([
      ...customPrivateEndpoints,
      { name: "", resourceId: "", subresource: "", dnsZone: "" },
    ]);
  }

  function updateCustomPE(index, field, value) {
    const next = customPrivateEndpoints.slice();
    next[index] = { ...next[index], [field]: value };
    setCustomPrivateEndpoints(next);
  }

  function removeCustomPE(index) {
    setCustomPrivateEndpoints(customPrivateEndpoints.filter((_, i) => i !== index));
  }

  return (
    <div>
      <h3 style={{ fontSize: 15, fontWeight: 500, margin: "0 0 12px" }}>
        Network — {scope.hub ? "Hub and spoke" : "Virtual WAN"}
      </h3>

      {/* Hub config */}
      {scope.hub && (
        <div>
          <Field label="Hub VNet CIDR">
            <input value={hubCidr} onChange={(e) => setHubCidr(e.target.value)} placeholder="10.0.0.0/16" />
          </Field>

          <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 6 }}>Subnets</div>
          {subnets.map((s, i) => (
            <div key={i} style={{ display: "grid", gridTemplateColumns: "1fr 1fr auto", gap: 6, marginBottom: 4 }}>
              <input value={s.name} placeholder="Subnet name" style={{ fontSize: 12 }} onChange={(e) => updateSubnet(i, "name", e.target.value)} />
              <input value={s.cidr} placeholder="10.0.x.0/24" style={{ fontSize: 12 }} onChange={(e) => updateSubnet(i, "cidr", e.target.value)} />
              <button onClick={() => setSubnets(subnets.filter((_, j) => j !== i))} style={{ fontSize: 11, color: "#dc2626", background: "none", border: "none", cursor: "pointer" }}>✕</button>
            </div>
          ))}
          <button onClick={() => setSubnets([...subnets, { name: "", cidr: "" }])} style={{ fontSize: 12, background: "none", border: "1px dashed #ddd", borderRadius: 6, padding: "4px 12px", color: "#2563eb", cursor: "pointer", marginBottom: 16 }}>
            + Add subnet
          </button>

          <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 8 }}>Hub services</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
            <CheckCard checked={firewall} onChange={setFirewall} label="Azure Firewall" />
            <CheckCard checked={bastion} onChange={setBastion} label="Bastion" />
            <CheckCard checked={vpnGw} onChange={setVpnGw} label="VPN Gateway" />
            <CheckCard checked={erGw} onChange={setErGw} label="ExpressRoute" />
            <CheckCard checked={ddos} onChange={setDdos} label="DDoS Protection" />
            <CheckCard checked={privateDns} onChange={setPrivateDns} label="Private DNS zones" />
          </div>

          {firewall && (
            <Field label="Firewall SKU" hint="Standard recommended for most scenarios">
              <select value={firewallSku} onChange={(e) => setFirewallSku(e.target.value)} style={{ marginTop: 8 }}>
                <option value="Standard">Standard</option>
                <option value="Premium">Premium (TLS inspection, IDPS)</option>
                <option value="Basic">Basic (cost-optimized)</option>
              </select>
            </Field>
          )}
        </div>
      )}

      {/* vWAN config */}
      {scope.vwan && (
        <div>
          <Field label="vWAN SKU">
            <select value={vwanSku} onChange={(e) => setVwanSku(e.target.value)}>
              <option value="Standard">Standard (VPN + ER + routing)</option>
              <option value="Basic">Basic (VPN only)</option>
            </select>
          </Field>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
            <CheckCard checked={firewall} onChange={setFirewall} label="Azure Firewall" />
            <CheckCard checked={vpnGw} onChange={setVpnGw} label="VPN Gateway" />
            <CheckCard checked={erGw} onChange={setErGw} label="ExpressRoute" />
          </div>
        </div>
      )}

      {/* Peering info */}
      {scope.spokes && (scope.hub || scope.vwan) && (
        <div style={{ marginTop: 20, padding: "10px 14px", borderRadius: 8, background: "#eff6ff", fontSize: 12, color: "#2563eb" }}>
          <div style={{ fontWeight: 500, marginBottom: 4 }}>VNet peering (automatic)</div>
          <div>Hub-to-spoke peerings will be auto-configured for each environment:</div>
          <div style={{ marginTop: 4 }}>
            {envs.map((e) => (
              <div key={e.name} style={{ display: "flex", gap: 8, padding: "2px 0" }}>
                <span>Hub ({hubCidr})</span>
                <span style={{ color: "#888" }}>⟷</span>
                <span>{e.label} ({e.cidr})</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Private Link section */}
      <div style={{ marginTop: 20, borderTop: "1px solid #ddd", paddingTop: 16 }}>
        <h4 style={{ fontSize: 14, fontWeight: 500, margin: "0 0 4px" }}>Private Link</h4>
        <p style={{ fontSize: 12, color: "#888", margin: "0 0 12px" }}>
          Configure private endpoints and Private Link services.
        </p>

        <div style={{ display: "grid", gap: 6, marginBottom: 12 }}>
          <CheckCard
            checked={privateEndpointsAuto}
            onChange={setPrivateEndpointsAuto}
            label="Auto-generate private endpoints for added resources"
          />
          <CheckCard
            checked={privateLinkService}
            onChange={setPrivateLinkService}
            label="Private Link Service (expose internal services)"
          />
          <CheckCard
            checked={privateDns}
            onChange={setPrivateDns}
            label="Private DNS zone groups for Private Link"
          />
        </div>

        {(privateEndpointsAuto || privateLinkService) && (
          <Field label="Private endpoint subnet CIDR" hint="Subnet for hosting private endpoints">
            <input
              value={privateLinkSubnetCidr}
              onChange={(e) => setPrivateLinkSubnetCidr(e.target.value)}
              style={{ fontFamily: "monospace", fontSize: 12 }}
            />
          </Field>
        )}

        {privateEndpointsAuto && (
          <div style={{ padding: "8px 12px", borderRadius: 8, background: "#f5f5f4", fontSize: 12, color: "#888", marginBottom: 12 }}>
            Private endpoints will be auto-generated in the tfvars for each resource you add in the Resources tab (Step 8) that supports Private Link (Storage, Key Vault, SQL, PostgreSQL, Cosmos DB, ACR, etc.).
          </div>
        )}

        {/* Custom private endpoints */}
        <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 6 }}>Custom private endpoints</div>
        <p style={{ fontSize: 11, color: "#aaa", margin: "0 0 8px" }}>
          Connect to resources not managed by this wizard (e.g. existing PaaS services).
        </p>

        {customPrivateEndpoints.map((pe, i) => (
          <div key={i} style={{ border: "1px solid #ddd", borderRadius: 8, padding: "8px 10px", marginBottom: 6 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
              <span style={{ fontSize: 12, fontWeight: 500 }}>Endpoint {i + 1}</span>
              <button onClick={() => removeCustomPE(i)} style={{ fontSize: 11, color: "#dc2626", background: "none", border: "none", cursor: "pointer" }}>✕</button>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
              <div>
                <div style={{ fontSize: 11, color: "#888", marginBottom: 2 }}>Endpoint name</div>
                <input value={pe.name} onChange={(e) => updateCustomPE(i, "name", e.target.value)} placeholder="pe-mystorage" style={{ fontSize: 12, height: 28 }} />
              </div>
              <div>
                <div style={{ fontSize: 11, color: "#888", marginBottom: 2 }}>Sub-resource</div>
                <input value={pe.subresource} onChange={(e) => updateCustomPE(i, "subresource", e.target.value)} placeholder="blob, sqlServer, vault..." style={{ fontSize: 12, height: 28 }} />
              </div>
              <div style={{ gridColumn: "1 / -1" }}>
                <div style={{ fontSize: 11, color: "#888", marginBottom: 2 }}>Target resource ID</div>
                <input value={pe.resourceId} onChange={(e) => updateCustomPE(i, "resourceId", e.target.value)} placeholder="/subscriptions/.../providers/..." style={{ fontSize: 11, height: 28, fontFamily: "monospace" }} />
              </div>
              <div style={{ gridColumn: "1 / -1" }}>
                <div style={{ fontSize: 11, color: "#888", marginBottom: 2 }}>Private DNS zone (optional)</div>
                <input value={pe.dnsZone} onChange={(e) => updateCustomPE(i, "dnsZone", e.target.value)} placeholder="privatelink.blob.core.windows.net" style={{ fontSize: 11, height: 28, fontFamily: "monospace" }} />
              </div>
            </div>
          </div>
        ))}

        <button onClick={addCustomPE} style={{ fontSize: 12, background: "none", border: "1px dashed #ddd", borderRadius: 6, padding: "4px 14px", color: "#2563eb", cursor: "pointer" }}>
          + Add custom private endpoint
        </button>
      </div>
    </div>
  );
}