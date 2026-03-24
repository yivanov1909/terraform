// ── src/components/ResourceParamField.jsx ──
export function ResourceParamField({ param, value, onChange }) {
  if (param.type === "select") {
    return (
      <select value={value} onChange={(e) => onChange(e.target.value)} style={{ fontSize: 12, height: 28 }}>
        {param.options.map((o) => <option key={o}>{o}</option>)}
      </select>
    );
  }
  if (param.type === "bool") {
    return (
      <label style={{ fontSize: 12, cursor: "pointer", display: "flex", alignItems: "center", gap: 4 }}>
        <input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} />
        {value ? "Yes" : "No"}
      </label>
    );
  }
  if (param.type === "number") {
    return <input type="number" value={value} onChange={(e) => onChange(Number(e.target.value))} style={{ fontSize: 12, height: 28, width: 80 }} />;
  }
  return <input value={value} onChange={(e) => onChange(e.target.value)} style={{ fontSize: 12, height: 28 }} />;
}