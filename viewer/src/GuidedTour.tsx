import { useEffect, useState } from "react";

// 60-second guided tour for first-time sample-tree visitors (Phase 9,
// new-user experience). Hand-rolled spotlight — no tour library. Shown
// once (localStorage), always skippable, Esc closes.

export const TOUR_DONE_KEY = "paramparai-tour-done";

export interface TourStep {
  /** CSS selector of the element to spotlight; omit for a centred card. */
  target?: string;
  title: string;
  body: string;
  /** Runs when the step becomes active (open panels, pre-fill chat…). */
  onEnter?: () => void;
}

export function GuidedTour({
  steps,
  onFinish,
  finalCta,
}: {
  steps: TourStep[];
  onFinish: () => void;
  /** Optional call-to-action buttons on the last step. */
  finalCta?: { label: string; onClick: () => void }[];
}) {
  const [index, setIndex] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const step = steps[index];
  const isLast = index === steps.length - 1;

  useEffect(() => {
    step?.onEnter?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  useEffect(() => {
    function measure() {
      if (!step?.target) {
        setRect(null);
        return;
      }
      const el = document.querySelector(step.target);
      setRect(el ? el.getBoundingClientRect() : null);
    }
    // Panels opened by onEnter need a tick to render before measuring.
    const t = setTimeout(measure, 60);
    window.addEventListener("resize", measure);
    return () => {
      clearTimeout(t);
      window.removeEventListener("resize", measure);
    };
  }, [step]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") finish();
      if (e.key === "ArrowRight") setIndex((i) => Math.min(i + 1, steps.length - 1));
      if (e.key === "ArrowLeft") setIndex((i) => Math.max(i - 1, 0));
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function finish() {
    try {
      localStorage.setItem(TOUR_DONE_KEY, "1");
    } catch {
      /* private mode — tour simply shows again next visit */
    }
    onFinish();
  }

  if (!step) return null;

  const pad = 6;
  const cardWidth = 330;
  const cardStyle: React.CSSProperties = rect
    ? {
        position: "fixed",
        left: Math.min(Math.max(12, rect.left), window.innerWidth - cardWidth - 12),
        top: Math.min(rect.bottom + 14, window.innerHeight - 230),
        width: cardWidth,
      }
    : {
        position: "fixed",
        left: "50%",
        top: "50%",
        transform: "translate(-50%, -50%)",
        width: cardWidth,
      };

  return (
    <div role="dialog" aria-label={`Guided tour, step ${index + 1} of ${steps.length}`} style={{ position: "fixed", inset: 0, zIndex: 50 }}>
      {rect ? (
        <div
          aria-hidden
          style={{
            position: "fixed",
            left: rect.left - pad,
            top: rect.top - pad,
            width: rect.width + pad * 2,
            height: rect.height + pad * 2,
            borderRadius: 10,
            boxShadow: "0 0 0 9999px rgba(20, 30, 25, 0.55)",
            border: "2px solid #c19a2e",
            pointerEvents: "none",
            transition: "all 0.25s ease",
          }}
        />
      ) : (
        <div aria-hidden style={{ position: "fixed", inset: 0, background: "rgba(20, 30, 25, 0.55)" }} />
      )}
      <div
        style={{
          ...cardStyle,
          background: "#fff",
          borderRadius: 14,
          padding: "16px 18px",
          boxShadow: "0 12px 40px rgba(0,0,0,0.3)",
          maxWidth: "92vw",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: 12, color: "#6d1f2c", fontWeight: 700, letterSpacing: 0.4 }}>
            STEP {index + 1} OF {steps.length}
          </span>
          <span className="tour-progress" aria-hidden="true">
            {steps.map((_, i) => <span key={i} className={i <= index ? "done" : ""} />)}
          </span>
        </div>
        <h3 style={{ margin: "4px 0 6px", fontSize: 17 }}>{step.title}</h3>
        <p style={{ margin: 0, color: "#444", fontSize: 14, lineHeight: 1.55 }}>{step.body}</p>
        {isLast && finalCta && finalCta.length > 0 && (
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
            {finalCta.map((cta) => (
              <button
                key={cta.label}
                onClick={() => {
                  finish();
                  cta.onClick();
                }}
                style={{ border: "none", background: "#6d1f2c", color: "#fff", borderRadius: 9, padding: "8px 14px", cursor: "pointer", fontSize: 14 }}
              >
                {cta.label}
              </button>
            ))}
          </div>
        )}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 14 }}>
          <button onClick={finish} style={{ border: "none", background: "none", color: "#888", cursor: "pointer", fontSize: 13 }}>
            Skip tour
          </button>
          <div style={{ display: "flex", gap: 8 }}>
            {index > 0 && (
              <button
                onClick={() => setIndex(index - 1)}
                style={{ border: "1px solid #ccc", background: "#fff", borderRadius: 9, padding: "7px 14px", cursor: "pointer" }}
              >
                Back
              </button>
            )}
            <button
              autoFocus onClick={() => (isLast ? finish() : setIndex(index + 1))}
              style={{ border: "none", background: "#6d1f2c", color: "#fff", borderRadius: 9, padding: "7px 16px", cursor: "pointer" }}
            >
              {isLast ? "Done" : "Next →"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
