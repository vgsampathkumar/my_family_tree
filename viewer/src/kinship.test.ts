import { describe, expect, it } from "vitest";
import { findRelationship } from "./relationshipFinder";
import { tamilKinshipTerm } from "./kinship";
import { makeGraph, person } from "./__tests__/fixtures";
import { sampleGraph } from "./sampleGraph";

// Three generations with genders + birth years so seniority is knowable:
//   Thatha(1930) + Paatti(1935)
//     ├─ Periyappa(1955)   (father's elder brother)
//     ├─ Appa(1960) + Amma(1963)
//     │    ├─ Anna(1985)
//     │    ├─ Akka(1988)
//     │    ├─ Me(1990) + Manaivi(1992)
//     │    └─ Thangai(1995)
//     ├─ Athai(1965)       (father's sister)
//     └─ Chithappa(1968)   (father's younger brother)
//   Mama(1958) + Periyamma(1959) are Amma's siblings; Chithi(1966) younger.
const family = makeGraph({
  people: {
    thatha: person("thatha", { name: "Thatha", gender: "male", dob: "1930" }),
    paatti: person("paatti", { name: "Paatti", gender: "female", dob: "1935" }),
    periyappa: person("periyappa", { name: "Periyappa", gender: "male", dob: "1955" }),
    appa: person("appa", { name: "Appa", gender: "male", dob: "1960" }),
    athai: person("athai", { name: "Athai", gender: "female", dob: "1965" }),
    chithappa: person("chithappa", { name: "Chithappa", gender: "male", dob: "1968" }),
    amma: person("amma", { name: "Amma", gender: "female", dob: "1963" }),
    mama: person("mama", { name: "Mama", gender: "male", dob: "1958" }),
    periyamma: person("periyamma", { name: "Periyamma", gender: "female", dob: "1959" }),
    chithi: person("chithi", { name: "Chithi", gender: "female", dob: "1966" }),
    anna: person("anna", { name: "Anna", gender: "male", dob: "1985" }),
    akka: person("akka", { name: "Akka", gender: "female", dob: "1988" }),
    me: person("me", { name: "Me", gender: "male", dob: "1990" }),
    thangai: person("thangai", { name: "Thangai", gender: "female", dob: "1995" }),
    manaivi: person("manaivi", { name: "Manaivi", gender: "female", dob: "1992" }),
    magal: person("magal", { name: "Magal", gender: "female", dob: "2020" }),
  },
  unions: {
    u1: { id: "u1", partners: ["thatha", "paatti"], children: ["periyappa", "appa", "athai", "chithappa"] },
    u2: { id: "u2", partners: ["appa", "amma"], children: ["anna", "akka", "me", "thangai"] },
    u3: { id: "u3", partners: ["me", "manaivi"], children: ["magal"] },
  },
  edges: [
    { from: "thatha", to: "paatti", type: "spouse_of", union: "u1" },
    ...["periyappa", "appa", "athai", "chithappa"].flatMap((c) => [
      { from: c, to: "thatha", type: "child_of", union: "u1" },
      { from: c, to: "paatti", type: "child_of", union: "u1" },
    ]),
    { from: "appa", to: "amma", type: "spouse_of", union: "u2" },
    ...["anna", "akka", "me", "thangai"].flatMap((c) => [
      { from: c, to: "appa", type: "child_of", union: "u2" },
      { from: c, to: "amma", type: "child_of", union: "u2" },
    ]),
    // Amma's siblings share (unrecorded) parents via child_of edges to a
    // placeholder-free path: link them as children of thatha/paatti would
    // be wrong, so model their parentage with direct edges from amma's
    // parents omitted — instead test Mama via a dedicated graph below.
    { from: "me", to: "manaivi", type: "spouse_of", union: "u3" },
    { from: "magal", to: "me", type: "child_of", union: "u3" },
    { from: "magal", to: "manaivi", type: "child_of", union: "u3" },
  ],
});

describe("tamilKinshipTerm via findRelationship", () => {
  it.each([
    ["me", "appa", "Appa"],
    ["me", "amma", "Amma"],
    ["me", "thatha", "Thatha"],
    ["me", "paatti", "Paatti"],
    ["me", "anna", "Anna"],
    ["me", "akka", "Akka"],
    ["me", "thangai", "Thangai"],
    ["anna", "me", "Thambi"],
    ["me", "periyappa", "Periyappa"],
    ["me", "chithappa", "Chithappa"],
    ["me", "athai", "Athai"],
    ["me", "manaivi", "Manaivi"],
    ["manaivi", "me", "Kanavan"],
    ["me", "magal", "Magal"],
    ["appa", "magal", "Pethi"],
    ["manaivi", "appa", "Mamanar"],
    ["manaivi", "amma", "Mamiyar"],
    ["appa", "manaivi", "Marumagal"],
  ])("%s -> %s is %s", (from, to, term) => {
    expect(findRelationship(family, from, to).tamilTerm).toBe(term);
  });

  it("names mother's brother Mama and mother's sisters by seniority", () => {
    const g = makeGraph({
      people: {
        gf: person("gf", { gender: "male", dob: "1932" }),
        gm: person("gm", { gender: "female", dob: "1936" }),
        mama: person("mama", { gender: "male", dob: "1958" }),
        periyamma: person("periyamma", { gender: "female", dob: "1959" }),
        amma: person("amma", { gender: "female", dob: "1963" }),
        chithi: person("chithi", { gender: "female", dob: "1966" }),
        me: person("me", { gender: "female", dob: "1990" }),
      },
      edges: [
        { from: "gf", to: "gm", type: "spouse_of" },
        ...["mama", "periyamma", "amma", "chithi"].flatMap((c) => [
          { from: c, to: "gf", type: "child_of" },
          { from: c, to: "gm", type: "child_of" },
        ]),
        { from: "me", to: "amma", type: "child_of" },
      ],
    });
    expect(findRelationship(g, "me", "mama").tamilTerm).toBe("Mama");
    expect(findRelationship(g, "me", "periyamma").tamilTerm).toBe("Periyamma");
    expect(findRelationship(g, "me", "chithi").tamilTerm).toBe("Chithi");
  });

  it("falls back (undefined) when gender or seniority is unknown", () => {
    const g = makeGraph({
      people: {
        a: person("a", { name: "A" }),
        b: person("b", { name: "B" }),
        c: person("c", { name: "C", gender: "male" }),
      },
      edges: [
        { from: "a", to: "b", type: "child_of" },
        { from: "c", to: "b", type: "child_of" },
      ],
    });
    // Parent with unknown gender, sibling with unknown seniority.
    expect(findRelationship(g, "a", "b").tamilTerm).toBeUndefined();
    expect(findRelationship(g, "a", "c").tamilTerm).toBeUndefined();
    expect(tamilKinshipTerm(g, ["a"], [])).toBeUndefined();
  });

  it("works on the Raghavan sample (Aadhya -> Rajan is Thatha)", () => {
    const aadhya = Object.values(sampleGraph.people).find((p) => p.name === "Aadhya Raghavan")!;
    const rajan = Object.values(sampleGraph.people).find((p) => p.name === "Rajan Raghavan")!;
    const rel = findRelationship(sampleGraph, aadhya.id, rajan.id);
    expect(rel.simpleTerm).toBe("Grandparent");
    expect(rel.tamilTerm).toBe("Thatha");
  });
});
