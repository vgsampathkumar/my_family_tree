import type { LayoutMode } from "./graphTypes";

export function Toolbar({
  layoutMode,
  onLayoutModeChange,
  onAddPerson,
  onConnectPeople,
  onToggleStyle,
  onOpenRelationshipFinder,
  onOpenHelp,
  selectedCount,
  onAlign,
}: {
  layoutMode: LayoutMode;
  onLayoutModeChange: (mode: LayoutMode) => void;
  onAddPerson: () => void;
  onConnectPeople: () => void;
  onToggleStyle: () => void;
  onOpenRelationshipFinder: () => void;
  onOpenHelp: () => void;
  selectedCount: number;
  onAlign: (align: "left" | "center" | "right" | "top" | "middle" | "bottom") => void;
}) {
  return (
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
      <button onClick={onOpenHelp} title="How to use this app">
        ? Help
      </button>
      <button onClick={onAddPerson}>+ Add Person</button>
      <button onClick={onConnectPeople}>+ Connect People</button>
      <select value={layoutMode} onChange={(e) => onLayoutModeChange(e.target.value as LayoutMode)} title="Automatic layout preset">
        <option value="vertical">Vertical tree</option>
        <option value="horizontal">Horizontal tree</option>
        <option value="hybrid">Hybrid tree</option>
      </select>
      <button onClick={onToggleStyle}>Style</button>
      <button onClick={onOpenRelationshipFinder}>How are they related?</button>
      {selectedCount >= 2 && (
        <span style={{ display: "flex", gap: 4, marginLeft: 8, alignItems: "center" }}>
          <span style={{ fontSize: 12, color: "#555" }}>{selectedCount} selected:</span>
          <button onClick={() => onAlign("left")} title="Align left">
            ⬅
          </button>
          <button onClick={() => onAlign("center")} title="Align center">
            ↔
          </button>
          <button onClick={() => onAlign("right")} title="Align right">
            ➡
          </button>
          <button onClick={() => onAlign("top")} title="Align top">
            ⬆
          </button>
          <button onClick={() => onAlign("middle")} title="Align middle">
            ↕
          </button>
          <button onClick={() => onAlign("bottom")} title="Align bottom">
            ⬇
          </button>
        </span>
      )}
    </div>
  );
}
