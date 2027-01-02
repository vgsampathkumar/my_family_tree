import { describe, expect, it } from "vitest";
import { findIntegrityIssues } from "./graphIntegrity";
import { nextHighlight, searchPeople } from "./peopleSearch";
import { makeFamily, makeGraph, person } from "./__tests__/fixtures";

describe("findIntegrityIssues", () => {
  it("reports nothing for a consistent graph", () => {
    expect(findIntegrityIssues(makeFamily())).toEqual([]);
  });

  it("flags dangling edge endpoints and union references", () => {
    const g = makeGraph({
      people: { a: person("a") },
      edges: [
        { from: "ghost", to: "a", type: "spouse_of" },
        { from: "a", to: "phantom", type: "child_of", union: "missing-union" },
      ],
    });
    const issues = findIntegrityIssues(g);
    expect(issues).toContain('edges[0]: "from" person "ghost" not found');
    expect(issues).toContain('edges[1]: "to" person "phantom" not found');
    expect(issues).toContain('edges[1]: union "missing-union" not found');
  });

  it("flags missing union partners/children and undefined gothrams", () => {
    const g = makeGraph({
      people: { a: person("a", { gotra: "undefined-gotra" }) },
      unions: { u1: { id: "u1", partners: ["a", "ghost"], children: ["phantom"] } },
    });
    const issues = findIntegrityIssues(g);
    expect(issues).toContain('unions["u1"].partners references missing person "ghost"');
    expect(issues).toContain('unions["u1"].children references missing person "phantom"');
    expect(issues).toContain('people["a"].gotra "undefined-gotra" is not a defined gotra');
  });
});

describe("searchPeople", () => {
  const people = {
    a: person("a", { name: "Raghavan Sample", aka: "Raghu" }),
    b: person("b", { name: "Meenakshi Sample", aliases: ["Meena", "Minnu"] }),
    c: person("c", { name: "Kannan Sample" }),
  };

  it("matches name, aka, and aliases case-insensitively", () => {
    expect(searchPeople(people, "raghavan")).toEqual(["a"]);
    expect(searchPeople(people, "RAGHU")).toEqual(["a"]);
    expect(searchPeople(people, "minnu")).toEqual(["b"]);
    expect(searchPeople(people, "sample")).toEqual(["a", "b", "c"]);
  });

  it("returns nothing for blank or unmatched queries", () => {
    expect(searchPeople(people, "")).toEqual([]);
    expect(searchPeople(people, "   ")).toEqual([]);
    expect(searchPeople(people, "zzz")).toEqual([]);
  });
});

describe("nextHighlight (picker/search keyboard navigation)", () => {
  it("moves and wraps with arrows", () => {
    expect(nextHighlight(-1, "ArrowDown", 3)).toBe(0);
    expect(nextHighlight(0, "ArrowDown", 3)).toBe(1);
    expect(nextHighlight(2, "ArrowDown", 3)).toBe(0);
    expect(nextHighlight(0, "ArrowUp", 3)).toBe(2);
    expect(nextHighlight(-1, "ArrowUp", 3)).toBe(2);
  });
  it("supports Home/End/Page keys and ignores other keys", () => {
    expect(nextHighlight(2, "Home", 5)).toBe(0);
    expect(nextHighlight(0, "End", 5)).toBe(4);
    expect(nextHighlight(0, "PageDown", 20)).toBe(5);
    expect(nextHighlight(3, "PageUp", 20)).toBe(0);
    expect(nextHighlight(0, "a", 5)).toBeNull();
    expect(nextHighlight(0, "ArrowDown", 0)).toBeNull();
  });
});
