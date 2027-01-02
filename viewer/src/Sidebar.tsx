import { useState } from "react";
import type { Gotra, RegionProfile } from "./graphTypes";
import { GotraCombobox } from "./GotraCombobox";

export function Sidebar({
  search,
  onSearch,
  gotras,
  activeGotras,
  onToggleGotra,
  onAddGotra,
  regionProfile,
  onSetRegionProfile,
  matchCount,
}: {
  search: string;
  onSearch: (v: string) => void;
  gotras: Record<string, Gotra>;
  activeGotras: Set<string>;
  onToggleGotra: (id: string) => void;
  onAddGotra: (name: string, tamil: string | undefined, color: string) => void;
  regionProfile?: RegionProfile;
  onSetRegionProfile: (profile?: RegionProfile) => void;
  matchCount: number;
}) {
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [tamil, setTamil] = useState("");
  const [color, setColor] = useState("#2a78d6");

  function submit() {
    if (!name.trim()) return;
    onAddGotra(name.trim(), tamil.trim() || undefined, color);
    setName("");
    setTamil("");
    setAdding(false);
  }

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
        <label style={{ fontSize: 12, fontWeight: 600 }}>Region profile</label>
        <select
          value={regionProfile ?? "pan-india"}
          onChange={(e) => onSetRegionProfile(e.target.value as RegionProfile)}
          style={{ width: "100%", padding: 6, marginTop: 4 }}
          aria-label="Region profile"
        >
          <option value="south">South India — gothram</option>
          <option value="north">North India — gotra + surname</option>
          <option value="pan-india">Pan-India</option>
        </select>
        <div style={{ fontSize: 11, color: "#777", marginTop: 4 }}>
          {regionProfile === "north"
            ? "Gotra + surname/clan; mother's-gotra (3/4-gotra) checks apply."
            : regionProfile === "south"
              ? "Gothram-led, as in Tamil Nadu practice."
              : "Gotra everywhere; surname and mother's gotra optional."}
        </div>
      </div>
      <div>
        <label style={{ fontSize: 12, fontWeight: 600 }}>Gothram / Gotra filter</label>
        <div style={{ display: "flex", flexDirection: "column", gap: 4, marginTop: 4 }}>
          {Object.entries(gotras).map(([id, g]) => (
            <label key={id} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, cursor: "pointer" }}>
              <input type="checkbox" checked={activeGotras.has(id)} onChange={() => onToggleGotra(id)} />
              <span style={{ width: 10, height: 10, borderRadius: "50%", background: g.color }} />
              {g.name}
            </label>
          ))}
        </div>
        {!adding && (
          <button style={{ marginTop: 6, fontSize: 12 }} onClick={() => setAdding(true)}>
            + Add gothram
          </button>
        )}
        {adding && (
          <div style={{ marginTop: 6, display: "flex", flexDirection: "column", gap: 4 }}>
            <GotraCombobox value={name} onChange={setName} existingNames={Object.values(gotras).map((g) => g.name)} />
            <input
              type="text"
              placeholder="Tamil label (optional)"
              value={tamil}
              onChange={(e) => setTamil(e.target.value)}
              style={{ padding: 4, fontSize: 12 }}
            />
            <input type="color" value={color} onChange={(e) => setColor(e.target.value)} style={{ width: "100%" }} />
            <div style={{ display: "flex", gap: 6 }}>
              <button style={{ fontSize: 12 }} onClick={() => setAdding(false)}>
                Cancel
              </button>
              <button style={{ fontSize: 12 }} onClick={submit} disabled={!name.trim()}>
                Add
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
