export const POLICIES = [
  { id: "https", name: "Enforce HTTPS on storage", category: "Security", defaultOn: false,
    scope: "Landing zones", severity: "high", definitionId: "/providers/Microsoft.Authorization/policyDefinitions/404c3081-a854-4457-ae30-26a93ef643f9" },
  { id: "tls", name: "Enforce minimum TLS 1.2", category: "Security", defaultOn: false,
    scope: "Landing zones", severity: "high", definitionId: "/providers/Microsoft.Authorization/policyDefinitions/fe83a0eb-a853-422d-aff8-9de5e35a5e78" },
  { id: "deny_pip", name: "Deny public IPs on NICs", category: "Network", defaultOn: false,
    scope: "Corp", severity: "medium", definitionId: "/providers/Microsoft.Authorization/policyDefinitions/83a86a26-fd1f-447c-b59d-e51f44264114" },
  { id: "deny_rdp", name: "Deny RDP from internet", category: "Network", defaultOn: false,
    scope: "Landing zones", severity: "high", definitionId: "/providers/Microsoft.Authorization/policyDefinitions/e372f825-a257-4fb8-9175-797a8a8627d6" },
  { id: "deny_ssh", name: "Deny SSH from internet", category: "Network", defaultOn: false,
    scope: "Landing zones", severity: "high", definitionId: "/providers/Microsoft.Authorization/policyDefinitions/2c89a2e5-7285-40fe-afe0-ae8654b92fab" },
  { id: "tags", name: "Require tags on resource groups", category: "Governance", defaultOn: false,
    scope: "Platform + Landing zones", severity: "low", definitionId: "/providers/Microsoft.Authorization/policyDefinitions/96670d01-0a4d-4649-9c89-2d3abc0a5025" },
  { id: "locations", name: "Allowed locations for resources", category: "Governance", defaultOn: false,
    scope: "Root", severity: "medium", definitionId: "/providers/Microsoft.Authorization/policyDefinitions/e56962a6-4747-49cd-b67b-bf8b01975c4c" },
  { id: "def_srv", name: "Defender for Servers", category: "Defender", defaultOn: false,
    scope: "Root", severity: "high", definitionId: "/providers/Microsoft.Authorization/policyDefinitions/8e86a5b6-b9bd-49d1-8e21-4bb8a0862222" },
  { id: "def_stor", name: "Defender for Storage", category: "Defender", defaultOn: false,
    scope: "Root", severity: "high", definitionId: "/providers/Microsoft.Authorization/policyDefinitions/cfdc5972-75b3-4418-8ae1-7f5c36839390" },
  { id: "def_sql", name: "Defender for SQL", category: "Defender", defaultOn: false,
    scope: "Root", severity: "high", definitionId: "/providers/Microsoft.Authorization/policyDefinitions/b99b73e7-074b-4089-9395-b7236f094491" },
  { id: "def_kv", name: "Defender for Key Vault", category: "Defender", defaultOn: false,
    scope: "Root", severity: "medium", definitionId: "/providers/Microsoft.Authorization/policyDefinitions/1f725891-01c0-420a-9059-4fa46cb770b7" },
];

export function groupByCategory(policies) {
  const map = {};
  policies.forEach((p) => {
    if (!map[p.category]) map[p.category] = [];
    map[p.category].push(p);
  });
  return map;
}