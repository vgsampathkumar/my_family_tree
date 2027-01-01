import React, { useRef, useState } from "react";
import type { FamilyKnowledgeGraph } from "./graphTypes";

// Minimal local shape for the File System Access API (not guaranteed to be
// present in every TS lib target), so we can feature-detect without
// depending on a specific TypeScript lib version.
export interface FileSystemFileHandleLike {
  getFile(): Promise<File>;
  createWritable(): Promise<{ write(data: string): Promise<void>; close(): Promise<void> }>;
}

declare global {
  interface Window {
    showOpenFilePicker?: (options?: unknown) => Promise<FileSystemFileHandleLike[]>;
  }
}

export function FileLoader({
  onLoad,
  onNew,
  onSample,
  onHandwritten,
}: {
  onLoad: (data: FamilyKnowledgeGraph, handle: FileSystemFileHandleLike | null) => void;
  onNew: () => void;
  onSample: () => void;
  onHandwritten: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const supportsFileSystemAccess = typeof window !== "undefined" && !!window.showOpenFilePicker;

  function parseAndLoad(text: string, handle: FileSystemFileHandleLike | null) {
    const data = JSON.parse(text) as FamilyKnowledgeGraph;
    if (!data.people || !data.unions || !data.gotras) {
      throw new Error("This doesn't look like a family-knowledge-graph file (missing people/unions/gotras).");
    }
    onLoad(data, handle);
  }

  async function handleFile(file: File) {
    setError(null);
    try {
      parseAndLoad(await file.text(), null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to read file");
    }
  }

  async function handleOpenWithFileSystemAccess() {
    setError(null);
    try {
      const [handle] = await window.showOpenFilePicker!({
        types: [{ description: "Family graph JSON", accept: { "application/json": [".json"] } }],
      });
      const file = await handle.getFile();
      parseAndLoad(await file.text(), handle);
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return; // user cancelled picker
      setError(e instanceof Error ? e.message : "Failed to read file");
    }
  }

  const card: React.CSSProperties = {
    flex: "1 1 220px",
    maxWidth: 300,
    border: "1px solid #e3e3e3",
    borderRadius: 14,
    padding: "20px 18px",
    textAlign: "center",
    background: "#fff",
    boxShadow: "0 4px 18px rgba(0,0,0,0.06)",
    display: "flex",
    flexDirection: "column",
    gap: 8,
    alignItems: "center",
  };
  const primaryBtn: React.CSSProperties = {
    fontSize: 15,
    padding: "9px 16px",
    borderRadius: 9,
    border: "none",
    background: "#1f6f4a",
    color: "#fff",
    cursor: "pointer",
  };
  const plainBtn: React.CSSProperties = { ...primaryBtn, background: "#fff", color: "#1f6f4a", border: "1px solid #1f6f4a" };

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%", gap: 14, padding: 20, overflowY: "auto" }}>
      <h2 style={{ margin: 0 }}>Your family, one connected tree</h2>
      <p style={{ maxWidth: 560, textAlign: "center", color: "#555", margin: 0, lineHeight: 1.55 }}>
        Explore generations by gothram, see how any two relatives are connected, and grow the tree by
        clicking people — or by typing and speaking. Nothing is uploaded anywhere; your file stays in your browser.
      </p>
      <div style={{ display: "flex", gap: 14, flexWrap: "wrap", justifyContent: "center", width: "100%" }}>
        <div style={card}>
          <div style={{ fontSize: 28 }} aria-hidden>🌳</div>
          <strong>See it in action</strong>
          <span style={{ color: "#555", fontSize: 14, lineHeight: 1.5 }}>
            Meet the Raghavans of Thanjavur — a fictional family, 50 people, 4 generations, three gothrams. Click anyone, ask how people are related, try adding relatives.
          </span>
          <button style={primaryBtn} onClick={onSample}>Try sample tree</button>
        </div>
        <div style={card}>
          <div style={{ fontSize: 28 }} aria-hidden>📂</div>
          <strong>Open your family file</strong>
          <span style={{ color: "#555", fontSize: 14, lineHeight: 1.5 }}>
            Load your family-knowledge-graph JSON. Edits save back to the same file in supported browsers.
          </span>
          {supportsFileSystemAccess ? (
            <button style={plainBtn} onClick={handleOpenWithFileSystemAccess}>Open family graph JSON…</button>
          ) : (
            <input
              ref={inputRef}
              type="file"
              accept="application/json"
              aria-label="Open family graph JSON"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFile(file);
              }}
            />
          )}
        </div>
        <div style={card}>
          <div style={{ fontSize: 28 }} aria-hidden>📷</div>
          <strong>Have a handwritten tree?</strong>
          <span style={{ color: "#555", fontSize: 14, lineHeight: 1.5 }}>
            Watch Paramparai read a notebook page — Tamil and English names, hand-drawn lines —
            check what it found, and see it become an interactive tree. Photos are read on your
            device only, never uploaded.
          </span>
          <button style={plainBtn} onClick={onHandwritten}>📷 Have a handwritten tree?</button>
          <a
            href="https://github.com/vgsampathkumar/my_family_tree/blob/main/demo/paramparai-demo.mp4"
            target="_blank"
            rel="noreferrer"
            style={{ fontSize: 13, color: "#7a4a1e" }}
          >
            ▶ Watch the 78-second demo video
          </a>
        </div>
        <div style={card}>
          <div style={{ fontSize: 28 }} aria-hidden>✏️</div>
          <strong>Start from scratch</strong>
          <span style={{ color: "#555", fontSize: 14, lineHeight: 1.5 }}>
            Begin with one person and add spouse, children, and parents step by step — no file needed.
          </span>
          <button style={plainBtn} onClick={onNew}>Start a new blank tree</button>
        </div>
      </div>
      {error && <p style={{ color: "#c0392b" }}>{error}</p>}
    </div>
  );
}
