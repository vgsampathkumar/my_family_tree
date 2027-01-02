import { useId, useState, type KeyboardEvent } from "react";
import { nextHighlight } from "./peopleSearch";

// Shared listbox behaviour for person pickers and top-bar search results
// (Iteration 3): Arrow/Home/End/Page navigation, Enter to pick, Escape to
// clear, aria-activedescendant wiring. The input keeps focus; the
// highlighted option is announced via aria-activedescendant.

export function useListboxNavigation(count: number) {
  const [highlight, setHighlight] = useState(-1);
  function handleKey(e: KeyboardEvent, onPick: (index: number) => void, onEscape?: () => void) {
    const next = nextHighlight(highlight, e.key, count);
    if (next !== null) {
      e.preventDefault();
      setHighlight(next);
    } else if (e.key === "Enter" && highlight >= 0 && highlight < count) {
      e.preventDefault();
      onPick(highlight);
    } else if (e.key === "Escape" && onEscape) {
      e.preventDefault();
      onEscape();
    }
  }
  return { highlight, setHighlight, handleKey };
}

export function useListboxIds() {
  const base = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  return {
    listId: `${base}-listbox`,
    optionId: (personId: string) => `${base}-opt-${personId}`,
  };
}

