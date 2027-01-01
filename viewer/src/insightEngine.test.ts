import { describe, expect, it } from "vitest";
import { computeInsights, summarizeInsights } from "./insightEngine";
import type { FamilyKnowledgeGraph } from "./graphTypes";
import { sampleGraph } from "./sampleGraph";

function graph(partial: Partial<FamilyKnowledgeGraph>): FamilyKnowledgeGraph {
  return {
    schema: "family-knowledge-graph/2",
    gotras: { bharadwaja: { name: "Bharadwaja", color: "#111" }, kashyapa: { name: "Kashyapa", color: "#222" } },
    trees: [],
    people: {},
    unions: {},
    edges: [],
    ...partial,
  };
}

describe("computeInsights", () => {
  it("returns nothing for an empty graph", () => {
    expect(computeInsights(graph({}))).toEqual([]);
    expect(summarizeInsights([])).toMatch(/Nothing to flag/);
  });

  it("flags orphans, unlinked parents/spouses, uncertain and unknown gothram", () => {
    const data = graph({
      people: {
        a: { id: "a", name: "Ananya Rao", fatherName: "Ravi Rao", spouseName: "Kiran Rao", gotra: "mystery", uncertain: true },
        b: { id: "b", name: "Bala Rao" },
      },
    });
    const kinds = computeInsights(data).map((i) => i.kind);
    expect(kinds).toContain("orphan");
    expect(kinds).toContain("missing-parents");
    expect(kinds).toContain("missing-spouse");
    expect(kinds).toContain("unknown-gothram");
    expect(kinds).toContain("uncertain");
  });

  it("flags possible duplicates by exact name and alias", () => {
    const data = graph({
      people: {
        a: { id: "a", name: "Ravi Kumar" },
        b: { id: "b", name: "ravi kumar" },
        c: { id: "c", name: "Meena Iyer", aka: "Lakshmi Iyer" },
        d: { id: "d", name: "Lakshmi Iyer" },
      },
      edges: [
        { from: "a", to: "c", type: "spouse_of", union: "u1" },
        { from: "b", to: "d", type: "spouse_of", union: "u2" },
      ],
      unions: {
        u1: { id: "u1", partners: ["a", "c"], children: [] },
        u2: { id: "u2", partners: ["b", "d"], children: [] },
      },
    });
    const dups = computeInsights(data).filter((i) => i.kind === "possible-duplicate");
    expect(dups.length).toBeGreaterThanOrEqual(2);
  });

  it("flags same-gothram marriage and child gothram mismatch", () => {
    const data = graph({
      people: {
        dad: { id: "dad", name: "Dad", gotra: "bharadwaja" },
        mom: { id: "mom", name: "Mom", gotra: "bharadwaja" },
        kid: { id: "kid", name: "Kid", gotra: "kashyapa" },
      },
      unions: { u1: { id: "u1", partners: ["dad", "mom"], children: ["kid"] } },
      edges: [
        { from: "dad", to: "mom", type: "spouse_of", union: "u1" },
        { from: "kid", to: "dad", type: "child_of", union: "u1" },
        { from: "kid", to: "mom", type: "child_of", union: "u1" },
      ],
    });
    const kinds = computeInsights(data).map((i) => i.kind);
    expect(kinds).toContain("same-gothram-marriage");
    expect(kinds).toContain("gothram-mismatch");
  });

  it("flags a single recorded parent", () => {
    const data = graph({
      people: { mom: { id: "mom", name: "Mom" }, kid: { id: "kid", name: "Kid" } },
      unions: { u1: { id: "u1", partners: ["mom"], children: ["kid"] } },
      edges: [{ from: "kid", to: "mom", type: "child_of", union: "u1" }],
    });
    expect(computeInsights(data).some((i) => i.id === "missing-spouse:union:u1")).toBe(true);
  });

  it("leads with discoveries and aggregates same-gothram couples into one card", () => {
    const insights = computeInsights(structuredClone(sampleGraph));
    expect(insights[0].severity).toBe("discovery");
    expect(insights.some((i) => i.kind === "discovery-bridges" && /bridge different gothrams/.test(i.title))).toBe(true);
    expect(insights.some((i) => i.kind === "discovery-generations")).toBe(true);
    const same = insights.filter((i) => i.kind === "same-gothram-marriage");
    expect(same).toHaveLength(1);
    expect(summarizeInsights(insights)).toMatch(/discoveries/);
  });

  it("sample graph produces stable, sorted insights with suggestions", () => {
    const insights = computeInsights(structuredClone(sampleGraph));
    for (const i of insights) {
      expect(i.suggestion.length).toBeGreaterThan(0);
      expect(i.personIds.length).toBeGreaterThan(0);
    }
    const order = { discovery: 0, action: 1, review: 2, info: 3 } as const;
    const sorted = [...insights].sort((x, y) => order[x.severity] - order[y.severity]);
    expect(insights.map((i) => i.severity)).toEqual(sorted.map((i) => i.severity));
  });
});
