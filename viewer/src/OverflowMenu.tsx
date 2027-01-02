import { useEffect, useRef, useState, type ReactNode } from "react";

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
  const rootRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: PointerEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <span ref={rootRef} style={{ position: "relative", display: "inline-flex" }}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={ariaLabel}
        title={title}
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
        className="btn btn-secondary"
      >
        {label} <span aria-hidden="true">▾</span>
      </button>
      {open && (
        <span role="menu" aria-label={ariaLabel} className="menu">
          {children(() => setOpen(false))}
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
    <button type="button" role="menuitem" onClick={onClick} disabled={disabled} title={title} className="menu-item">
      {children}
    </button>
  );
}

export function MenuDivider() {
  return <span role="separator" style={{ display: "block", borderTop: "1px solid var(--border)", margin: "5px 0" }} />;
}

