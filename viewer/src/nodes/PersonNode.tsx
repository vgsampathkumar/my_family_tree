import { Handle, Position } from "@xyflow/react";
import type { Person, Gotra, StyleSettings } from "../graphTypes";

export interface PersonNodeData {
  person: Person;
  gotra?: Gotra;
  styleSettings?: StyleSettings;
}

const SHAPE_RADIUS: Record<NonNullable<StyleSettings["nodeShape"]>, number> = {
  rectangle: 0,
  rounded: 8,
  pill: 999,
};

export function PersonNode({ data, selected }: { data: PersonNodeData; selected: boolean }) {
  const { person, gotra, styleSettings } = data;
  const color = gotra?.color ?? "#888";
  const name = person.name?.trim() || "(unnamed)";
  const borderRadius = SHAPE_RADIUS[styleSettings?.nodeShape ?? "rounded"];
  const fontSize = styleSettings?.nodeFontSize ?? 13;
  const fontColor = styleSettings?.nodeFontColor ?? "#111";

  return (
    <div
      style={{
        border: `2px solid ${selected ? "#111" : color}`,
        borderStyle: person.uncertain ? "dashed" : "solid",
        borderRadius,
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
        <span
          style={{
            fontWeight: 600,
            fontSize,
            color: fontColor,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {name}
        </span>
        {person.uncertain && <span title="Uncertain">❓</span>}
        {person.deceased && <span title="Deceased">🪔</span>}
      </div>
      {gotra && (
        <div style={{ fontSize: Math.max(fontSize - 2, 9), color: "#666" }}>{gotra.name}</div>
      )}
      <Handle type="source" position={Position.Bottom} style={{ visibility: "hidden" }} />
    </div>
  );
}
