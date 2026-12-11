import { useRef, useState } from "react";
import type { FamilyKnowledgeGraph } from "./graphTypes";

export function FileLoader({ onLoad }: { onLoad: (data: FamilyKnowledgeGraph) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleFile(file: File) {
    setError(null);
    try {
      const text = await file.text();
      const data = JSON.parse(text) as FamilyKnowledgeGraph;
      if (!data.people || !data.unions || !data.gotras) {
        throw new Error("This doesn't look like a family-knowledge-graph file (missing people/unions/gotras).");
      }
      onLoad(data);
    } catch (e) {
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
      <h2>Load your family graph JSON</h2>
      <p style={{ maxWidth: 420, textAlign: "center", color: "#555" }}>
        Nothing is uploaded anywhere. The file is read and parsed entirely in your browser.
      </p>
      <input
        ref={inputRef}
        type="file"
        accept="application/json"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
        }}
      />
      {error && <p style={{ color: "#c0392b" }}>{error}</p>}
    </div>
  );
}
