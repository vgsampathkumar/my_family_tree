import type { FamilyKnowledgeGraph, Person, Union, Gotra, Edge, CrossFamilyMarriage, NewPersonInput, LayoutMode, StyleSettings, RegionProfile } from "./graphTypes";
import { normalizeGotraName, sameGotra } from "./gotraCatalog";
import { linkProblem } from "./graphIntegrity";

export function createBlankGraph(): FamilyKnowledgeGraph {
  return {
    schema: "family-knowledge-graph/2",
    title: "New Family Tree",
    gotras: {},
    trees: [],
    people: {},
    unions: {},
    edges: [],
    crossFamilyMarriages: [],
  };
}

function cloneGraph(data: FamilyKnowledgeGraph): FamilyKnowledgeGraph {
  return {
    ...data,
    gotras: { ...data.gotras },
    people: { ...data.people },
    unions: { ...data.unions },
    edges: [...data.edges],
    crossFamilyMarriages: [...(data.crossFamilyMarriages ?? [])],
  };
}

// New ids are prefixed "local-" so they can never collide with real
// genealogical-slug ids (e.g. "raghavan_iyer_1") coming from hand-authored
// JSON, and so an un-reconciled new record is obviously identifiable if it
// ever ends up in an export.
export function nextId(data: FamilyKnowledgeGraph, kind: "person" | "union" | "gotra"): string {
  const prefix = `local-${kind}-`;
  const pool = kind === "person" ? data.people : kind === "union" ? data.unions : data.gotras;
  let max = 0;
  for (const id of Object.keys(pool)) {
    if (id.startsWith(prefix)) {
      const n = Number(id.slice(prefix.length));
      if (Number.isFinite(n)) max = Math.max(max, n);
    }
  }
  return `${prefix}${max + 1}`;
}

function slugify(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "") || "gotra";
}

const GOTRA_COLORS = ["#2a78d6", "#c0392b", "#1f6f4a", "#b8860b", "#7d3c98", "#117a8b", "#d35400", "#555555"];

/** Find or create the gotra record for a display name (alias-aware). */
export function ensureGotra(data: FamilyKnowledgeGraph, name: string): { data: FamilyKnowledgeGraph; gotraId: string } {
  const canonical = normalizeGotraName(name);
  for (const [id, g] of Object.entries(data.gotras)) {
    if (sameGotra(g.name, canonical)) return { data, gotraId: id };
  }
  const next = cloneGraph(data);
  let id = slugify(canonical);
  let suffix = 2;
  while (next.gotras[id]) id = `${slugify(canonical)}_${suffix++}`;
  next.gotras[id] = { name: canonical, color: GOTRA_COLORS[Object.keys(next.gotras).length % GOTRA_COLORS.length] };
  return { data: next, gotraId: id };
}

/** Resolve NewPersonInput.gotraName into a gotra id, creating the record. */
function resolvePersonInput(
  data: FamilyKnowledgeGraph,
  person: NewPersonInput,
): { data: FamilyKnowledgeGraph; person: NewPersonInput } {
  const { gotraName, ...rest } = person;
  if (rest.gotra || !gotraName?.trim()) return { data, person: rest };
  const ensured = ensureGotra(data, gotraName);
  return { data: ensured.data, person: { ...rest, gotra: ensured.gotraId } };
}

export function addPerson(data: FamilyKnowledgeGraph, person: NewPersonInput, id?: string): FamilyKnowledgeGraph {
  const resolved = resolvePersonInput(data, person);
  const next = cloneGraph(resolved.data);
  const personId = id ?? nextId(resolved.data, "person");
  next.people[personId] = { ...resolved.person, id: personId };
  return next;
}

function addSpouseEdges(next: FamilyKnowledgeGraph, unionId: string, a: string, b: string) {
  next.edges.push({ from: a, to: b, type: "spouse_of", union: unionId });
}

function maybeTagCrossFamily(next: FamilyKnowledgeGraph, unionId: string, aId: string, bId: string) {
  const a = next.people[aId];
  const b = next.people[bId];
  if (!a || !b) return;
  const differs = (a.gotra && b.gotra && a.gotra !== b.gotra) || (!a.gotra && !b.gotra && a.tree && b.tree && a.tree !== b.tree);
  if (!differs) return;
  const entry: CrossFamilyMarriage = { union: unionId, partners: [aId, bId] };
  next.crossFamilyMarriages = [...(next.crossFamilyMarriages ?? []), entry];
}

export function addSpouse(
  data: FamilyKnowledgeGraph,
  personId: string,
  newPerson: NewPersonInput,
  existingUnionId?: string
): FamilyKnowledgeGraph {
  const resolved = resolvePersonInput(data, newPerson);
  const next = cloneGraph(resolved.data);
  const newPersonId = nextId(resolved.data, "person");
  next.people[newPersonId] = { ...resolved.person, id: newPersonId };

  const unionId = existingUnionId ?? nextId(resolved.data, "union");
  if (existingUnionId && next.unions[existingUnionId]) {
    const union = { ...next.unions[existingUnionId] };
    union.partners = [...(union.partners ?? []), newPersonId];
    next.unions[existingUnionId] = union;
  } else {
    next.unions[unionId] = { id: unionId, partners: [personId, newPersonId], children: [] };
  }
  addSpouseEdges(next, unionId, personId, newPersonId);
  maybeTagCrossFamily(next, unionId, personId, newPersonId);
  return next;
}

export function addChild(data: FamilyKnowledgeGraph, unionId: string, newPerson: NewPersonInput): FamilyKnowledgeGraph {
  const next = cloneGraph(data);
  const union = next.unions[unionId];
  if (!union) throw new Error(`Union ${unionId} not found`);
  const resolved = resolvePersonInput(next, newPerson);
  const withGotra = cloneGraph(resolved.data);
  const newPersonId = nextId(withGotra, "person");
  withGotra.people[newPersonId] = { ...resolved.person, id: newPersonId };
  return finishAddChild(withGotra, unionId, newPersonId);
}

function finishAddChild(next: FamilyKnowledgeGraph, unionId: string, newPersonId: string): FamilyKnowledgeGraph {
  const union = next.unions[unionId];
  next.unions[unionId] = { ...union, children: [...(union.children ?? []), newPersonId] };
  for (const partnerId of union.partners ?? []) {
    next.edges.push({ from: newPersonId, to: partnerId, type: "child_of", union: unionId });
  }
  return next;
}

export function hasParents(data: FamilyKnowledgeGraph, personId: string): boolean {
  return Object.values(data.unions).some((u) => (u.children ?? []).includes(personId));
}

export function addParents(
  data: FamilyKnowledgeGraph,
  personId: string,
  father: NewPersonInput,
  mother: NewPersonInput
): FamilyKnowledgeGraph {
  const rf = resolvePersonInput(data, father);
  const rm = resolvePersonInput(rf.data, mother);
  let next = cloneGraph(rm.data);
  const fatherId = nextId(next, "person");
  next.people[fatherId] = { ...rf.person, id: fatherId };
  const motherId = nextId(next, "person"); // next.people now includes fatherId, so this won't collide
  next.people[motherId] = { ...rm.person, id: motherId };

  const unionId = nextId(next, "union");
  next.unions[unionId] = { id: unionId, partners: [fatherId, motherId], children: [personId] };
  addSpouseEdges(next, unionId, fatherId, motherId);
  next.edges.push({ from: personId, to: fatherId, type: "child_of", union: unionId });
  next.edges.push({ from: personId, to: motherId, type: "child_of", union: unionId });
  maybeTagCrossFamily(next, unionId, fatherId, motherId);
  return next;
}

/** Add one parent (father OR mother) — narration commands add them one at
 * a time ("my father name is …"), unlike ADD_PARENTS which adds both. */
export function addParent(data: FamilyKnowledgeGraph, personId: string, newPerson: NewPersonInput): FamilyKnowledgeGraph {
  const resolved = resolvePersonInput(data, newPerson);
  const next = cloneGraph(resolved.data);
  const parentId = nextId(next, "person");
  next.people[parentId] = { ...resolved.person, id: parentId };
  const existing = Object.values(next.unions).find((u) => (u.children ?? []).includes(personId));
  if (existing) {
    const unionId = Object.keys(next.unions).find((id) => next.unions[id] === existing)!;
    const partners = [...(existing.partners ?? []), parentId];
    next.unions[unionId] = { ...existing, partners };
    for (const partnerId of existing.partners ?? []) addSpouseEdges(next, unionId, partnerId, parentId);
    next.edges.push({ from: personId, to: parentId, type: "child_of", union: unionId });
    maybeTagCrossFamily(next, unionId, parentId, (existing.partners ?? [])[0] ?? parentId);
  } else {
    const unionId = nextId(next, "union");
    next.unions[unionId] = { id: unionId, partners: [parentId], children: [personId] };
    next.edges.push({ from: personId, to: parentId, type: "child_of", union: unionId });
  }
  return next;
}

export function linkExistingSpouse(data: FamilyKnowledgeGraph, personAId: string, personBId: string): FamilyKnowledgeGraph {
  // Graph-link validation: no self-marriage, no duplicate union for a pair.
  if (personAId === personBId || !data.people[personAId] || !data.people[personBId]) return data;
  const already = Object.values(data.unions).some((u) => {
    const ps = u.partners ?? [];
    return ps.includes(personAId) && ps.includes(personBId);
  });
  if (already) return data;
  const next = cloneGraph(data);
  const unionId = nextId(data, "union");
  next.unions[unionId] = { id: unionId, partners: [personAId, personBId], children: [] };
  addSpouseEdges(next, unionId, personAId, personBId);
  maybeTagCrossFamily(next, unionId, personAId, personBId);
  return next;
}

export function linkExistingParentChild(data: FamilyKnowledgeGraph, parentId: string, childId: string): FamilyKnowledgeGraph {
  // Graph-link validation: reject self-links and ancestry cycles, and
  // linking a child who is already a child of this parent's union.
  if (linkProblem(data, parentId, childId)) return data;
  const alreadyChild = Object.values(data.unions).some(
    (u) => (u.partners ?? []).includes(parentId) && (u.children ?? []).includes(childId)
  );
  if (alreadyChild) return data;
  const next = cloneGraph(data);
  const existingUnion = Object.values(next.unions).find((u) => (u.partners ?? []).includes(parentId));
  const unionId = existingUnion?.id ?? nextId(data, "union");
  const partners = existingUnion?.partners ?? [parentId];
  if (existingUnion) {
    next.unions[unionId] = { ...existingUnion, children: [...(existingUnion.children ?? []), childId] };
  } else {
    next.unions[unionId] = { id: unionId, partners: [parentId], children: [childId] };
  }
  // child_of edges must cover every partner in the union, not just the
  // specified parent, so union.children and the edges array stay in sync
  // (addChild() already did this correctly -- this mirrors it).
  for (const p of partners) {
    next.edges.push({ from: childId, to: p, type: "child_of", union: unionId });
  }
  return next;
}

export function updatePerson(data: FamilyKnowledgeGraph, id: string, patch: Partial<Person>): FamilyKnowledgeGraph {
  const next = cloneGraph(data);
  const existing = next.people[id];
  if (!existing) throw new Error(`Person ${id} not found`);
  next.people[id] = { ...existing, ...patch };
  return next;
}

export function updateUnion(data: FamilyKnowledgeGraph, id: string, patch: Partial<Union>): FamilyKnowledgeGraph {
  const next = cloneGraph(data);
  const existing = next.unions[id];
  if (!existing) throw new Error(`Union ${id} not found`);
  next.unions[id] = { ...existing, ...patch };
  return next;
}

export function deletePerson(data: FamilyKnowledgeGraph, id: string): FamilyKnowledgeGraph {
  const next = cloneGraph(data);
  delete next.people[id];
  next.edges = next.edges.filter((e: Edge) => e.from !== id && e.to !== id);

  const emptiedUnionIds: string[] = [];
  for (const [unionId, union] of Object.entries(next.unions)) {
    const partners = (union.partners ?? []).filter((p) => p !== id);
    const children = (union.children ?? []).filter((c) => c !== id);
    if (partners.length === 0 && children.length === 0) {
      emptiedUnionIds.push(unionId);
      continue;
    }
    next.unions[unionId] = { ...union, partners, children };
  }
  for (const unionId of emptiedUnionIds) {
    delete next.unions[unionId];
  }
  next.crossFamilyMarriages = (next.crossFamilyMarriages ?? []).filter((m) => !emptiedUnionIds.includes(m.union));
  return next;
}

export function addGotra(data: FamilyKnowledgeGraph, name: string, tamil: string | undefined, color: string): FamilyKnowledgeGraph {
  const next = cloneGraph(data);
  let id = slugify(name);
  let suffix = 2;
  while (next.gotras[id]) {
    id = `${slugify(name)}_${suffix}`;
    suffix++;
  }
  const gotra: Gotra = { name, color, ...(tamil ? { tamil } : {}) };
  next.gotras[id] = gotra;
  return next;
}

// Identifies "the relationship between this union (if any) and this
// person" rather than a single raw (from,to) edge pair. A visual "child"
// edge in the canvas represents one union->child link, but the underlying
// data can hold up to one child_of record per parent (two parents = two
// Edge records for the same visual line) -- matching by (union, personId)
// and patching every edge that touches personId within that union sidesteps
// that ambiguity instead of forcing the user to pick a specific parent.
export interface EdgeMatch {
  union?: string;
  personId: string;
}

export function updateEdge(
  data: FamilyKnowledgeGraph,
  match: EdgeMatch,
  patch: Partial<Pick<Edge, "relationshipNote" | "adopted">>
): FamilyKnowledgeGraph {
  const next = cloneGraph(data);
  next.edges = next.edges.map((e) =>
    (match.union ?? undefined) === (e.union ?? undefined) && (e.from === match.personId || e.to === match.personId)
      ? { ...e, ...patch }
      : e
  );
  return next;
}

export function setPosition(data: FamilyKnowledgeGraph, nodeId: string, x: number, y: number): FamilyKnowledgeGraph {
  const next = cloneGraph(data);
  next.layoutOverrides = { ...(next.layoutOverrides ?? {}), [nodeId]: { x, y } };
  return next;
}

export function resetLayout(data: FamilyKnowledgeGraph): FamilyKnowledgeGraph {
  const next = cloneGraph(data);
  next.layoutOverrides = {};
  return next;
}

export function setPositions(data: FamilyKnowledgeGraph, positions: Record<string, { x: number; y: number }>): FamilyKnowledgeGraph {
  const next = cloneGraph(data);
  next.layoutOverrides = { ...(next.layoutOverrides ?? {}), ...positions };
  return next;
}

export function setLayoutMode(data: FamilyKnowledgeGraph, mode: LayoutMode): FamilyKnowledgeGraph {
  const next = cloneGraph(data);
  next.layoutMode = mode;
  // Switching the automatic layout preset implies the user wants the fresh
  // preset applied, not a stale manual drag fighting it.
  next.layoutOverrides = {};
  return next;
}

export function updateStyleSettings(data: FamilyKnowledgeGraph, patch: Partial<StyleSettings>): FamilyKnowledgeGraph {
  const next = cloneGraph(data);
  next.styleSettings = { ...(next.styleSettings ?? {}), ...patch };
  return next;
}

export type GraphAction =
  | { type: "LOAD"; data: FamilyKnowledgeGraph }
  | { type: "NEW_BLANK" }
  | { type: "ADD_PERSON"; person: NewPersonInput }
  | { type: "ADD_SPOUSE"; personId: string; newPerson: NewPersonInput; unionId?: string }
  | { type: "ADD_CHILD"; unionId: string; newPerson: NewPersonInput }
  | { type: "ADD_PARENTS"; personId: string; father: NewPersonInput; mother: NewPersonInput }
  | { type: "ADD_PARENT"; personId: string; newPerson: NewPersonInput }
  | { type: "LINK_EXISTING"; relation: "spouse" | "parent" | "child"; personId: string; otherId: string }
  | { type: "UPDATE_PERSON"; id: string; patch: Partial<Person> }
  | { type: "UPDATE_UNION"; id: string; patch: Partial<Union> }
  | { type: "DELETE_PERSON"; id: string }
  | { type: "ADD_GOTRA"; name: string; tamil?: string; color: string }
  | { type: "SET_PERSON_GOTRA"; personId: string; gotraName?: string }
  | { type: "SET_REGION_PROFILE"; regionProfile?: RegionProfile }
  | { type: "UPDATE_EDGE"; match: EdgeMatch; patch: Partial<Pick<Edge, "relationshipNote" | "adopted">> }
  | { type: "SET_POSITION"; nodeId: string; x: number; y: number }
  | { type: "SET_POSITIONS"; positions: Record<string, { x: number; y: number }> }
  | { type: "RESET_LAYOUT" }
  | { type: "SET_LAYOUT_MODE"; mode: LayoutMode }
  | { type: "UPDATE_STYLE_SETTINGS"; patch: Partial<StyleSettings> };

// Actions that change graph topology (and therefore need a layout re-run),
// as opposed to field edits that only touch display data. SET_POSITION is
// deliberately excluded: a drag must not trigger a relayout that would
// immediately overwrite the user's own drag.
export const STRUCTURAL_ACTION_TYPES = new Set<GraphAction["type"]>([
  "LOAD",
  "NEW_BLANK",
  "ADD_PERSON",
  "ADD_SPOUSE",
  "ADD_CHILD",
  "ADD_PARENTS",
  "ADD_PARENT",
  "LINK_EXISTING",
  "DELETE_PERSON",
  "RESET_LAYOUT",
  "SET_LAYOUT_MODE",
]);

export function graphReducer(data: FamilyKnowledgeGraph | null, action: GraphAction): FamilyKnowledgeGraph | null {
  switch (action.type) {
    case "LOAD":
      return action.data;
    case "NEW_BLANK":
      return createBlankGraph();
    case "ADD_PERSON":
      return addPerson(data ?? createBlankGraph(), action.person);
    case "ADD_SPOUSE":
      if (!data) return data;
      return addSpouse(data, action.personId, action.newPerson, action.unionId);
    case "ADD_CHILD":
      if (!data) return data;
      return addChild(data, action.unionId, action.newPerson);
    case "ADD_PARENTS":
      if (!data) return data;
      return addParents(data, action.personId, action.father, action.mother);
    case "ADD_PARENT":
      if (!data) return data;
      return addParent(data, action.personId, action.newPerson);
    case "LINK_EXISTING":
      if (!data) return data;
      if (action.relation === "spouse") return linkExistingSpouse(data, action.personId, action.otherId);
      if (action.relation === "parent") return linkExistingParentChild(data, action.otherId, action.personId);
      return linkExistingParentChild(data, action.personId, action.otherId);
    case "UPDATE_PERSON":
      if (!data) return data;
      return updatePerson(data, action.id, action.patch);
    case "UPDATE_UNION":
      if (!data) return data;
      return updateUnion(data, action.id, action.patch);
    case "DELETE_PERSON":
      if (!data) return data;
      return deletePerson(data, action.id);
    case "ADD_GOTRA":
      if (!data) return data;
      return addGotra(data, action.name, action.tamil, action.color);
    case "SET_PERSON_GOTRA": {
      if (!data) return data;
      if (!action.gotraName?.trim()) return updatePerson(data, action.personId, { gotra: undefined });
      const ensured = ensureGotra(data, action.gotraName);
      return updatePerson(ensured.data, action.personId, { gotra: ensured.gotraId });
    }
    case "SET_REGION_PROFILE": {
      if (!data) return data;
      const next = cloneGraph(data);
      if (action.regionProfile) next.regionProfile = action.regionProfile;
      else delete next.regionProfile;
      return next;
    }
    case "UPDATE_EDGE":
      if (!data) return data;
      return updateEdge(data, action.match, action.patch);
    case "SET_POSITION":
      if (!data) return data;
      return setPosition(data, action.nodeId, action.x, action.y);
    case "RESET_LAYOUT":
      if (!data) return data;
      return resetLayout(data);
    case "SET_POSITIONS":
      if (!data) return data;
      return setPositions(data, action.positions);
    case "SET_LAYOUT_MODE":
      if (!data) return data;
      return setLayoutMode(data, action.mode);
    case "UPDATE_STYLE_SETTINGS":
      if (!data) return data;
      return updateStyleSettings(data, action.patch);
    default:
      return data;
  }
}
