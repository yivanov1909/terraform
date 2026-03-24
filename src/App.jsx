import { WizardProvider, useWizard } from "./context/WizardContext";
import Step0Scope from "./steps/Step0Scope";
import Step1Org from "./steps/Step1Org";
import Step2MgGroups from "./steps/Step2MgGroups";
import Step3Network from "./steps/Step3Network";
import Step4Governance from "./steps/Step4Governance";
import Step5Review from "./steps/Step5Review";
import Step6Subs from "./steps/Step6Subs";
import Step7Envs from "./steps/Step7Envs";
import Step8Modules from "./steps/Step8Modules";
import Step9State from "./steps/Step9State";
import Step10Identity from "./steps/Step10Identity";
import Step11Preview from "./steps/Step11Preview";
import Step12Download from "./steps/Step12Download";

const STEPS = [
  { label: "Scope", phase: 0 },
  { label: "Organization", phase: 0 },
  { label: "Mgmt groups", phase: 1 },
  { label: "Networking", phase: 1 },
  { label: "Governance", phase: 1 },
  { label: "Review", phase: 1 },
  { label: "Subscriptions", phase: 2 },
  { label: "Environments", phase: 2 },
  { label: "Modules", phase: 2 },
  { label: "State", phase: 2 },
  { label: "Identity", phase: 2 },
  { label: "Preview", phase: 2 },
  { label: "Download", phase: 3 },
];

function StepContent() {
  const { step } = useWizard();

  switch (step) {
    case 0: return <Step0Scope />;
    case 1: return <Step1Org />;
    case 2: return <Step2MgGroups />;
    case 3: return <Step3Network />;
    case 4: return <Step4Governance />;
    case 5: return <Step5Review />;
    case 6: return <Step6Subs />;
    case 7: return <Step7Envs />;
    case 8: return <Step8Modules />;
    case 9: return <Step9State />;
    case 10: return <Step10Identity />;
    case 11: return <Step11Preview />;
    case 12: return <Step12Download/>;
    default: return null;
  }
}

function WizardShell() {
  const { step, setStep } = useWizard();
  const total = STEPS.length;
  const current = STEPS[step] || { label: "?", phase: 0 };

  return (
    <div style={{ maxWidth: 680, margin: "0 auto" }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
        <span style={{ fontSize: 17, fontWeight: 500 }}>Azure landing zone accelerator</span>
        <span style={{ fontSize: 11, fontWeight: 500, padding: "2px 8px", borderRadius: 6, background: "#eeedfe", color: "#534ab7" }}>
          AVM Terraform
        </span>
      </div>

      {/* Progress */}
      <div style={{ display: "flex", gap: 3, marginBottom: 4 }}>
        {STEPS.map((_, i) => (
          <div key={i} style={{ flex: 1, height: 3, borderRadius: 2, background: i <= step ? "#2563eb" : "#ddd" }} />
        ))}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "#888", marginBottom: 16 }}>
        <span>Phase {current.phase} — {current.label}</span>
        <span>{step + 1} / {total}</span>
      </div>

      {/* Step content */}
      <div style={{ minHeight: 280 }}>
        <StepContent />
      </div>

      {/* Navigation */}
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 20, paddingTop: 14, borderTop: "1px solid #ddd" }}>
        <button
          onClick={() => setStep(Math.max(0, step - 1))}
          disabled={step === 0}
          style={{
            padding: "8px 20px", fontSize: 14, borderRadius: 8,
            border: "1px solid #ccc", background: "#fff",
            cursor: step === 0 ? "default" : "pointer",
            opacity: step === 0 ? 0.3 : 1,
          }}
        >
          Back
        </button>
        {step < total - 1 ? (
          <button
            onClick={() => setStep(step + 1)}
            style={{
              padding: "8px 20px", fontSize: 14, borderRadius: 8,
              border: "none", background: "#2563eb", color: "#fff",
              cursor: "pointer", fontWeight: 500,
            }}
          >
            {step === 5 ? "Start Phase 2" : step === 11 ? "Generate Repository" : "Next"}
          </button>
        ) : (
          <button disabled style={{ padding: "8px 20px", fontSize: 14, borderRadius: 8, border: "1px solid #ccc", background: "#f5f5f5", opacity: 0.5 }}>
            Phase 3 →
          </button>
        )}
      </div>
    </div>
  );
}

export default function App() {
  return (
    <WizardProvider>
      <WizardShell />
    </WizardProvider>
  );
}