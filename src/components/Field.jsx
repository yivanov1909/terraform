
// ── src/components/Field.jsx ──
export function Field({ label, hint, children }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 4 }}>{label}</div>
      {children}
      {hint && <div style={{ fontSize: 11, color: "#888", marginTop: 2 }}>{hint}</div>}
    </div>
  );
}