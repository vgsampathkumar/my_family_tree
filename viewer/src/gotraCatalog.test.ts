import { describe, expect, it } from "vitest";
import {
  GOTRA_CATALOG,
  canonicalGotraName,
  normalizeGotraName,
  sameGotra,
  searchGotras,
} from "./gotraCatalog";
import { addPerson, createBlankGraph, ensureGotra, graphReducer } from "./graphReducer";
import { computeInsights } from "./insightEngine";
import type { FamilyKnowledgeGraph } from "./graphTypes";

describe("gotraCatalog", () => {
  it("has ~50+ entries incl. Saptarishi roots and Agarwal community gotras", () => {
    expect(GOTRA_CATALOG.length).toBeGreaterThanOrEqual(50);
    const names = GOTRA_CATALOG.map((e) => e.name);
    for (const n of ["Bharadwaja", "Kashyapa", "Vasishtha", "Agastya", "Bansal", "Goyal", "Mittal"]) {
      expect(names).toContain(n);
    }
    expect(GOTRA_CATALOG.find((e) => e.name === "Bansal")?.group).toMatch(/Agarwal/);
  });

  it("normalises spelling variants to canonical names", () => {
    expect(canonicalGotraName("Bharadwaj")).toBe("Bharadwaja");
    expect(canonicalGotraName("kashyap")).toBe("Kashyapa");
    expect(normalizeGotraName(" Vashisht ")).toBe("Vasishtha");
    expect(normalizeGotraName("My Custom Gotra")).toBe("My Custom Gotra");
    expect(sameGotra("Bharadwaj", "Bharadwaja")).toBe(true);
    expect(sameGotra("Bansal", "Goyal")).toBe(false);
  });

  it("searches by prefix, alias and substring; existing tree gotras first", () => {
    expect(searchGotras("bharad")[0].name).toBe("Bharadwaja");
    expect(searchGotras("bharadwaj")[0].name).toBe("Bharadwaja");
    expect(searchGotras("ban").map((r) => r.name)).toContain("Bansal");
    const withExisting = searchGotras("", ["Zebra Gotra"]);
    expect(withExisting[0]).toEqual({ name: "Zebra Gotra", group: "In this tree" });
    expect(searchGotras("zzzz")).toEqual([]);
  });
});

describe("ensureGotra / gotraName resolution", () => {
  it("creates a gotra record from a combobox name, alias-aware, no duplicates", () => {
    let data = createBlankGraph();
    data = addPerson(data, { name: "Asha Sharma", gotraName: "Bharadwaj", surname: "Sharma" });
    const person = Object.values(data.people)[0];
    expect(data.gotras[person.gotra!].name).toBe("Bharadwaja");
    expect(person.surname).toBe("Sharma");
    const again = ensureGotra(data, "Bharadwaja");
    expect(again.gotraId).toBe(person.gotra);
    expect(Object.keys(again.data.gotras)).toHaveLength(1);
  });

  it("SET_PERSON_GOTRA and SET_REGION_PROFILE work through the reducer", () => {
    let data: FamilyKnowledgeGraph | null = addPerson(createBlankGraph(), { name: "Ravi", gotraName: "Kashyapa" });
    const id = Object.keys(data.people)[0];
    data = graphReducer(data, { type: "SET_PERSON_GOTRA", personId: id, gotraName: "Gautam" });
    expect(data!.gotras[data!.people[id].gotra!].name).toBe("Gautama");
    data = graphReducer(data, { type: "SET_REGION_PROFILE", regionProfile: "north" });
    expect(data!.regionProfile).toBe("north");
  });
});

describe("North-India insights", () => {
  const data: FamilyKnowledgeGraph = {
    schema: "family-knowledge-graph/2",
    regionProfile: "north",
    gotras: {
      bharadwaja: { name: "Bharadwaja", color: "#111" },
      kashyapa: { name: "Kashyapa", color: "#222" },
    },
    trees: [],
    people: {
      a: { id: "a", name: "Arun Sharma", surname: "Sharma", gotra: "bharadwaja" },
      b: { id: "b", name: "Priya Sharma", surname: "Sharma", gotra: "kashyapa", motherGotra: "Bharadwaj" },
    },
    unions: { u1: { id: "u1", partners: ["a", "b"], children: [] } },
    edges: [{ from: "a", to: "b", type: "spouse_of", union: "u1" }],
  };

  it("notes same surname / different gotra is normal (surname ≠ gotra)", () => {
    const note = computeInsights(data).find((i) => i.kind === "surname-gotra-note");
    expect(note?.severity).toBe("info");
    expect(note?.detail).toMatch(/Surname is not gotra/);
  });

  it("flags marriage matching spouse's mother's gotra (3/4-gotra rule), alias-aware", () => {
    const flag = computeInsights(data).find((i) => i.kind === "mother-gotra-match");
    expect(flag?.severity).toBe("review");
    expect(flag?.detail).toMatch(/3\/4-gotra/);
  });
});
