import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { normalizeGotraName, searchGotras } from "./gotraCatalog";

// Searchable gotra/gothram picker (Phase 11): start typing, pick from the
// catalogue (Saptarishi roots, common gotras, Agarwal/Jat community
// gotras) or the gotras already in this tree — or just type a custom name
// and keep it. Spelling variants normalise on commit (Bharadwaj →
// Bharadwaja). Value/onChange are display NAMES; callers that store gotra
// ids map the name through the reducer's ensure-gotra path.

export function GotraCombobox({
  value,
  onChange,
  existingNames = [],
  placeholder = "Start typing — e.g. Bharadwaja",
  ariaLabel = "Gothram / Gotra",
  style,
  autoFocus = false,
}: {
  value: string;
  onChange: (name: string) => void;
  existingNames?: string[];
  placeholder?: string;
  ariaLabel?: string;
  style?: CSSProperties;
  autoFocus?: boolean;
}) {
  const [query, setQuery] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const baseId = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const listId = `${baseId}-gotra-listbox`;
  const optionId = (i: number) => `${baseId}-gotra-opt-${i}`;

  const text = query ?? value;
  const results = searchGotras(text, existingNames);
  const customAvailable =
    text.trim() !== "" && !results.some((r) => r.name.toLowerCase() === normalizeGotraName(text).toLowerCase());
  const optionCount = results.length + (customAvailable ? 1 : 0);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
        setQuery(null);
      }
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  function commit(name: string) {
    onChange(normalizeGotraName(name));
    setQuery(null);
    setOpen(false);
  }

  return (
    <div ref={rootRef} style={{ position: "relative", ...style }}>
      <input
        type="text"
        role="combobox"
        aria-expanded={open && optionCount > 0}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && highlight >= 0 && highlight < optionCount ? optionId(highlight) : undefined}
        aria-label={ariaLabel}
        autoFocus={autoFocus}
        value={text}
        placeholder={placeholder}
        onFocus={() => {
          setOpen(true);
          setHighlight(0);
        }}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
          setHighlight(0);
          // Keep the parent in sync while typing so form validation and
          // the review screen see the in-progress value.
          onChange(e.target.value);
        }}
        onBlur={() => {
          // Normalise a typed variant (Bharadwaj → Bharadwaja) on commit.
          if (query !== null && query.trim()) onChange(normalizeGotraName(query));
          setQuery(null);
          setTimeout(() => setOpen(false), 120);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setOpen(true);
            setHighlight((h) => (optionCount === 0 ? 0 : (h + 1) % optionCount));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setHighlight((h) => (optionCount === 0 ? 0 : (h - 1 + optionCount) % optionCount));
          } else if (e.key === "Home" && open) {
            e.preventDefault();
            setHighlight(0);
          } else if (e.key === "End" && open && optionCount > 0) {
            e.preventDefault();
            setHighlight(optionCount - 1);
          } else if (e.key === "Enter" && open && (results[highlight] || (customAvailable && highlight === results.length))) {
            e.preventDefault();
            commit(results[highlight] ? results[highlight].name : text);
          } else if (e.key === "Escape") {
            setOpen(false);
            setQuery(null);
          }
        }}
        style={{ width: "100%", padding: 6, boxSizing: "border-box" }}
      />
      {open && (results.length > 0 || customAvailable) && (
        <ul
          role="listbox"
          id={listId}
          aria-label={`${ariaLabel} suggestions`}
          style={{
            position: "absolute",
            top: "100%",
            left: 0,
            right: 0,
            margin: "2px 0 0",
            padding: 4,
            listStyle: "none",
            background: "#fff",
            border: "1px solid #ccc",
            borderRadius: 8,
            boxShadow: "0 6px 20px rgba(0,0,0,0.18)",
            maxHeight: 240,
            overflowY: "auto",
            zIndex: 40,
          }}
        >
          {results.map((r, i) => (
            <li
              key={`${r.group}:${r.name}`}
              id={optionId(i)}
              role="option"
              aria-selected={i === highlight}
              onMouseDown={(e) => {
                e.preventDefault();
                commit(r.name);
              }}
              onMouseEnter={() => setHighlight(i)}
              style={{
                padding: "5px 8px",
                borderRadius: 6,
                cursor: "pointer",
                fontSize: 13,
                background: i === highlight ? "#eef4fb" : "transparent",
                display: "flex",
                justifyContent: "space-between",
                gap: 8,
              }}
            >
              <span>{r.name}</span>
              <span style={{ color: "#999", fontSize: 11 }}>{r.group}</span>
            </li>
          ))}
          {customAvailable && (
            <li
              id={optionId(results.length)}
              role="option"
              aria-selected={highlight === results.length}
              onMouseEnter={() => setHighlight(results.length)}
              onMouseDown={(e) => {
                e.preventDefault();
                commit(text);
              }}
              style={{ padding: "5px 8px", borderRadius: 6, cursor: "pointer", fontSize: 13, color: "#6d1f2c", background: highlight === results.length ? "#f3e8c8" : "transparent" }}
            >
              Use “{text.trim()}” (custom)
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
