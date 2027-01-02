import { describe, expect, it } from "vitest";
import { findRelationship, kinshipLabel } from "./relationshipFinder";
import { makeFamily, makeGraph, person } from "./__tests__/fixtures";

const family = makeFamily();

describe("findRelationship simple terms", () => {
  it.each([
    ["kid", "kid", "Same person"],
    ["dad", "mom", "Spouse"],
    ["kid", "dad", "Parent"],
    ["dad", "kid", "Child"],
    ["kid", "gp1", "Grandparent"],
    ["gp1", "kid", "Grandchild"],
    ["kid", "sib", "Sibling"],
    ["dad", "gp2", "Parent"],
    ["kidSpouse", "dad", "Parent-in-law"],
    ["dad", "kidSpouse", "Child's spouse"],
    ["kid", "aunt", "Aunt/Uncle"],
    ["aunt", "kid", "Niece/Nephew"],
    ["kidSpouse", "sib", "Sibling-in-law"],
  ])("%s -> %s is %s", (from, to, term) => {
    const r = findRelationship(family, from, to);
    expect(r.found).toBe(true);
    expect(r.simpleTerm).toBe(term);
    expect(r.path[0]).toBe(from);
    expect(r.path[r.path.length - 1]).toBe(to);
    expect(r.relations).toHaveLength(r.path.length - 1);
  });

  it("finds great-grandparent across three parent hops", () => {
    const g = makeGraph({
      people: { a: person("a"), b: person("b"), c: person("c"), d: person("d") },
      edges: [
        { from: "a", to: "b", type: "child_of" },
        { from: "b", to: "c", type: "child_of" },
        { from: "c", to: "d", type: "child_of" },
      ],
    });
    expect(findRelationship(g, "a", "d").simpleTerm).toBe("Great-grandparent");
    expect(findRelationship(g, "d", "a").simpleTerm).toBe("Great-grandchild");
  });
});

describe("findRelationship fallback description", () => {
  it("labels cousins, removed cousins and great-grandparents (Phase 12)", () => {
    const g = makeGraph({
      people: Object.fromEntries(["gp","dad","aunt","kid","cousin","cousinKid","secondCousinParent","secondCousin"].map(id=>[id,person(id)])),
      edges: [
        {from:"dad",to:"gp",type:"child_of"},{from:"aunt",to:"gp",type:"child_of"},
        {from:"kid",to:"dad",type:"child_of"},{from:"cousin",to:"aunt",type:"child_of"},
        {from:"cousinKid",to:"cousin",type:"child_of"},
      ],
    });
    expect(findRelationship(g,"kid","cousin").simpleTerm).toBe("First cousin");
    expect(findRelationship(g,"kid","cousinKid").simpleTerm).toBe("First cousin once removed");
    expect(findRelationship(g,"cousinKid","kid").simpleTerm).toBe("First cousin once removed");
  });

  it("keeps every kinship label singular (one person relative to another)", () => {
    // "Deepak is Karthikeyan's first cousin" — never "first cousins".
    expect(kinshipLabel(["parent", "parent", "child", "child"])).toBe("First cousin");
    expect(kinshipLabel(["parent", "parent", "parent", "child", "child", "child"])).toBe("Second cousin");
    expect(kinshipLabel(["parent", "parent", "child", "child", "child", "child"])).toBe("First cousin twice removed");
    expect(kinshipLabel(["spouse", "parent", "parent", "child", "child"])).toBe("First cousin-in-law");
    expect(kinshipLabel(["parent", "parent", "child", "child", "child", "spouse"])).toBe("First cousin-in-law once removed");
    for (let up = 0; up <= 5; up++) {
      for (let down = 0; down <= 5; down++) {
        const label = kinshipLabel([
          ...Array.from({ length: up }, () => "parent" as const),
          ...Array.from({ length: down }, () => "child" as const),
        ]);
        if (label) expect(label).not.toMatch(/cousins|parents|children|siblings|grandparents|grandchildren/);
      }
    }
  });

  it("describes hop-by-hop alongside the label", () => {
    // kid -> dad -> gp1 -> aunt -> ... no; use a 4-hop chain instead.
    const g = makeGraph({
      people: {
        a: person("a", { name: "Asha" }),
        b: person("b", { name: "Bala" }),
        c: person("c", { name: "Chitra" }),
        d: person("d", { name: "Dev" }),
        e: person("e", { name: "Esha" }),
      },
      edges: [
        { from: "a", to: "b", type: "child_of" },
        { from: "b", to: "c", type: "child_of" },
        { from: "c", to: "d", type: "child_of" },
        { from: "d", to: "e", type: "child_of" },
      ],
    });
    const r = findRelationship(g, "a", "e");
    expect(r.found).toBe(true);
    expect(r.simpleTerm).toBe("Great-great-grandparent");
    expect(r.relations).toEqual(["parent", "parent", "parent", "parent"]);
    expect(r.description).toBe(
      "Asha is the child of Bala; Bala is the child of Chitra; Chitra is the child of Dev; Dev is the child of Esha",
    );
  });

  it("uses spouse/parent verbs correctly in the sentence", () => {
    const r = findRelationship(family, "kidSpouse", "gp1");
    expect(r.found).toBe(true);
    expect(r.description).toContain("Kid Spouse is the spouse of Kid");
    expect(r.description).toContain("is the child of");
  });

  it("falls back to the id when a person has no name entry", () => {
    const g = makeGraph({
      people: { a: person("a", { name: "Asha" }) },
      edges: [{ from: "a", to: "ghost", type: "spouse_of" }],
    });
    const r = findRelationship(g, "a", "ghost");
    expect(r.found).toBe(true);
    expect(r.description).toBe("Asha is the spouse of ghost");
  });
});

describe("findRelationship pathfinding", () => {
  it("returns not-found for disconnected people", () => {
    const r = findRelationship(family, "kid", "stranger");
    expect(r.found).toBe(false);
    expect(r.path).toEqual([]);
    expect(r.description).toMatch(/No relationship path/);
  });

  it("returns not-found for an unknown end id", () => {
    expect(findRelationship(family, "kid", "nobody").found).toBe(false);
  });

  it("takes the shortest path when several routes exist", () => {
    // kid->sib could go via dad or via mom (both 2 hops); either is fine,
    // but it must not wander up to the grandparents (4 hops).
    const r = findRelationship(family, "kid", "sib");
    expect(r.path).toHaveLength(3);
  });

  it("ignores unknown edge types", () => {
    const g = makeGraph({
      people: { a: person("a"), b: person("b") },
      edges: [{ from: "a", to: "b", type: "friend_of" }],
    });
    expect(findRelationship(g, "a", "b").found).toBe(false);
  });
});
