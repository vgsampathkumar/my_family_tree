import type { FamilyKnowledgeGraph } from "./graphTypes";

// Dev-only safety net for bugs in graphReducer.ts mutation functions -- not a
// user-facing validator (that's scripts/validate-graph.mjs, run on the
// source JSON file itself).
export function findIntegrityIssues(data: FamilyKnowledgeGraph): string[] {
  const issues: string[] = [];
  const peopleIds = new Set(Object.keys(data.people));
  const unionIds = new Set(Object.keys(data.unions));

  for (const [idx, e] of data.edges.entries()) {
    if (!peopleIds.has(e.from)) issues.push(`edges[${idx}]: "from" person "${e.from}" not found`);
    if (!peopleIds.has(e.to)) issues.push(`edges[${idx}]: "to" person "${e.to}" not found`);
    if (e.union && !unionIds.has(e.union)) issues.push(`edges[${idx}]: union "${e.union}" not found`);
  }

  for (const [id, u] of Object.entries(data.unions)) {
    for (const p of u.partners ?? []) {
      if (!peopleIds.has(p)) issues.push(`unions["${id}"].partners references missing person "${p}"`);
    }
    for (const c of u.children ?? []) {
      if (!peopleIds.has(c)) issues.push(`unions["${id}"].children references missing person "${c}"`);
    }
  }

  for (const [id, p] of Object.entries(data.people)) {
    if (p.gotra && !data.gotras[p.gotra]) issues.push(`people["${id}"].gotra "${p.gotra}" is not a defined gotra`);
  }

  return issues;
}
