import { describe, expect, it } from "vitest";
import { findIntegrityIssues, isAncestor, linkProblem } from "./graphIntegrity";
import { linkExistingParentChild, linkExistingSpouse } from "./graphReducer";
import { makeFamily, makeGraph, person } from "./__tests__/fixtures";

describe("findIntegrityIssues", () => {
  it("passes a clean family", () => {
    expect(findIntegrityIssues(makeFamily())).toEqual([]);
  });

  it("flags dangling edge and union references", () => {
    const g = makeGraph({
      people: { a: person("a") },
      unions: { u1: { id: "u1", partners: ["a", "ghost"], children: ["phantom"] } },
      edges: [{ from: "a", to: "nobody", type: "child_of", union: "nope" }],
    });
    const issues = findIntegrityIssues(g).join("\n");
    expect(issues).toContain('missing person "ghost"');
    expect(issues).toContain('missing person "phantom"');
    expect(issues).toContain('"nobody" not found');
    expect(issues).toContain('union "nope" not found');
  });

  it("flags self-links and duplicates", () => {
    const g = makeGraph({
      people: { a: person("a"), b: person("b") },
      unions: { u1: { id: "u1", partners: ["a", "a"], children: ["a", "b", "b"] } },
      edges: [
        { from: "a", to: "a", type: "spouse_of" },
        { from: "b", to: "a", type: "child_of" },
        { from: "b", to: "a", type: "child_of" },
      ],
    });
    const issues = findIntegrityIssues(g).join("\n");
    expect(issues).toContain("self-link");
    expect(issues).toContain("both partner and child");
    expect(issues).toContain("same person twice");
    expect(issues).toContain("duplicate child_of link");
  });

  it("flags ancestry cycles through unions and bare edges", () => {
    const g = makeGraph({
      people: { a: person("a", { name: "A" }), b: person("b", { name: "B" }), c: person("c", { name: "C" }) },
      unions: { u1: { id: "u1", partners: ["a"], children: ["b"] } },
      edges: [
        { from: "c", to: "b", type: "child_of" },
        { from: "a", to: "c", type: "child_of" },
      ],
    });
    expect(findIntegrityIssues(g).join("\n")).toContain("ancestry cycle");
  });
});

describe("linkProblem / isAncestor", () => {
  it("knows ancestors transitively", () => {
    const g = makeFamily();
    expect(isAncestor(g, "gp1", "kid")).toBe(true);
    expect(isAncestor(g, "kid", "gp1")).toBe(false);
    expect(isAncestor(g, "aunt", "kid")).toBe(false);
  });

  it("rejects self-parent and cycle-creating links with a reason", () => {
    const g = makeFamily();
    expect(linkProblem(g, "dad", "dad")).toContain("own parent");
    expect(linkProblem(g, "kid", "gp1")).toContain("cycle");
    expect(linkProblem(g, "stranger", "kid")).toBeNull();
  });
});

describe("reducer link guards", () => {
  it("refuses self-marriage and duplicate spouse unions", () => {
    const g = makeFamily();
    expect(linkExistingSpouse(g, "dad", "dad")).toBe(g);
    expect(linkExistingSpouse(g, "dad", "mom")).toBe(g);
    expect(linkExistingSpouse(g, "aunt", "stranger")).not.toBe(g);
  });

  it("refuses cycle and duplicate parent-child links", () => {
    const g = makeFamily();
    expect(linkExistingParentChild(g, "kid", "gp1")).toBe(g);
    expect(linkExistingParentChild(g, "dad", "kid")).toBe(g);
    expect(linkExistingParentChild(g, "stranger", "kid")).not.toBe(g);
  });
});
