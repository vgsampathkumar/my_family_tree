import { Handle, Position } from "@xyflow/react";
import type { Person, Gotra } from "../graphTypes";

export interface PersonNodeData {
  person: Person;
  gotra?: Gotra;
}

export function PersonNode({ data, selected }: { data: PersonNodeData; selected: boolean }) {
  const { person, gotra } = data;
  const color = gotra?.color ?? "#888";
  const name = person.name?.trim() || "(unnamed)";

  return (
    <div
      style={{
        border: `2px solid ${selected ? "#111" : color}`,
        borderStyle: person.uncertain ? "dashed" : "solid",
        borderRadius: 8,
        background: "#fff",
        padding: "6px 10px",
        width: 190,
        boxShadow: selected ? "0 0 0 2px #111" : "0 1px 2px rgba(0,0,0,0.15)",
        opacity: person.placeholder ? 0.5 : 1,
      }}
      title={name}
    >
      <Handle type="target" position={Position.Top} style={{ visibility: "hidden" }} />
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <span style={{ width: 10, height: 10, borderRadius: "50%", background: color, flexShrink: 0 }} />
        <span style={{ fontWeight: 600, fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {name}
        </span>
        {person.uncertain && <span title="Uncertain">❓</span>}
        {person.deceased && <span title="Deceased">🪔</span>}
      </div>
      {gotra && <div style={{ fontSize: 11, color: "#666" }}>{gotra.name}</div>}
      <Handle type="source" position={Position.Bottom} style={{ visibility: "hidden" }} />
    </div>
  );
}
