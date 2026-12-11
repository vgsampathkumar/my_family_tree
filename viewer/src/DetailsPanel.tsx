import type { Person, Union, Gotra } from "./graphTypes";

export function DetailsPanel({
  selection,
  gotra,
  onClose,
}: {
  selection: { kind: "person"; data: Person } | { kind: "union"; data: Union } | null;
  gotra?: Gotra;
  onClose: () => void;
}) {
  if (!selection) return null;

  return (
    <div
      style={{
        position: "absolute",
        top: 0,
        right: 0,
        width: 320,
        height: "100%",
        background: "#fff",
        borderLeft: "1px solid #ddd",
        padding: 16,
        overflowY: "auto",
        boxShadow: "-2px 0 6px rgba(0,0,0,0.08)",
      }}
    >
      <button onClick={onClose} style={{ float: "right" }}>
        ✕
      </button>
      {selection.kind === "person" ? (
        <>
          <h3 style={{ marginTop: 0 }}>{selection.data.name || "(unnamed)"}</h3>
          {gotra && (
            <div style={{ marginBottom: 8 }}>
              <span
                style={{
                  display: "inline-block",
                  width: 10,
                  height: 10,
                  borderRadius: "50%",
                  background: gotra.color,
                  marginRight: 6,
                }}
              />
              {gotra.name} {gotra.tamil && <span>({gotra.tamil})</span>}
            </div>
          )}
        </>
      ) : (
        <h3 style={{ marginTop: 0 }}>Union</h3>
      )}
      <pre style={{ fontSize: 12, whiteSpace: "pre-wrap", background: "#f7f7f7", padding: 8, borderRadius: 4 }}>
        {JSON.stringify(selection.data, null, 2)}
      </pre>
    </div>
  );
}
