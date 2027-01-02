import { useEffect, useMemo, useRef } from "react";
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  Controls,
  MiniMap,
  MarkerType,
  useReactFlow,
  type Edge as FlowEdge,
  type Node,
  type NodeChangeset,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import type { BuiltGraph } from "./layout";
import { PERSON_HEIGHT } from "./layout";
import { PersonNode } from "./nodes/PersonNode";
import { currentFitPadding } from "./canvasFit";
import { UnionNode } from "./nodes/UnionNode";

// Lazy-loaded canvas (Iteration 3): React Flow + node components live in
// this chunk, so the landing page no longer ships ~140 kB gzip of canvas
// code to visitors who only read the hero. App.tsx must not import
// @xyflow/react values — only types.

const nodeTypes = { person: PersonNode, union: UnionNode };

/**
 * First-load camera: frame the eldest generations at a readable zoom
 * instead of shrinking the whole tree to fit (tiny, unreadable text).
 * Runs once per loaded graph; the user can zoom/fit freely afterwards.
 */
function InitialFit({ graph, graphKey, rightPanelOpen }: { graph: BuiltGraph | null; graphKey: string; rightPanelOpen: boolean }) {
  const { fitView } = useReactFlow();
  const doneFor = useRef<string | null>(null);
  useEffect(() => {
    if (!graph || graph.nodes.length === 0 || doneFor.current === graphKey) return;
    doneFor.current = graphKey;
    const minY = Math.min(...graph.nodes.map((n) => n.position.y));
    const topNodes = graph.nodes.filter((n) => n.position.y <= minY + PERSON_HEIGHT * 3.2);
    const t = setTimeout(() => {
      fitView({ nodes: topNodes, padding: currentFitPadding(rightPanelOpen), maxZoom: 0.85, duration: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 350 });
    }, 30);
    return () => clearTimeout(t);
  }, [graph, graphKey, fitView, rightPanelOpen]);
  return null;
}

export interface CanvasViewProps {
  nodes: Node[];
  edges: FlowEdge[];
  graph: BuiltGraph | null;
  graphKey: string;
  /** Inspector/Ask/Insights overlay open — fit reserves its width. */
  rightPanelOpen?: boolean;
  backgroundColor?: string;
  edgeArrow?: "none" | "arrow" | "arrowclosed";
  edgeColor?: string;
  onNodesChange: (changes: NodeChangeset<Node>) => void;
  onNodeDragStop: (node: Node) => void;
  onNodeClick: (node: Node) => void;
  onEdgeClick: (edge: FlowEdge) => void;
}

export default function CanvasView(props: CanvasViewProps) {
  const styledEdges = useMemo(() => {
    const marker =
      props.edgeArrow === "arrow"
        ? { type: MarkerType.Arrow }
        : props.edgeArrow === "arrowclosed"
          ? { type: MarkerType.ArrowClosed }
          : undefined;
    return props.edges.map((e) => {
      // Bridge (cross-family) edges carry semantic color baked in by
      // layout.ts — a global edgeColor override only applies to plain
      // edges, so the meaningful indicators stay visible.
      const isSemantic = e.style && (e.style as { stroke?: string }).stroke === "#c0392b";
      const style = isSemantic || !props.edgeColor ? e.style : { ...e.style, stroke: props.edgeColor };
      return { ...e, style, markerEnd: marker };
    });
  }, [props.edges, props.edgeArrow, props.edgeColor]);

  return (
    <ReactFlowProvider>
      <ReactFlow
        nodes={props.nodes}
        edges={styledEdges}
        nodeTypes={nodeTypes}
        fitView
        onlyRenderVisibleElements
        fitViewOptions={{ padding: currentFitPadding(props.rightPanelOpen ?? false), maxZoom: 0.85 }}
        minZoom={0.05}
        style={{ backgroundColor: props.backgroundColor }}
        onNodesChange={props.onNodesChange}
        onNodeDragStop={(_, node) => props.onNodeDragStop(node)}
        onNodeClick={(_, node) => props.onNodeClick(node)}
        onEdgeClick={(_, edge) => props.onEdgeClick(edge)}
      >
        <InitialFit graph={props.graph} graphKey={props.graphKey} rightPanelOpen={props.rightPanelOpen ?? false} />
        <Background gap={26} size={1.4} color="#ddd0ba" />
        <Controls position="bottom-left" showInteractive={false} />
        <MiniMap position="bottom-right" style={{ width: 132, height: 84 }} pannable zoomable nodeColor="#c9a86a" maskColor="rgba(250,247,241,.72)" />
      </ReactFlow>
    </ReactFlowProvider>
  );
}
