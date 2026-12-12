import { useState } from "react";
import { getNodesBounds, getViewportForBounds, useReactFlow, type Node } from "@xyflow/react";
import { toPng } from "html-to-image";
import jsPDF from "jspdf";
import type { FamilyKnowledgeGraph, Gotra } from "./graphTypes";
import type { FileSystemFileHandleLike } from "./FileLoader";

const IMAGE_WIDTH = 2400;
const IMAGE_HEIGHT = 1600;
const TITLE_HEIGHT = 70;
const LEGEND_HEIGHT = 50;
const PADDING = 20;

async function renderComposedCanvas(
  title: string,
  gotras: Record<string, Gotra>,
  nodes: Node[]
): Promise<HTMLCanvasElement> {
  const viewportEl = document.querySelector(".react-flow__viewport") as HTMLElement | null;
  if (!viewportEl) throw new Error("Graph viewport not found");

  const bounds = getNodesBounds(nodes);
  const viewport = getViewportForBounds(bounds, IMAGE_WIDTH, IMAGE_HEIGHT, 0.1, 2, PADDING);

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
  fileHandle,
  onResetLayout,
}: {
  title: string;
  gotras: Record<string, Gotra>;
  data: FamilyKnowledgeGraph;
  fileHandle: FileSystemFileHandleLike | null;
  onResetLayout: () => void;
}) {
  const { getNodes } = useReactFlow();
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
      setTimeout(() => setSaved(false), 2000);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Save failed");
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
      const pdf = new jsPDF({ orientation, unit: "px", format: [canvas.width, canvas.height] });
      pdf.addImage(canvas.toDataURL("image/png"), "PNG", 0, 0, canvas.width, canvas.height);
      pdf.save(`${title.replace(/[^a-z0-9]+/gi, "_")}.pdf`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Export failed");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div style={{ position: "absolute", top: 10, left: 10, display: "flex", gap: 8, flexDirection: "column", zIndex: 5 }}>
      <div style={{ display: "flex", gap: 8 }}>
        {fileHandle ? (
          <button onClick={saveToFile} disabled={busy !== null}>
            {busy === "save" ? "Saving…" : saved ? "Saved ✓" : "Save"}
          </button>
        ) : (
          <button onClick={exportJson} disabled={busy !== null}>
            {busy === "json" ? "Exporting…" : "Export updated JSON"}
          </button>
        )}
        <button onClick={exportPng} disabled={busy !== null}>
          {busy === "png" ? "Exporting…" : "Export PNG"}
        </button>
        <button onClick={exportJpeg} disabled={busy !== null}>
          {busy === "jpeg" ? "Exporting…" : "Export JPEG"}
        </button>
        <button onClick={exportPdf} disabled={busy !== null}>
          {busy === "pdf" ? "Exporting…" : "Export PDF"}
        </button>
        <button onClick={onResetLayout} disabled={busy !== null} title="Clear manual drag positions and re-run automatic layout">
          Reset Layout
        </button>
      </div>
      {error && <span style={{ color: "#c0392b", fontSize: 12, background: "#fff", padding: 4 }}>{error}</span>}
    </div>
  );
}
