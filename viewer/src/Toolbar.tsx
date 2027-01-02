import type { LayoutMode } from "./graphTypes";
import { MenuDivider, MenuItem, OverflowMenu } from "./OverflowMenu";

// Simplified toolbar (Phase 10 step 3, from demo friction): three primary
// actions carry the visual weight — Ask, Insights, Add Person — plus a
// quiet Undo. Everything else (connect, relationship finder, layout,
// style, help) is one click away under "More ▾" instead of competing as
// equal-weight buttons that wrapped into a second row. Alignment controls
// stay contextual: they only appear when 2+ nodes are selected.


export function Toolbar({
  layoutMode,
  onLayoutModeChange,
  onAddPerson,
  onConnectPeople,
  onToggleStyle,
  onOpenRelationshipFinder,
  onOpenHelp,
  onOpenAssistant,
  onOpenInsights,
  insightCount,
  onUndo,
  canUndo,
  selectedCount,
  onAlign,
  onNewTree,
  onUploadHandwritten,
  onOpenFile,
}: {
  layoutMode: LayoutMode;
  onLayoutModeChange: (mode: LayoutMode) => void;
  onAddPerson: () => void;
  onConnectPeople: () => void;
  onToggleStyle: () => void;
  onOpenRelationshipFinder: () => void;
  onOpenHelp: () => void;
  onOpenAssistant: () => void;
  onOpenInsights: () => void;
  insightCount: number;
  onUndo: () => void;
  canUndo: boolean;
  selectedCount: number;
  onAlign: (align: "left" | "center" | "right" | "top" | "middle" | "bottom") => void;
  onNewTree: () => void;
  onUploadHandwritten: () => void;
  onOpenFile: () => void;
}) {
  const alignButtons: { align: "left" | "center" | "right" | "top" | "middle" | "bottom"; glyph: string; label: string }[] = [
    { align: "left", glyph: "⬅", label: "Align left" },
    { align: "center", glyph: "↔", label: "Align center" },
    { align: "right", glyph: "➡", label: "Align right" },
    { align: "top", glyph: "⬆", label: "Align top" },
    { align: "middle", glyph: "↕", label: "Align middle" },
    { align: "bottom", glyph: "⬇", label: "Align bottom" },
  ];

  return (
    <div style={{ display: "contents" }}>
      <div style={{ display: "contents" }} role="toolbar" aria-label="Family tree actions">
        <button
          data-tour="ask"
          onClick={onOpenAssistant}
          title="Type or speak: add people, connect relatives, ask how two people are related"
          aria-label="Ask the assistant"
          className="btn btn-primary"
        >
          <span aria-hidden="true">✦</span><span className="btn-label">Ask</span>
        </button>
        <button
          data-tour="insights"
          onClick={onOpenInsights}
          title="Things in this tree that need attention"
          aria-label={insightCount > 0 ? `Insights, ${insightCount} to review` : "Insights"}
          className="btn btn-indigo"
        >
          <span aria-hidden="true">◆</span><span className="btn-label">Insights</span>{insightCount > 0 ? <span className="count">{insightCount}</span> : null}
        </button>
        <button data-tour="add-person" onClick={onAddPerson} aria-label="Add a person" className="btn btn-secondary">
          <span aria-hidden="true">+</span><span className="btn-label">Add</span>
        </button>
        <button
          onClick={onUndo}
          disabled={!canUndo}
          title="Undo the last change"
          aria-label="Undo the last change"
className="btn btn-quiet btn-sm"
        >
          <span aria-hidden="true">↩</span><span className="btn-label">Undo</span>
        </button>
        <OverflowMenu label="More" ariaLabel="More actions" title="Connect people, layout, style, help">
          {(close) => (
            <>
              <MenuItem onClick={() => { close(); onNewTree(); }}>🌱 New tree — start my own</MenuItem>
              <MenuItem onClick={() => { close(); onUploadHandwritten(); }}>📓 Upload handwritten photo</MenuItem>
              <MenuItem onClick={() => { close(); onOpenFile(); }}>📂 Open my saved tree file…</MenuItem>
              <MenuDivider />
              <MenuItem
                onClick={() => {
                  close();
                  onConnectPeople();
                }}
              >
                + Connect People
              </MenuItem>
              <MenuItem
                onClick={() => {
                  close();
                  onOpenRelationshipFinder();
                }}
              >
                How are they related?
              </MenuItem>
              <MenuDivider />
              <label style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 9px", fontSize: 14, color: "#222" }}>
                Layout
                <select
                  value={layoutMode}
                  onChange={(e) => onLayoutModeChange(e.target.value as LayoutMode)}
                  title="Automatic layout preset"
                  aria-label="Automatic layout preset"
                  style={{ flex: 1, padding: "4px 6px", borderRadius: 6, border: "1px solid #ccc" }}
                >
                  <option value="vertical">Vertical tree</option>
                  <option value="horizontal">Horizontal tree</option>
                  <option value="hybrid">Hybrid tree</option>
                </select>
              </label>
              <MenuItem
                onClick={() => {
                  close();
                  onToggleStyle();
                }}
              >
                Style…
              </MenuItem>
              <MenuDivider />
              <MenuItem
                onClick={() => {
                  close();
                  onOpenHelp();
                }}
                title="How to use this app"
              >
                ? Help
              </MenuItem>
            </>
          )}
        </OverflowMenu>
      </div>
      {selectedCount >= 2 && (
        <div style={{ position: "fixed", left: "50%", transform: "translateX(-50%)", bottom: 18, zIndex: 40, display: "flex", gap: 4, alignItems: "center", background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 999, padding: "5px 10px", boxShadow: "var(--shadow)" }} role="toolbar" aria-label="Align selected people">
          <span style={{ fontSize: 12, color: "#555" }}>{selectedCount} selected:</span>
          {alignButtons.map(({ align, glyph, label }) => (
            <button key={align} onClick={() => onAlign(align)} title={label} aria-label={label} className="btn btn-quiet btn-sm">
              {glyph}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
