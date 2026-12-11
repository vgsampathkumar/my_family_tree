import type { Gotra } from "./graphTypes";

export function Sidebar({
  search,
  onSearch,
  gotras,
  activeGotras,
  onToggleGotra,
  matchCount,
}: {
  search: string;
  onSearch: (v: string) => void;
  gotras: Record<string, Gotra>;
  activeGotras: Set<string>;
  onToggleGotra: (id: string) => void;
  matchCount: number;
}) {
  return (
    <div
      style={{
        width: 220,
        borderRight: "1px solid #ddd",
        padding: 12,
        overflowY: "auto",
        display: "flex",
        flexDirection: "column",
        gap: 12,
      }}
    >
      <div>
        <label style={{ fontSize: 12, fontWeight: 600 }}>Search</label>
        <input
          type="text"
          placeholder="Name, alias..."
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          style={{ width: "100%", padding: 6, marginTop: 4 }}
        />
        {search && <div style={{ fontSize: 12, color: "#666", marginTop: 4 }}>{matchCount} match(es)</div>}
      </div>
      <div>
        <label style={{ fontSize: 12, fontWeight: 600 }}>Gothram filter</label>
        <div style={{ display: "flex", flexDirection: "column", gap: 4, marginTop: 4 }}>
          {Object.entries(gotras).map(([id, g]) => (
            <label key={id} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, cursor: "pointer" }}>
              <input type="checkbox" checked={activeGotras.has(id)} onChange={() => onToggleGotra(id)} />
              <span style={{ width: 10, height: 10, borderRadius: "50%", background: g.color }} />
              {g.name}
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}
