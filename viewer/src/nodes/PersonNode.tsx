import { Handle, Position } from "@xyflow/react";
import { memo, type CSSProperties } from "react";
import type { Person, Gotra, StyleSettings } from "../graphTypes";

export interface PersonNodeData {
  person: Person;
  gotra?: Gotra;
  styleSettings?: StyleSettings;
}

const SHAPE_RADIUS: Record<NonNullable<StyleSettings["nodeShape"]>, number> = {
  rectangle: 0,
  rounded: 12,
  pill: 999,
};

function initials(name: string): string {
  const parts = name.replace(/[^A-Za-z ]/g, " ").split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

/** Person card (Phase 12): people first, categories second — initials avatar,
 * name hierarchy, gotra as a quiet chip, text badges instead of emoji. */
export const PersonNode = memo(function PersonNode({ data, selected }: { data: PersonNodeData; selected: boolean }) {
  const { person, gotra, styleSettings } = data;
  const color = gotra?.color ?? "#8d7f71";
  const name = person.name?.trim() || "(unnamed)";
  const borderRadius = SHAPE_RADIUS[styleSettings?.nodeShape ?? "rounded"];
  const fontSize = styleSettings?.nodeFontSize ?? 13;

  return (
    <div
      className={`person-card${selected ? " selected" : ""}${person.uncertain ? " uncertain" : ""}${person.placeholder ? " placeholder" : ""}`}
      style={{ ["--gotra" as string]: color, borderRadius } as CSSProperties}
      title={name}
    >
      <Handle type="target" position={Position.Top} style={{ visibility: "hidden" }} />
      <span className="avatar" style={{ background: color }} aria-hidden="true">
        {initials(name)}
      </span>
      <span className="person-main">
        <span className="person-name" style={{ fontSize, color: styleSettings?.nodeFontColor }}>
          {name}
        </span>
        <span className="person-meta">
          {gotra && <span className="gotra-chip">{gotra.name}</span>}
          {person.uncertain && <span className="person-flag flag-uncertain">uncertain</span>}
          {person.deceased && <span className="person-flag flag-deceased">in memory</span>}
        </span>
      </span>
      <Handle type="source" position={Position.Bottom} style={{ visibility: "hidden" }} />
    </div>
  );
});
