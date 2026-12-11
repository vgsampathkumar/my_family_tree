import { useState } from "react";
import type { FamilyKnowledgeGraph, Person, Union, Gotra, NewPersonInput } from "./graphTypes";
import { hasParents } from "./graphReducer";
import { PersonFormModal } from "./PersonFormModal";
import { LinkPersonModal, type LinkRelation } from "./LinkPersonModal";

type Selection = { kind: "person"; data: Person } | { kind: "union"; data: Union } | null;

const MODELED_PERSON_KEYS = new Set([
  "id",
  "name",
  "gender",
  "gotra",
  "tree",
  "family",
  "uncertain",
  "deceased",
  "placeholder",
  "aka",
  "aliases",
  "notes",
]);

type Modal = null | "spouse" | "child" | "parentsFather" | "parentsMother" | "link";

export function DetailsPanel({
  data,
  selection,
  gotra,
  onClose,
  onSelectPerson,
  onUpdatePerson,
  onUpdateUnion,
  onAddSpouse,
  onAddChild,
  onAddParents,
  onLinkExisting,
  onDeletePerson,
}: {
  data: FamilyKnowledgeGraph;
  selection: Selection;
  gotra?: Gotra;
  onClose: () => void;
  onSelectPerson: (id: string) => void;
  onUpdatePerson: (id: string, patch: Partial<Person>) => void;
  onUpdateUnion: (id: string, patch: Partial<Union>) => void;
  onAddSpouse: (personId: string, newPerson: NewPersonInput) => void;
  onAddChild: (unionId: string, newPerson: NewPersonInput) => void;
  onAddParents: (personId: string, father: NewPersonInput, mother: NewPersonInput) => void;
  onLinkExisting: (personId: string, otherId: string, relation: LinkRelation) => void;
  onDeletePerson: (id: string) => void;
}) {
  const [modal, setModal] = useState<Modal>(null);
  const [pendingFather, setPendingFather] = useState<NewPersonInput | null>(null);
  const [childUnionId, setChildUnionId] = useState<string | null>(null);

  if (!selection) return null;

  if (selection.kind === "union") {
    const union = selection.data;
    const names = (ids?: string[]) =>
      (ids ?? []).map((id) => (
        <div key={id} style={{ cursor: "pointer", color: "#2a5db0" }} onClick={() => onSelectPerson(id)}>
          {data.people[id]?.name || id}
        </div>
      ));
    return (
      <div style={panelStyle} key={union.id}>
        <button onClick={onClose} style={{ float: "right" }}>
          ✕
        </button>
        <h3 style={{ marginTop: 0 }}>Union</h3>
        <label style={fieldLabel}>
          Basis / notes
          <input
            type="text"
            defaultValue={typeof union.basis === "string" ? union.basis : ""}
            onBlur={(e) => onUpdateUnion(union.id, { basis: e.target.value })}
            style={fieldInput}
          />
        </label>
        <div style={{ fontSize: 12, fontWeight: 600, marginTop: 8 }}>Partners (edit via a person's Actions)</div>
        {names(union.partners)}
        <div style={{ fontSize: 12, fontWeight: 600, marginTop: 8 }}>Children (edit via a person's Actions)</div>
        {names(union.children)}
      </div>
    );
  }

  const person = selection.data;
  const personUnions = Object.values(data.unions).filter((u) => (u.partners ?? []).includes(person.id));
  const otherFields = Object.entries(person).filter(([k]) => !MODELED_PERSON_KEYS.has(k));

  function openAddChild() {
    if (personUnions.length === 1) {
      setChildUnionId(personUnions[0].id);
      setModal("child");
    } else if (personUnions.length > 1) {
      setChildUnionId(personUnions[0].id);
      setModal("child");
    }
  }

  return (
    <div style={panelStyle} key={person.id}>
      <button onClick={onClose} style={{ float: "right" }}>
        ✕
      </button>
      <h3 style={{ marginTop: 0 }}>{person.name || "(unnamed)"}</h3>

      <label style={fieldLabel}>
        Name
        <input
          type="text"
          defaultValue={person.name ?? ""}
          onBlur={(e) => onUpdatePerson(person.id, { name: e.target.value })}
          style={fieldInput}
        />
      </label>
      <label style={fieldLabel}>
        Gender
        <select
          defaultValue={person.gender ?? ""}
          onChange={(e) => onUpdatePerson(person.id, { gender: e.target.value || undefined })}
          style={fieldInput}
        >
          <option value="">— unspecified —</option>
          <option value="male">Male</option>
          <option value="female">Female</option>
          <option value="other">Other</option>
        </select>
      </label>
      <label style={fieldLabel}>
        Gothram
        <select
          defaultValue={person.gotra ?? ""}
          onChange={(e) => onUpdatePerson(person.id, { gotra: e.target.value || undefined })}
          style={fieldInput}
        >
          <option value="">— none —</option>
          {Object.entries(data.gotras).map(([id, g]) => (
            <option key={id} value={id}>
              {g.name}
            </option>
          ))}
        </select>
      </label>
      {gotra && (
        <div style={{ fontSize: 12, color: "#666" }}>
          {gotra.tamil && <span>{gotra.tamil}</span>}
        </div>
      )}
      <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13 }}>
        <input type="checkbox" checked={!!person.uncertain} onChange={(e) => onUpdatePerson(person.id, { uncertain: e.target.checked })} />
        Uncertain
      </label>
      <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13 }}>
        <input type="checkbox" checked={!!person.deceased} onChange={(e) => onUpdatePerson(person.id, { deceased: e.target.checked })} />
        Deceased
      </label>
      <label style={fieldLabel}>
        Also known as (aka)
        <input
          type="text"
          defaultValue={person.aka ?? ""}
          onBlur={(e) => onUpdatePerson(person.id, { aka: e.target.value || undefined })}
          style={fieldInput}
        />
      </label>
      <label style={fieldLabel}>
        Aliases (comma-separated)
        <input
          type="text"
          defaultValue={(person.aliases ?? []).join(", ")}
          onBlur={(e) =>
            onUpdatePerson(person.id, {
              aliases: e.target.value
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean),
            })
          }
          style={fieldInput}
        />
      </label>
      <label style={fieldLabel}>
        Notes
        <textarea
          defaultValue={Array.isArray(person.notes) ? person.notes.join("\n") : person.notes ?? ""}
          onBlur={(e) =>
            onUpdatePerson(person.id, {
              notes: e.target.value.split("\n").filter((l) => l.trim().length > 0),
            })
          }
          style={{ ...fieldInput, minHeight: 60 }}
        />
      </label>

      {otherFields.length > 0 && (
        <details style={{ marginTop: 8 }}>
          <summary style={{ fontSize: 12, fontWeight: 600, cursor: "pointer" }}>Other fields</summary>
          <pre style={{ fontSize: 11, whiteSpace: "pre-wrap", background: "#f7f7f7", padding: 6, borderRadius: 4 }}>
            {otherFields.map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join("\n")}
          </pre>
        </details>
      )}

      <div style={{ fontSize: 12, fontWeight: 600, marginTop: 14 }}>Actions</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 4 }}>
        <button onClick={() => setModal("spouse")}>+ Add Spouse</button>
        <button
          onClick={openAddChild}
          disabled={personUnions.length === 0}
          title={personUnions.length === 0 ? "Add a spouse first" : undefined}
        >
          + Add Child
        </button>
        <button onClick={() => setModal("parentsFather")} disabled={hasParents(data, person.id)} title={hasParents(data, person.id) ? "Already has recorded parents" : undefined}>
          + Add Parents
        </button>
        <button onClick={() => setModal("link")}>Link to Existing Person</button>
        <button onClick={() => onDeletePerson(person.id)} style={{ color: "#c0392b" }}>
          Delete Person
        </button>
      </div>

      {modal === "spouse" && (
        <PersonFormModal
          title={`Add spouse for ${person.name || "this person"}`}
          gotras={data.gotras}
          onCancel={() => setModal(null)}
          onSubmit={(p) => {
            onAddSpouse(person.id, p);
            setModal(null);
          }}
        />
      )}
      {modal === "child" && childUnionId && (
        <PersonFormModal
          title={`Add child of ${person.name || "this person"}`}
          gotras={data.gotras}
          onCancel={() => setModal(null)}
          onSubmit={(p) => {
            onAddChild(childUnionId, p);
            setModal(null);
            setChildUnionId(null);
          }}
        />
      )}
      {modal === "parentsFather" && (
        <PersonFormModal
          title="Add father"
          gotras={data.gotras}
          onCancel={() => setModal(null)}
          onSubmit={(father) => {
            setPendingFather(father);
            setModal("parentsMother");
          }}
        />
      )}
      {modal === "parentsMother" && pendingFather && (
        <PersonFormModal
          title="Add mother"
          gotras={data.gotras}
          onCancel={() => {
            setModal(null);
            setPendingFather(null);
          }}
          onSubmit={(mother) => {
            onAddParents(person.id, pendingFather, mother);
            setModal(null);
            setPendingFather(null);
          }}
        />
      )}
      {modal === "link" && (
        <LinkPersonModal
          data={data}
          excludePersonId={person.id}
          onCancel={() => setModal(null)}
          onConfirm={(otherId, relation) => {
            onLinkExisting(person.id, otherId, relation);
            setModal(null);
          }}
        />
      )}
    </div>
  );
}

const panelStyle = {
  position: "absolute" as const,
  top: 0,
  right: 0,
  width: 320,
  height: "100%",
  background: "#fff",
  borderLeft: "1px solid #ddd",
  padding: 16,
  overflowY: "auto" as const,
  boxShadow: "-2px 0 6px rgba(0,0,0,0.08)",
};

const fieldLabel = { fontSize: 12, fontWeight: 600, display: "block", marginTop: 8 };
const fieldInput = { width: "100%", padding: 6, marginTop: 2, boxSizing: "border-box" as const };
