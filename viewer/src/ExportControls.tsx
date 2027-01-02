import { useState } from "react";
import { PERSON_HEIGHT, PERSON_WIDTH, UNION_SIZE } from "./layout";
import type { FamilyKnowledgeGraph, Gotra } from "./graphTypes";
import type { FileSystemFileHandleLike } from "./FileLoader";
import { MenuDivider, MenuItem, OverflowMenu } from "./OverflowMenu";

const IMAGE_WIDTH = 2400;
const IMAGE_HEIGHT = 1600;
const TITLE_HEIGHT = 70;
const LEGEND_HEIGHT = 50;
const PADDING = 20;

export interface ExportNode { type?: string; position: { x: number; y: number } }

// Bounds/viewport math inlined (Iteration 3) so ExportControls no longer
// imports @xyflow/react — that keeps React Flow out of the landing bundle
// now that the canvas is lazy-loaded. Same fit-with-padding semantics as
// xyflow's getNodesBounds/getViewportForBounds (zoom clamped 0.1–2).
function nodesBounds(nodes: ExportNode[]) {
  let x = Infinity, y = Infinity, x2 = -Infinity, y2 = -Infinity;
  for (const n of nodes) {
    const w = n.type === "union" ? UNION_SIZE : PERSON_WIDTH;
    const h = n.type === "union" ? UNION_SIZE : PERSON_HEIGHT;
    x = Math.min(x, n.position.x); y = Math.min(y, n.position.y);
    x2 = Math.max(x2, n.position.x + w); y2 = Math.max(y2, n.position.y + h);
  }
  return { x, y, width: x2 - x, height: y2 - y };
}

function viewportForBounds(b: { x: number; y: number; width: number; height: number }) {
  const zoom = Math.min(2, Math.max(0.1, Math.min(
    (IMAGE_WIDTH - PADDING * 2) / Math.max(b.width, 1),
    (IMAGE_HEIGHT - PADDING * 2) / Math.max(b.height, 1)
  )));
  return {
    x: (IMAGE_WIDTH - b.width * zoom) / 2 - b.x * zoom,
    y: (IMAGE_HEIGHT - b.height * zoom) / 2 - b.y * zoom,
    zoom,
  };
}

async function renderComposedCanvas(
  title: string,
  gotras: Record<string, Gotra>,
  nodes: ExportNode[]
): Promise<HTMLCanvasElement> {
  const viewportEl = document.querySelector(".react-flow__viewport") as HTMLElement | null;
  if (!viewportEl) throw new Error("Graph viewport not found");

  const viewport = viewportForBounds(nodesBounds(nodes));

  const { toPng } = await import("html-to-image");
  const graphDataUrl = await toPng(viewportEl, {
    backgroundColor: "#ffffff",
    width: IMAGE_WIDTH,
    height: IMAGE_HEIGHT,
    style: {
      width: `${IMAGE_WIDTH}px`,
      height: `${IMAGE_HEIGHT}px`,
      transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.zoom})`,
    },
  });

  const img = new Image();
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error("Failed to decode rendered graph image"));
    img.src = graphDataUrl;
  });

  const gotraEntries = Object.entries(gotras);
  const canvas = document.createElement("canvas");
  canvas.width = IMAGE_WIDTH;
  canvas.height = IMAGE_HEIGHT + TITLE_HEIGHT + LEGEND_HEIGHT;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "#111111";
  ctx.font = "bold 36px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(title, canvas.width / 2, TITLE_HEIGHT - 20);

  ctx.drawImage(img, 0, TITLE_HEIGHT, IMAGE_WIDTH, IMAGE_HEIGHT);

  const legendY = TITLE_HEIGHT + IMAGE_HEIGHT + LEGEND_HEIGHT / 2 + 8;
  let x = PADDING;
  ctx.font = "22px sans-serif";
  ctx.textAlign = "left";
  for (const [, g] of gotraEntries) {
    ctx.fillStyle = g.color;
    ctx.beginPath();
    ctx.arc(x + 8, legendY - 7, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#111111";
    const label = g.name;
    ctx.fillText(label, x + 22, legendY);
    x += 22 + ctx.measureText(label).width + 30;
  }

  return canvas;
}

export function ExportControls({
  title,
  gotras,
  data,
  nodes,
  fileHandle,
  onResetLayout,
  onToast,
  onSaved,
}: {
  title: string;
  gotras: Record<string, Gotra>;
  data: FamilyKnowledgeGraph;
  nodes: ExportNode[];
  fileHandle: FileSystemFileHandleLike | null;
  onResetLayout: () => void;
  onToast?: (message: string, kind?: "success" | "error" | "info") => void;
  /** Called after Save-to-file or JSON export succeeds (clears dirty chip). */
  onSaved?: () => void;
}) {
  const getNodes = () => nodes;
  const [busy, setBusy] = useState<"png" | "pdf" | "jpeg" | "save" | "json" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function saveToFile() {
    if (!fileHandle) return;
    setBusy("save");
    setError(null);
    try {
      const writable = await fileHandle.createWritable();
      await writable.write(JSON.stringify(data, null, 2));
      await writable.close();
      setSaved(true);
      onSaved?.();
      onToast?.("Saved to your family file");
      setTimeout(() => setSaved(false), 2000);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Save failed");
      onToast?.("Save failed — your file was not changed", "error");
    } finally {
      setBusy(null);
    }
  }

  function exportJson() {
    setBusy("json");
    setError(null);
    try {
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const link = document.createElement("a");
      link.download = `${title.replace(/[^a-z0-9]+/gi, "_")}.json`;
      link.href = URL.createObjectURL(blob);
      link.click();
      URL.revokeObjectURL(link.href);
      onSaved?.();
      onToast?.("JSON exported — keep it safe, it is your tree");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Export failed");
    } finally {
      setBusy(null);
    }
  }

  async function exportPng() {
    setBusy("png");
    setError(null);
    try {
      const canvas = await renderComposedCanvas(title, gotras, getNodes());
      const link = document.createElement("a");
      link.download = `${title.replace(/[^a-z0-9]+/gi, "_")}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
      onToast?.("PNG poster downloaded");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Export failed");
    } finally {
      setBusy(null);
    }
  }

  async function exportJpeg() {
    setBusy("jpeg");
    setError(null);
    try {
      const canvas = await renderComposedCanvas(title, gotras, getNodes());
      const link = document.createElement("a");
      link.download = `${title.replace(/[^a-z0-9]+/gi, "_")}.jpg`;
      link.href = canvas.toDataURL("image/jpeg", 0.92);
      link.click();
      onToast?.("JPEG downloaded");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Export failed");
    } finally {
      setBusy(null);
    }
  }

  async function exportPdf() {
    setBusy("pdf");
    setError(null);
    try {
      const canvas = await renderComposedCanvas(title, gotras, getNodes());
      const orientation = canvas.width >= canvas.height ? "landscape" : "portrait";
      const { default: jsPDF } = await import("jspdf");
      const pdf = new jsPDF({ orientation, unit: "px", format: [canvas.width, canvas.height] });
      pdf.addImage(canvas.toDataURL("image/png"), "PNG", 0, 0, canvas.width, canvas.height);
      pdf.save(`${title.replace(/[^a-z0-9]+/gi, "_")}.pdf`);
      onToast?.("PDF downloaded");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Export failed");
    } finally {
      setBusy(null);
    }
  }

  // Progressive disclosure (Phase 10 step 3): export formats and Reset
  // Layout live under one "Export ▾" menu instead of a second toolbar row
  // of equal-weight buttons. Save stays visible when a file is open —
  // it is the one export-adjacent action people need repeatedly.
  return (
    <div style={{ display: "contents" }}>
      {fileHandle && (
        <button
          onClick={saveToFile}
          disabled={busy !== null}
          aria-label="Save changes to your family graph file"
          className="btn btn-gold"
        >
          {busy === "save" ? "Saving…" : saved ? "Saved ✓" : "Save"}
        </button>
      )}
      <OverflowMenu
        label={busy !== null && busy !== "save" ? "Exporting…" : "Export"}
        ariaLabel="Export and layout options"
        title="Download this tree as JSON, PNG, JPEG, or PDF"
        disabled={busy !== null}
      >
        {(close) => (
          <>
            {!fileHandle && (
              <MenuItem
                disabled={busy !== null}
                onClick={() => {
                  close();
                  exportJson();
                }}
              >
                Export updated JSON
              </MenuItem>
            )}
            <MenuItem
              disabled={busy !== null}
              onClick={() => {
                close();
                void exportPng();
              }}
            >
              Export PNG
            </MenuItem>
            <MenuItem
              disabled={busy !== null}
              onClick={() => {
                close();
                void exportJpeg();
              }}
            >
              Export JPEG
            </MenuItem>
            <MenuItem
              disabled={busy !== null}
              onClick={() => {
                close();
                void exportPdf();
              }}
            >
              Export PDF
            </MenuItem>
            <MenuDivider />
            <MenuItem
              disabled={busy !== null}
              title="Clear manual drag positions and re-run automatic layout"
              onClick={() => {
                close();
                onResetLayout();
              }}
            >
              Reset Layout
            </MenuItem>
          </>
        )}
      </OverflowMenu>
      {error && (
        <span role="alert" style={{ color: "#c0392b", fontSize: 12, background: "#fff", padding: 4 }}>
          {error}
        </span>
      )}
    </div>
  );
}
