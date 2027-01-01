import { useRef, useState } from "react";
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
}: {
  onLoad: (data: FamilyKnowledgeGraph, handle: FileSystemFileHandleLike | null) => void;
  onNew: () => void;
  onSample: () => void;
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

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        height: "100%",
        gap: 12,
      }}
    >
      <h2>Load or start a family graph</h2>
      <p style={{ maxWidth: 420, textAlign: "center", color: "#555" }}>
        Nothing is uploaded anywhere. The file is read (and, in supported browsers, saved back) entirely in your browser.
      </p>
      {supportsFileSystemAccess ? (
        <button onClick={handleOpenWithFileSystemAccess}>Open family graph JSON…</button>
      ) : (
        <input
          ref={inputRef}
          type="file"
          accept="application/json"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleFile(file);
          }}
        />
      )}
      <button onClick={onSample}>Try sample tree</button>
      <p style={{ maxWidth: 420, textAlign: "center", color: "#555", margin: 0 }}>
        No file handy? Explore a fictional 50-person, three-gothram demo family first.
      </p>
      <button onClick={onNew}>Start a new blank tree</button>
      {error && <p style={{ color: "#c0392b" }}>{error}</p>}
    </div>
  );
}
