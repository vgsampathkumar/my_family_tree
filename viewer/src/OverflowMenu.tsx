import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

// Small accessible dropdown used for progressive disclosure in the toolbar
// (Phase 10 step 3): secondary actions live under "More ▾" / "Export ▾"
// instead of competing as equal-weight buttons in a second toolbar row.
// Closes on outside click, Escape, or choosing an item; the trigger keeps
// aria-haspopup/aria-expanded so screen readers announce the menu.

export function OverflowMenu({
  label,
  ariaLabel,
  title,
  disabled,
  children,
}: {
  label: ReactNode;
  ariaLabel: string;
  title?: string;
  disabled?: boolean;
  /** Menu items; rendered inside role="menu". Choosing one should close via the item's own handler wrapper below. */
  children: (close: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const rootRef = useRef<HTMLSpanElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLSpanElement>(null);
  const focusFirstRef = useRef(false);

  // Exit animation (Iteration 3), skipped for reduced-motion users.
  const close = useCallback(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setOpen(false); return; }
    setClosing(true);
    setTimeout(() => { setOpen(false); setClosing(false); }, 130);
  }, []);

  useEffect(() => {
    if (!open) return;
    if (focusFirstRef.current) {
      focusFirstRef.current = false;
      menuRef.current?.querySelector<HTMLElement>('[role="menuitem"]:not([disabled])')?.focus();
    }
    function onPointerDown(e: PointerEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) close();
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open, close]);

  // APG menu keyboard pattern: arrows/Home/End rove between items,
  // Escape closes and returns focus to the trigger, Tab closes.
  function onMenuKeyDown(e: KeyboardEvent) {
    const items = [...(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]:not([disabled])') ?? [])];
    const idx = items.indexOf(document.activeElement as HTMLElement);
    if (e.key === "Escape") { e.preventDefault(); close(); triggerRef.current?.focus(); }
    else if (e.key === "Tab") { close(); }
    else if (e.key === "ArrowDown") { e.preventDefault(); items[(idx + 1) % items.length]?.focus(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); items[(idx - 1 + items.length) % items.length]?.focus(); }
    else if (e.key === "Home") { e.preventDefault(); items[0]?.focus(); }
    else if (e.key === "End") { e.preventDefault(); items[items.length - 1]?.focus(); }
  }

  return (
    <span ref={rootRef} style={{ position: "relative", display: "inline-flex" }}>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={ariaLabel}
        title={title}
        disabled={disabled}
        onClick={() => (open ? close() : setOpen(true))}
        onKeyDown={(e) => {
          if ((e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") && !open) {
            focusFirstRef.current = true;
            if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); }
          }
        }}
        className="btn btn-secondary"
      >
        {label} <span aria-hidden="true">▾</span>
      </button>
      {open && (
        <span ref={menuRef} role="menu" aria-label={ariaLabel} className={`menu${closing ? " menu-exit" : ""}`} onKeyDown={onMenuKeyDown}>
          {children(close)}
        </span>
      )}
    </span>
  );
}

export function MenuItem({
  onClick,
  disabled,
  title,
  children,
}: {
  onClick: () => void;
  disabled?: boolean;
  title?: string;
  children: ReactNode;
}) {
  return (
    <button type="button" role="menuitem" tabIndex={-1} onClick={onClick} disabled={disabled} title={title} className="menu-item">
      {children}
    </button>
  );
}

export function MenuDivider() {
  return <span role="separator" style={{ display: "block", borderTop: "1px solid var(--border)", margin: "5px 0" }} />;
}

