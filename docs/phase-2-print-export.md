# Phase 2 — Print/Share Polish

**Branch:** `phase-2-print-export`
**Goal:** Export the full laid-out tree (not just the current viewport) as a print-quality PNG or PDF, with a title header and gothram legend baked in — for printing/sharing at family gatherings (FR-4.4).

## Approach (`viewer/src/ExportControls.tsx`)

1. Compute the bounding box of **all** nodes (`getNodesBounds`, from `@xyflow/react`) — not just what's currently visible on screen — and the viewport transform needed to fit that whole box into a fixed 2400×1600 canvas (`getViewportForBounds`).
2. Temporarily apply that transform to the `.react-flow__viewport` element and rasterize it with `html-to-image`'s `toPng`.
3. Compose the final output on an off-screen `<canvas>`: title text on top, the rasterized graph in the middle, and a gothram color-swatch legend along the bottom — this keeps the legend/title out of the interactive canvas (so it doesn't clutter normal use) while still baking it into the exported artifact.
4. **PNG:** the canvas is exported directly via `canvas.toDataURL` and downloaded.
5. **PDF:** the same canvas is embedded into a single-page `jsPDF` document sized to match the image's pixel dimensions (via `jsPDF`), then downloaded.

Tiling across multiple printed pages (for a literal wall-sized chart) was considered but dropped from this phase's scope — a single high-resolution image/PDF is enough for a one-off reunion printout, and most print shops / home printers can scale-to-fit or tile a single PDF page themselves.

## Verification performed

Exercised both buttons in a real browser against the same synthetic dataset used for Phase 1, intercepting the download mechanism (rather than touching the OS downloads folder) to confirm success without relying on visual-only checks:

* **Export PNG:** captured the generated `data:image/png;base64,...` URI directly off the anchor element before the browser's download dialog fired — 222 KB, correct filename (`Sample_Test_Graph.png`).
* **Export PDF:** patched `URL.createObjectURL` to capture the `Blob` jsPDF hands to the browser — confirmed a valid `application/pdf` blob (~12 MB, expected for an embedded 2400×1720 uncompressed PNG at print resolution).

No console errors in either path.
