import { createContext, useCallback, useContext, useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from "react";

/* Shared launch-polish primitives: toasts, focus-trapped modal, confirm. */

export type ToastKind = "success" | "error" | "info";
export interface Toast { id: number; kind: ToastKind; message: string; leaving?: boolean }

export function useToasts() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((message: string, kind: ToastKind = "success") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-3), { id, kind, message }]);
    // Exit animation: fade/slide out, then unmount (Iteration 3).
    setTimeout(() => {
      setToasts((t) => t.map((x) => (x.id === id ? { ...x, leaving: true } : x)));
      setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 220);
    }, kind === "error" ? 8000 : 4200);
  }, []);
  return { toasts, push };
}

export function ToastRegion({ toasts }: { toasts: Toast[] }) {
  return (
    <div className="toast-region" aria-live="polite" aria-atomic="false">
      {toasts.map((t) => (
        <div key={t.id} className={`toast toast-${t.kind}${t.leaving ? " toast-exit" : ""}`} role={t.kind === "error" ? "alert" : "status"}>
          <span aria-hidden="true">{t.kind === "error" ? "⚠" : t.kind === "info" ? "◆" : "✓"}</span> {t.message}
        </div>
      ))}
    </div>
  );
}

const FOCUSABLE = 'button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),a[href],summary,[contenteditable="true"],[tabindex]:not([tabindex="-1"])';

const ModalCloseContext = createContext<((after?: () => void) => void) | null>(null);

/** Button inside a Modal that plays the exit animation before acting. */
export function ModalCloseButton({ onClick, ...rest }: ButtonHTMLAttributes<HTMLButtonElement>) {
  const close = useContext(ModalCloseContext);
  return (
    <button
      {...rest}
      onClick={(e) => {
        if (close) close(() => onClick?.(e));
        else onClick?.(e);
      }}
    />
  );
}

export function Modal({ label, onClose, children, wide }: { label: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const [closing, setClosing] = useState(false);
  const closingRef = useRef(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const restoreRef = useRef<Element | null>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => { onCloseRef.current = onClose; });
  // Exit animation (Iteration 3): fade/slide out for 170ms, then run the
  // real close action. Reduced-motion users close instantly.
  const requestClose = useCallback((after?: () => void) => {
    if (closingRef.current) return;
    closingRef.current = true;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) { (after ?? onCloseRef.current)(); return; }
    setClosing(true);
    setTimeout(() => (after ?? onCloseRef.current)(), 170);
  }, []);
  const requestCloseRef = useRef(requestClose);
  useEffect(() => { requestCloseRef.current = requestClose; });
  useEffect(() => {
    restoreRef.current = document.activeElement;
    const box = boxRef.current;
    const first = box?.querySelector<HTMLElement>("[autofocus],input,button");
    (first ?? box)?.focus();
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") { e.stopPropagation(); e.stopImmediatePropagation(); requestCloseRef.current(); }
      if (e.key === "Tab" && box) {
        const items = [...box.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null);
        if (!items.length) return;
        const firstEl = items[0], lastEl = items[items.length - 1];
        if (e.shiftKey && document.activeElement === firstEl) { e.preventDefault(); lastEl.focus(); }
        else if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); firstEl.focus(); }
      }
    }
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("keydown", onKey, true);
      (restoreRef.current as HTMLElement | null)?.focus?.();
    };
  }, []);
  return (
    <div className={`modal-backdrop${closing ? " modal-backdrop-exit" : ""}`} onMouseDown={(e) => { if (e.target === e.currentTarget) requestClose(); }}>
      <div ref={boxRef} className={`modal-box${wide ? " modal-wide" : ""}${closing ? " modal-exit" : ""}`} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1}>
        <ModalCloseContext.Provider value={requestClose}>{children}</ModalCloseContext.Provider>
      </div>
    </div>
  );
}

export function ConfirmDialog({ title, body, confirmLabel, onConfirm, onCancel }: {
  title: string; body: string; confirmLabel: string; onConfirm: () => void; onCancel: () => void;
}) {
  return (
    <Modal label={title} onClose={onCancel}>
      <h3>{title}</h3>
      <p className="muted" style={{ margin: "8px 0 18px", lineHeight: 1.6 }}>{body}</p>
      <div style={{ display: "flex", gap: 9, justifyContent: "flex-end" }}>
        <ModalCloseButton className="btn btn-secondary" autoFocus onClick={onCancel}>Cancel</ModalCloseButton>
        <button className="btn btn-danger" onClick={onConfirm}>{confirmLabel}</button>
      </div>
    </Modal>
  );
}

export function Spinner({ label }: { label: string }) {
  return <span className="spinner-wrap" role="status"><span className="spinner" aria-hidden="true" />{label}</span>;
}
