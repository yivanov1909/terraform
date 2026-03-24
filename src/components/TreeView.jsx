// ── src/components/TreeView.jsx ──
export function TreeView({ nodes, prefix, depth = 0 }) {
  return nodes.map((n) => {
    const name = n.name.replace("{prefix}", prefix || "alz");
    return (
      <div key={n.id} style={{ marginLeft: depth * 18 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 5, padding: "2px 0", fontSize: 13 }}>
          {depth > 0 && <span style={{ color: "#aaa" }}>└─</span>}
          <span style={{ fontWeight: depth === 0 ? 600 : 400 }}>{name}</span>
        </div>
        {n.children && <TreeView nodes={n.children} prefix={prefix} depth={depth + 1} />}
      </div>
    );
  });
}