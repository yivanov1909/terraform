import { createContext, useContext, useState, useEffect } from "react";
import { POLICIES } from "../constants/policies";
import { DEFAULT_SCOPE } from "../constants/scopeDefs";

const Ctx = createContext();
export const useWizard = () => useContext(Ctx);

const STORAGE_KEY = "alz-wizard-state";

function loadSaved() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.warn("Failed to load saved state:", e);
  }
  return null;
}

function initPolicies() {
  const m = {};
  POLICIES.forEach((p) => (m[p.id] = p.defaultOn));
  return m;
}

const DEFAULT_ENVS = [
  {
    name: "dev", label: "Development", subId: "", cidr: "10.1.0.0/16", vnetName: "vnet-dev-001", prefix: "dev",
    logDays: 30, strict: false,
    subnets: [
      { name: "snet-workload", cidr: "10.1.1.0/24", delegation: "" },
      { name: "snet-data", cidr: "10.1.2.0/24", delegation: "" },
      { name: "snet-privateendpoints", cidr: "10.1.3.0/24", delegation: "" },
    ],
    hubVnetId: "",
    resourceGroups: [
      { key: "networking", name: "rg-networking-dev-001" },
      { key: "data", name: "rg-data-dev-001" },
      { key: "compute", name: "rg-compute-dev-001" },
      { key: "security", name: "rg-security-dev-001" },
    ],
  },
  {
    name: "test", label: "Test", subId: "", cidr: "10.2.0.0/16", vnetName: "vnet-test-001", prefix: "test",
    logDays: 90, strict: false,
    subnets: [
      { name: "snet-workload", cidr: "10.2.1.0/24", delegation: "" },
      { name: "snet-data", cidr: "10.2.2.0/24", delegation: "" },
      { name: "snet-privateendpoints", cidr: "10.2.3.0/24", delegation: "" },
    ],
    hubVnetId: "",
    resourceGroups: [
      { key: "networking", name: "rg-networking-test-001" },
      { key: "data", name: "rg-data-test-001" },
      { key: "compute", name: "rg-compute-test-001" },
      { key: "security", name: "rg-security-test-001" },
    ],
  },
  {
    name: "prod", label: "Production", subId: "", cidr: "10.3.0.0/16", vnetName: "vnet-prod-001", prefix: "prod",
    logDays: 365, strict: true,
    subnets: [
      { name: "snet-workload", cidr: "10.3.1.0/24", delegation: "" },
      { name: "snet-data", cidr: "10.3.2.0/24", delegation: "" },
      { name: "snet-privateendpoints", cidr: "10.3.3.0/24", delegation: "" },
    ],
    hubVnetId: "",
    resourceGroups: [
      { key: "networking", name: "rg-networking-prod-001" },
      { key: "data", name: "rg-data-prod-001" },
      { key: "compute", name: "rg-compute-prod-001" },
      { key: "security", name: "rg-security-prod-001" },
    ],
  },
];

export function WizardProvider({ children }) {
  const saved = loadSaved();
  const s = saved || {};

  // Phase 0
  const [step, setStep] = useState(s.step || 0);
  const [scope, setScope] = useState(s.scope || { ...DEFAULT_SCOPE });
  const [org, setOrg] = useState(s.org || "");
  const [prefix, setPrefix] = useState(s.prefix || "alz");
  const [region1, setRegion1] = useState(s.region1 || "westeurope");
  const [region2, setRegion2] = useState(s.region2 || "");
  const [naming, setNaming] = useState(s.naming || "caf");

  // Phase 1
  const [mgTemplate, setMgTemplate] = useState(s.mgTemplate || "default");
  const [hubCidr, setHubCidr] = useState(s.hubCidr || "10.0.0.0/16");
  const [subnets, setSubnets] = useState(s.subnets || [
    { name: "AzureFirewallSubnet", cidr: "10.0.1.0/26" },
    { name: "AzureBastionSubnet", cidr: "10.0.2.0/26" },
    { name: "GatewaySubnet", cidr: "10.0.3.0/27" },
  ]);
  const [firewall, setFirewall] = useState(s.firewall !== undefined ? s.firewall : true);
  const [firewallSku, setFirewallSku] = useState(s.firewallSku || "Standard");
  const [vpnGw, setVpnGw] = useState(s.vpnGw !== undefined ? s.vpnGw : false);
  const [erGw, setErGw] = useState(s.erGw !== undefined ? s.erGw : false);
  const [bastion, setBastion] = useState(s.bastion !== undefined ? s.bastion : true);
  const [ddos, setDdos] = useState(s.ddos !== undefined ? s.ddos : false);
  const [privateDns, setPrivateDns] = useState(s.privateDns !== undefined ? s.privateDns : true);
  const [vwanSku, setVwanSku] = useState(s.vwanSku || "Standard");

  // Private Link
  const [privateEndpointsAuto, setPrivateEndpointsAuto] = useState(s.privateEndpointsAuto !== undefined ? s.privateEndpointsAuto : true);
  const [privateLinkService, setPrivateLinkService] = useState(s.privateLinkService !== undefined ? s.privateLinkService : false);
  const [privateLinkSubnetCidr, setPrivateLinkSubnetCidr] = useState(s.privateLinkSubnetCidr || "10.0.5.0/24");
  const [customPrivateEndpoints, setCustomPrivateEndpoints] = useState(s.customPrivateEndpoints || []);

  // Policies & monitoring
  const [policies, setPolicies] = useState(s.policies || initPolicies());
  const [defenderEmail, setDefenderEmail] = useState(s.defenderEmail || "");
  const [logRetention, setLogRetention] = useState(s.logRetention !== undefined ? s.logRetention : 365);
  const [logEnabled, setLogEnabled] = useState(s.logEnabled !== undefined ? s.logEnabled : true);

  // Phase 2
  const [subMgmt, setSubMgmt] = useState(s.subMgmt || "");
  const [subConn, setSubConn] = useState(s.subConn || "");
  const [subIdent, setSubIdent] = useState(s.subIdent || "");
  const [envs, setEnvs] = useState(s.envs || DEFAULT_ENVS);
  const [addedResources, setAddedResources] = useState(s.addedResources || []);
  const [modVersions, setModVersions] = useState(s.modVersions || {
    alz: "0.12.0", mgmt: "0.4.0", hubnet: "0.8.0",
    vnetgw: "0.6.0", vwan: "0.5.0", pdns: "0.7.0",
  });
  const [alzLibRef, setAlzLibRef] = useState(s.alzLibRef || "2025.02.0");
  const [tfVersion, setTfVersion] = useState(s.tfVersion || ">=1.9.0");
  const [providerVersions, setProviderVersions] = useState(s.providerVersions || {
    azurerm: "~>4.0", azapi: "~>2.3", alz: "~>0.17",
  });
  const [stateRg, setStateRg] = useState(s.stateRg || "rg-terraform-state");
  const [stateName, setStateName] = useState(s.stateName || "stterraformstate");
  const [stateContainer, setStateContainer] = useState(s.stateContainer || "tfstate");
  const [stateKey, setStateKey] = useState(s.stateKey || "platform.tfstate");
  const [wifEnabled, setWifEnabled] = useState(s.wifEnabled !== undefined ? s.wifEnabled : true);
  const [spnName, setSpnName] = useState(s.spnName || "spn-alz-terraform");
  const [adoOrg, setAdoOrg] = useState(s.adoOrg || "");
  const [adoProject, setAdoProject] = useState(s.adoProject || "");
  const [wifIssuer, setWifIssuer] = useState(s.wifIssuer || "");

  // Build the value object
  const value = {
    step, setStep,
    scope, setScope, org, setOrg, prefix, setPrefix,
    region1, setRegion1, region2, setRegion2, naming, setNaming,
    mgTemplate, setMgTemplate,
    hubCidr, setHubCidr, subnets, setSubnets,
    firewall, setFirewall, firewallSku, setFirewallSku,
    vpnGw, setVpnGw, erGw, setErGw,
    bastion, setBastion, ddos, setDdos,
    privateDns, setPrivateDns, vwanSku, setVwanSku,
    privateEndpointsAuto, setPrivateEndpointsAuto,
    privateLinkService, setPrivateLinkService,
    privateLinkSubnetCidr, setPrivateLinkSubnetCidr,
    customPrivateEndpoints, setCustomPrivateEndpoints,
    policies, setPolicies, defenderEmail, setDefenderEmail,
    logRetention, setLogRetention, logEnabled, setLogEnabled,
    subMgmt, setSubMgmt, subConn, setSubConn, subIdent, setSubIdent,
    envs, setEnvs, addedResources, setAddedResources,
    modVersions, setModVersions, alzLibRef, setAlzLibRef,
    tfVersion, setTfVersion, providerVersions, setProviderVersions,
    stateRg, setStateRg, stateName, setStateName,
    stateContainer, setStateContainer, stateKey, setStateKey,
    wifEnabled, setWifEnabled, spnName, setSpnName,
    adoOrg, setAdoOrg, adoProject, setAdoProject, wifIssuer, setWifIssuer,
  };

  // Auto-save every state change to sessionStorage
  useEffect(() => {
    try {
      const toSave = {
        step, scope, org, prefix, region1, region2, naming,
        mgTemplate, hubCidr, subnets, firewall, firewallSku,
        vpnGw, erGw, bastion, ddos, privateDns, vwanSku,
        privateEndpointsAuto, privateLinkService, privateLinkSubnetCidr, customPrivateEndpoints,
        policies, defenderEmail, logRetention, logEnabled,
        subMgmt, subConn, subIdent, envs, addedResources,
        modVersions, alzLibRef, tfVersion, providerVersions,
        stateRg, stateName, stateContainer, stateKey,
        wifEnabled, spnName, adoOrg, adoProject, wifIssuer,
      };
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
    } catch (e) {
      console.warn("Failed to save state:", e);
    }
  });

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}