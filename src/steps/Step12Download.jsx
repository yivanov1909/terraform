import { useState } from "react";
import JSZip from "jszip";
import { saveAs } from "file-saver";
import { useWizard } from "../context/WizardContext";
import { genPlatformTfvars } from "../generators/genPlatformTfvars";
import { genEnvTfvars } from "../generators/genEnvTfvars";
import { genBackendTf } from "../generators/genBackendTf";
import { genNetworkingTf, genPrivateEndpointsTf, genMonitoringTf, genVariablesTf, genOutputsTf } from "../generators/genTfFiles";
import { genAllResourceTf } from "../generators/genAutoTf";
import { genPipeline, genReadme, genRunbook, genModuleDeps, genGitignore, genEditorconfig, genTfVersion, genMainTf } from "../generators/genRepoFiles";

export default function Step12Download() {
  const state = useWizard();
  const { envs, prefix, org, scope, addedResources } = state;

  // Build file list
  const files = [];

  // Main (MG/policy only)
  if (scope.mgmtGroups) {
    files.push({ name: "main.tf", content: genMainTf(state) });
  }

  // Networking (VNet, subnets, peering, NSGs, firewall, bastion)
  const netTf = genNetworkingTf(state);
  if (netTf) files.push({ name: "networking.tf", content: netTf });

  // Auto-generated resource .tf files by category
  const resourceFiles = genAllResourceTf(addedResources);
  resourceFiles.forEach((f) => files.push(f));

  // Private endpoints
  const peTf = genPrivateEndpointsTf(state);
  if (peTf) files.push({ name: "privateendpoints.tf", content: peTf });

  // Monitoring
  const monTf = genMonitoringTf(state);
  if (monTf) files.push({ name: "monitoring.tf", content: monTf });

  // Variables, outputs, backend
  files.push({ name: "variables.tf", content: genVariablesTf(state) });
  files.push({ name: "outputs.tf", content: genOutputsTf(state) });
  files.push({ name: "backend.tf", content: genBackendTf(state) });

  // Tfvars
  files.push({ name: "platform-landing-zone.tfvars", content: genPlatformTfvars(state) });
  envs.forEach((e) => {
    files.push({ name: `${e.name}.tfvars`, content: genEnvTfvars(e, state) });
  });

  // CI/CD and docs
  files.push({ name: "azure-pipelines.yml", content: genPipeline(state) });
  files.push({ name: "README.md", content: genReadme(state) });
  files.push({ name: "docs/deployment-runbook.md", content: genRunbook(state) });
  files.push({ name: "docs/module-dependencies.md", content: genModuleDeps(state) });
  files.push({ name: ".gitignore", content: genGitignore() });
  files.push({ name: ".editorconfig", content: genEditorconfig() });
  files.push({ name: ".terraform-version", content: genTfVersion(state) });

  const [activeFile, setActiveFile] = useState(files[0].name);
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const currentContent = files.find((f) => f.name === activeFile)?.content || "";

  async function downloadZip() {
    setDownloading(true);
    const zip = new JSZip();
    files.forEach((f) => {
      if (f.name.includes("/")) {
        const parts = f.name.split("/");
        const folder = zip.folder(parts[0]);
        folder.file(parts[1], f.content);
      } else {
        zip.file(f.name, f.content);
      }
    });
    const blob = await zip.generateAsync({ type: "blob" });
    saveAs(blob, `${prefix || "alz"}-landing-zone.zip`);
    setDownloading(false);
  }

  function copyFile() {
    navigator.clipboard.writeText(currentContent).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  return (
    <div>
      <h3 style={{ fontSize: 15, fontWeight: 500, margin: "0 0 4px" }}>Generated repository</h3>
      <p style={{ fontSize: 13, color: "#888", margin: "0 0 12px" }}>
        {files.length} files ready. Preview each file or download everything as .zip.
      </p>

      {/* Download button */}
      <button
        onClick={downloadZip}
        disabled={downloading}
        style={{
          width: "100%", padding: "10px", fontSize: 14, fontWeight: 500,
          borderRadius: 8, border: "none", cursor: "pointer",
          background: "#2563eb", color: "#fff", marginBottom: 16,
          opacity: downloading ? 0.7 : 1,
        }}
      >
        {downloading ? "Generating..." : `Download ${prefix || "alz"}-landing-zone.zip`}
      </button>

      {/* File tabs */}
      <div style={{ display: "flex", gap: 3, marginBottom: 8, flexWrap: "wrap" }}>
        {files.map((f) => (
          <button
            key={f.name}
            onClick={() => setActiveFile(f.name)}
            style={{
              fontSize: 10, padding: "3px 8px", borderRadius: 4, cursor: "pointer",
              fontFamily: "monospace",
              background: activeFile === f.name ? "#2563eb" : "transparent",
              color: activeFile === f.name ? "#fff" : "#888",
              border: activeFile === f.name ? "none" : "1px solid #ddd",
            }}
          >
            {f.name}
          </button>
        ))}
      </div>

      {/* File content */}
      <div style={{ position: "relative" }}>
        <button
          onClick={copyFile}
          style={{
            position: "absolute", top: 8, right: 8, fontSize: 11,
            padding: "3px 10px", borderRadius: 4, cursor: "pointer",
            background: copied ? "#16a34a" : "#fff",
            color: copied ? "#fff" : "#2563eb",
            border: copied ? "none" : "1px solid #ddd",
            zIndex: 1,
          }}
        >
          {copied ? "Copied!" : "Copy"}
        </button>
        <div style={{
          background: "#f5f5f4", borderRadius: 10, padding: "12px 16px",
          maxHeight: 380, overflow: "auto",
        }}>
          <pre style={{
            fontFamily: "monospace", fontSize: 11, whiteSpace: "pre-wrap",
            margin: 0, lineHeight: 1.6,
          }}>
            {currentContent}
          </pre>
        </div>
      </div>

      {/* Summary */}
      <div style={{
        marginTop: 12, padding: "10px 14px", borderRadius: 8,
        background: "#f0fdf4", fontSize: 13, color: "#16a34a",
      }}>
        Repository for <strong>{org || prefix}</strong> is ready.
        Contains {files.length} files including Terraform code, CI/CD pipeline, and documentation.
      </div>
    </div>
  );
}