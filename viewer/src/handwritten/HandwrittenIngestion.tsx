import React, { useEffect, useMemo, useRef, useState } from "react";
import type { FamilyKnowledgeGraph } from "../graphTypes";
import {
  LOW_CONFIDENCE_THRESHOLD,
  SampleExtractorProvider,
  providerForUpload,
  type ExtractionResult,
} from "./extractor";
import {
  createReviewState,
  emptyReviewState,
  newManualPerson,
  newManualRelationship,
  reviewToGraph,
  updateReviewPerson,
  updateReviewRelationship,
  validateReview,
  type ReviewState,
} from "./reviewToGraph";
import { SAMPLE_NOTEBOOK_TITLE } from "./sampleExtraction";
import { GotraCombobox } from "../GotraCombobox";

// Phase 10 ingestion flow (FR-37..FR-42):
//   sample notebook view → "Watch Paramparai read it" → review → tree
//   own photo upload     → local extractor (or honest guidance) → review
// Nothing is built until the user confirms on the review screen.

type Stage = "notebook" | "reading" | "review";

const SAMPLE_IMAGE_URL = `${import.meta.env.BASE_URL}sample-handwritten-tree.svg`;

const READING_STEPS = [
  "Looking at the page…",
  "Reading names — Tamil and English…",
  "Following the lines between couples and children…",
  "Noting years, gothram, and the crossed-out bits…",
];

const primaryBtn: React.CSSProperties = {
  fontSize: 15,
  padding: "10px 18px",
  borderRadius: 9,
  border: "none",
  background: "#1f6f4a",
  color: "#fff",
  cursor: "pointer",
};
const plainBtn: React.CSSProperties = {
  ...primaryBtn,
  background: "#fff",
  color: "#1f6f4a",
  border: "1px solid #1f6f4a",
};
const smallBtn: React.CSSProperties = {
  fontSize: 13,
  padding: "4px 10px",
  borderRadius: 7,
  border: "1px solid #cbd5c0",
  background: "#fff",
  cursor: "pointer",
  whiteSpace: "nowrap",
};

function confidenceBadge(confidence: number): React.ReactNode {
  const pct = Math.round(confidence * 100);
  const low = confidence < LOW_CONFIDENCE_THRESHOLD;
  return (
    <span
      title={low ? "Low confidence — please check this against the page" : "Extractor confidence"}
      style={{
        fontSize: 12,
        fontWeight: 600,
        padding: "2px 8px",
        borderRadius: 999,
        whiteSpace: "nowrap",
        background: low ? "#fef3c7" : "#e7f4ec",
        color: low ? "#92400e" : "#166534",
        border: `1px solid ${low ? "#f59e0b" : "#86c79b"}`,
      }}
    >
      {low ? "⚠ " : ""}
      {pct}%
    </span>
  );
}

export function HandwrittenIngestion({
  onBuild,
  onCancel,
}: {
  onBuild: (graph: FamilyKnowledgeGraph) => void;
  onCancel: () => void;
}) {
  const [stage, setStage] = useState<Stage>("notebook");
  const [readingStep, setReadingStep] = useState(0);
  const [review, setReview] = useState<ReviewState | null>(null);
  const [guidance, setGuidance] = useState<string | null>(null);
  const [sourceLabel, setSourceLabel] = useState<string>(SAMPLE_NOTEBOOK_TITLE);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [isManual, setIsManual] = useState(false);
  const [busy, setBusy] = useState(false);
  const [relType, setRelType] = useState<"spouse" | "parent-child">("spouse");
  const [relFrom, setRelFrom] = useState("");
  const [relTo, setRelTo] = useState("");
  const uploadRef = useRef<HTMLInputElement>(null);
  const photoUrlRef = useRef<string | null>(null);

  useEffect(
    () => () => {
      if (photoUrlRef.current) URL.revokeObjectURL(photoUrlRef.current);
    },
    [],
  );

  // "Watch Paramparai read it": walk the reading steps, then run the
  // sample provider. The sample extraction is bundled demo data (FR-38) —
  // the copy says so; it never claims OCR ran.
  useEffect(() => {
    if (stage !== "reading") return;
    if (readingStep < READING_STEPS.length) {
      const t = setTimeout(() => setReadingStep((s) => s + 1), 650);
      return () => clearTimeout(t);
    }
    let cancelled = false;
    new SampleExtractorProvider().extract({ source: "sample" }).then((result) => {
      if (cancelled) return;
      setReview(createReviewState(result));
      setGuidance(
        "This is what Paramparai read from the sample page (bundled demo extraction — " +
          "a local vision model would produce the same kind of draft from your photo). " +
          "Check every name and line, fix anything wrong, then build the tree.",
      );
      setStage("review");
    });
    return () => {
      cancelled = true;
    };
  }, [stage, readingStep]);

  async function handleUpload(file: File) {
    setBusy(true);
    setGuidance(null);
    if (photoUrlRef.current) URL.revokeObjectURL(photoUrlRef.current);
    const url = URL.createObjectURL(file);
    photoUrlRef.current = url;
    setPhotoUrl(url);
    setSourceLabel(file.name);
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const provider = providerForUpload();
      const result: ExtractionResult = await provider.extract({
        source: "upload",
        fileName: file.name,
        mimeType: file.type,
        bytes,
      });
      if (result.status === "ok" && result.people.length > 0) {
        setIsManual(false);
        setReview(createReviewState(result));
        setGuidance(
          `Read on this device by ${provider.label}. Nothing was uploaded. ` +
            "Check every name and line before building — the reader can misread handwriting.",
        );
      } else {
        // FR-42: never fake OCR. Guide into manual review entry with the
        // photo alongside for reference.
        setIsManual(true);
        setReview({ ...emptyReviewState(), people: [newManualPerson()] });
        setGuidance(
          (result.message ?? "Paramparai could not read this photo automatically.") +
            " Type the people you can see in your photo below, add their relationships, " +
            "and Paramparai will build the same interactive tree.",
        );
      }
      setStage("review");
    } finally {
      setBusy(false);
    }
  }

  const issues = useMemo(() => (review ? validateReview(review) : []), [review]);
  const includedCount = review?.people.filter((p) => p.included).length ?? 0;
  const includedRelCount = review?.relationships.filter((r) => r.included).length ?? 0;
  const nameOf = (id: string) =>
    review?.people.find((p) => p.id === id)?.name.trim() || "(unnamed)";

  function build() {
    if (!review || issues.length > 0) return;
    onBuild(
      reviewToGraph(review, {
        title: isManual
          ? "My handwritten family tree (typed in review)"
          : sourceLabel === SAMPLE_NOTEBOOK_TITLE
            ? SAMPLE_NOTEBOOK_TITLE
            : "Handwritten family tree (reviewed import)",
      }),
    );
  }

  const uploadInput = (
    <input
      ref={uploadRef}
      type="file"
      accept="image/*"
      aria-label="Upload a photo of your handwritten family tree"
      style={{ display: "none" }}
      onChange={(e) => {
        const file = e.target.files?.[0];
        if (file) void handleUpload(file);
        e.target.value = "";
      }}
    />
  );

  if (stage === "notebook" || stage === "reading") {
    return (
      <div
        style={{
          height: "100%",
          overflowY: "auto",
          padding: 20,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 14,
        }}
      >
        {uploadInput}
        <h2 style={{ margin: 0 }}>📷 Have a handwritten tree?</h2>
        <p style={{ maxWidth: 640, textAlign: "center", color: "#555", margin: 0, lineHeight: 1.55 }}>
          Many families keep the tree in a notebook — Tamil and English names, lines between
          couples and down to children. Here is a fictional sample page. Watch Paramparai read
          it, check what it found, and see it become an interactive tree. Your own photo is
          read only on this device (or by a model on your own computer) — never uploaded.
        </p>
        <figure style={{ margin: 0, maxWidth: 880, width: "100%" }}>
          <img
            src={SAMPLE_IMAGE_URL}
            alt="Fictional handwritten notebook page: the Devanathan family of Mayiladuthurai, 15 people across four generations, Tamil and English names joined by hand-drawn lines"
            style={{
              width: "100%",
              borderRadius: 10,
              border: "1px solid #e3ddc8",
              boxShadow: "0 10px 32px rgba(60,50,20,0.18)",
              transform: "rotate(-0.4deg)",
            }}
          />
          <figcaption style={{ textAlign: "center", color: "#777", fontSize: 13, marginTop: 8 }}>
            {SAMPLE_NOTEBOOK_TITLE} — 15 people, 4 generations, one crossed-out spelling.
          </figcaption>
        </figure>
        {stage === "reading" ? (
          <div aria-live="polite" style={{ textAlign: "center", minHeight: 92 }}>
            {READING_STEPS.slice(0, readingStep + 1).map((step, i) => (
              <div
                key={step}
                style={{
                  color: i === readingStep ? "#1f6f4a" : "#888",
                  fontWeight: i === readingStep ? 600 : 400,
                  lineHeight: 1.7,
                }}
              >
                {i < readingStep ? "✓ " : "👀 "}
                {step}
              </div>
            ))}
          </div>
        ) : (
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "center" }}>
            <button
              style={primaryBtn}
              onClick={() => {
                setReadingStep(0);
                setStage("reading");
              }}
            >
              👀 Watch Paramparai read it
            </button>
            <button style={plainBtn} disabled={busy} onClick={() => uploadRef.current?.click()}>
              {busy ? "Reading…" : "📷 Use my own photo instead"}
            </button>
            <button style={{ ...plainBtn, color: "#555", borderColor: "#ccc" }} onClick={onCancel}>
              ← Back
            </button>
          </div>
        )}
      </div>
    );
  }

  // ------------------------------------------------------------ review
  if (!review) return null;
  return (
    <div style={{ height: "100%", overflowY: "auto", padding: 20 }}>
      {uploadInput}
      <div style={{ maxWidth: 1180, margin: "0 auto", display: "flex", flexDirection: "column", gap: 14 }}>
        <h2 style={{ margin: 0 }}>
          {isManual ? "✏️ Type what you see — then build" : "🔍 Check what Paramparai read"}
        </h2>
        {guidance && (
          <p
            style={{
              margin: 0,
              background: "#f6fbf7",
              border: "1px solid #cfe6d6",
              borderRadius: 10,
              padding: "10px 14px",
              lineHeight: 1.55,
              color: "#334155",
            }}
          >
            {guidance}
          </p>
        )}
        {review.warnings.length > 0 && (
          <ul style={{ margin: 0, color: "#92400e", lineHeight: 1.6 }}>
            {review.warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        )}

        <div style={{ display: "flex", gap: 18, alignItems: "flex-start", flexWrap: "wrap" }}>
          <figure style={{ margin: 0, flex: "1 1 380px", maxWidth: 560, position: "sticky", top: 0 }}>
            <img
              src={photoUrl ?? SAMPLE_IMAGE_URL}
              alt={
                photoUrl
                  ? "Your uploaded handwritten family tree photo (kept in this browser only)"
                  : "Sample handwritten notebook page being reviewed"
              }
              style={{
                width: "100%",
                borderRadius: 10,
                border: "1px solid #e3ddc8",
                boxShadow: "0 8px 24px rgba(60,50,20,0.15)",
              }}
            />
            <figcaption style={{ color: "#777", fontSize: 13, marginTop: 6, textAlign: "center" }}>
              {photoUrl
                ? `${sourceLabel} — shown from your device only, never uploaded.`
                : sourceLabel}
            </figcaption>
          </figure>

          <div style={{ flex: "2 1 480px", display: "flex", flexDirection: "column", gap: 18, minWidth: 320 }}>
            <section>
              <h3 style={{ margin: "0 0 8px" }}>
                People ({includedCount} of {review.people.length} included)
              </h3>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {review.people.map((p) => (
                  <div
                    key={p.id}
                    style={{
                      border: "1px solid #e3e3e3",
                      borderRadius: 10,
                      padding: "10px 12px",
                      background: p.included ? "#fff" : "#f7f7f7",
                      opacity: p.included ? 1 : 0.62,
                      display: "flex",
                      flexDirection: "column",
                      gap: 6,
                    }}
                  >
                    <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                      <label style={{ display: "flex", gap: 5, alignItems: "center", fontSize: 13 }}>
                        <input
                          type="checkbox"
                          checked={p.included}
                          aria-label={`Include ${p.name || "this person"}`}
                          onChange={(e) =>
                            setReview(updateReviewPerson(review, p.id, { included: e.target.checked }))
                          }
                        />
                        Include
                      </label>
                      <input
                        value={p.name}
                        placeholder="Name as written"
                        aria-label="Person name"
                        onChange={(e) =>
                          setReview(
                            updateReviewPerson(review, p.id, {
                              name: e.target.value,
                              confirmed: true,
                            }),
                          )
                        }
                        style={{ flex: "1 1 160px", fontSize: 15, padding: "6px 9px", borderRadius: 7, border: "1px solid #ccc" }}
                      />
                      <input
                        value={p.tamilName ?? ""}
                        placeholder="தமிழ் பெயர்"
                        aria-label="Tamil name"
                        onChange={(e) =>
                          setReview(
                            updateReviewPerson(review, p.id, {
                              tamilName: e.target.value || undefined,
                              confirmed: true,
                            }),
                          )
                        }
                        style={{ flex: "0 1 130px", fontSize: 15, padding: "6px 9px", borderRadius: 7, border: "1px solid #ccc" }}
                      />
                      {confidenceBadge(p.confidence)}
                      <button
                        style={{
                          ...smallBtn,
                          background: p.confirmed ? "#e7f4ec" : "#fff",
                          color: p.confirmed ? "#166534" : "#333",
                        }}
                        onClick={() =>
                          setReview(updateReviewPerson(review, p.id, { confirmed: !p.confirmed }))
                        }
                      >
                        {p.confirmed ? "✓ Confirmed" : "Confirm"}
                      </button>
                      <button
                        style={{ ...smallBtn, color: "#b91c1c" }}
                        title="Remove this row"
                        aria-label={`Remove ${p.name || "this person"}`}
                        onClick={() =>
                          setReview({
                            ...review,
                            people: review.people.filter((x) => x.id !== p.id),
                            relationships: review.relationships.filter(
                              (r) => r.fromId !== p.id && r.toId !== p.id,
                            ),
                          })
                        }
                      >
                        ✕
                      </button>
                    </div>
                    <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", fontSize: 13, color: "#555" }}>
                      <label>
                        Born{" "}
                        <input
                          type="number"
                          value={p.birthYear ?? ""}
                          placeholder="year"
                          aria-label="Birth year"
                          onChange={(e) =>
                            setReview(
                              updateReviewPerson(review, p.id, {
                                birthYear: e.target.value ? Number(e.target.value) : undefined,
                                confirmed: true,
                              }),
                            )
                          }
                          style={{ width: 76, padding: "4px 7px", borderRadius: 7, border: "1px solid #ccc" }}
                        />
                      </label>
                      <select
                        value={p.gender ?? "unknown"}
                        aria-label="Gender"
                        onChange={(e) =>
                          setReview(
                            updateReviewPerson(review, p.id, {
                              gender: e.target.value as "male" | "female" | "unknown",
                              confirmed: true,
                            }),
                          )
                        }
                        style={{ padding: "4px 7px", borderRadius: 7, border: "1px solid #ccc" }}
                      >
                        <option value="unknown">Gender?</option>
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                      </select>
                      <GotraCombobox
                        value={p.gotraName ?? ""}
                        placeholder="Gothram / Gotra"
                        ariaLabel="Gothram / Gotra"
                        style={{ width: 150 }}
                        onChange={(name) =>
                          setReview(
                            updateReviewPerson(review, p.id, {
                              gotraName: name || undefined,
                              confirmed: true,
                            }),
                          )
                        }
                      />
                      {p.deceased && <span>deceased (as written)</span>}
                      {p.sourceText && <span style={{ fontStyle: "italic" }}>“{p.sourceText}”</span>}
                      {p.notes && <span>📝 {p.notes}</span>}
                    </div>
                  </div>
                ))}
              </div>
              <button
                style={{ ...smallBtn, marginTop: 10 }}
                onClick={() => setReview({ ...review, people: [...review.people, newManualPerson()] })}
              >
                + Add a person the reader missed
              </button>
            </section>

            <section>
              <h3 style={{ margin: "0 0 8px" }}>
                Relationships ({includedRelCount} of {review.relationships.length} included)
              </h3>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {review.relationships.map((r) => (
                  <div
                    key={r.id}
                    style={{
                      border: "1px solid #e3e3e3",
                      borderRadius: 10,
                      padding: "8px 12px",
                      background: r.included ? "#fff" : "#f7f7f7",
                      opacity: r.included ? 1 : 0.62,
                      display: "flex",
                      gap: 8,
                      alignItems: "center",
                      flexWrap: "wrap",
                    }}
                  >
                    <label style={{ display: "flex", gap: 5, alignItems: "center", fontSize: 13 }}>
                      <input
                        type="checkbox"
                        checked={r.included}
                        aria-label={`Include relationship ${nameOf(r.fromId)} to ${nameOf(r.toId)}`}
                        onChange={(e) =>
                          setReview(
                            updateReviewRelationship(review, r.id, { included: e.target.checked }),
                          )
                        }
                      />
                      Include
                    </label>
                    <span style={{ flex: "1 1 220px" }}>
                      {r.type === "spouse" ? (
                        <>
                          <strong>{nameOf(r.fromId)}</strong> ⚭ <strong>{nameOf(r.toId)}</strong>
                          {r.label ? <span style={{ color: "#777" }}> ({r.label})</span> : null}
                        </>
                      ) : (
                        <>
                          <strong>{nameOf(r.fromId)}</strong> is a parent of{" "}
                          <strong>{nameOf(r.toId)}</strong>
                        </>
                      )}
                    </span>
                    {confidenceBadge(r.confidence)}
                    <button
                      style={{
                        ...smallBtn,
                        background: r.confirmed ? "#e7f4ec" : "#fff",
                        color: r.confirmed ? "#166534" : "#333",
                      }}
                      onClick={() =>
                        setReview(updateReviewRelationship(review, r.id, { confirmed: !r.confirmed }))
                      }
                    >
                      {r.confirmed ? "✓ Confirmed" : "Confirm"}
                    </button>
                  </div>
                ))}
                {review.relationships.length === 0 && (
                  <p style={{ color: "#777", margin: 0 }}>
                    No relationships yet — add marriages and parent–child links below.
                  </p>
                )}
              </div>

              <div
                style={{
                  marginTop: 10,
                  display: "flex",
                  gap: 8,
                  flexWrap: "wrap",
                  alignItems: "center",
                  border: "1px dashed #cbd5c0",
                  borderRadius: 10,
                  padding: "10px 12px",
                }}
              >
                <strong style={{ fontSize: 14 }}>Add a link:</strong>
                <select
                  value={relFrom}
                  aria-label="First person"
                  onChange={(e) => setRelFrom(e.target.value)}
                  style={{ padding: "5px 8px", borderRadius: 7, border: "1px solid #ccc" }}
                >
                  <option value="">Person…</option>
                  {review.people.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name.trim() || "(unnamed)"}
                    </option>
                  ))}
                </select>
                <select
                  value={relType}
                  aria-label="Relationship type"
                  onChange={(e) => setRelType(e.target.value as "spouse" | "parent-child")}
                  style={{ padding: "5px 8px", borderRadius: 7, border: "1px solid #ccc" }}
                >
                  <option value="spouse">is married to</option>
                  <option value="parent-child">is a parent of</option>
                </select>
                <select
                  value={relTo}
                  aria-label="Second person"
                  onChange={(e) => setRelTo(e.target.value)}
                  style={{ padding: "5px 8px", borderRadius: 7, border: "1px solid #ccc" }}
                >
                  <option value="">Person…</option>
                  {review.people.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name.trim() || "(unnamed)"}
                    </option>
                  ))}
                </select>
                <button
                  style={smallBtn}
                  disabled={!relFrom || !relTo || relFrom === relTo}
                  onClick={() =>
                    setReview({
                      ...review,
                      relationships: [
                        ...review.relationships,
                        newManualRelationship(relType, relFrom, relTo),
                      ],
                    })
                  }
                >
                  + Add link
                </button>
              </div>
            </section>
          </div>
        </div>

        {issues.length > 0 && (
          <div
            role="alert"
            style={{
              background: "#fef3c7",
              border: "1px solid #f59e0b",
              borderRadius: 10,
              padding: "10px 14px",
              color: "#92400e",
              lineHeight: 1.6,
            }}
          >
            <strong>Before building:</strong>
            <ul style={{ margin: "4px 0 0", paddingLeft: 20 }}>
              {issues.map((issue) => (
                <li key={issue}>{issue}</li>
              ))}
            </ul>
          </div>
        )}

        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
          <button
            style={{ ...primaryBtn, opacity: issues.length > 0 ? 0.5 : 1 }}
            disabled={issues.length > 0}
            onClick={build}
          >
            🌳 Build my tree ({includedCount} people)
          </button>
          <button style={plainBtn} disabled={busy} onClick={() => uploadRef.current?.click()}>
            📷 Use my own photo
          </button>
          <button style={{ ...plainBtn, color: "#555", borderColor: "#ccc" }} onClick={onCancel}>
            ← Back to start
          </button>
          <span style={{ color: "#777", fontSize: 13 }}>
            Nothing is built until you press Build — and everything stays editable afterwards.
          </span>
        </div>
      </div>
    </div>
  );
}
