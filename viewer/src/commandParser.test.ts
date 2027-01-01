import { describe, expect, it } from "vitest";
import { parseCommand, AGENT_TOOLS } from "./commandParser";
import { graphReducer } from "./graphReducer";
import type { FamilyKnowledgeGraph } from "./graphTypes";

function fixture(): FamilyKnowledgeGraph {
  return {
    schema: "family-knowledge-graph/2",
    gotras: { bharadwaja: { name: "Bharadwaja", color: "#111" } },
    trees: [],
    people: {
      ravi: { id: "ravi", name: "Ravi Kumar", gotra: "bharadwaja" },
      meena: { id: "meena", name: "Meena Iyer" },
      ananya: { id: "ananya", name: "Ananya Kumar" },
    },
    unions: { u1: { id: "u1", partners: ["ravi", "meena"], children: ["ananya"] } },
    edges: [
      { from: "ravi", to: "meena", type: "spouse_of", union: "u1" },
      { from: "ananya", to: "ravi", type: "child_of", union: "u1" },
      { from: "ananya", to: "meena", type: "child_of", union: "u1" },
    ],
  };
}

describe("parseCommand", () => {
  it("answers relationship questions from the graph, not memory", () => {
    const r = parseCommand(fixture(), "How is Ananya Kumar related to Meena Iyer?");
    expect(r.kind).toBe("answer");
    if (r.kind === "answer") expect(r.reply).toMatch(/child/i);
  });

  it("adds a person with gothram and rejects unknown gothram", () => {
    const ok = parseCommand(fixture(), "add person Lakshmi Rao gotra Bharadwaja");
    expect(ok.kind).toBe("action");
    if (ok.kind === "action") {
      const next = graphReducer(fixture(), ok.action)!;
      expect(Object.values(next.people).some((p) => p.name === "Lakshmi Rao" && p.gotra === "bharadwaja")).toBe(true);
    }
    expect(parseCommand(fixture(), "add person X Y gotra Nope").kind).toBe("error");
  });

  it("adds spouse and child through reducer actions", () => {
    const spouse = parseCommand(fixture(), "add spouse Kiran Rao to Ananya Kumar");
    expect(spouse.kind).toBe("action");
    const child = parseCommand(fixture(), "add child Dev Kumar to Ravi Kumar");
    expect(child.kind).toBe("action");
    if (child.kind === "action") {
      const next = graphReducer(fixture(), child.action)!;
      expect(Object.values(next.people).some((p) => p.name === "Dev Kumar")).toBe(true);
    }
  });

  it("explains when a child cannot be attached yet", () => {
    const data = fixture();
    data.unions = {};
    data.edges = [];
    const r = parseCommand(data, "add child Dev Kumar to Ravi Kumar");
    expect(r.kind).toBe("error");
    if (r.kind === "error") expect(r.reply).toMatch(/spouse/i);
  });

  it("connects existing people as spouses and parent/child", () => {
    const data = fixture();
    data.people.kiran = { id: "kiran", name: "Kiran Rao" };
    const married = parseCommand(data, "Ananya Kumar married Kiran Rao");
    expect(married.kind).toBe("action");
    const parent = parseCommand(data, "Ravi Kumar is the parent of Kiran Rao");
    expect(parent.kind).toBe("action");
    if (parent.kind === "action") {
      const next = graphReducer(data, parent.action)!;
      expect(next.edges.some((e) => e.type === "child_of" && e.from === "kiran" && e.to === "ravi")).toBe(true);
    }
  });

  it("searches, reports ambiguity, and helps", () => {
    expect(parseCommand(fixture(), "find Meena").kind).toBe("answer");
    expect(parseCommand(fixture(), "find Kumar").kind).toBe("ambiguous");
    expect(parseCommand(fixture(), "find Nobody Here").kind).toBe("error");
    expect(parseCommand(fixture(), "help").kind).toBe("answer");
    expect(parseCommand(fixture(), "what needs attention?").kind).toBe("answer");
    expect(parseCommand(fixture(), "flibberty gibbet").kind).toBe("error");
  });

  it("exposes an LLM tool schema covering every command family", () => {
    const names = AGENT_TOOLS.map((t) => t.name);
    expect(names).toEqual(
      expect.arrayContaining([
        "add_person",
        "add_spouse",
        "add_child",
        "connect_spouses",
        "connect_parent_child",
        "find_relationship",
        "search_people",
        "get_insights",
      ])
    );
  });
});
