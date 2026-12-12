import type { CSSProperties } from "react";

const backdrop: CSSProperties = {
  position: "fixed",
  inset: 0,
  background: "rgba(0,0,0,0.35)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  zIndex: 25,
};

const box: CSSProperties = {
  background: "#fff",
  borderRadius: 8,
  padding: 24,
  width: 480,
  maxHeight: "80vh",
  overflowY: "auto",
  boxShadow: "0 4px 24px rgba(0,0,0,0.25)",
};

export function HelpPanel({ onClose }: { onClose: () => void }) {
  return (
    <div style={backdrop} onClick={onClose}>
      <div style={box} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h3 style={{ margin: 0 }}>How to build a family tree here</h3>
          <button onClick={onClose}>✕</button>
        </div>
        <ol style={{ fontSize: 14, lineHeight: 1.6, paddingLeft: 20 }}>
          <li>
            <strong>Start a new tree or open a file.</strong> "Start a new blank tree" begins from nothing; "Open family
            graph JSON…" loads a file you already have. Nothing is ever uploaded — everything stays in your browser.
          </li>
          <li>
            <strong>Add at least one gothram</strong> using "+ Add gothram" in the left sidebar — every person needs
            one.
          </li>
          <li>
            <strong>Add people.</strong> Use the "+ Add Person" button (top toolbar) at any time to create a new,
            unconnected person — handy for starting a second branch. Or click an existing person, then use the Actions
            in their side panel: "+ Add Spouse", "+ Add Child", "+ Add Parents".
          </li>
          <li>
            <strong>Connect people who already exist</strong> using "+ Connect People" (top toolbar) — pick any two
            people already on the canvas and say how they're related, without creating a new person.
          </li>
          <li>
            <strong>Edit details</strong> by clicking any person — the panel on the right lets you fill in name, dates,
            birth star, and more. Click a relationship *line* between two people to add a note or mark it "adopted".
          </li>
          <li>
            <strong>Arrange the canvas</strong> — drag any node to reposition it (it stays put), pick a layout preset
            (Vertical / Horizontal / Hybrid tree), or select several nodes (Shift+click or drag a box around them) to
            align them. "Reset Layout" clears manual positions and re-lays-out automatically.
          </li>
          <li>
            <strong>Make it yours</strong> with the "Style" button — background color, node shape/colors/fonts, and
            edge colors/arrows.
          </li>
          <li>
            <strong>Curious how two people are related?</strong> Use "How are they related?" — it's computed directly
            from the graph, not a guess.
          </li>
          <li>
            <strong>Save your work.</strong> In Chrome/Edge, a "Save" button writes straight back to your opened file.
            Otherwise, use "Export updated JSON" to download your edits, or export a PNG/JPEG/PDF to print or share.
          </li>
        </ol>
      </div>
    </div>
  );
}
