import type { Node, Edge as FlowEdge } from "@xyflow/react";
import type { FamilyKnowledgeGraph } from "./graphTypes";
// Worker script emitted as a separate asset; only fetched when a layout
// actually runs in a browser with Worker support.
import elkWorkerUrl from "elkjs/lib/elk-worker.min.js?url";

// ELK loads lazily on first layout so the landing page paints fast.
// Iteration 3: layout runs in a Web Worker (elk-api + elk-worker) so a
// 700-person tree never janks the UI thread. Any worker failure falls
// back once to the main-thread bundled build; non-browser environments
// (tests) use the bundled build directly.
type ElkLike = { layout: (g: never) => Promise<unknown> };
let elkPromise: Promise<ElkLike> | null = null;
let elkIsWorker = false;

function bundledElk(): Promise<ElkLike> {
  return import("elkjs/lib/elk.bundled.js").then((m) => new m.default() as ElkLike);
}

async function getElk(): Promise<ElkLike> {
  if (!elkPromise) {
    if (typeof Worker !== "undefined") {
      elkIsWorker = true;
      elkPromise = import("elkjs/lib/elk-api.js").then(
        (m) => new m.default({ workerUrl: elkWorkerUrl }) as ElkLike
      );
    } else {
      elkPromise = bundledElk();
    }
  }
  return elkPromise;
}

async function runLayout(graph: unknown): Promise<{ children?: { id: string; x?: number; y?: number }[] }> {
  const elk = await getElk();
  try {
    return (await elk.layout(graph as never)) as { children?: { id: string; x?: number; y?: number }[] };
  } catch (err) {
    if (!elkIsWorker) throw err;
    // Worker blocked/failed (CSP, old browser): retry on the main thread.
    elkIsWorker = false;
    elkPromise = bundledElk();
    const fallback = await elkPromise;
    return (await fallback.layout(graph as never)) as { children?: { id: string; x?: number; y?: number }[] };
  }
}

export const PERSON_WIDTH = 200;
export const PERSON_HEIGHT = 64;
export const UNION_SIZE = 18;

export interface BuiltGraph {
  nodes: Node[];
  edges: FlowEdge[];
}

export async function buildLayout(data: FamilyKnowledgeGraph): Promise<BuiltGraph> {
  const elkNodes: { id: string; width: number; height: number }[] = [];
  const elkEdges: { id: string; sources: string[]; targets: string[] }[] = [];

  for (const id of Object.keys(data.people)) {
    elkNodes.push({ id, width: PERSON_WIDTH, height: PERSON_HEIGHT });
  }
  for (const id of Object.keys(data.unions)) {
    elkNodes.push({ id: `union:${id}`, width: UNION_SIZE, height: UNION_SIZE });
  }

  let edgeCounter = 0;
  const seenPairs = new Set<string>();
  function addElkEdge(source: string, target: string) {
    const key = `${source}->${target}`;
    if (seenPairs.has(key)) return;
    seenPairs.add(key);
    elkEdges.push({ id: `e${edgeCounter++}`, sources: [source], targets: [target] });
  }

  for (const [unionId, union] of Object.entries(data.unions)) {
    const partners = union.partners ?? [union.husband, union.wife].filter(Boolean) as string[];
    for (const p of partners) {
      if (data.people[p]) addElkEdge(p, `union:${unionId}`);
    }
    for (const c of union.children ?? []) {
      if (data.people[c]) addElkEdge(`union:${unionId}`, c);
    }
  }

  // Handle child_of edges that have no union (single recorded parent).
  for (const e of data.edges) {
    if (e.type === "child_of" && !e.union && data.people[e.from] && data.people[e.to]) {
      addElkEdge(e.to, e.from);
    }
  }

  // Vertical/Horizontal reuse the same layered algorithm with a different
  // reading direction; Hybrid uses ELK's mr-tree algorithm, which grows
  // organically in both dimensions instead of committing to one axis --
  // a reasonable interpretation of "depends on depth and width" without
  // inventing a bespoke layout algorithm.
  const mode = data.layoutMode ?? "vertical";
  const layoutOptions =
    mode === "hybrid"
      ? { "elk.algorithm": "mrtree", "elk.spacing.nodeNode": "40" }
      : {
          "elk.algorithm": "layered",
          "elk.direction": mode === "horizontal" ? "RIGHT" : "DOWN",
          "elk.layered.spacing.nodeNodeBetweenLayers": "60",
          "elk.spacing.nodeNode": "40",
          "elk.layered.nodePlacement.strategy": "NETWORK_SIMPLEX",
        };

  const elkGraph = {
    id: "root",
    layoutOptions,
    children: elkNodes,
    edges: elkEdges,
  };

  const result = await runLayout(elkGraph);

  const nodes: Node[] = [];
  const positioned = new Map<string, { x: number; y: number }>();
  for (const child of result.children ?? []) {
    positioned.set(child.id, { x: child.x ?? 0, y: child.y ?? 0 });
  }

  for (const [id, person] of Object.entries(data.people)) {
    const pos = data.layoutOverrides?.[id] ?? positioned.get(id) ?? { x: 0, y: 0 };
    nodes.push({
      id,
      type: "person",
      position: pos,
      data: { person, gotra: person.gotra ? data.gotras[person.gotra] : undefined },
    });
  }
  for (const [id, union] of Object.entries(data.unions)) {
    const unionNodeId = `union:${id}`;
    const pos = data.layoutOverrides?.[unionNodeId] ?? positioned.get(unionNodeId) ?? { x: 0, y: 0 };
    nodes.push({
      id: unionNodeId,
      type: "union",
      position: pos,
      data: { union },
    });
  }

  const flowEdges: FlowEdge[] = [];
  const crossFamilyUnions = new Set((data.crossFamilyMarriages ?? []).map((m) => m.union));

  for (const [unionId, union] of Object.entries(data.unions)) {
    const partners = union.partners ?? [union.husband, union.wife].filter(Boolean) as string[];
    const isBridge = crossFamilyUnions.has(unionId);
    for (const p of partners) {
      if (!data.people[p]) continue;
      flowEdges.push({
        id: `spouse-${unionId}-${p}`,
        source: p,
        target: `union:${unionId}`,
        type: "straight",
        style: isBridge ? { stroke: "#c0392b", strokeDasharray: "6 3", strokeWidth: 2 } : { stroke: "#999" },
        data: { union: unionId, personId: p },
      });
    }
    for (const c of union.children ?? []) {
      if (!data.people[c]) continue;
      const adopted = data.edges.some((e) => e.union === unionId && e.from === c && e.adopted);
      flowEdges.push({
        id: `child-${unionId}-${c}`,
        source: `union:${unionId}`,
        target: c,
        type: "smoothstep",
        style: adopted ? { stroke: "#666", strokeDasharray: "2 3" } : { stroke: "#666" },
        data: { union: unionId, personId: c },
      });
    }
  }
  for (const e of data.edges) {
    if (e.type === "child_of" && !e.union && data.people[e.from] && data.people[e.to]) {
      flowEdges.push({
        id: `direct-${e.to}-${e.from}`,
        source: e.to,
        target: e.from,
        type: "smoothstep",
        style: e.adopted ? { stroke: "#666", strokeDasharray: "2 3" } : { stroke: "#666" },
        data: { personId: e.from },
      });
    }
  }

  return { nodes, edges: flowEdges };
}
