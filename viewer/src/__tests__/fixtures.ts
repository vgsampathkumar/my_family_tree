import type { FamilyKnowledgeGraph, Person } from "../graphTypes";

/** Minimal valid graph; override whole sections per test. */
export function makeGraph(overrides: Partial<FamilyKnowledgeGraph> = {}): FamilyKnowledgeGraph {
  return {
    schema: "family-knowledge-graph/2",
    title: "Test Tree",
    gotras: {
      bharadwaja: { name: "Bharadwaja", color: "#2563eb" },
      kashyapa: { name: "Kashyapa", color: "#16a34a" },
    },
    trees: [],
    people: {},
    unions: {},
    edges: [],
    crossFamilyMarriages: [],
    ...overrides,
  };
}

export function person(id: string, extra: Partial<Person> = {}): Person {
  return { id, name: `Person ${id}`, ...extra };
}

/**
 * Three-generation family:
 *   gp1 + gp2 (u-grand)
 *     └─ dad + mom (u-parents)
 *          ├─ kid (spouse: kidSpouse, union u-kid)
 *          └─ sib
 *   dad's sibling: aunt (also child of u-grand)
 *   stranger: disconnected
 */
export function makeFamily(): FamilyKnowledgeGraph {
  return makeGraph({
    people: {
      gp1: person("gp1", { name: "Grandpa", gotra: "bharadwaja" }),
      gp2: person("gp2", { name: "Grandma", gotra: "bharadwaja" }),
      dad: person("dad", { name: "Dad", gotra: "bharadwaja" }),
      aunt: person("aunt", { name: "Aunt", gotra: "bharadwaja" }),
      mom: person("mom", { name: "Mom", gotra: "kashyapa" }),
      kid: person("kid", { name: "Kid", gotra: "bharadwaja" }),
      sib: person("sib", { name: "Sibling", gotra: "bharadwaja" }),
      kidSpouse: person("kidSpouse", { name: "Kid Spouse", gotra: "kashyapa" }),
      stranger: person("stranger", { name: "Stranger" }),
    },
    unions: {
      "u-grand": { id: "u-grand", partners: ["gp1", "gp2"], children: ["dad", "aunt"] },
      "u-parents": { id: "u-parents", partners: ["dad", "mom"], children: ["kid", "sib"] },
      "u-kid": { id: "u-kid", partners: ["kid", "kidSpouse"], children: [] },
    },
    edges: [
      { from: "gp1", to: "gp2", type: "spouse_of", union: "u-grand" },
      { from: "dad", to: "gp1", type: "child_of", union: "u-grand" },
      { from: "dad", to: "gp2", type: "child_of", union: "u-grand" },
      { from: "aunt", to: "gp1", type: "child_of", union: "u-grand" },
      { from: "aunt", to: "gp2", type: "child_of", union: "u-grand" },
      { from: "dad", to: "mom", type: "spouse_of", union: "u-parents" },
      { from: "kid", to: "dad", type: "child_of", union: "u-parents" },
      { from: "kid", to: "mom", type: "child_of", union: "u-parents" },
      { from: "sib", to: "dad", type: "child_of", union: "u-parents" },
      { from: "sib", to: "mom", type: "child_of", union: "u-parents" },
      { from: "kid", to: "kidSpouse", type: "spouse_of", union: "u-kid" },
    ],
    crossFamilyMarriages: [
      { union: "u-parents", partners: ["dad", "mom"] },
      { union: "u-kid", partners: ["kid", "kidSpouse"] },
    ],
  });
}
