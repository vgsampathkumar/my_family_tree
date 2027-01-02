import type { Person } from "./graphTypes";

export function searchPeople(people: Record<string, Person>, query: string): string[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const ids: string[] = [];
  for (const [id, p] of Object.entries(people)) {
    const haystack = [p.name, p.aka, ...(p.aliases ?? [])].filter(Boolean).join(" ").toLowerCase();
    if (haystack.includes(q)) ids.push(id);
  }
  return ids;
}

/**
 * Keyboard navigation for listbox-style pickers/search results.
 * Returns the next highlighted index for Arrow/Home/End keys, or null
 * when the key is not a navigation key. Highlight wraps at both ends.
 */
export function nextHighlight(current: number, key: string, count: number): number | null {
  if (count <= 0) return null;
  switch (key) {
    case "ArrowDown": return current < 0 ? 0 : (current + 1) % count;
    case "ArrowUp": return current < 0 ? count - 1 : (current - 1 + count) % count;
    case "Home": return 0;
    case "End": return count - 1;
    case "PageDown": return Math.min(count - 1, Math.max(0, current) + 5);
    case "PageUp": return Math.max(0, (current < 0 ? 0 : current) - 5);
    default: return null;
  }
}
