import { useMemo, useState } from "react";
import { Modal, ModalCloseButton } from "./ui";
import type { FamilyKnowledgeGraph } from "./graphTypes";
import { searchPeople } from "./peopleSearch";
import { PersonOptions } from "./PersonSearchList";
import { useListboxIds, useListboxNavigation } from "./listboxHooks";



export type LinkRelation = "spouse" | "parent" | "child";

export function LinkPersonModal({
  data,
  excludePersonId,
  lockedRelation,
  onConfirm,
  onCancel,
}: {
  data: FamilyKnowledgeGraph;
  excludePersonId: string;
  lockedRelation?: LinkRelation;
  onConfirm: (otherId: string, relation: LinkRelation) => void;
  onCancel: () => void;
}) {
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [relation, setRelation] = useState<LinkRelation>(lockedRelation ?? "spouse");

  const results = useMemo(() => {
    const ids = searchPeople(data.people, query).filter((id) => id !== excludePersonId);
    return ids.slice(0, 30);
  }, [data.people, query, excludePersonId]);
  const { highlight, setHighlight, handleKey } = useListboxNavigation(results.length);
  const { listId, optionId } = useListboxIds();

  return (
    <Modal label="Link an existing person" onClose={onCancel}>
        <h3 style={{ margin: 0 }}>Link to existing person</h3>
        <input
          autoFocus
          type="text"
          role="combobox"
          aria-expanded={results.length > 0}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={highlight >= 0 && results[highlight] ? optionId(results[highlight]) : undefined}
          aria-label="Search by name"
          placeholder="Search by name… (↑↓ + Enter)"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setSelectedId(null);
            setHighlight(-1);
          }}
          onKeyDown={(e) => handleKey(e, (i) => results[i] && setSelectedId(results[i]), () => setQuery(""))}
          style={{ width: "100%", padding: 6 }}
        />
        <div style={{ border: "1px solid #ddd", borderRadius: 4 }}>
          <PersonOptions
            data={data}
            ids={results}
            highlight={highlight}
            selectedId={selectedId}
            listId={listId}
            optionId={optionId}
            ariaLabel="People matching your search"
            emptyText={query.trim() ? `No one matches “${query.trim()}”` : "Start typing a name to search."}
            onPick={setSelectedId}
            onHighlight={setHighlight}
          />
        </div>
        {!lockedRelation && (
          <label style={{ fontSize: 12, fontWeight: 600 }}>
            Relationship
            <select value={relation} onChange={(e) => setRelation(e.target.value as LinkRelation)} style={{ width: "100%", padding: 6, marginTop: 2 }}>
              <option value="spouse">Spouse of selected person</option>
              <option value="parent">Selected person is the parent</option>
              <option value="child">Selected person is the child</option>
            </select>
          </label>
        )}
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 8 }}>
          <ModalCloseButton onClick={onCancel}>Cancel</ModalCloseButton>
          <button disabled={!selectedId} onClick={() => selectedId && onConfirm(selectedId, relation)}>
            Link
          </button>
        </div>
    </Modal>
  );
}
