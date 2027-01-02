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
  "My father name is …",
  "My mother is …",
  "My grandfather is …",
  "How is … related to …?",
  "What needs attention?",
];

export function AssistantPanel({
  data,
  onAction,
  onSelectPerson,
  onClose,
  initialQuestion,
  anchorPersonId,
  anchorName,
}: {
  data: FamilyKnowledgeGraph;
  onAction: (action: GraphAction) => void;
  onSelectPerson: (id: string) => void;
  onClose: () => void;
  /** Pre-filled + auto-asked once (guided tour demo question). */
  initialQuestion?: string;
  /** Selected person — who "my father" refers to in narration commands. */
  anchorPersonId?: string;
  anchorName?: string;
}) {
  const [messages, setMessages] = useState<Message[]>([
    {
      from: "assistant",
      text: "Tell me about your family — type or tap the microphone and speak. Try: “My father name is …”, “My mother is …”, “My grandfather is …”. First click your own name in the tree so I know who “my” means.",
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
    const result = parseCommand(data, trimmed, { anchorPersonId });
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
    <aside className="inspector" role="dialog" aria-label="Family tree assistant">
      <div className="panel-head">
        <div>
          <h3>Ask about your family</h3>
          <p className="sub">{anchorName ? <>Speaking as <strong>{anchorName}</strong> — “my father” means {anchorName}&rsquo;s father. Type or tap 🎙 to speak.</> : "Type or tap 🎙 to speak. Click your own name in the tree first, so “my father” knows who “my” is."}</p>
        </div>
        <button className="icon-btn" onClick={onClose} aria-label="Close assistant">×</button>
      </div>
      <div ref={scrollRef} className="chat-log">
        {messages.map((msg, i) => (
          <div
            key={i}
            className={`chat-msg ${msg.from}`}
          >
            {msg.text}
          </div>
        ))}
      </div>
      <div className="chat-suggestions">
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            onClick={() => (s.includes("…") ? setDraft(s.replace("…", "")) : submit(s))}
            className="chip"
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
        className="chat-form"
      >
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="e.g. My father name is …"
          aria-label="Type a command or question"
          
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
            {listening ? "■ Stop" : "🎙 Speak"}
          </button>
        ) : (
          <span title="Voice input isn't supported in this browser — typing works everywhere" style={{ alignSelf: "center", fontSize: 12, color: "#888" }}>
            no mic
          </span>
        )}
        <button type="submit" className="btn btn-primary">
          Send
        </button>
      </form>
    </aside>
  );
}

const SEVERITY_STYLE: Record<Insight["severity"], { label: string; color: string; bg: string }> = {
  discovery: { label: "◆ Discovery", color: "var(--gold-700)", bg: "var(--gold-100)" },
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
    <aside className="inspector" role="dialog" aria-label="Tree insights">
      <div className="panel-head">
        <div>
          <h3>Insights</h3>
          <p className="sub">{summarizeInsights(insights)}</p>
        </div>
        <button className="icon-btn" onClick={onClose} aria-label="Close insights">×</button>
      </div>
      <div className="inspector-scroll" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {insights.length === 0 && (
          <div className="empty-state"><div className="glyph" aria-hidden="true">❦</div><p>Nothing to flag yet. As the tree grows, discoveries and gentle checks will appear here.</p></div>
        )}
        {insights.map((insight) => {
          const sev = SEVERITY_STYLE[insight.severity];
          return (
            <article key={insight.id} className="insight-card">
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                <span className="badge" style={{ color: sev.color, background: sev.bg }}>
                  {sev.label}
                </span>
                <button
                  onClick={() => onDismiss(insight.id)}
                  aria-label={`Dismiss: ${insight.title}`}
                  title="Dismiss"
                  className="icon-btn" style={{ width: 28, height: 28, minHeight: 28 }}
                >
                  ×
                </button>
              </div>
              <button
                onClick={() => insight.personIds[0] && onSelectPerson(insight.personIds[0])}
                style={{ display: "block", textAlign: "left", border: "none", background: "none", padding: "2px 0", fontSize: 15, fontWeight: 650, cursor: "pointer", color: "var(--ink)", minHeight: 0 }}
              >
                {insight.title}
              </button>
              <p className="small muted">{insight.detail}</p>
              <p className="small" style={{ marginTop: 5, color: "var(--maroon-700)", fontWeight: 550 }}>{insight.suggestion}</p>
            </article>
          );
        })}
      </div>
    </aside>
  );
}
