import { useRef, useState } from "react";
import type { FamilyKnowledgeGraph } from "./graphTypes";
import { Modal, ModalCloseButton } from "./ui";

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
  const [showDemo, setShowDemo] = useState(false);
  const supportsFileSystemAccess = typeof window !== "undefined" && !!window.showOpenFilePicker;

  function parseAndLoad(text: string, handle: FileSystemFileHandleLike | null) {
    let data: FamilyKnowledgeGraph;
    try {
      data = JSON.parse(text) as FamilyKnowledgeGraph;
    } catch {
      throw new Error("That file isn't valid JSON. Choose the family-knowledge-graph .json file you exported or saved from Paramparai / Vamsavali — not a photo, PDF, or spreadsheet.");
    }
    const isRecord = (v: unknown) => !!v && typeof v === "object" && !Array.isArray(v);
    if (!isRecord(data) || !isRecord(data.people) || !isRecord(data.unions) || !isRecord(data.gotras) || !Array.isArray(data.edges)) {
      throw new Error("This JSON doesn't look like a family tree file (it is missing people, unions, or gothrams). If you exported it from here, re-export and try again; your original file has not been changed.");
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
    <main className="landing">
      <div className="landing-inner">
        <section className="hero">
          <div>
            <span className="eyebrow">Gothram-aware · Private by design</span>
            <h1>Your family, <em>one connected tree</em></h1>
            <p className="hero-lede">
              From a grandfather's handwritten notebook to a living tree you can ask questions of —
              explore generations by gothram, see how any two relatives are connected, and grow the
              tree by clicking people, typing, or speaking.
            </p>
            <div className="path-grid" role="group" aria-label="Choose how to start">
              <button className="path-card path-primary" onClick={onNew}>
                <span className="path-icon" aria-hidden="true">🌱</span>
                <span className="path-title">1 · Start my own tree</span>
                <span className="path-desc">Begin with yourself, then add father, mother and family by clicking, typing or speaking.</span>
              </button>
              <button className="path-card" onClick={onHandwritten}>
                <span className="path-icon" aria-hidden="true">📓</span>
                <span className="path-title">2 · I have a handwritten tree</span>
                <span className="path-desc">Upload a photo of the notebook page — we read it, you check every name, the tree builds itself.</span>
              </button>
              <button className="path-card" onClick={onSample}>
                <span className="path-icon" aria-hidden="true">👀</span>
                <span className="path-title">3 · Try the sample tree</span>
                <span className="path-desc">Explore the fictional Raghavan family first — 50 people, guided tour included.</span>
              </button>
            </div>
            <div className="hero-secondary">
              {supportsFileSystemAccess ? (
                <button onClick={handleOpenWithFileSystemAccess}>Open my saved tree file…</button>
              ) : (
                <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 14 }}>
                  Open your family file
                  <input
                    ref={inputRef}
                    type="file"
                    accept="application/json"
                    aria-label="Open family graph JSON"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = "";
                      if (file) handleFile(file);
                    }}
                  />
                </label>
              )}
              <button onClick={() => setShowDemo(true)}>
                ▶ Watch the 78-second demo
              </button>
            </div>
            <p className="trust-line">
              <span className="dot" aria-hidden="true">◆</span>
              Nothing is uploaded anywhere — your file and photos stay in your browser.
            </p>
            {error && (
              <p className="error-banner" role="alert">
                {error}{" "}
                <button className="btn btn-quiet btn-sm" onClick={() => setError(null)}>Dismiss</button>
              </p>
            )}
            {!supportsFileSystemAccess && (
              <p className="trust-line">
                <span className="dot" aria-hidden="true">◆</span>
                Your browser can open and export files, but saving straight back to the same file needs Chrome or Edge. Everything else works here.
              </p>
            )}
          </div>

          <div className="hero-visual" aria-hidden="true">
            <div className="notebook-mini">
              K. Devanathan (1932–2015) + Mangalam<br />
              ├─ Rajaraman · Revathi · Selvam (?)<br />
              └─ Bharadwaja gotram — check with athai
            </div>
            <div className="mini-tree">
              <div className="mini-row">
                <span className="mini-person" style={{ ["--c" as string]: "#6d1f2c" }}>K. Devanathan<small>Bharadwaja</small></span>
                <span className="mini-person" style={{ ["--c" as string]: "#322c6e" }}>Mangalam<small>Kashyapa</small></span>
              </div>
              <span className="mini-link" />
              <div className="mini-row">
                <span className="mini-person" style={{ ["--c" as string]: "#6d1f2c" }}>Rajaraman</span>
                <span className="mini-person" style={{ ["--c" as string]: "#6d1f2c" }}>Revathi</span>
                <span className="mini-person" style={{ ["--c" as string]: "#a97b1c" }}>Selvam <span className="badge badge-warn">check</span></span>
              </div>
              <span className="mini-link" />
              <div className="mini-row">
                <span className="mini-person" style={{ ["--c" as string]: "#322c6e" }}>Karthikeyan</span>
                <span className="mini-person" style={{ ["--c" as string]: "#322c6e" }}>Deepak</span>
              </div>
            </div>
            <div className="hero-answer">
              “How is Karthikeyan related to K. Devanathan?”<br />
              <strong>His grandson — in Tamil, Devanathan is Karthikeyan's Thatha.</strong>
            </div>
          </div>
        </section>

        <section className="proof-strip" aria-label="What makes it different">
          <article className="proof-card">
            <span className="proof-icon" aria-hidden="true">✎</span>
            <h3>Notebook to tree</h3>
            <p>Watch a handwritten page — Tamil and English names, hand-drawn lines — being read, checked by you name by name, and built into an interactive tree.</p>
          </article>
          <article className="proof-card">
            <span className="proof-icon" aria-hidden="true">❦</span>
            <h3>Gothram, understood</h3>
            <p>Cross-gothram marriage bridges, mother's-gotra checks for North India, and discoveries first: “7 marriages bridge different gothrams.”</p>
          </article>
          <article className="proof-card">
            <span className="proof-icon" aria-hidden="true">?</span>
            <h3>Ask in plain words</h3>
            <p>“How is Aadhya related to Rajan?” — answered with the full path, the plain label, and the Tamil kinship term: <em>Thatha</em>. Type it or say it.</p>
          </article>
        </section>

        <p className="landing-foot">
          Sample families are fictional. Your real tree never leaves your device.
        </p>
      </div>
      {showDemo && (
        <Modal label="Paramparai demo video" onClose={() => setShowDemo(false)} wide>
          <h3>Paramparai in 78 seconds</h3>
          <p className="muted" style={{ margin: "6px 0 14px", lineHeight: 1.6 }}>
            A handwritten notebook page is read, checked name by name, built into a living
            tree — then asked how Karthikeyan is related to K. Devanathan.
          </p>
          <video
            className="demo-video"
            src="/demo/paramparai-demo.mp4"
            poster="/demo/paramparai-demo-poster.jpg"
            controls
            autoPlay
            playsInline
            preload="metadata"
          >
            <track kind="captions" src="/demo/paramparai-demo.vtt" srcLang="en" label="English" default />
            Your browser can't play this video here.{" "}
            <a href="/demo/paramparai-demo.mp4">Open the demo video directly</a>.
          </video>
          <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 14 }}>
            <ModalCloseButton className="btn btn-secondary" onClick={() => setShowDemo(false)}>
              Close
            </ModalCloseButton>
          </div>
        </Modal>
      )}
    </main>
  );
}
