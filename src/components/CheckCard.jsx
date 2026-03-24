// ── src/components/CheckCard.jsx ──
export function CheckCard({ checked, onChange, label }) {
  return (
    <label style={{
      display: "flex", gap: 8, alignItems: "center", padding: "8px 10px",
      borderRadius: 8, border: "1px solid #ddd", cursor: "pointer",
      fontSize: 13, fontWeight: 500,
    }}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}