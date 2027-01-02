import { useState } from "react";
import type { Gotra, RegionProfile } from "./graphTypes";
import { GotraCombobox } from "./GotraCombobox";
import { ColorSwatchPicker } from "./ColorSwatchPicker";

export function Sidebar({
  open,
  gotras,
  activeGotras,
  onToggleGotra,
  onAddGotra,
  regionProfile,
  onSetRegionProfile,
}: {
  open: boolean;
  gotras: Record<string, Gotra>;
  activeGotras: Set<string>;
  onToggleGotra: (id: string) => void;
  onAddGotra: (name: string, tamil: string | undefined, color: string) => void;
  regionProfile?: RegionProfile;
  onSetRegionProfile: (profile?: RegionProfile) => void;
}) {
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [tamil, setTamil] = useState("");
  const [color, setColor] = useState("#2563eb");

  function submit() {
    if (!name.trim()) return;
    onAddGotra(name.trim(), tamil.trim() || undefined, color);
    setName("");
    setTamil("");
    setAdding(false);
  }

  return (
    <aside className={`sidebar${open ? "" : " closed"}`} aria-label="Tree filters">
      <div className="sidebar-section">
        <h3>Explore</h3>
        <p className="hint" style={{ marginTop: 0 }}>
          Filter by gothram, or search from the top bar. Click any person to see their family and add relatives.
        </p>
      </div>
      <div className="sidebar-section">
        <label htmlFor="region-profile">Region profile</label>
        <select
          id="region-profile"
          value={regionProfile ?? "pan-india"}
          onChange={(e) => onSetRegionProfile(e.target.value as RegionProfile)}
          aria-label="Region profile"
        >
          <option value="south">South India — gothram</option>
          <option value="north">North India — gotra + surname</option>
          <option value="pan-india">Pan-India</option>
        </select>
        <div className="hint">
          {regionProfile === "north"
            ? "Gotra + surname/clan; mother's-gotra (3/4-gotra) checks apply."
            : regionProfile === "south"
              ? "Gothram-led, as in Tamil Nadu practice."
              : "Gotra everywhere; surname and mother's gotra optional."}
        </div>
      </div>
      <div className="sidebar-section">
        <h3>Gothram / Gotra</h3>
        <div className="gotra-filter">
          {Object.entries(gotras).map(([id, g]) => (
            <label key={id}>
              <input type="checkbox" checked={activeGotras.has(id)} onChange={() => onToggleGotra(id)} />
              <span className="gotra-dot" style={{ background: g.color }} />
              {g.name}
            </label>
          ))}
        </div>
        {!adding && (
          <button className="btn btn-quiet btn-sm" style={{ marginTop: 8 }} onClick={() => setAdding(true)}>
            + Add gothram
          </button>
        )}
        {adding && (
          <div style={{ marginTop: 6, display: "flex", flexDirection: "column", gap: 4 }}>
            <GotraCombobox value={name} onChange={setName} existingNames={Object.values(gotras).map((g) => g.name)} />
            <label htmlFor="gotra-tamil-label" style={{ fontSize: 12, fontWeight: 600 }}>
              Tamil label (optional) — e.g. பரத்வாஜ
            </label>
            <input
              id="gotra-tamil-label"
              type="text"
              placeholder="பரத்வாஜ"
              value={tamil}
              onChange={(e) => setTamil(e.target.value)}
              style={{ padding: 4, fontSize: 12 }}
              aria-describedby="gotra-tamil-hint"
            />
            <span id="gotra-tamil-hint" className="field-hint">
              Shown beside the gothram name for Tamil-speaking family members. Leave blank if unsure.
            </span>
            <ColorSwatchPicker value={color} onChange={setColor} label="Colour" />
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
    </aside>
  );
}
