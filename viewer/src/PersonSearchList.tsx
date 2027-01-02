import type { FamilyKnowledgeGraph } from "./graphTypes";

// Person result options list (listbox) shared by pickers + top-bar search.
// Navigation hooks live in listboxHooks.ts.

export function PersonOptions({
  data,
  ids,
  highlight,
  selectedId,
  listId,
  optionId,
  ariaLabel,
  emptyText,
  onPick,
  onHighlight,
}: {
  data: FamilyKnowledgeGraph;
  ids: string[];
  highlight: number;
  selectedId?: string | null;
  listId: string;
  optionId: (personId: string) => string;
  ariaLabel: string;
  emptyText?: string;
  onPick: (id: string) => void;
  onHighlight: (index: number) => void;
}) {
  if (ids.length === 0) {
    return emptyText ? (
      <div role="status" style={{ padding: 8, fontSize: 13, color: "#777" }}>{emptyText}</div>
    ) : null;
  }
  return (
    <ul
      role="listbox"
      id={listId}
      aria-label={ariaLabel}
      style={{ listStyle: "none", margin: 0, padding: 4, overflowY: "auto", maxHeight: 220 }}
    >
      {ids.map((id, i) => {
        const p = data.people[id];
        const gotra = p?.gotra ? data.gotras[p.gotra] : undefined;
        const active = i === highlight;
        return (
          <li
            key={id}
            id={optionId(id)}
            role="option"
            aria-selected={selectedId === id || active}
            onMouseDown={(e) => { e.preventDefault(); onPick(id); }}
            onMouseEnter={() => onHighlight(i)}
            style={{
              padding: "6px 8px",
              cursor: "pointer",
              fontSize: 13,
              display: "flex",
              alignItems: "center",
              gap: 6,
              borderRadius: 6,
              background: active ? "#f3e8c8" : selectedId === id ? "#eef3ff" : "transparent",
            }}
          >
            {gotra && <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: "50%", background: gotra.color, flex: "none" }} />}
            <span>{p?.name || "(unnamed)"}</span>
            {gotra && <span style={{ color: "#888" }}>— {gotra.name}</span>}
          </li>
        );
      })}
    </ul>
  );
}
