import { useMemo, useState } from "react";
import { Modal, ModalCloseButton } from "./ui";
import type { FamilyKnowledgeGraph } from "./graphTypes";
import { searchPeople } from "./peopleSearch";
import { PersonOptions } from "./PersonSearchList";
import { useListboxIds, useListboxNavigation } from "./listboxHooks";



type Mode = "spouse" | "a_parent_of_b" | "b_parent_of_a";

export function PersonPicker({
  data,
  label,
  excludeId,
  selectedId,
  onSelect,
}: {
  data: FamilyKnowledgeGraph;
  label: string;
  excludeId?: string;
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const results = useMemo(() => {
    const ids = searchPeople(data.people, query).filter((id) => id !== excludeId);
    return ids.slice(0, 20);
  }, [data.people, query, excludeId]);
  const { highlight, setHighlight, handleKey } = useListboxNavigation(results.length);
  const { listId, optionId } = useListboxIds();

  return (
    <div>
      <label style={{ fontSize: 12, fontWeight: 600 }}>{label}</label>
      {selectedId ? (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 8px", border: "1px solid #ddd", borderRadius: 4, marginTop: 4 }}>
          <span>{data.people[selectedId]?.name || selectedId}</span>
          <button style={{ fontSize: 11 }} onClick={() => onSelect("")}>
            Change
          </button>
        </div>
      ) : (
        <>
          <input
            type="text"
            role="combobox"
            aria-expanded={results.length > 0}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={highlight >= 0 && results[highlight] ? optionId(results[highlight]) : undefined}
            aria-label={`${label} — search by name`}
            placeholder="Search by name… (↑↓ + Enter)"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setHighlight(-1); }}
            onKeyDown={(e) => handleKey(e, (i) => results[i] && onSelect(results[i]), () => setQuery(""))}
            style={{ width: "100%", padding: 6, marginTop: 4, boxSizing: "border-box" }}
          />
          <div style={{ border: query.trim() ? "1px solid #ddd" : "none", borderRadius: 4, marginTop: 2 }}>
            <PersonOptions
              data={data}
              ids={results}
              highlight={highlight}
              listId={listId}
              optionId={optionId}
              ariaLabel={`${label} matches`}
              emptyText={query.trim() ? `No one matches “${query.trim()}”` : undefined}
              onPick={onSelect}
              onHighlight={setHighlight}
            />
          </div>
        </>
      )}
    </div>
  );
}

export function ConnectPeopleModal({
  data,
  onConfirm,
  onCancel,
}: {
  data: FamilyKnowledgeGraph;
  onConfirm: (personId: string, otherId: string, relation: "spouse" | "parent" | "child") => void;
  onCancel: () => void;
}) {
  const [personA, setPersonA] = useState<string | null>(null);
  const [personB, setPersonB] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>("spouse");

  function confirm() {
    if (!personA || !personB) return;
    if (mode === "spouse") onConfirm(personA, personB, "spouse");
    else if (mode === "a_parent_of_b") onConfirm(personB, personA, "parent");
    else onConfirm(personA, personB, "parent");
  }

  const nameA = personA ? data.people[personA]?.name || personA : "Person A";
  const nameB = personB ? data.people[personB]?.name || personB : "Person B";

  return (
    <Modal label="Connect two existing people" onClose={onCancel}>
        <h3 style={{ margin: 0 }}>Connect two existing people</h3>
        <PersonPicker data={data} label="Person A" excludeId={personB ?? undefined} selectedId={personA} onSelect={(id) => setPersonA(id || null)} />
        <PersonPicker data={data} label="Person B" excludeId={personA ?? undefined} selectedId={personB} onSelect={(id) => setPersonB(id || null)} />
        <label style={{ fontSize: 12, fontWeight: 600 }}>
          Relationship
          <select value={mode} onChange={(e) => setMode(e.target.value as Mode)} style={{ width: "100%", padding: 6, marginTop: 2 }}>
            <option value="spouse">{nameA} is the spouse of {nameB}</option>
            <option value="a_parent_of_b">{nameA} is the parent of {nameB}</option>
            <option value="b_parent_of_a">{nameB} is the parent of {nameA}</option>
          </select>
        </label>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 8 }}>
          <ModalCloseButton onClick={onCancel}>Cancel</ModalCloseButton>
          <button disabled={!personA || !personB} onClick={confirm}>
            Connect
          </button>
        </div>
    </Modal>
  );
}
