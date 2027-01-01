import { describe, expect, it } from "vitest";
import { sampleGraph } from "./sampleGraph";
import { findIntegrityIssues } from "./graphIntegrity";
import { findRelationship } from "./relationshipFinder";

describe("sampleGraph validity", () => {
  it("uses the current schema and the expected demo size", () => {
    expect(sampleGraph.schema).toBe("family-knowledge-graph/2");
    expect(Object.keys(sampleGraph.people)).toHaveLength(50);
    expect(Object.keys(sampleGraph.unions)).toHaveLength(17);
    expect(sampleGraph.edges).toHaveLength(94);
    expect(Object.keys(sampleGraph.gotras)).toHaveLength(3);
    expect(sampleGraph.trees).toHaveLength(3);
  });

  it("has no dangling references (integrity check is clean)", () => {
    expect(findIntegrityIssues(sampleGraph)).toEqual([]);
  });

  it("every record id matches its dictionary key", () => {
    for (const [id, p] of Object.entries(sampleGraph.people)) expect(p.id).toBe(id);
    for (const [id, u] of Object.entries(sampleGraph.unions)) expect(u.id).toBe(id);
  });

  it("is framed as the fictional Raghavan family of Thanjavur", () => {
    expect(sampleGraph.title).toContain("Raghavan family of Thanjavur");
    expect(sampleGraph.title).toContain("fictional");
  });

  it("contains only fictional people (Raghavan surname, clearly fictional story)", () => {
    for (const p of Object.values(sampleGraph.people)) {
      expect(p.name).toContain("Raghavan");
    }
  });

  it("tree roots and cross-family marriages resolve to real records", () => {
    for (const tree of sampleGraph.trees) {
      for (const root of tree.roots) expect(sampleGraph.people[root]).toBeDefined();
    }
    expect(sampleGraph.crossFamilyMarriages!.length).toBeGreaterThan(0);
    for (const m of sampleGraph.crossFamilyMarriages!) {
      const union = sampleGraph.unions[m.union];
      expect(union).toBeDefined();
      for (const partner of m.partners) {
        expect(sampleGraph.people[partner]).toBeDefined();
        expect(union.partners).toContain(partner);
      }
      // A bridge must actually join two different gothrams.
      const gotras = m.partners.map((id) => sampleGraph.people[id].gotra);
      expect(new Set(gotras).size).toBeGreaterThan(1);
    }
  });

  it("union children have matching child_of edges (data stays in sync)", () => {
    for (const union of Object.values(sampleGraph.unions)) {
      for (const child of union.children ?? []) {
        const childEdges = sampleGraph.edges.filter(
          (e) => e.type === "child_of" && e.from === child && e.union === union.id,
        );
        expect(childEdges.length).toBe((union.partners ?? []).length);
      }
    }
  });

  it("exercises the demo features: uncertain, deceased, adopted, layout override", () => {
    const people = Object.values(sampleGraph.people);
    expect(people.some((p) => p.uncertain)).toBe(true);
    expect(people.some((p) => p.deceased)).toBe(true);
    expect(sampleGraph.edges.some((e) => e.adopted)).toBe(true);
    expect(Object.keys(sampleGraph.layoutOverrides ?? {}).length).toBeGreaterThan(0);
  });

  it("every person is reachable from one of the three tree roots", () => {
    // The three gothram branches are separate trees; cross-gothram spouses
    // marry into a branch rather than linking the roots to each other.
    const roots = sampleGraph.trees.map((t) => t.roots[0]);
    for (const id of Object.keys(sampleGraph.people)) {
      expect(roots.some((root) => findRelationship(sampleGraph, root, id).found)).toBe(true);
    }
  });
});
