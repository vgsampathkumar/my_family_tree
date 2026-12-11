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
