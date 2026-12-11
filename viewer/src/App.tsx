import { useMemo, useState, useCallback } from "react";
import { ReactFlow, Background, Controls, MiniMap, type Node } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import type { FamilyKnowledgeGraph, Person, Union } from "./graphTypes";
import { buildLayout, type BuiltGraph } from "./layout";
import { PersonNode } from "./nodes/PersonNode";
import { UnionNode } from "./nodes/UnionNode";
import { FileLoader } from "./FileLoader";
import { Sidebar } from "./Sidebar";
import { DetailsPanel } from "./DetailsPanel";
import { ExportControls } from "./ExportControls";

const nodeTypes = { person: PersonNode, union: UnionNode };

type Selection = { kind: "person"; data: Person } | { kind: "union"; data: Union } | null;

export default function App() {
  const [data, setData] = useState<FamilyKnowledgeGraph | null>(null);
  const [graph, setGraph] = useState<BuiltGraph | null>(null);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [activeGotras, setActiveGotras] = useState<Set<string>>(new Set());
  const [selection, setSelection] = useState<Selection>(null);

  const handleLoad = useCallback(async (loaded: FamilyKnowledgeGraph) => {
    setLoading(true);
    setData(loaded);
    setActiveGotras(new Set(Object.keys(loaded.gotras)));
    const built = await buildLayout(loaded);
    setGraph(built);
    setLoading(false);
  }, []);

  const toggleGotra = useCallback((id: string) => {
    setActiveGotras((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const matchingIds = useMemo(() => {
    if (!data || !search.trim()) return null;
    const q = search.trim().toLowerCase();
    const ids = new Set<string>();
    for (const [id, p] of Object.entries(data.people)) {
      const haystack = [p.name, p.aka, ...(p.aliases ?? [])].filter(Boolean).join(" ").toLowerCase();
      if (haystack.includes(q)) ids.add(id);
    }
    return ids;
  }, [data, search]);

  const styledNodes: Node[] = useMemo(() => {
    if (!graph) return [];
    return graph.nodes.map((n) => {
      if (n.type !== "person") return n;
      const person = (n.data as { person: Person }).person;
      const gotraOk = !person.gotra || activeGotras.size === 0 || activeGotras.has(person.gotra);
      const searchOk = !matchingIds || matchingIds.has(n.id);
      const dim = !gotraOk || !searchOk;
      return { ...n, style: { ...n.style, opacity: dim ? 0.15 : 1 } };
    });
  }, [graph, activeGotras, matchingIds]);

  if (!data) {
    return <FileLoader onLoad={handleLoad} />;
  }

  if (loading || !graph) {
    return <div style={{ padding: 40 }}>Laying out {Object.keys(data.people).length} people…</div>;
  }

  return (
    <div style={{ display: "flex", height: "100vh" }}>
      <Sidebar
        search={search}
        onSearch={setSearch}
        gotras={data.gotras}
        activeGotras={activeGotras}
        onToggleGotra={toggleGotra}
        matchCount={matchingIds?.size ?? 0}
      />
      <div style={{ position: "relative", flex: 1 }}>
        <ReactFlow
          nodes={styledNodes}
          edges={graph.edges}
          nodeTypes={nodeTypes}
          fitView
          minZoom={0.02}
          onNodeClick={(_, node) => {
            if (node.type === "person") {
              setSelection({ kind: "person", data: (node.data as { person: Person }).person });
            } else if (node.type === "union") {
              setSelection({ kind: "union", data: (node.data as { union: Union }).union });
            }
          }}
        >
          <Background />
          <Controls />
          <MiniMap />
          <ExportControls title={data.title ?? "Family Tree"} gotras={data.gotras} />
        </ReactFlow>
        <DetailsPanel
          selection={selection}
          gotra={
            selection?.kind === "person" && selection.data.gotra ? data.gotras[selection.data.gotra] : undefined
          }
          onClose={() => setSelection(null)}
        />
      </div>
    </div>
  );
}
