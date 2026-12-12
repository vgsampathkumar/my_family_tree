import { useMemo, useState, useCallback, useReducer, useRef, useEffect } from "react";
import { ReactFlow, Background, Controls, MiniMap, type Node, type NodeChangeset } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import type { FamilyKnowledgeGraph, Person, Edge } from "./graphTypes";
import { buildLayout, type BuiltGraph } from "./layout";
import { PersonNode } from "./nodes/PersonNode";
import { UnionNode } from "./nodes/UnionNode";
import { FileLoader, type FileSystemFileHandleLike } from "./FileLoader";
import { Sidebar } from "./Sidebar";
import { DetailsPanel } from "./DetailsPanel";
import { ExportControls } from "./ExportControls";
import { PersonFormModal } from "./PersonFormModal";
import { graphReducer, STRUCTURAL_ACTION_TYPES, type GraphAction, type EdgeMatch } from "./graphReducer";
import { findIntegrityIssues } from "./graphIntegrity";
import { searchPeople } from "./peopleSearch";

const nodeTypes = { person: PersonNode, union: UnionNode };

type Selection =
  | { kind: "person"; id: string }
  | { kind: "union"; id: string }
  | { kind: "edge"; match: EdgeMatch }
  | null;

export default function App() {
  const [data, rawDispatch] = useReducer(graphReducer, null);
  const [fileHandle, setFileHandle] = useState<FileSystemFileHandleLike | null>(null);
  const [graph, setGraph] = useState<BuiltGraph | null>(null);
  const [loading, setLoading] = useState(false);
  const [relayouting, setRelayouting] = useState(false);
  const [search, setSearch] = useState("");
  const [activeGotras, setActiveGotras] = useState<Set<string>>(new Set());
  const [selection, setSelection] = useState<Selection>(null);
  const [addingFirstPerson, setAddingFirstPerson] = useState(false);

  const lastActionTypeRef = useRef<GraphAction["type"] | null>(null);
  const dispatch = useCallback((action: GraphAction) => {
    lastActionTypeRef.current = action.type;
    rawDispatch(action);
  }, []);

  useEffect(() => {
    if (!data) {
      setGraph(null);
      return;
    }
    if (import.meta.env.DEV) {
      const issues = findIntegrityIssues(data);
      if (issues.length > 0) console.warn("[graph integrity]", issues);
    }
    setActiveGotras((prev) => {
      const next = new Set(prev);
      for (const id of Object.keys(data.gotras)) next.add(id);
      return next;
    });
    if (!lastActionTypeRef.current || STRUCTURAL_ACTION_TYPES.has(lastActionTypeRef.current)) {
      setRelayouting(true);
      buildLayout(data).then((built) => {
        setGraph(built);
        setRelayouting(false);
        setLoading(false);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  const handleLoad = useCallback((loaded: FamilyKnowledgeGraph, handle: FileSystemFileHandleLike | null) => {
    setLoading(true);
    setFileHandle(handle);
    setSelection(null);
    setActiveGotras(new Set(Object.keys(loaded.gotras)));
    dispatch({ type: "LOAD", data: loaded });
  }, [dispatch]);

  const handleNew = useCallback(() => {
    setLoading(true);
    setFileHandle(null);
    setSelection(null);
    setActiveGotras(new Set());
    dispatch({ type: "NEW_BLANK" });
  }, [dispatch]);

  const toggleGotra = useCallback((id: string) => {
    setActiveGotras((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  // Applies live drag positions to the rendered nodes immediately; the
  // graph/JSON itself is only updated (via SET_POSITION) on drag-stop, see
  // onNodeDragStop below -- so dragging doesn't spam the reducer/relayout.
  const onNodesChange = useCallback((changes: NodeChangeset<Node>) => {
    setGraph((g) => (g ? { ...g, nodes: changes.applyTo(g.nodes) } : g));
  }, []);

  const matchingIds = useMemo(() => {
    if (!data || !search.trim()) return null;
    return new Set(searchPeople(data.people, search));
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
    return <FileLoader onLoad={handleLoad} onNew={handleNew} />;
  }

  if (loading && !graph) {
    return <div style={{ padding: 40 }}>Laying out {Object.keys(data.people).length} people…</div>;
  }

  const isEmpty = Object.keys(data.people).length === 0;
  const selectedPerson = selection?.kind === "person" ? data.people[selection.id] : null;
  const selectedUnion = selection?.kind === "union" ? data.unions[selection.id] : null;
  const selectedEdgeMatch = selection?.kind === "edge" ? selection.match : null;
  const matchedEdges: Edge[] = selectedEdgeMatch
    ? data.edges.filter(
        (e) =>
          (selectedEdgeMatch.union ?? undefined) === (e.union ?? undefined) &&
          (e.from === selectedEdgeMatch.personId || e.to === selectedEdgeMatch.personId)
      )
    : [];
  const panelSelection = selectedPerson
    ? ({ kind: "person", data: selectedPerson } as const)
    : selectedUnion
      ? ({ kind: "union", data: selectedUnion } as const)
      : selectedEdgeMatch
        ? ({ kind: "edge", match: selectedEdgeMatch, edges: matchedEdges } as const)
        : null;

  return (
    <div style={{ display: "flex", height: "100vh" }}>
      <Sidebar
        search={search}
        onSearch={setSearch}
        gotras={data.gotras}
        activeGotras={activeGotras}
        onToggleGotra={toggleGotra}
        onAddGotra={(name, tamil, color) => dispatch({ type: "ADD_GOTRA", name, tamil, color })}
        matchCount={matchingIds?.size ?? 0}
      />
      <div style={{ position: "relative", flex: 1 }}>
        {relayouting && (
          <div style={{ position: "absolute", top: 10, right: 10, zIndex: 6, background: "#333", color: "#fff", padding: "4px 10px", borderRadius: 4, fontSize: 12 }}>
            Updating layout…
          </div>
        )}
        {isEmpty && !addingFirstPerson && (
          <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", zIndex: 4 }}>
            <button onClick={() => setAddingFirstPerson(true)}>+ Add the first person</button>
          </div>
        )}
        {addingFirstPerson && (
          <PersonFormModal
            title="Add the first person"
            gotras={data.gotras}
            onCancel={() => setAddingFirstPerson(false)}
            onSubmit={(person) => {
              dispatch({ type: "ADD_PERSON", person });
              setAddingFirstPerson(false);
            }}
          />
        )}
        <ReactFlow
          nodes={styledNodes}
          edges={graph?.edges ?? []}
          nodeTypes={nodeTypes}
          fitView
          minZoom={0.02}
          onNodesChange={onNodesChange}
          onNodeDragStop={(_, node) => dispatch({ type: "SET_POSITION", nodeId: node.id, x: node.position.x, y: node.position.y })}
          onNodeClick={(_, node) => {
            if (node.type === "person") {
              setSelection({ kind: "person", id: node.id });
            } else if (node.type === "union") {
              setSelection({ kind: "union", id: node.id.slice("union:".length) });
            }
          }}
          onEdgeClick={(_, edge) => {
            const d = edge.data as { union?: string; personId: string } | undefined;
            if (d) setSelection({ kind: "edge", match: { union: d.union, personId: d.personId } });
          }}
        >
          <Background />
          <Controls />
          <MiniMap />
          <ExportControls
            title={data.title ?? "Family Tree"}
            gotras={data.gotras}
            data={data}
            fileHandle={fileHandle}
            onResetLayout={() => dispatch({ type: "RESET_LAYOUT" })}
          />
        </ReactFlow>
        {panelSelection && (
          <DetailsPanel
            data={data}
            selection={panelSelection}
            gotra={selectedPerson?.gotra ? data.gotras[selectedPerson.gotra] : undefined}
            onClose={() => setSelection(null)}
            onSelectPerson={(id) => setSelection({ kind: "person", id })}
            onUpdatePerson={(id, patch) => dispatch({ type: "UPDATE_PERSON", id, patch })}
            onUpdateUnion={(id, patch) => dispatch({ type: "UPDATE_UNION", id, patch })}
            onUpdateEdge={(match, patch) => dispatch({ type: "UPDATE_EDGE", match, patch })}
            onAddSpouse={(personId, newPerson) => dispatch({ type: "ADD_SPOUSE", personId, newPerson })}
            onAddChild={(unionId, newPerson) => dispatch({ type: "ADD_CHILD", unionId, newPerson })}
            onAddParents={(personId, father, mother) => dispatch({ type: "ADD_PARENTS", personId, father, mother })}
            onLinkExisting={(personId, otherId, relation) => dispatch({ type: "LINK_EXISTING", personId, otherId, relation })}
            onDeletePerson={(id) => {
              dispatch({ type: "DELETE_PERSON", id });
              setSelection(null);
            }}
          />
        )}
      </div>
    </div>
  );
}
