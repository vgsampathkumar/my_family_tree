import { describe, expect, it } from "vitest";
import { buildLayout } from "./layout";
import { makeFamily, makeGraph, person } from "./__tests__/fixtures";

describe("buildLayout", () => {
  it("creates a node per person and per union, with positions", async () => {
    const { nodes } = await buildLayout(makeFamily());
    const people = nodes.filter((n) => n.type === "person");
    const unions = nodes.filter((n) => n.type === "union");
    expect(people).toHaveLength(9);
    expect(unions.map((n) => n.id).sort()).toEqual(["union:u-grand", "union:u-kid", "union:u-parents"]);
    for (const n of nodes) {
      expect(Number.isFinite(n.position.x)).toBe(true);
      expect(Number.isFinite(n.position.y)).toBe(true);
    }
  });

  it("attaches the gotra definition to person node data", async () => {
    const { nodes } = await buildLayout(makeFamily());
    const dad = nodes.find((n) => n.id === "dad")!;
    expect((dad.data as { gotra?: { name: string } }).gotra?.name).toBe("Bharadwaja");
    const stranger = nodes.find((n) => n.id === "stranger")!;
    expect((stranger.data as { gotra?: unknown }).gotra).toBeUndefined();
  });

  it("styles cross-family marriage bridges red-dashed, others plain", async () => {
    const { edges } = await buildLayout(makeFamily());
    const bridge = edges.find((e) => e.id === "spouse-u-parents-dad")!;
    expect(bridge.style).toMatchObject({ stroke: "#c0392b", strokeDasharray: "6 3" });
    const plain = edges.find((e) => e.id === "spouse-u-grand-gp1")!;
    expect(plain.style).toEqual({ stroke: "#999" });
  });

  it("styles adopted child edges dotted", async () => {
    const g = makeFamily();
    g.edges = g.edges.map((e) => (e.from === "kid" && e.union === "u-parents" ? { ...e, adopted: true } : e));
    const { edges } = await buildLayout(g);
    expect(edges.find((e) => e.id === "child-u-parents-kid")!.style).toMatchObject({ strokeDasharray: "2 3" });
    expect(edges.find((e) => e.id === "child-u-parents-sib")!.style).toEqual({ stroke: "#666" });
  });

  it("honours manual layout overrides over computed positions", async () => {
    const g = { ...makeFamily(), layoutOverrides: { kid: { x: 1234, y: 5678 } } };
    const { nodes } = await buildLayout(g);
    expect(nodes.find((n) => n.id === "kid")!.position).toEqual({ x: 1234, y: 5678 });
  });

  it("skips dangling union references instead of crashing", async () => {
    const g = makeGraph({
      people: { a: person("a") },
      unions: { u1: { id: "u1", partners: ["a", "ghost"], children: ["phantom"] } },
    });
    const { nodes, edges } = await buildLayout(g);
    expect(nodes.map((n) => n.id).sort()).toEqual(["a", "union:u1"]);
    expect(edges.map((e) => e.id)).toEqual(["spouse-u1-a"]);
  });

  it("supports legacy husband/wife union fields", async () => {
    const g = makeGraph({
      people: { h: person("h"), w: person("w"), c: person("c") },
      unions: { u1: { id: "u1", husband: "h", wife: "w", children: ["c"] } },
    });
    const { edges } = await buildLayout(g);
    expect(edges.map((e) => e.id).sort()).toEqual(["child-u1-c", "spouse-u1-h", "spouse-u1-w"]);
  });

  it("draws direct edges for union-less child_of records", async () => {
    const g = makeGraph({
      people: { p: person("p"), c: person("c") },
      edges: [{ from: "c", to: "p", type: "child_of", adopted: true }],
    });
    const { edges } = await buildLayout(g);
    expect(edges).toHaveLength(1);
    expect(edges[0]).toMatchObject({ id: "direct-p-c", source: "p", target: "c" });
    expect(edges[0].style).toMatchObject({ strokeDasharray: "2 3" });
  });

  it.each(["vertical", "horizontal", "hybrid"] as const)("lays out in %s mode", async (mode) => {
    const { nodes } = await buildLayout({ ...makeFamily(), layoutMode: mode });
    expect(nodes).toHaveLength(12);
  });

  it("handles an empty graph", async () => {
    const { nodes, edges } = await buildLayout(makeGraph());
    expect(nodes).toEqual([]);
    expect(edges).toEqual([]);
  });
});
