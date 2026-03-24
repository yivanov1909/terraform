import { useWizard } from "../context/WizardContext";
import { SCOPE_ITEMS, SCOPE_PRESETS } from "../constants/scopeDefs";

export default function Step0Scope() {
  const { scope, setScope } = useWizard();

  function toggle(key) {
    const item = SCOPE_ITEMS.find((s) => s.key === key);
    const next = { ...scope, [key]: !scope[key] };
    if (item.exclusive && next[key]) {
      next[item.exclusive] = false;
    }
    setScope(next);
  }

  // Group items
  const groups = {};
  SCOPE_ITEMS.forEach((s) => {
    if (!groups[s.group]) groups[s.group] = [];
    groups[s.group].push(s);
  });

  return (
    <div>
      <h3 style={{ fontSize: 15, fontWeight: 500, margin: "0 0 4px" }}>Deployment scope</h3>
      <p style={{ fontSize: 13, color: "#888", margin: "0 0 12px" }}>
        Select components to deploy. Pick a preset or customize.
      </p>

      {/* Presets */}
      <div style={{ display: "flex", gap: 4, marginBottom: 12, flexWrap: "wrap" }}>
        {SCOPE_PRESETS.map((p) => {
          const active = JSON.stringify(scope) === JSON.stringify(p.scope);
          return (
            <button
              key={p.label}
              onClick={() => setScope(p.scope)}
              style={{
                fontSize: 11, padding: "4px 10px", borderRadius: 6, cursor: "pointer",
                background: active ? "#2563eb" : "transparent",
                color: active ? "#fff" : "#888",
                border: active ? "none" : "1px solid #ddd",
                fontWeight: 500,
              }}
            >
              {p.label}
            </button>
          );
        })}
      </div>

      {/* Groups */}
      {Object.entries(groups).map(([group, items]) => (
        <div key={group} style={{ marginBottom: 12 }}>
          <div style={{ fontSize: 11, fontWeight: 500, color: "#aaa", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.5px" }}>
            {group}
          </div>
          {items.map((s) => {
            const disabled = s.exclusive && scope[s.exclusive];
            return (
              <label
                key={s.key}
                style={{
                  display: "flex", gap: 10, padding: "8px 12px", borderRadius: 8,
                  cursor: disabled ? "default" : "pointer", marginBottom: 4,
                  border: scope[s.key] ? "2px solid #93c5fd" : "1px solid #ddd",
                  background: scope[s.key] ? "#eff6ff" : "transparent",
                  opacity: disabled ? 0.4 : 1,
                }}
              >
                <input
                  type="checkbox"
                  checked={scope[s.key]}
                  disabled={disabled}
                  onChange={() => toggle(s.key)}
                  style={{ marginTop: 2 }}
                />
                <div>
                  <div style={{ fontSize: 13, fontWeight: 500 }}>{s.label}</div>
                  <div style={{ fontSize: 11, color: "#888" }}>{s.desc}</div>
                </div>
              </label>
            );
          })}
        </div>
      ))}
    </div>
  );
}