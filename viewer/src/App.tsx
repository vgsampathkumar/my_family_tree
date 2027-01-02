import { useMemo, useState, useCallback, useReducer, useRef, useEffect, lazy, Suspense } from "react";
import { ReactFlow, ReactFlowProvider, Background, Controls, MiniMap, MarkerType, useReactFlow, type Node, type NodeChangeset } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import type { FamilyKnowledgeGraph, Person, Edge, LayoutMode } from "./graphTypes";
import { buildLayout, type BuiltGraph, PERSON_WIDTH, PERSON_HEIGHT, UNION_SIZE } from "./layout";
import { PersonNode } from "./nodes/PersonNode";
import { UnionNode } from "./nodes/UnionNode";
import { FileLoader, type FileSystemFileHandleLike } from "./FileLoader";
import { Sidebar } from "./Sidebar";
import { DetailsPanel } from "./DetailsPanel";
import { ExportControls } from "./ExportControls";
import { PersonFormModal } from "./PersonFormModal";
import { ConnectPeopleModal } from "./ConnectPeopleModal";
import { StyleSettingsPanel } from "./StyleSettingsPanel";
import { RelationshipFinderPanel } from "./RelationshipFinderPanel";
import { HelpPanel } from "./HelpPanel";
import { Toolbar } from "./Toolbar";
import { BrandHeader } from "./BrandHeader";
import { useBrand } from "./branding";
import { graphReducer, STRUCTURAL_ACTION_TYPES, type GraphAction, type EdgeMatch } from "./graphReducer";
import { findIntegrityIssues } from "./graphIntegrity";
import { searchPeople } from "./peopleSearch";
import { sampleGraph } from "./sampleGraph";
import { AssistantPanel, InsightsPanel } from "./AssistantPanel";
import { computeInsights } from "./insightEngine";
import { GuidedTour, TOUR_DONE_KEY, type TourStep } from "./GuidedTour";
const HandwrittenIngestion = lazy(() =>
  import("./handwritten/HandwrittenIngestion").then((m) => ({ default: m.HandwrittenIngestion }))
);
import { detailsVisible, overlayAfterExplicitSelect, toggleOverlay, type OverlayPanel } from "./panelState";
import { ConfirmDialog, Spinner, ToastRegion, useToasts } from "./ui";

const nodeTypes = { person: PersonNode, union: UnionNode };

type Selection =
  | { kind: "person"; id: string }
  | { kind: "union"; id: string }
  | { kind: "edge"; match: EdgeMatch }
  | null;

type Align = "left" | "center" | "right" | "top" | "middle" | "bottom";

function nodeDims(n: Node): { w: number; h: number } {
  return n.type === "union" ? { w: UNION_SIZE, h: UNION_SIZE } : { w: PERSON_WIDTH, h: PERSON_HEIGHT };
}

/**
 * First-load camera: frame the eldest generations at a readable zoom
 * instead of shrinking the whole tree to fit (tiny, unreadable text).
 * Runs once per loaded graph; the user can zoom/fit freely afterwards.
 */
function InitialFit({ graph, graphKey }: { graph: BuiltGraph | null; graphKey: string }) {
  const { fitView } = useReactFlow();
  const doneFor = useRef<string | null>(null);
  useEffect(() => {
    if (!graph || graph.nodes.length === 0 || doneFor.current === graphKey) return;
    doneFor.current = graphKey;
    const minY = Math.min(...graph.nodes.map((n) => n.position.y));
    const topNodes = graph.nodes.filter((n) => n.position.y <= minY + PERSON_HEIGHT * 3.2);
    const t = setTimeout(() => {
      fitView({ nodes: topNodes, padding: 0.18, maxZoom: 0.85, duration: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 350 });
    }, 30);
    return () => clearTimeout(t);
  }, [graph, graphKey, fitView]);
  return null;
}

export default function App() {
  const [brand, setBrand] = useBrand();
  const [data, rawDispatch] = useReducer(graphReducer, null);
  const [fileHandle, setFileHandle] = useState<FileSystemFileHandleLike | null>(null);
  const [graph, setGraph] = useState<BuiltGraph | null>(null);
  const [loading, setLoading] = useState(false);
  const [relayouting, setRelayouting] = useState(false);
  const [search, setSearch] = useState("");
  const [activeGotras, setActiveGotras] = useState<Set<string>>(new Set());
  const [selection, setSelection] = useState<Selection>(null);
  const [addingFirstPerson, setAddingFirstPerson] = useState(false);
  const [addingPerson, setAddingPerson] = useState(false);
  const [connectingPeople, setConnectingPeople] = useState(false);
  const [showStylePanel, setShowStylePanel] = useState(false);
  const [showRelationshipFinder, setShowRelationshipFinder] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  // One right-side overlay at a time (Ask xor Insights); Details never
  // renders behind either — see panelState.ts.
  const [overlay, setOverlay] = useState<OverlayPanel>(null);
  const [dismissedInsights, setDismissedInsights] = useState<Set<string>>(new Set());
  const [showTour, setShowTour] = useState(false);
  const [isSample, setIsSample] = useState(false);
  const [showHandwritten, setShowHandwritten] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(() => typeof window === "undefined" || window.innerWidth > 860);
  const [undoStack, setUndoStack] = useState<FamilyKnowledgeGraph[]>([]);
  const { toasts, push: toast } = useToasts();
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const dataRef = useRef<FamilyKnowledgeGraph | null>(null);
  const layoutSeqRef = useRef(0);
  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  const lastActionTypeRef = useRef<GraphAction["type"] | null>(null);
  const dispatch = useCallback((action: GraphAction) => {
    lastActionTypeRef.current = action.type;
    // Snapshot before every mutation so chat/voice edits (and any other
    // edit) are one-click reversible. LOAD/NEW_BLANK reset history.
    if (action.type === "LOAD" || action.type === "NEW_BLANK") {
      setUndoStack([]);
    } else if (dataRef.current) {
      const snapshot = dataRef.current;
      setUndoStack((prev) => [...prev.slice(-49), snapshot]);
    }
    rawDispatch(action);
  }, []);

  const handleUndo = useCallback(() => {
    setUndoStack((prev) => {
      const previous = prev[prev.length - 1];
      if (!previous) return prev;
      lastActionTypeRef.current = "LOAD";
      rawDispatch({ type: "LOAD", data: previous });
      toast("Undone — previous state restored", "info");
      return prev.slice(0, -1);
    });
  }, [toast]);

  useEffect(() => {
    if (undoStack.length === 0) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [undoStack.length]);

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
      const seq = ++layoutSeqRef.current;
      buildLayout(data)
        .then((built) => {
          if (layoutSeqRef.current !== seq) return;
          setGraph(built);
          setRelayouting(false);
          setLoading(false);
        })
        .catch(() => {
          if (layoutSeqRef.current !== seq) return;
          setRelayouting(false);
          setLoading(false);
          toast("Layout failed for this file — the tree data may be malformed. Your file was not changed.", "error");
        });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  const handleLoad = useCallback((loaded: FamilyKnowledgeGraph, handle: FileSystemFileHandleLike | null) => {
    setIsSample(false);
    setLoading(true);
    setFileHandle(handle);
    // Shareable link: reopen on the person named in #person=<id>.
    const hashPerson = window.location.hash.match(/#person=([^&]+)/);
    const hashId = hashPerson ? decodeURIComponent(hashPerson[1]) : null;
    setSelection(hashId && loaded.people[hashId] ? { kind: "person", id: hashId } : null);
    setActiveGotras(new Set(Object.keys(loaded.gotras)));
    dispatch({ type: "LOAD", data: loaded });
  }, [dispatch]);

  const handleSample = useCallback(() => {
    // Deep-clone so edits in the demo never mutate the bundled sample.
    handleLoad(structuredClone(sampleGraph), null);
    setIsSample(true);
    let tourDone = false;
    try {
      tourDone = localStorage.getItem(TOUR_DONE_KEY) === "1";
    } catch {
      tourDone = false;
    }
    if (!tourDone) setShowTour(true);
  }, [handleLoad]);

  const handleNew = useCallback(() => {
    setLoading(true);
    setFileHandle(null);
    setSelection(null);
    setActiveGotras(new Set());
    setShowHelp(true);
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

  // Applies live drag/selection changes to the rendered nodes immediately;
  // the graph/JSON itself is only updated (via SET_POSITION) on drag-stop,
  // see onNodeDragStop below -- so dragging doesn't spam the reducer/relayout.
  const onNodesChange = useCallback((changes: NodeChangeset<Node>) => {
    setGraph((g) => (g ? { ...g, nodes: changes.applyTo(g.nodes) } : g));
  }, []);

  const matchingIds = useMemo(() => {
    if (!data || !search.trim()) return null;
    return new Set(searchPeople(data.people, search));
  }, [data, search]);

  // Shareable view link (lightweight): selected person lives in the URL
  // hash (#person=<id>) so a copied link reopens on the same person.
  // Full state sharing remains a later phase.
  useEffect(() => {
    const id = selection?.kind === "person" ? selection.id : null;
    const next = id ? `#person=${encodeURIComponent(id)}` : "";
    if (window.location.hash !== next) {
      window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}${next}`);
    }
  }, [selection]);
  const insights = useMemo(
    () => (data ? computeInsights(data).filter((i) => !dismissedInsights.has(i.id)) : []),
    [data, dismissedInsights]
  );

  const styledNodes: Node[] = useMemo(() => {
    if (!graph) return [];
    const styleSettings = data?.styleSettings;
    return graph.nodes.map((n) => {
      if (n.type !== "person") return n;
      const person = (n.data as { person: Person }).person;
      const gotraOk = !person.gotra || activeGotras.size === 0 || activeGotras.has(person.gotra);
      const searchOk = !matchingIds || matchingIds.has(n.id);
      const dim = !gotraOk || !searchOk;
      return {
        ...n,
        style: { ...n.style, opacity: dim ? 0.35 : 1 },
        data: { ...n.data, styleSettings },
      };
    });
  }, [graph, activeGotras, matchingIds, data?.styleSettings]);

  const styledEdges = useMemo(() => {
    if (!graph) return [];
    const s = data?.styleSettings;
    const marker =
      s?.edgeArrow === "arrow"
        ? { type: MarkerType.Arrow }
        : s?.edgeArrow === "arrowclosed"
          ? { type: MarkerType.ArrowClosed }
          : undefined;
    return graph.edges.map((e) => {
      // Bridge (cross-family) and adopted edges carry semantic color/dash
      // info already baked in by layout.ts -- a global edgeColor override
      // only applies to plain edges, so the meaningful indicators stay visible.
      const isSemantic = e.style && (e.style as { stroke?: string }).stroke === "#c0392b";
      const style = isSemantic || !s?.edgeColor ? e.style : { ...e.style, stroke: s.edgeColor };
      return { ...e, style, markerEnd: marker };
    });
  }, [graph, data?.styleSettings]);

  const selectedNodeIds = useMemo(() => (graph ? graph.nodes.filter((n) => n.selected).map((n) => n.id) : []), [graph]);

  const handleAlign = useCallback(
    (align: Align) => {
      if (!graph || selectedNodeIds.length < 2) return;
      const nodes = graph.nodes.filter((n) => selectedNodeIds.includes(n.id));
      let target: number;
      if (align === "left") target = Math.min(...nodes.map((n) => n.position.x));
      else if (align === "right") target = Math.max(...nodes.map((n) => n.position.x + nodeDims(n).w));
      else if (align === "top") target = Math.min(...nodes.map((n) => n.position.y));
      else if (align === "bottom") target = Math.max(...nodes.map((n) => n.position.y + nodeDims(n).h));
      else if (align === "center") target = nodes.reduce((sum, n) => sum + n.position.x + nodeDims(n).w / 2, 0) / nodes.length;
      else target = nodes.reduce((sum, n) => sum + n.position.y + nodeDims(n).h / 2, 0) / nodes.length;

      const positions: Record<string, { x: number; y: number }> = {};
      for (const n of nodes) {
        const { w, h } = nodeDims(n);
        if (align === "left") positions[n.id] = { x: target, y: n.position.y };
        else if (align === "right") positions[n.id] = { x: target - w, y: n.position.y };
        else if (align === "center") positions[n.id] = { x: target - w / 2, y: n.position.y };
        else if (align === "top") positions[n.id] = { x: n.position.x, y: target };
        else if (align === "bottom") positions[n.id] = { x: n.position.x, y: target - h };
        else positions[n.id] = { x: n.position.x, y: target - h / 2 };
      }
      setGraph((g) => (g ? { ...g, nodes: g.nodes.map((n) => (positions[n.id] ? { ...n, position: positions[n.id] } : n)) } : g));
      dispatch({ type: "SET_POSITIONS", positions });
    },
    [graph, selectedNodeIds, dispatch]
  );

  if (!data) {
    return (
      <div className="app-shell">
        <a className="skip-link" href="#main-content">Skip to main content</a>
        <BrandHeader brand={brand} onSetBrand={setBrand} />
        <div id="main-content" style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
          {showHandwritten ? (
            <Suspense fallback={<div className="empty-state" style={{ paddingTop: 80 }}><Spinner label="Opening handwritten-tree reader…" /></div>}>
            <HandwrittenIngestion
              onCancel={() => setShowHandwritten(false)}
              onBuild={(graph) => {
                // Confirmed review enters through the same LOAD path as a
                // JSON file or the sample tree (FR-40).
                setShowHandwritten(false);
                handleLoad(graph, null);
              }}
            />
            </Suspense>
          ) : (
            <FileLoader
              onLoad={handleLoad}
              onNew={handleNew}
              onSample={handleSample}
              onHandwritten={() => setShowHandwritten(true)}
            />
          )}
        </div>
      </div>
    );
  }

  if (loading && !graph) {
    return (
      <div className="app-shell">
        <BrandHeader brand={brand} onSetBrand={setBrand} />
        <div className="empty-state" style={{ paddingTop: 90 }}>
          <div className="glyph" aria-hidden="true">❦</div>
          <p><Spinner label={`Laying out ${Object.keys(data.people).length} people…`} /></p>
        </div>
      </div>
    );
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

  const tourSteps: TourStep[] = [
    {
      target: '[data-tour="ask"]',
      title: "Meet the Raghavans of Thanjavur",
      body: "A fictional family — 50 people, 4 generations, three gothrams. The red dashed lines are marriages bridging gothrams. This button, Ask, is where the magic is: type or speak, and the tree answers.",
    },
    {
      target: '[data-tour="ask"]',
      title: "Ask how people are related",
      body: "We just asked for you — see the answer in the chat, with the full path and the Tamil kinship term. Try your own: \u201chow is … related to …?\u201d",
      onEnter: () => {
        setOverlay("assistant");
      },
    },
    {
      target: '[data-tour="insights"]',
      title: "Insights: discoveries first",
      body: "The tree notices things for you — marriages bridging gothrams, generations spanned — then gentle checks like missing parents. Nothing here needs fixing to explore.",
      onEnter: () => {
        setOverlay("insights");
      },
    },
    {
      target: '[data-tour="add-person"]',
      title: "Now make it yours",
      body: "Add a person here, or click anyone in the tree to add their spouse, children, and parents. When you're ready, start your own tree — it takes two minutes to see your family take shape.",
      onEnter: () => {
        setOverlay(null);
      },
    },
  ];

  const peopleCount = Object.keys(data.people).length;
  return (
    <ReactFlowProvider>
    <div className="app-shell">
      <BrandHeader
        brand={brand}
        onSetBrand={setBrand}
        context={
          <>
            <span className="topbar-divider" aria-hidden="true" />
            <div className="tree-title">
              <div className="tree-title-name">{data.title ?? "Family Tree"}</div>
              <div className="tree-title-meta">
                {peopleCount} {peopleCount === 1 ? "person" : "people"} · {Object.keys(data.gotras).length} gothrams
                {search.trim() ? ` · ${matchingIds?.size ?? 0} match${(matchingIds?.size ?? 0) === 1 ? "" : "es"}` : ""}
              </div>
            </div>
            <div className="topbar-search">
              <input
                type="search"
                placeholder="Search people…"
                aria-label="Search people by name or alias"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </>
        }
      >
        <div className="topbar-actions">
          <button
            className="btn btn-quiet btn-sm"
            aria-expanded={sidebarOpen}
            aria-label="Toggle filters panel"
            title="Show or hide the filters panel"
            onClick={() => setSidebarOpen((v) => !v)}
          >
            <span aria-hidden="true">☰</span><span className="btn-label">Filters</span>
          </button>
          <Toolbar
            layoutMode={(data.layoutMode ?? "vertical") as LayoutMode}
            onLayoutModeChange={(mode) => dispatch({ type: "SET_LAYOUT_MODE", mode })}
            onAddPerson={() => setAddingPerson(true)}
            onConnectPeople={() => setConnectingPeople(true)}
            onToggleStyle={() => setShowStylePanel((v) => !v)}
            onOpenRelationshipFinder={() => setShowRelationshipFinder(true)}
            onOpenHelp={() => setShowHelp(true)}
            onOpenAssistant={() => setOverlay((v) => toggleOverlay(v, "assistant"))}
            onOpenInsights={() => setOverlay((v) => toggleOverlay(v, "insights"))}
            insightCount={insights.filter((i) => i.severity !== "discovery").length}
            onUndo={handleUndo}
            canUndo={undoStack.length > 0}
            selectedCount={selectedNodeIds.length}
            onAlign={handleAlign}
          />
          <ExportControls
            title={data.title ?? "Family Tree"}
            gotras={data.gotras}
            data={data}
            fileHandle={fileHandle}
            onResetLayout={() => { dispatch({ type: "RESET_LAYOUT" }); toast("Layout reset to automatic", "info"); }}
            onToast={toast}
          />
        </div>
      </BrandHeader>
      <div className="workspace" id="main-content">
      <Sidebar
        open={sidebarOpen}
        gotras={data.gotras}
        activeGotras={activeGotras}
        onToggleGotra={toggleGotra}
        onAddGotra={(name, tamil, color) => dispatch({ type: "ADD_GOTRA", name, tamil, color })}
        regionProfile={data.regionProfile}
        onSetRegionProfile={(regionProfile) => dispatch({ type: "SET_REGION_PROFILE", regionProfile })}
      />
      <div className="canvas-wrap">
        {relayouting && (
          <div className="layout-toast" role="status">
            Updating layout…
          </div>
        )}
        {isEmpty && !addingFirstPerson && (
          <div className="empty-canvas">
            <div className="empty-canvas-card"><div className="eyebrow">Begin</div>
              <h3>Start with one person</h3>
              <p>
                Add yourself or the eldest ancestor you know. Then click any person to add their spouse,
                children, and parents — or open <strong>Ask</strong> and simply say
                “add spouse … to …”. The tree grows one relationship at a time.
              </p>
              <button className="btn btn-primary btn-lg" onClick={() => setAddingFirstPerson(true)}>
                + Add the first person
              </button>
            </div>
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
              toast(`${person.name} added — click them to add family`);
            }}
          />
        )}
        {addingPerson && (
          <PersonFormModal
            title="Add a new person"
            gotras={data.gotras}
            onCancel={() => setAddingPerson(false)}
            onSubmit={(person) => {
              dispatch({ type: "ADD_PERSON", person });
              setAddingPerson(false);
              toast(`${person.name} added to the tree`);
            }}
          />
        )}
        {connectingPeople && (
          <ConnectPeopleModal
            data={data}
            onCancel={() => setConnectingPeople(false)}
            onConfirm={(personId, otherId, relation) => {
              dispatch({ type: "LINK_EXISTING", personId, otherId, relation });
              setConnectingPeople(false);
            }}
          />
        )}
        {showRelationshipFinder && <RelationshipFinderPanel data={data} onClose={() => setShowRelationshipFinder(false)} />}
        {showHelp && <HelpPanel onClose={() => setShowHelp(false)} />}
        {showStylePanel && (
          <StyleSettingsPanel
            settings={data.styleSettings ?? {}}
            onChange={(patch) => dispatch({ type: "UPDATE_STYLE_SETTINGS", patch })}
            onClose={() => setShowStylePanel(false)}
          />
        )}
        <ReactFlow
          nodes={styledNodes}
          edges={styledEdges}
          nodeTypes={nodeTypes}
          fitView
          onlyRenderVisibleElements
          fitViewOptions={{ padding: 0.18, maxZoom: 0.85 }}
          minZoom={0.05}
          style={{ backgroundColor: data.styleSettings?.backgroundColor }}
          onNodesChange={onNodesChange}
          onNodeDragStop={(_, node) => dispatch({ type: "SET_POSITION", nodeId: node.id, x: node.position.x, y: node.position.y })}
          onNodeClick={(_, node) => {
            setOverlay(overlayAfterExplicitSelect());
            if (node.type === "person") {
              setSelection({ kind: "person", id: node.id });
            } else if (node.type === "union") {
              setSelection({ kind: "union", id: node.id.slice("union:".length) });
            }
          }}
          onEdgeClick={(_, edge) => {
            const d = edge.data as { union?: string; personId: string } | undefined;
            if (d) {
              setOverlay(overlayAfterExplicitSelect());
              setSelection({ kind: "edge", match: { union: d.union, personId: d.personId } });
            }
          }}
        >
          <InitialFit graph={graph} graphKey={`${data.title ?? ""}:${Object.keys(data.people).length}`} />
          <Background gap={26} size={1.4} color="#ddd0ba" />
          <Controls position="bottom-left" showInteractive={false} />
          <MiniMap position="bottom-right" style={{ width: 132, height: 84 }} pannable zoomable nodeColor="#c9a86a" maskColor="rgba(250,247,241,.72)" />
        </ReactFlow>
        {overlay === "insights" && (
          <InsightsPanel
            insights={insights}
            onSelectPerson={(id) => {
              setOverlay(overlayAfterExplicitSelect());
              setSelection({ kind: "person", id });
            }}
            onDismiss={(id) => setDismissedInsights((prev) => new Set(prev).add(id))}
            onClose={() => setOverlay(null)}
          />
        )}
        {overlay === "assistant" && (
          <AssistantPanel
            initialQuestion={isSample ? "How is Aadhya Raghavan related to Rajan Raghavan?" : undefined}
            data={data}
            onAction={dispatch}
            onSelectPerson={(id) => setSelection({ kind: "person", id })}
            onClose={() => setOverlay(null)}
          />
        )}
        {panelSelection && detailsVisible(true, overlay) && (
          <DetailsPanel
            data={data}
            selection={panelSelection}
            gotra={selectedPerson?.gotra ? data.gotras[selectedPerson.gotra] : undefined}
            onClose={() => setSelection(null)}
            onSelectPerson={(id) => setSelection({ kind: "person", id })}
            onUpdatePerson={(id, patch) => dispatch({ type: "UPDATE_PERSON", id, patch })}
            onSetPersonGotra={(id, gotraName) => dispatch({ type: "SET_PERSON_GOTRA", personId: id, gotraName })}
            onUpdateUnion={(id, patch) => dispatch({ type: "UPDATE_UNION", id, patch })}
            onUpdateEdge={(match, patch) => dispatch({ type: "UPDATE_EDGE", match, patch })}
            onAddSpouse={(personId, newPerson) => dispatch({ type: "ADD_SPOUSE", personId, newPerson })}
            onAddChild={(unionId, newPerson) => dispatch({ type: "ADD_CHILD", unionId, newPerson })}
            onAddParents={(personId, father, mother) => dispatch({ type: "ADD_PARENTS", personId, father, mother })}
            onLinkExisting={(personId, otherId, relation) => dispatch({ type: "LINK_EXISTING", personId, otherId, relation })}
            onDeletePerson={(id) => setConfirmDeleteId(id)}
          />
        )}
        {showTour && (
          <GuidedTour
            steps={tourSteps}
            onFinish={() => setShowTour(false)}
            finalCta={[
              { label: "+ Add your first person", onClick: () => setAddingPerson(true) },
              { label: "Start my own tree", onClick: handleNew },
            ]}
          />
        )}
      </div>
      </div>
      {confirmDeleteId && data.people[confirmDeleteId] && (
        <ConfirmDialog
          title={`Delete ${data.people[confirmDeleteId].name}?`}
          body="This removes the person and their relationship links from the tree. You can undo immediately afterwards with the Undo button."
          confirmLabel="Delete person"
          onCancel={() => setConfirmDeleteId(null)}
          onConfirm={() => {
            const name = data.people[confirmDeleteId].name;
            dispatch({ type: "DELETE_PERSON", id: confirmDeleteId });
            setSelection(null);
            setConfirmDeleteId(null);
            toast(`${name} deleted — Undo is available`, "info");
          }}
        />
      )}
      <ToastRegion toasts={toasts} />
    </div>
    </ReactFlowProvider>
  );
}
