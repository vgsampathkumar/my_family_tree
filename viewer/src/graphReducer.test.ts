import { describe, expect, it } from "vitest";
import {
  addChild,
  addGotra,
  addParents,
  addPerson,
  addSpouse,
  createBlankGraph,
  deletePerson,
  graphReducer,
  hasParents,
  linkExistingParentChild,
  linkExistingSpouse,
  nextId,
  resetLayout,
  setLayoutMode,
  setPosition,
  setPositions,
  STRUCTURAL_ACTION_TYPES,
  updateEdge,
  updatePerson,
  updateStyleSettings,
  updateUnion,
} from "./graphReducer";
import { findIntegrityIssues } from "./graphIntegrity";
import { makeFamily, makeGraph, person } from "./__tests__/fixtures";

describe("createBlankGraph / nextId", () => {
  it("creates an empty graph with the current schema", () => {
    const g = createBlankGraph();
    expect(g.schema).toBe("family-knowledge-graph/2");
    expect(g.people).toEqual({});
    expect(g.unions).toEqual({});
    expect(g.edges).toEqual([]);
  });

  it("generates local- ids that never collide with hand-authored ids", () => {
    const g = makeGraph({ people: { raghavan_iyer_1: person("raghavan_iyer_1") } });
    expect(nextId(g, "person")).toBe("local-person-1");
  });

  it("continues after the highest existing local id, per kind", () => {
    const g = makeGraph({
      people: { "local-person-3": person("local-person-3"), "local-person-7": person("local-person-7") },
      unions: { "local-union-2": { id: "local-union-2" } },
    });
    expect(nextId(g, "person")).toBe("local-person-8");
    expect(nextId(g, "union")).toBe("local-union-3");
    expect(nextId(g, "gotra")).toBe("local-gotra-1");
  });
});

describe("addPerson", () => {
  it("adds a person with a generated id without mutating the input", () => {
    const g = createBlankGraph();
    const next = addPerson(g, { name: "New Person", gotra: "bharadwaja" });
    expect(next.people["local-person-1"]).toMatchObject({ id: "local-person-1", name: "New Person" });
    expect(g.people).toEqual({});
  });

  it("honours an explicit id", () => {
    const next = addPerson(createBlankGraph(), { name: "X" }, "custom-id");
    expect(next.people["custom-id"].name).toBe("X");
  });
});

describe("addSpouse + cross-family auto-tag", () => {
  it("creates a union and spouse edge", () => {
    const g = makeGraph({ people: { a: person("a", { gotra: "bharadwaja" }) } });
    const next = addSpouse(g, "a", { name: "Spouse", gotra: "bharadwaja" });
    const union = Object.values(next.unions)[0];
    expect(union.partners).toEqual(["a", "local-person-1"]);
    expect(next.edges).toContainEqual({ from: "a", to: "local-person-1", type: "spouse_of", union: union.id });
    expect(findIntegrityIssues(next)).toEqual([]);
  });

  it("auto-tags a cross-gothram marriage", () => {
    const g = makeGraph({ people: { a: person("a", { gotra: "bharadwaja" }) } });
    const next = addSpouse(g, "a", { name: "Spouse", gotra: "kashyapa" });
    expect(next.crossFamilyMarriages).toHaveLength(1);
    expect(next.crossFamilyMarriages![0].partners).toEqual(["a", "local-person-1"]);
  });

  it("does not tag a same-gothram marriage", () => {
    const g = makeGraph({ people: { a: person("a", { gotra: "bharadwaja" }) } });
    const next = addSpouse(g, "a", { name: "Spouse", gotra: "bharadwaja" });
    expect(next.crossFamilyMarriages).toEqual([]);
  });

  it("falls back to tree comparison when neither partner has a gothram", () => {
    const g = makeGraph({ people: { a: person("a", { tree: "tree-a" }) } });
    // NewPersonInput has no tree field, so link two existing people instead.
    const g2 = { ...g, people: { ...g.people, b: person("b", { tree: "tree-b" }) } };
    expect(linkExistingSpouse(g2, "a", "b").crossFamilyMarriages).toHaveLength(1);
    const g3 = { ...g, people: { ...g.people, b: person("b", { tree: "tree-a" }) } };
    expect(linkExistingSpouse(g3, "a", "b").crossFamilyMarriages).toEqual([]);
  });

  it("appends to an existing union when one is given (second spouse)", () => {
    const g = makeFamily();
    const next = addSpouse(g, "dad", { name: "Second Spouse" }, "u-parents");
    expect(next.unions["u-parents"].partners).toContain("local-person-1");
    expect(Object.keys(next.unions)).toHaveLength(3);
  });
});

describe("addChild / addParents / hasParents", () => {
  it("adds child_of edges to both partners and registers the child on the union", () => {
    const next = addChild(makeFamily(), "u-kid", { name: "Grandkid" });
    const childId = "local-person-1";
    expect(next.unions["u-kid"].children).toEqual([childId]);
    expect(next.edges.filter((e) => e.from === childId && e.type === "child_of")).toHaveLength(2);
    expect(hasParents(next, childId)).toBe(true);
    expect(findIntegrityIssues(next)).toEqual([]);
  });

  it("throws for a missing union", () => {
    expect(() => addChild(makeFamily(), "nope", { name: "X" })).toThrow(/not found/);
  });

  it("addParents creates two distinct parents, their union, and both child edges", () => {
    const g = makeGraph({ people: { kid: person("kid") } });
    const next = addParents(g, "kid", { name: "Father", gotra: "bharadwaja" }, { name: "Mother", gotra: "kashyapa" });
    const union = Object.values(next.unions)[0];
    expect(union.partners).toHaveLength(2);
    expect(new Set(union.partners).size).toBe(2);
    expect(union.children).toEqual(["kid"]);
    expect(next.edges.filter((e) => e.from === "kid" && e.type === "child_of")).toHaveLength(2);
    expect(next.crossFamilyMarriages).toHaveLength(1);
    expect(hasParents(next, "kid")).toBe(true);
    expect(hasParents(g, "kid")).toBe(false);
  });
});

describe("linkExistingParentChild", () => {
  it("reuses the parent's existing union and edges to every partner", () => {
    const g = makeFamily();
    const withOrphan = { ...g, people: { ...g.people, orphan: person("orphan") } };
    const next = linkExistingParentChild(withOrphan, "dad", "orphan");
    expect(next.unions["u-parents"].children).toContain("orphan");
    const targets = next.edges.filter((e) => e.from === "orphan").map((e) => e.to).sort();
    expect(targets).toEqual(["dad", "mom"]);
  });

  it("creates a single-partner union when the parent has none", () => {
    const g = makeGraph({ people: { p: person("p"), c: person("c") } });
    const next = linkExistingParentChild(g, "p", "c");
    const union = Object.values(next.unions)[0];
    expect(union.partners).toEqual(["p"]);
    expect(union.children).toEqual(["c"]);
    expect(next.edges).toEqual([{ from: "c", to: "p", type: "child_of", union: union.id }]);
  });
});

describe("updatePerson / updateUnion", () => {
  it("patches fields and preserves the rest", () => {
    const next = updatePerson(makeFamily(), "kid", { aka: "Kittu" });
    expect(next.people.kid).toMatchObject({ name: "Kid", aka: "Kittu" });
  });

  it("throws for missing records", () => {
    expect(() => updatePerson(makeFamily(), "ghost", {})).toThrow(/not found/);
    expect(() => updateUnion(makeFamily(), "ghost", {})).toThrow(/not found/);
  });
});

describe("deletePerson cascade", () => {
  it("removes the person, their edges, and union memberships", () => {
    const next = deletePerson(makeFamily(), "kid");
    expect(next.people.kid).toBeUndefined();
    expect(next.edges.some((e) => e.from === "kid" || e.to === "kid")).toBe(false);
    expect(next.unions["u-parents"].children).toEqual(["sib"]);
    // u-kid keeps the surviving partner, so the union itself stays.
    expect(next.unions["u-kid"].partners).toEqual(["kidSpouse"]);
    expect(findIntegrityIssues(next)).toEqual([]);
  });

  it("deletes a union left completely empty and its cross-family tag", () => {
    let g = makeGraph({
      people: { a: person("a", { gotra: "bharadwaja" }), b: person("b", { gotra: "kashyapa" }) },
    });
    g = linkExistingSpouse(g, "a", "b");
    expect(g.crossFamilyMarriages).toHaveLength(1);
    g = deletePerson(g, "a");
    expect(Object.keys(g.unions)).toHaveLength(1); // partner b remains
    g = deletePerson(g, "b");
    expect(g.unions).toEqual({});
    expect(g.crossFamilyMarriages).toEqual([]);
    expect(g.edges).toEqual([]);
  });

  it("does not mutate the input graph", () => {
    const g = makeFamily();
    deletePerson(g, "kid");
    expect(g.people.kid).toBeDefined();
    expect(g.unions["u-parents"].children).toEqual(["kid", "sib"]);
  });
});

describe("addGotra", () => {
  it("slugifies the name and keeps the Tamil label", () => {
    const next = addGotra(createBlankGraph(), "Srivatsa Gotra", "ஸ்ரீவத்ஸ", "#123456");
    expect(next.gotras.srivatsa_gotra).toEqual({ name: "Srivatsa Gotra", tamil: "ஸ்ரீவத்ஸ", color: "#123456" });
  });

  it("suffixes on slug collision and omits an absent Tamil label", () => {
    let g = addGotra(createBlankGraph(), "Kausika", undefined, "#111111");
    g = addGotra(g, "Kausika", undefined, "#222222");
    expect(Object.keys(g.gotras).sort()).toEqual(["kausika", "kausika_2"]);
    expect(g.gotras.kausika).not.toHaveProperty("tamil");
  });
});

describe("updateEdge", () => {
  it("patches every edge of that person within the union (both parents)", () => {
    const next = updateEdge(makeFamily(), { union: "u-parents", personId: "kid" }, { adopted: true });
    const kidEdges = next.edges.filter((e) => e.from === "kid" && e.union === "u-parents");
    expect(kidEdges).toHaveLength(2);
    expect(kidEdges.every((e) => e.adopted)).toBe(true);
    // Sibling's edges in the same union are untouched.
    expect(next.edges.filter((e) => e.from === "sib").every((e) => !e.adopted)).toBe(true);
  });

  it("matches union-less edges only when the match union is undefined", () => {
    const g = makeGraph({
      people: { p: person("p"), c: person("c") },
      edges: [{ from: "c", to: "p", type: "child_of" }],
    });
    const next = updateEdge(g, { personId: "c" }, { relationshipNote: "raised by" });
    expect(next.edges[0].relationshipNote).toBe("raised by");
  });
});

describe("layout & style actions", () => {
  it("setPosition / setPositions merge overrides; resetLayout clears them", () => {
    let g = setPosition(makeFamily(), "kid", 10, 20);
    g = setPositions(g, { sib: { x: 1, y: 2 }, kid: { x: 99, y: 99 } });
    expect(g.layoutOverrides).toEqual({ kid: { x: 99, y: 99 }, sib: { x: 1, y: 2 } });
    expect(resetLayout(g).layoutOverrides).toEqual({});
  });

  it("setLayoutMode clears stale manual overrides", () => {
    const g = setPosition(makeFamily(), "kid", 10, 20);
    const next = setLayoutMode(g, "horizontal");
    expect(next.layoutMode).toBe("horizontal");
    expect(next.layoutOverrides).toEqual({});
  });

  it("updateStyleSettings merges instead of replacing", () => {
    let g = updateStyleSettings(makeFamily(), { nodeShape: "pill" });
    g = updateStyleSettings(g, { nodeFontSize: 16 });
    expect(g.styleSettings).toEqual({ nodeShape: "pill", nodeFontSize: 16 });
  });
});

describe("graphReducer dispatch", () => {
  it("LOAD replaces state; NEW_BLANK resets it", () => {
    const family = makeFamily();
    expect(graphReducer(null, { type: "LOAD", data: family })).toBe(family);
    expect(graphReducer(family, { type: "NEW_BLANK" })?.people).toEqual({});
  });

  it("ADD_PERSON works from null state; other actions no-op on null", () => {
    expect(graphReducer(null, { type: "ADD_PERSON", person: { name: "First" } })?.people["local-person-1"].name).toBe("First");
    expect(graphReducer(null, { type: "DELETE_PERSON", id: "x" })).toBeNull();
    expect(graphReducer(null, { type: "ADD_SPOUSE", personId: "x", newPerson: { name: "Y" } })).toBeNull();
  });

  it("LINK_EXISTING maps relation direction correctly", () => {
    const g = makeGraph({ people: { p: person("p"), c: person("c") } });
    // relation "parent": otherId is personId's parent.
    const asParent = graphReducer(g, { type: "LINK_EXISTING", relation: "parent", personId: "c", otherId: "p" })!;
    expect(Object.values(asParent.unions)[0].children).toEqual(["c"]);
    // relation "child": otherId is personId's child.
    const asChild = graphReducer(g, { type: "LINK_EXISTING", relation: "child", personId: "p", otherId: "c" })!;
    expect(Object.values(asChild.unions)[0].children).toEqual(["c"]);
    const asSpouse = graphReducer(g, { type: "LINK_EXISTING", relation: "spouse", personId: "p", otherId: "c" })!;
    expect(Object.values(asSpouse.unions)[0].partners).toEqual(["p", "c"]);
  });

  it("marks topology actions structural but not drags/field edits", () => {
    expect(STRUCTURAL_ACTION_TYPES.has("ADD_CHILD")).toBe(true);
    expect(STRUCTURAL_ACTION_TYPES.has("DELETE_PERSON")).toBe(true);
    expect(STRUCTURAL_ACTION_TYPES.has("SET_POSITION")).toBe(false);
    expect(STRUCTURAL_ACTION_TYPES.has("UPDATE_PERSON")).toBe(false);
  });
});
