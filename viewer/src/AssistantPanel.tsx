import { useEffect, useRef, useState } from "react";
import type { FamilyKnowledgeGraph } from "./graphTypes";
import type { GraphAction } from "./graphReducer";
import { parseCommand } from "./commandParser";
import type { Insight } from "./insightEngine";
import { summarizeInsights } from "./insightEngine";

// Chat + insights UI (Phase 9, Milestone 1). Typed commands and voice
// (Web Speech API) both funnel into the deterministic commandParser tool
// layer; the open-weights LLM plugs into that same layer in Milestone 2.

interface Message {
  from: "user" | "assistant";
  text: string;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  start(): void;
  stop(): void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
}

function speechRecognitionCtor(): (new () => SpeechRecognitionLike) | null {
  const w = window as unknown as Record<string, unknown>;
  return (w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null) as
    | (new () => SpeechRecognitionLike)
    | null;
}

const SUGGESTIONS = [
  "What needs attention?",
  "How is … related to …?",
  "Add person …",
  "Add spouse … to …",
  "Find …",
];

export function AssistantPanel({
  data,
  onAction,
  onSelectPerson,
  onClose,
  initialQuestion,
}: {
  data: FamilyKnowledgeGraph;
  onAction: (action: GraphAction) => void;
  onSelectPerson: (id: string) => void;
  onClose: () => void;
  /** Pre-filled + auto-asked once (guided tour demo question). */
  initialQuestion?: string;
}) {
  const [messages, setMessages] = useState<Message[]>([
    {
      from: "assistant",
      text: "Ask me how two people are related, or tell me to add/connect people — by typing or voice. Try “help” for examples.",
    },
  ]);
  const [draft, setDraft] = useState("");
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const voiceSupported = typeof window !== "undefined" && speechRecognitionCtor() !== null;

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const askedInitial = useRef(false);
  useEffect(() => {
    if (initialQuestion && !askedInitial.current) {
      askedInitial.current = true;
      submit(initialQuestion);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuestion]);

  function submit(text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;
    const result = parseCommand(data, trimmed);
    if (result.kind === "action") onAction(result.action);
    if (result.kind === "answer" && result.selectPersonId) onSelectPerson(result.selectPersonId);
    setMessages((prev) => [
      ...prev,
      { from: "user", text: trimmed },
      { from: "assistant", text: result.reply },
    ]);
    setDraft("");
  }

  function toggleVoice() {
    if (listening) {
      recognitionRef.current?.stop();
      return;
    }
    const Ctor = speechRecognitionCtor();
    if (!Ctor) return;
    const rec = new Ctor();
    rec.lang = navigator.language || "en-IN";
    rec.interimResults = false;
    rec.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript ?? "";
      if (transcript) submit(transcript);
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  }

  return (
    <div
      style={{
        position: "absolute",
        right: 10,
        bottom: 10,
        width: 360,
        maxWidth: "92vw",
        height: 480,
        maxHeight: "80vh",
        zIndex: 8,
        display: "flex",
        flexDirection: "column",
        background: "#fff",
        border: "1px solid #ddd",
        borderRadius: 12,
        boxShadow: "0 8px 30px rgba(0,0,0,0.18)",
        overflow: "hidden",
      }}
      role="dialog"
      aria-label="Family tree assistant"
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 14px", borderBottom: "1px solid #eee" }}>
        <strong>Ask about your family</strong>
        <button onClick={onClose} aria-label="Close assistant" style={{ border: "none", background: "none", fontSize: 16, cursor: "pointer" }}>
          ×
        </button>
      </div>
      <div ref={scrollRef} style={{ flex: 1, overflowY: "auto", padding: 12, display: "flex", flexDirection: "column", gap: 8 }}>
        {messages.map((msg, i) => (
          <div
            key={i}
            style={{
              alignSelf: msg.from === "user" ? "flex-end" : "flex-start",
              background: msg.from === "user" ? "#1f6f4a" : "#f1f3f2",
              color: msg.from === "user" ? "#fff" : "#222",
              borderRadius: 12,
              padding: "8px 11px",
              maxWidth: "88%",
              whiteSpace: "pre-wrap",
              fontSize: 14,
              lineHeight: 1.45,
            }}
          >
            {msg.text}
          </div>
        ))}
      </div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", padding: "0 12px 8px" }}>
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            onClick={() => (s.includes("…") ? setDraft(s.replace("…", "")) : submit(s))}
            style={{ fontSize: 12, borderRadius: 999, border: "1px solid #ccc", background: "#fafafa", padding: "3px 9px", cursor: "pointer" }}
          >
            {s}
          </button>
        ))}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit(draft);
        }}
        style={{ display: "flex", gap: 6, padding: 10, borderTop: "1px solid #eee" }}
      >
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="e.g. How is Ananya related to Meena?"
          aria-label="Type a command or question"
          style={{ flex: 1, padding: "8px 10px", borderRadius: 8, border: "1px solid #ccc", fontSize: 14 }}
        />
        {voiceSupported ? (
          <button
            type="button"
            onClick={toggleVoice}
            aria-label={listening ? "Stop listening" : "Speak a command"}
            title={listening ? "Listening… tap to stop" : "Speak a command"}
            style={{
              borderRadius: 8,
              border: "1px solid #ccc",
              background: listening ? "#c0392b" : "#fff",
              color: listening ? "#fff" : "#222",
              padding: "0 12px",
              cursor: "pointer",
            }}
          >
            {listening ? "■" : "🎙"}
          </button>
        ) : (
          <span title="Voice input isn't supported in this browser — typing works everywhere" style={{ alignSelf: "center", fontSize: 12, color: "#888" }}>
            no mic
          </span>
        )}
        <button type="submit" style={{ borderRadius: 8, border: "none", background: "#1f6f4a", color: "#fff", padding: "0 14px", cursor: "pointer" }}>
          Send
        </button>
      </form>
    </div>
  );
}

const SEVERITY_STYLE: Record<Insight["severity"], { label: string; color: string; bg: string }> = {
  discovery: { label: "✨ Discovery", color: "#1f6f4a", bg: "#e6f4ec" },
  action: { label: "Needs action", color: "#8c2b12", bg: "#fdeee8" },
  review: { label: "Review", color: "#7a5b00", bg: "#fff6da" },
  info: { label: "Info", color: "#33546d", bg: "#eaf2f8" },
};

export function InsightsPanel({
  insights,
  onSelectPerson,
  onDismiss,
  onClose,
}: {
  insights: Insight[];
  onSelectPerson: (id: string) => void;
  onDismiss: (id: string) => void;
  onClose: () => void;
}) {
  return (
    <div
      style={{
        position: "absolute",
        right: 10,
        top: 10,
        width: 380,
        maxWidth: "92vw",
        maxHeight: "82vh",
        zIndex: 8,
        display: "flex",
        flexDirection: "column",
        background: "#fff",
        border: "1px solid #ddd",
        borderRadius: 12,
        boxShadow: "0 8px 30px rgba(0,0,0,0.18)",
        overflow: "hidden",
      }}
      role="dialog"
      aria-label="Tree insights"
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 14px", borderBottom: "1px solid #eee" }}>
        <strong>Insights</strong>
        <button onClick={onClose} aria-label="Close insights" style={{ border: "none", background: "none", fontSize: 16, cursor: "pointer" }}>
          ×
        </button>
      </div>
      <p style={{ margin: 0, padding: "8px 14px", fontSize: 13, color: "#555" }}>{summarizeInsights(insights)}</p>
      <div style={{ overflowY: "auto", padding: "0 12px 12px", display: "flex", flexDirection: "column", gap: 8 }}>
        {insights.length === 0 && (
          <p style={{ fontSize: 14, color: "#1f6f4a" }}>✓ Nothing to flag yet. As the tree grows, discoveries and gentle checks will appear here.</p>
        )}
        {insights.map((insight) => {
          const sev = SEVERITY_STYLE[insight.severity];
          return (
            <div key={insight.id} style={{ border: "1px solid #eee", borderRadius: 10, padding: "9px 11px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: sev.color, background: sev.bg, borderRadius: 999, padding: "2px 8px" }}>
                  {sev.label}
                </span>
                <button
                  onClick={() => onDismiss(insight.id)}
                  aria-label={`Dismiss: ${insight.title}`}
                  title="Dismiss"
                  style={{ border: "none", background: "none", cursor: "pointer", color: "#999" }}
                >
                  ×
                </button>
              </div>
              <button
                onClick={() => insight.personIds[0] && onSelectPerson(insight.personIds[0])}
                style={{ display: "block", textAlign: "left", border: "none", background: "none", padding: "6px 0 2px", fontSize: 14, fontWeight: 600, cursor: "pointer", color: "#1a1a1a" }}
              >
                {insight.title}
              </button>
              <p style={{ margin: "2px 0", fontSize: 13, color: "#555", lineHeight: 1.45 }}>{insight.detail}</p>
              <p style={{ margin: "4px 0 0", fontSize: 13, color: "#1f6f4a", lineHeight: 1.45 }}>{insight.suggestion}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
