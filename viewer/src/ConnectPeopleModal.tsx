import { useMemo, useState, type CSSProperties } from "react";
import type { FamilyKnowledgeGraph } from "./graphTypes";
import { searchPeople } from "./peopleSearch";

const modalBackdrop: CSSProperties = {
  position: "fixed",
  inset: 0,
  background: "rgba(0,0,0,0.35)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  zIndex: 20,
};

const modalBox: CSSProperties = {
  background: "#fff",
  borderRadius: 8,
  padding: 20,
  width: 420,
  maxHeight: "80vh",
  overflowY: "auto",
  display: "flex",
  flexDirection: "column",
  gap: 10,
  boxShadow: "0 4px 24px rgba(0,0,0,0.25)",
};

type Mode = "spouse" | "a_parent_of_b" | "b_parent_of_a";

export function PersonPicker({
  data,
  label,
  excludeId,
  selectedId,
  onSelect,
}: {
  data: FamilyKnowledgeGraph;
  label: string;
  excludeId?: string;
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const results = useMemo(() => {
    const ids = searchPeople(data.people, query).filter((id) => id !== excludeId);
    return ids.slice(0, 20);
  }, [data.people, query, excludeId]);

  return (
    <div>
      <label style={{ fontSize: 12, fontWeight: 600 }}>{label}</label>
      {selectedId ? (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 8px", border: "1px solid #ddd", borderRadius: 4, marginTop: 4 }}>
          <span>{data.people[selectedId]?.name || selectedId}</span>
          <button style={{ fontSize: 11 }} onClick={() => onSelect("")}>
            Change
          </button>
        </div>
      ) : (
        <>
          <input
            type="text"
            placeholder="Search by name…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{ width: "100%", padding: 6, marginTop: 4, boxSizing: "border-box" }}
          />
          <div style={{ overflowY: "auto", maxHeight: 140, border: results.length ? "1px solid #ddd" : "none", borderRadius: 4 }}>
            {results.map((id) => {
              const p = data.people[id];
              const gotra = p.gotra ? data.gotras[p.gotra] : undefined;
              return (
                <div
                  key={id}
                  onClick={() => onSelect(id)}
                  style={{ padding: "6px 8px", cursor: "pointer", fontSize: 13, display: "flex", alignItems: "center", gap: 6 }}
                >
                  {gotra && <span style={{ width: 8, height: 8, borderRadius: "50%", background: gotra.color }} />}
                  {p.name || "(unnamed)"}
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

export function ConnectPeopleModal({
  data,
  onConfirm,
  onCancel,
}: {
  data: FamilyKnowledgeGraph;
  onConfirm: (personId: string, otherId: string, relation: "spouse" | "parent" | "child") => void;
  onCancel: () => void;
}) {
  const [personA, setPersonA] = useState<string | null>(null);
  const [personB, setPersonB] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>("spouse");

  function confirm() {
    if (!personA || !personB) return;
    if (mode === "spouse") onConfirm(personA, personB, "spouse");
    else if (mode === "a_parent_of_b") onConfirm(personB, personA, "parent");
    else onConfirm(personA, personB, "parent");
  }

  const nameA = personA ? data.people[personA]?.name || personA : "Person A";
  const nameB = personB ? data.people[personB]?.name || personB : "Person B";

  return (
    <div style={modalBackdrop} onClick={onCancel}>
      <div style={modalBox} onClick={(e) => e.stopPropagation()}>
        <h3 style={{ margin: 0 }}>Connect two existing people</h3>
        <PersonPicker data={data} label="Person A" excludeId={personB ?? undefined} selectedId={personA} onSelect={(id) => setPersonA(id || null)} />
        <PersonPicker data={data} label="Person B" excludeId={personA ?? undefined} selectedId={personB} onSelect={(id) => setPersonB(id || null)} />
        <label style={{ fontSize: 12, fontWeight: 600 }}>
          Relationship
          <select value={mode} onChange={(e) => setMode(e.target.value as Mode)} style={{ width: "100%", padding: 6, marginTop: 2 }}>
            <option value="spouse">{nameA} is the spouse of {nameB}</option>
            <option value="a_parent_of_b">{nameA} is the parent of {nameB}</option>
            <option value="b_parent_of_a">{nameB} is the parent of {nameA}</option>
          </select>
        </label>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 8 }}>
          <button onClick={onCancel}>Cancel</button>
          <button disabled={!personA || !personB} onClick={confirm}>
            Connect
          </button>
        </div>
      </div>
    </div>
  );
}
