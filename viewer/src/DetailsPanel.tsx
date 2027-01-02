import { useState } from "react";
import type { FamilyKnowledgeGraph, Person, Union, Gotra, NewPersonInput, Edge } from "./graphTypes";
import { hasParents, type EdgeMatch } from "./graphReducer";
import { PersonFormModal } from "./PersonFormModal";
import { LinkPersonModal, type LinkRelation } from "./LinkPersonModal";
import { GotraCombobox } from "./GotraCombobox";

type Selection =
  | { kind: "person"; data: Person }
  | { kind: "union"; data: Union }
  | { kind: "edge"; match: EdgeMatch; edges: Edge[] }
  | null;

const MODELED_PERSON_KEYS = new Set([
  "id",
  "name",
  "firstName",
  "lastName",
  "gender",
  "gotra",
  "surname",
  "clan",
  "motherGotra",
  "tree",
  "family",
  "uncertain",
  "deceased",
  "placeholder",
  "aka",
  "aliases",
  "notes",
  "dob",
  "birthStar",
  "placeOfBirth",
  "fatherName",
  "motherName",
  "spouseName",
  "numberOfKids",
  "numberOfSons",
  "numberOfDaughters",
]);

type Modal = null | "spouse" | "child" | "parentsFather" | "parentsMother" | "link" | "linkFather" | "linkMother" | "linkSpouse";

export function DetailsPanel({
  data,
  selection,
  gotra,
  onClose,
  onSelectPerson,
  onUpdatePerson,
  onSetPersonGotra,
  onUpdateUnion,
  onUpdateEdge,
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
  onSetPersonGotra: (id: string, gotraName?: string) => void;
  onUpdateUnion: (id: string, patch: Partial<Union>) => void;
  onUpdateEdge: (match: EdgeMatch, patch: Partial<Pick<Edge, "relationshipNote" | "adopted">>) => void;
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

  if (selection.kind === "edge") {
    const { match, edges } = selection;
    const first = edges[0];
    const otherNames = edges
      .map((e) => (e.from === match.personId ? e.to : e.from))
      .filter((id) => id !== match.personId)
      .map((id) => data.people[id]?.name || id);
    return (
      <div style={panelStyle} key={`${match.union ?? "direct"}-${match.personId}`}>
        <button onClick={onClose} style={{ float: "right" }}>
          ✕
        </button>
        <h3 style={{ marginTop: 0 }}>Relationship</h3>
        <div style={{ fontSize: 13, marginBottom: 8 }}>
          <span style={{ cursor: "pointer", color: "#2a5db0" }} onClick={() => onSelectPerson(match.personId)}>
            {data.people[match.personId]?.name || match.personId}
          </span>
          {" ↔ "}
          {otherNames.join(", ") || "(no other party)"}
        </div>
        {edges.length === 0 ? (
          <p style={{ fontSize: 12, color: "#777" }}>No underlying relationship record found.</p>
        ) : (
          <>
            <label style={fieldLabel}>
              Relationship note
              <input
                type="text"
                defaultValue={first?.relationshipNote ?? ""}
                onBlur={(e) => onUpdateEdge(match, { relationshipNote: e.target.value || undefined })}
                style={fieldInput}
              />
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, marginTop: 8 }}>
              <input
                type="checkbox"
                checked={!!first?.adopted}
                onChange={(e) => onUpdateEdge(match, { adopted: e.target.checked || undefined })}
              />
              Adopted
            </label>
          </>
        )}
      </div>
    );
  }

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
    if (personUnions.length >= 1) {
      setChildUnionId(personUnions[0].id);
      setModal("child");
    }
  }

  function toNumberOrUndefined(v: string): number | undefined {
    if (!v.trim()) return undefined;
    const n = Number(v);
    return Number.isFinite(n) ? n : undefined;
  }

  return (
    <div style={panelStyle} key={person.id}>
      <button onClick={onClose} style={{ float: "right" }}>
        ✕
      </button>
      <h3 style={{ marginTop: 0 }}>{person.name || "(unnamed)"}</h3>

      <details open>
        <summary style={{ fontSize: 12, fontWeight: 600, cursor: "pointer" }}>Identity</summary>
        <div style={{ display: "flex", flexDirection: "column", gap: 2, marginTop: 4 }}>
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
            First Name {!person.firstName && <span style={{ color: "#b8860b", fontWeight: 400 }}>(⚠ missing)</span>}
            <input
              type="text"
              defaultValue={person.firstName ?? ""}
              onBlur={(e) => onUpdatePerson(person.id, { firstName: e.target.value || undefined })}
              style={fieldInput}
            />
          </label>
          <label style={fieldLabel}>
            Last Name
            <input
              type="text"
              defaultValue={person.lastName ?? ""}
              onBlur={(e) => onUpdatePerson(person.id, { lastName: e.target.value || undefined })}
              style={fieldInput}
            />
          </label>
          <label style={fieldLabel}>
            Alias
            <input
              type="text"
              defaultValue={person.aka ?? ""}
              onBlur={(e) => onUpdatePerson(person.id, { aka: e.target.value || undefined })}
              style={fieldInput}
            />
          </label>
          <label style={fieldLabel}>
            Gothram / Gotra {!person.gotra && <span style={{ color: "#b8860b", fontWeight: 400 }}>(⚠ missing)</span>}
            <GotraCombobox
              key={person.id + (person.gotra ?? "")}
              value={gotra?.name ?? ""}
              existingNames={Object.values(data.gotras).map((g) => g.name)}
              onChange={(name) => {
                if (name.trim() && name !== gotra?.name) onSetPersonGotra(person.id, name);
              }}
            />
          </label>
          <label style={fieldLabel}>
            Surname / clan
            <input
              type="text"
              defaultValue={person.surname ?? person.clan ?? ""}
              placeholder="Surname is not gotra"
              onBlur={(e) => onUpdatePerson(person.id, { surname: e.target.value.trim() || undefined })}
              style={fieldInput}
            />
          </label>
          <label style={fieldLabel}>
            Mother's gotra
            <GotraCombobox
              key={person.id + (person.motherGotra ?? "")}
              value={person.motherGotra ?? ""}
              existingNames={Object.values(data.gotras).map((g) => g.name)}
              placeholder="Mother's gotra (optional)"
              ariaLabel="Mother's gotra"
              onChange={(name) => {
                if (name !== (person.motherGotra ?? "")) onUpdatePerson(person.id, { motherGotra: name.trim() || undefined });
              }}
            />
          </label>
          {gotra?.tamil && <div style={{ fontSize: 12, color: "#666" }}>{gotra.tamil}</div>}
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
        </div>
      </details>

      <details>
        <summary style={{ fontSize: 12, fontWeight: 600, cursor: "pointer", marginTop: 8 }}>Vital stats</summary>
        <div style={{ display: "flex", flexDirection: "column", gap: 2, marginTop: 4 }}>
          <label style={fieldLabel}>
            Date of birth
            <input
              type="text"
              defaultValue={person.dob ?? ""}
              onBlur={(e) => onUpdatePerson(person.id, { dob: e.target.value || undefined })}
              style={fieldInput}
            />
          </label>
          <label style={fieldLabel}>
            Birth star
            <input
              type="text"
              defaultValue={person.birthStar ?? ""}
              onBlur={(e) => onUpdatePerson(person.id, { birthStar: e.target.value || undefined })}
              style={fieldInput}
            />
          </label>
          <label style={fieldLabel}>
            Place of birth
            <input
              type="text"
              defaultValue={person.placeOfBirth ?? ""}
              onBlur={(e) => onUpdatePerson(person.id, { placeOfBirth: e.target.value || undefined })}
              style={fieldInput}
            />
          </label>
          <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, marginTop: 4 }}>
            <input type="checkbox" checked={!!person.uncertain} onChange={(e) => onUpdatePerson(person.id, { uncertain: e.target.checked })} />
            Uncertain
          </label>
          <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13 }}>
            <input type="checkbox" checked={!!person.deceased} onChange={(e) => onUpdatePerson(person.id, { deceased: e.target.checked })} />
            Deceased
          </label>
        </div>
      </details>

      <details>
        <summary style={{ fontSize: 12, fontWeight: 600, cursor: "pointer", marginTop: 8 }}>Family (unlinked text)</summary>
        <div style={{ display: "flex", flexDirection: "column", gap: 2, marginTop: 4 }}>
          <label style={fieldLabel}>
            Father's name
            <div style={{ display: "flex", gap: 4 }}>
              <input
                key={person.fatherName ?? ""}
                type="text"
                defaultValue={person.fatherName ?? ""}
                onBlur={(e) => onUpdatePerson(person.id, { fatherName: e.target.value || undefined })}
                style={{ ...fieldInput, flex: 1 }}
              />
              <button onClick={() => setModal("linkFather")} style={{ fontSize: 11 }}>
                Link…
              </button>
            </div>
          </label>
          <label style={fieldLabel}>
            Mother's name
            <div style={{ display: "flex", gap: 4 }}>
              <input
                key={person.motherName ?? ""}
                type="text"
                defaultValue={person.motherName ?? ""}
                onBlur={(e) => onUpdatePerson(person.id, { motherName: e.target.value || undefined })}
                style={{ ...fieldInput, flex: 1 }}
              />
              <button onClick={() => setModal("linkMother")} style={{ fontSize: 11 }}>
                Link…
              </button>
            </div>
          </label>
          <label style={fieldLabel}>
            Spouse name
            <div style={{ display: "flex", gap: 4 }}>
              <input
                key={person.spouseName ?? ""}
                type="text"
                defaultValue={person.spouseName ?? ""}
                onBlur={(e) => onUpdatePerson(person.id, { spouseName: e.target.value || undefined })}
                style={{ ...fieldInput, flex: 1 }}
              />
              <button onClick={() => setModal("linkSpouse")} style={{ fontSize: 11 }}>
                Link…
              </button>
            </div>
          </label>
          <label style={fieldLabel}>
            # of kids
            <input
              type="number"
              min={0}
              defaultValue={person.numberOfKids ?? ""}
              onBlur={(e) => onUpdatePerson(person.id, { numberOfKids: toNumberOrUndefined(e.target.value) })}
              style={fieldInput}
            />
          </label>
          <label style={fieldLabel}>
            # of sons
            <input
              type="number"
              min={0}
              defaultValue={person.numberOfSons ?? ""}
              onBlur={(e) => onUpdatePerson(person.id, { numberOfSons: toNumberOrUndefined(e.target.value) })}
              style={fieldInput}
            />
          </label>
          <label style={fieldLabel}>
            # of daughters
            <input
              type="number"
              min={0}
              defaultValue={person.numberOfDaughters ?? ""}
              onBlur={(e) => onUpdatePerson(person.id, { numberOfDaughters: toNumberOrUndefined(e.target.value) })}
              style={fieldInput}
            />
          </label>
        </div>
      </details>

      <details>
        <summary style={{ fontSize: 12, fontWeight: 600, cursor: "pointer", marginTop: 8 }}>Notes</summary>
        <div style={{ display: "flex", flexDirection: "column", gap: 2, marginTop: 4 }}>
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
        </div>
      </details>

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
      {modal === "linkFather" && (
        <LinkPersonModal
          data={data}
          excludePersonId={person.id}
          lockedRelation="parent"
          onCancel={() => setModal(null)}
          onConfirm={(otherId, relation) => {
            onLinkExisting(person.id, otherId, relation);
            onUpdatePerson(person.id, { fatherName: undefined });
            setModal(null);
          }}
        />
      )}
      {modal === "linkMother" && (
        <LinkPersonModal
          data={data}
          excludePersonId={person.id}
          lockedRelation="parent"
          onCancel={() => setModal(null)}
          onConfirm={(otherId, relation) => {
            onLinkExisting(person.id, otherId, relation);
            onUpdatePerson(person.id, { motherName: undefined });
            setModal(null);
          }}
        />
      )}
      {modal === "linkSpouse" && (
        <LinkPersonModal
          data={data}
          excludePersonId={person.id}
          lockedRelation="spouse"
          onCancel={() => setModal(null)}
          onConfirm={(otherId, relation) => {
            onLinkExisting(person.id, otherId, relation);
            onUpdatePerson(person.id, { spouseName: undefined });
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
  width: 340,
  height: "100%",
  background: "#fff",
  borderLeft: "1px solid #ddd",
  padding: 16,
  overflowY: "auto" as const,
  boxShadow: "-2px 0 6px rgba(0,0,0,0.08)",
};

const fieldLabel = { fontSize: 12, fontWeight: 600, display: "block", marginTop: 8 };
const fieldInput = { width: "100%", padding: 6, marginTop: 2, boxSizing: "border-box" as const };
