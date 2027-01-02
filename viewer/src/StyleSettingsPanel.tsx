import type { CSSProperties } from "react";
import type { StyleSettings } from "./graphTypes";

const panelStyle: CSSProperties = {
  position: "absolute",
  top: 12,
  left: 12,
  zIndex: 6,
  background: "var(--surface)",
  border: "1px solid var(--border)",
  borderRadius: 14,
  padding: 12,
  width: 240,
  boxShadow: "var(--shadow-lg)",
  display: "flex",
  flexDirection: "column",
  gap: 8,
};

const fieldLabel: CSSProperties = { fontSize: 11, fontWeight: 600, display: "block" };
const fieldInput: CSSProperties = { width: "100%", padding: 4, marginTop: 2, boxSizing: "border-box" };

export function StyleSettingsPanel({
  settings,
  onChange,
  onClose,
}: {
  settings: StyleSettings;
  onChange: (patch: Partial<StyleSettings>) => void;
  onClose: () => void;
}) {
  return (
    <div style={panelStyle}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <strong style={{ fontFamily: "var(--font-display)", fontSize: 16, color: "var(--maroon-900)" }}>Canvas style</strong>
        <button className="icon-btn" onClick={onClose} aria-label="Close style settings">×</button>
      </div>
      <label style={fieldLabel}>
        Background color
        <input
          type="color"
          value={settings.backgroundColor ?? "#ffffff"}
          onChange={(e) => onChange({ backgroundColor: e.target.value })}
          style={{ ...fieldInput, height: 28 }}
        />
      </label>
      <label style={fieldLabel}>
        Node shape
        <select
          value={settings.nodeShape ?? "rounded"}
          onChange={(e) => onChange({ nodeShape: e.target.value as StyleSettings["nodeShape"] })}
          style={fieldInput}
        >
          <option value="rounded">Rounded</option>
          <option value="rectangle">Rectangle</option>
          <option value="pill">Pill</option>
        </select>
      </label>
      <label style={fieldLabel}>
        Node font size
        <input
          type="number"
          min={9}
          max={24}
          value={settings.nodeFontSize ?? 13}
          onChange={(e) => onChange({ nodeFontSize: Number(e.target.value) || undefined })}
          style={fieldInput}
        />
      </label>
      <label style={fieldLabel}>
        Node font color
        <input
          type="color"
          value={settings.nodeFontColor ?? "#111111"}
          onChange={(e) => onChange({ nodeFontColor: e.target.value })}
          style={{ ...fieldInput, height: 28 }}
        />
      </label>
      <label style={fieldLabel}>
        Edge color
        <input
          type="color"
          value={settings.edgeColor ?? "#999999"}
          onChange={(e) => onChange({ edgeColor: e.target.value })}
          style={{ ...fieldInput, height: 28 }}
        />
      </label>
      <label style={fieldLabel}>
        Edge arrow
        <select
          value={settings.edgeArrow ?? "none"}
          onChange={(e) => onChange({ edgeArrow: e.target.value as StyleSettings["edgeArrow"] })}
          style={fieldInput}
        >
          <option value="none">None</option>
          <option value="arrow">Open arrow</option>
          <option value="arrowclosed">Closed arrow</option>
        </select>
      </label>
    </div>
  );
}
