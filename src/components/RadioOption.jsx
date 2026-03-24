// ── src/components/RadioOption.jsx ──
export function RadioOption({ selected, onClick, label, desc }) {
  return (
    <div
      onClick={onClick}
      style={{
        display: "flex", gap: 10, padding: "10px 12px", borderRadius: 8,
        cursor: "pointer", marginBottom: 4,
        border: selected ? "2px solid #93c5fd" : "1px solid #ddd",
        background: selected ? "#eff6ff" : "transparent",
      }}
    >
      <input type="radio" checked={selected} readOnly style={{ marginTop: 2 }} />
      <div>
        <div style={{ fontSize: 14, fontWeight: 500 }}>{label}</div>
        {desc && <div style={{ fontSize: 12, color: "#888", marginTop: 1 }}>{desc}</div>}
      </div>
    </div>
  );
}