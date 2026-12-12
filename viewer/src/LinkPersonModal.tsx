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
  width: 380,
  maxHeight: "70vh",
  display: "flex",
  flexDirection: "column",
  gap: 10,
  boxShadow: "0 4px 24px rgba(0,0,0,0.25)",
};

export type LinkRelation = "spouse" | "parent" | "child";

export function LinkPersonModal({
  data,
  excludePersonId,
  lockedRelation,
  onConfirm,
  onCancel,
}: {
  data: FamilyKnowledgeGraph;
  excludePersonId: string;
  lockedRelation?: LinkRelation;
  onConfirm: (otherId: string, relation: LinkRelation) => void;
  onCancel: () => void;
}) {
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [relation, setRelation] = useState<LinkRelation>(lockedRelation ?? "spouse");

  const results = useMemo(() => {
    const ids = searchPeople(data.people, query).filter((id) => id !== excludePersonId);
    return ids.slice(0, 30);
  }, [data.people, query, excludePersonId]);

  return (
    <div style={modalBackdrop} onClick={onCancel}>
      <div style={modalBox} onClick={(e) => e.stopPropagation()}>
        <h3 style={{ margin: 0 }}>Link to existing person</h3>
        <input
          autoFocus
          type="text"
          placeholder="Search by name…"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setSelectedId(null);
          }}
          style={{ width: "100%", padding: 6 }}
        />
        <div style={{ overflowY: "auto", maxHeight: 220, border: "1px solid #ddd", borderRadius: 4 }}>
          {results.length === 0 && query.trim() && <div style={{ padding: 8, fontSize: 13, color: "#777" }}>No matches</div>}
          {results.map((id) => {
            const p = data.people[id];
            const gotra = p.gotra ? data.gotras[p.gotra] : undefined;
            return (
              <div
                key={id}
                onClick={() => setSelectedId(id)}
                style={{
                  padding: "6px 8px",
                  cursor: "pointer",
                  background: selectedId === id ? "#eef3ff" : "transparent",
                  fontSize: 13,
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                {gotra && <span style={{ width: 8, height: 8, borderRadius: "50%", background: gotra.color }} />}
                {p.name || "(unnamed)"}
                {gotra && <span style={{ color: "#888" }}>— {gotra.name}</span>}
              </div>
            );
          })}
        </div>
        {!lockedRelation && (
          <label style={{ fontSize: 12, fontWeight: 600 }}>
            Relationship
            <select value={relation} onChange={(e) => setRelation(e.target.value as LinkRelation)} style={{ width: "100%", padding: 6, marginTop: 2 }}>
              <option value="spouse">Spouse of selected person</option>
              <option value="parent">Selected person is the parent</option>
              <option value="child">Selected person is the child</option>
            </select>
          </label>
        )}
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 8 }}>
          <button onClick={onCancel}>Cancel</button>
          <button disabled={!selectedId} onClick={() => selectedId && onConfirm(selectedId, relation)}>
            Link
          </button>
        </div>
      </div>
    </div>
  );
}
