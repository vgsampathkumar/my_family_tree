import { useState, type CSSProperties } from "react";
import type { FamilyKnowledgeGraph } from "./graphTypes";
import { PersonPicker } from "./ConnectPeopleModal";
import { findRelationship, type RelationshipResult } from "./relationshipFinder";

const panelStyle: CSSProperties = {
  position: "fixed",
  inset: 0,
  background: "rgba(0,0,0,0.35)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  zIndex: 20,
};

const boxStyle: CSSProperties = {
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

export function RelationshipFinderPanel({ data, onClose }: { data: FamilyKnowledgeGraph; onClose: () => void }) {
  const [personA, setPersonA] = useState<string | null>(null);
  const [personB, setPersonB] = useState<string | null>(null);
  const [result, setResult] = useState<RelationshipResult | null>(null);

  function find() {
    if (!personA || !personB) return;
    setResult(findRelationship(data, personA, personB));
  }

  return (
    <div style={panelStyle} onClick={onClose}>
      <div style={boxStyle} onClick={(e) => e.stopPropagation()}>
        <h3 style={{ margin: 0 }}>How are they related?</h3>
        <p style={{ fontSize: 12, color: "#777", margin: 0 }}>
          Computed directly from the graph's spouse/parent-child links — no AI involved. Works well for common
          relations (parent, sibling, grandparent, ...); for anything unusual it shows the full chain of hops instead
          of guessing a single term.
        </p>
        <PersonPicker data={data} label="Person A" excludeId={personB ?? undefined} selectedId={personA} onSelect={(id) => { setPersonA(id || null); setResult(null); }} />
        <PersonPicker data={data} label="Person B" excludeId={personA ?? undefined} selectedId={personB} onSelect={(id) => { setPersonB(id || null); setResult(null); }} />
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
          <button onClick={onClose}>Close</button>
          <button disabled={!personA || !personB} onClick={find}>
            Find relationship
          </button>
        </div>
        {result && (
          <div style={{ borderTop: "1px solid #eee", paddingTop: 10 }}>
            {result.found ? (
              <>
                {result.simpleTerm && <div style={{ fontWeight: 700, fontSize: 15 }}>{result.simpleTerm}{result.tamilTerm ? ` · ${result.tamilTerm}` : ""}</div>}
                <div style={{ fontSize: 12, color: "#555", marginTop: 4 }}>{result.description}</div>
              </>
            ) : (
              <div style={{ fontSize: 12, color: "#c0392b" }}>{result.description}</div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
