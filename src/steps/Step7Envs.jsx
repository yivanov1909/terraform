import { useState } from "react";
import { useWizard } from "../context/WizardContext";
import { RESOURCE_CATALOG, getCategories } from "../constants/resourceCatalog";
import { ResourceParamField } from "../components/ResourceParamField";

function EnvCard({ env, index, total, onUpdate, onRemove }) {
  function set(field, value) {
    onUpdate(index, { ...env, [field]: value });
  }

  function updateSubnet(si, field, value) {
    const next = (env.subnets || []).slice();
    next[si] = { ...next[si], [field]: value };
    set("subnets", next);
  }

  function removeSubnet(si) {
    set("subnets", (env.subnets || []).filter((_, i) => i !== si));
  }

  function addSubnet() {
    const subs = env.subnets || [];
    set("subnets", [...subs, { name: "", cidr: "", delegation: "" }]);
  }

  const DELEGATIONS = [
    { value: "", label: "None" },
    { value: "Microsoft.Web/serverFarms", label: "Microsoft.Web/serverFarms (App Service)" },
    { value: "Microsoft.ContainerInstance/containerGroups", label: "Microsoft.ContainerInstance/containerGroups" },
    { value: "Microsoft.Databricks/workspaces", label: "Microsoft.Databricks/workspaces" },
    { value: "Microsoft.DBforPostgreSQL/flexibleServers", label: "Microsoft.DBforPostgreSQL/flexibleServers" },
    { value: "Microsoft.DBforMySQL/flexibleServers", label: "Microsoft.DBforMySQL/flexibleServers" },
    { value: "Microsoft.Network/dnsResolvers", label: "Microsoft.Network/dnsResolvers" },
    { value: "Microsoft.ApiManagement/service", label: "Microsoft.ApiManagement/service" },
    { value: "Microsoft.App/environments", label: "Microsoft.App/environments (Container Apps)" },
    { value: "Microsoft.Sql/managedInstances", label: "Microsoft.Sql/managedInstances" },
  ];

  return (
    <div style={{ border: "1px solid #ddd", borderRadius: 10, padding: "12px 14px", marginBottom: 10 }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ fontSize: 14, fontWeight: 500 }}>{env.label}</span>
          <code style={{ fontSize: 11, color: "#2563eb", background: "#eff6ff", padding: "1px 6px", borderRadius: 4 }}>
            {env.name}.tfvars
          </code>
          {env.strict && (
            <span style={{ fontSize: 10, color: "#dc2626", background: "#fef2f2", padding: "1px 6px", borderRadius: 4 }}>
              Strict
            </span>
          )}
        </div>
        {total > 1 && (
          <button onClick={() => onRemove(index)} style={{ fontSize: 11, color: "#dc2626", background: "none", border: "none", cursor: "pointer" }}>
            Remove
          </button>
        )}
      </div>

      {/* Core fields */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
        <div>
          <div style={{ fontSize: 11, color: "#888", marginBottom: 2 }}>Label</div>
          <input value={env.label} onChange={(e) => set("label", e.target.value)} style={{ fontSize: 12, height: 28 }} />
        </div>
        <div>
          <div style={{ fontSize: 11, color: "#888", marginBottom: 2 }}>Name (short)</div>
          <input value={env.name} onChange={(e) => set("name", e.target.value.toLowerCase().replace(/[^a-z0-9]/g, ""))} style={{ fontSize: 12, height: 28, fontFamily: "monospace" }} />
        </div>
        <div>
          <div style={{ fontSize: 11, color: "#888", marginBottom: 2 }}>Subscription ID</div>
          <input value={env.subId} onChange={(e) => set("subId", e.target.value)} placeholder="00000000-..." style={{ fontSize: 11, height: 28, fontFamily: "monospace" }} />
        </div>
        <div>
          <div style={{ fontSize: 11, color: "#888", marginBottom: 2 }}>Name prefix</div>
          <input value={env.prefix} onChange={(e) => set("prefix", e.target.value)} style={{ fontSize: 12, height: 28 }} />
        </div>
      </div>

      {/* Spoke VNet */}
      <div style={{ marginTop: 12, paddingTop: 10, borderTop: "1px solid #eee" }}>
        <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 6 }}>Spoke VNet</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, marginBottom: 8 }}>
          <div>
            <div style={{ fontSize: 11, color: "#888", marginBottom: 2 }}>VNet name</div>
            <input value={env.vnetName || ""} onChange={(e) => set("vnetName", e.target.value)} placeholder="vnet-dev-001" style={{ fontSize: 12, height: 28 }} />
          </div>
          <div>
            <div style={{ fontSize: 11, color: "#888", marginBottom: 2 }}>VNet address space</div>
            <input value={env.cidr} onChange={(e) => set("cidr", e.target.value)} style={{ fontSize: 12, height: 28, fontFamily: "monospace" }} />
          </div>
          <div style={{ gridColumn: "1 / -1" }}>
          <div style={{ fontSize: 11, color: "#888", marginBottom: 2 }}>Hub VNet resource ID</div>
          <input
            value={env.hubVnetId || ""}
            onChange={(e) => set("hubVnetId", e.target.value)}
            placeholder="/subscriptions/.../virtualNetworks/..."
            style={{ fontSize: 10, height: 28, fontFamily: "monospace" }}
          />
        </div>
        <div style={{ gridColumn: "1 / -1" }}>
          <div style={{ fontSize: 11, color: "#888", marginBottom: 2 }}>
            Custom DNS servers
            <span style={{ color: "#aaa", fontWeight: 400 }}> (comma-separated IPs, e.g. hub Firewall or DNS Resolver)</span>
          </div>
          <input
            value={env.customDnsServers || ""}
            onChange={(e) => set("customDnsServers", e.target.value)}
            placeholder="10.0.0.4, 10.0.0.5"
            style={{ fontSize: 12, height: 28, fontFamily: "monospace" }}
          />
        </div>
      </div>

        <div style={{ fontSize: 12, fontWeight: 500, marginBottom: 4 }}>Subnets</div>
        <div style={{ fontSize: 10, color: "#aaa", marginBottom: 6 }}>Name, CIDR, and optional delegation for VNet integration.</div>
        {(env.subnets || []).map((s, si) => (
          <div key={si} style={{ border: "1px solid #eee", borderRadius: 6, padding: "6px 8px", marginBottom: 4 }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr auto", gap: 6, marginBottom: 4 }}>
              <input value={s.name} placeholder="Subnet name" style={{ fontSize: 12, height: 26 }} onChange={(e) => updateSubnet(si, "name", e.target.value)} />
              <input value={s.cidr} placeholder="10.x.x.0/24" style={{ fontSize: 12, height: 26, fontFamily: "monospace" }} onChange={(e) => updateSubnet(si, "cidr", e.target.value)} />
              <button onClick={() => removeSubnet(si)} style={{ fontSize: 11, color: "#dc2626", background: "none", border: "none", cursor: "pointer" }}>✕</button>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ fontSize: 10, color: "#888", whiteSpace: "nowrap" }}>Delegation:</span>
              <select
                value={s.delegation || ""}
                onChange={(e) => updateSubnet(si, "delegation", e.target.value)}
                style={{ fontSize: 11, height: 24, flex: 1 }}
              >
                {DELEGATIONS.map((d) => (
                  <option key={d.value} value={d.value}>{d.label}</option>
                ))}
              </select>
            </div>
          </div>
        ))}
        <button onClick={addSubnet} style={{ fontSize: 11, background: "none", border: "1px dashed #ddd", borderRadius: 6, padding: "3px 10px", color: "#2563eb", cursor: "pointer" }}>
          + Add subnet
        </button>
      </div>

      {/* Other settings */}
      <div style={{ marginTop: 12, paddingTop: 10, borderTop: "1px solid #eee" }}>
        <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 6 }}>Resource groups</div>
        <div style={{ fontSize: 10, color: "#aaa", marginBottom: 6 }}>Define resource groups for this environment. Used in tfvars — not hardcoded in .tf files.</div>
        {(env.resourceGroups || []).map((rg, ri) => (
          <div key={ri} style={{ display: "grid", gridTemplateColumns: "100px 1fr auto", gap: 6, marginBottom: 3 }}>
            <input value={rg.key} placeholder="Purpose" style={{ fontSize: 12, height: 26 }}
              onChange={(e) => {
                const next = (env.resourceGroups || []).slice();
                next[ri] = { ...next[ri], key: e.target.value };
                set("resourceGroups", next);
              }} />
            <input value={rg.name} placeholder="rg-name-env-001" style={{ fontSize: 12, height: 26, fontFamily: "monospace" }}
              onChange={(e) => {
                const next = (env.resourceGroups || []).slice();
                next[ri] = { ...next[ri], name: e.target.value };
                set("resourceGroups", next);
              }} />
            <button onClick={() => set("resourceGroups", (env.resourceGroups || []).filter((_, j) => j !== ri))}
              style={{ fontSize: 11, color: "#dc2626", background: "none", border: "none", cursor: "pointer" }}>✕</button>
          </div>
        ))}
        <button onClick={() => set("resourceGroups", [...(env.resourceGroups || []), { key: "", name: "" }])}
          style={{ fontSize: 11, background: "none", border: "1px dashed #ddd", borderRadius: 6, padding: "3px 10px", color: "#2563eb", cursor: "pointer" }}>
          + Add resource group
        </button>
      </div>

      {/* Settings */}
      <div style={{ marginTop: 12, paddingTop: 10, borderTop: "1px solid #eee" }}>
        <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 6 }}>Settings</div>
        <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, cursor: "pointer" }}>
          <input type="checkbox" checked={env.strict} onChange={(e) => set("strict", e.target.checked)} />
          Enforce strict policies
        </label>
      </div>
    </div>
  );
}

function AddedResourceCard({ res, index, onUpdate, onUpdateParam, onRemove }) {
  const cat = RESOURCE_CATALOG.find((c) => c.id === res.catalogId);

  return (
    <div style={{ border: "1px solid #ddd", borderRadius: 8, padding: "10px 12px", marginBottom: 6 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: cat && cat.params.length ? 6 : 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
          <span style={{ fontSize: 13, fontWeight: 500 }}>{res.name}</span>
          <input
            value={res.instanceName}
            onChange={(e) => onUpdate(index, { instanceName: e.target.value })}
            style={{ fontSize: 11, height: 22, fontFamily: "monospace", width: 100, padding: "0 4px" }}
          />
          <select
            value={res.scope}
            onChange={(e) => onUpdate(index, { scope: e.target.value })}
            style={{
              fontSize: 11, height: 22, borderRadius: 4, border: "none", fontWeight: 500, padding: "0 4px",
              background: res.scope === "platform" ? "#eff6ff" : "#f0fdf4",
              color: res.scope === "platform" ? "#2563eb" : "#16a34a",
            }}
          >
            <option value="platform">Platform</option>
            <option value="spoke">Per-spoke</option>
          </select>
        </div>
        <button onClick={() => onRemove(index)} style={{ fontSize: 11, color: "#dc2626", background: "none", border: "none", cursor: "pointer" }}>
          ✕
        </button>
      </div>

      {cat && cat.params.length > 0 && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
          {cat.params.map((p) => (
            <div key={p.key}>
              <div style={{ fontSize: 11, color: "#888", marginBottom: 2 }}>{p.label}</div>
              <ResourceParamField
                param={p}
                value={res.params[p.key]}
                onChange={(v) => onUpdateParam(index, p.key, v)}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Step7Envs() {
  const { envs, setEnvs, addedResources, setAddedResources } = useWizard();
  const [tab, setTab] = useState("envs");
  const [newEnvName, setNewEnvName] = useState("");
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("All");

  // Env helpers
  function updateEnv(index, updated) {
    const next = envs.slice();
    next[index] = updated;
    setEnvs(next);
  }

  function removeEnv(index) {
    setEnvs(envs.filter((_, i) => i !== index));
  }

  function addEnv() {
    if (!newEnvName) return;
    const nm = newEnvName.toLowerCase().replace(/[^a-z0-9]/g, "");
    if (envs.find((e) => e.name === nm)) return;
    const idx = envs.length + 1;
    setEnvs([
      ...envs,
      {
        name: nm, label: newEnvName, subId: "", cidr: `10.${idx}.0.0/16`, vnetName: `vnet-${nm}-001`, prefix: nm,
        logDays: 90, strict: false,
        subnets: [
          { name: "snet-workload", cidr: `10.${idx}.1.0/24`, delegation: "" },
          { name: "snet-data", cidr: `10.${idx}.2.0/24`, delegation: "" },
          { name: "snet-privateendpoints", cidr: `10.${idx}.3.0/24`, delegation: "" },
        ],
        hubVnetId: "",
        customDnsServers: "",
        resourceGroups: [
          { key: "networking", name: `rg-networking-${nm}-001` },
          { key: "data", name: `rg-data-${nm}-001` },
          { key: "compute", name: `rg-compute-${nm}-001` },
          { key: "security", name: `rg-security-${nm}-001` },
        ],
      },
    ]);
    setNewEnvName("");
  }

  // Resource helpers
  function addResource(catItem) {
    const params = {};
    catItem.params.forEach((p) => (params[p.key] = p.defaultVal));
    const count = addedResources.filter((r) => r.catalogId === catItem.id).length;
    setAddedResources([
      ...addedResources,
      { catalogId: catItem.id, name: catItem.name, scope: catItem.defaultScope, params, instanceName: `${catItem.id}-${count + 1}` },
    ]);
  }

  function updateResource(index, updates) {
    const next = addedResources.slice();
    next[index] = { ...next[index], ...updates };
    setAddedResources(next);
  }

  function updateResourceParam(index, key, value) {
    const next = addedResources.slice();
    next[index] = { ...next[index], params: { ...next[index].params, [key]: value } };
    setAddedResources(next);
  }

  function removeResource(index) {
    setAddedResources(addedResources.filter((_, i) => i !== index));
  }

  // Filtered catalog
  const filtered = RESOURCE_CATALOG.filter((c) => {
    const matchSearch = !search || c.name.toLowerCase().includes(search.toLowerCase()) || c.desc.toLowerCase().includes(search.toLowerCase());
    const matchCat = catFilter === "All" || c.category === catFilter;
    return matchSearch && matchCat;
  });

  return (
    <div>
      <h3 style={{ fontSize: 15, fontWeight: 500, margin: "0 0 4px" }}>Environments & resources</h3>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 4, marginBottom: 12 }}>
        {[
          ["envs", "Environments"],
          ["resources", `Resources${addedResources.length ? ` (${addedResources.length})` : ""}`],
        ].map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            style={{
              fontSize: 12, padding: "5px 14px", borderRadius: 6, cursor: "pointer", fontWeight: 500,
              background: tab === key ? "#2563eb" : "transparent",
              color: tab === key ? "#fff" : "#888",
              border: tab === key ? "none" : "1px solid #ddd",
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Environments tab */}
      {tab === "envs" && (
        <div>
          {envs.map((env, i) => (
            <EnvCard key={env.name} env={env} index={i} total={envs.length} onUpdate={updateEnv} onRemove={removeEnv} />
          ))}
          <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
            <input value={newEnvName} onChange={(e) => setNewEnvName(e.target.value)} placeholder="e.g. staging, uat" style={{ fontSize: 12, height: 30, flex: 1 }} />
            <button onClick={addEnv} style={{ fontSize: 12, background: "none", border: "1px dashed #ddd", borderRadius: 6, padding: "4px 14px", color: "#2563eb", cursor: "pointer" }}>
              + Add
            </button>
          </div>
        </div>
      )}

      {/* Resources tab */}
      {tab === "resources" && (
        <div>
          <p style={{ fontSize: 12, color: "#aaa", margin: "0 0 10px" }}>
            Add resources. Multiple instances allowed. Set scope to Platform (shared) or Per-spoke.
          </p>

          {/* Added resources */}
          {addedResources.length > 0 && (
            <div style={{ marginBottom: 12 }}>
              <div style={{ fontSize: 12, fontWeight: 500, color: "#888", marginBottom: 6 }}>
                Added ({addedResources.length})
              </div>
              {addedResources.map((res, i) => (
                <AddedResourceCard
                  key={i}
                  res={res}
                  index={i}
                  onUpdate={updateResource}
                  onUpdateParam={updateResourceParam}
                  onRemove={removeResource}
                />
              ))}
            </div>
          )}

          {/* Catalog */}
          <div style={{ fontSize: 12, fontWeight: 500, color: "#888", marginBottom: 6 }}>Resource catalog</div>
          <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search..." style={{ fontSize: 12, height: 30, flex: 1 }} />
            <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} style={{ fontSize: 12, height: 30, width: 120 }}>
              <option value="All">All categories</option>
              {getCategories().map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
          <div style={{ maxHeight: 260, overflow: "auto" }}>
            {filtered.map((c) => (
              <div key={c.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 10px", border: "1px solid #ddd", borderRadius: 8, marginBottom: 3 }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <span style={{ fontSize: 13, fontWeight: 500 }}>{c.name}</span>
                    <span style={{ fontSize: 10, color: "#aaa", background: "#f5f5f4", padding: "1px 5px", borderRadius: 3 }}>{c.category}</span>
                    <span style={{
                      fontSize: 10, padding: "1px 5px", borderRadius: 3,
                      background: c.defaultScope === "platform" ? "#eff6ff" : "#f0fdf4",
                      color: c.defaultScope === "platform" ? "#2563eb" : "#16a34a",
                    }}>
                      {c.defaultScope}
                    </span>
                  </div>
                  <div style={{ fontSize: 11, color: "#888" }}>{c.desc}</div>
                </div>
                <button onClick={() => addResource(c)} style={{ fontSize: 11, padding: "3px 10px", borderRadius: 6, background: "none", border: "1px solid #ddd", color: "#2563eb", cursor: "pointer", whiteSpace: "nowrap" }}>
                  + Add
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}