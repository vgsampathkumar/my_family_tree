import type { FamilyKnowledgeGraph } from "./graphTypes";

// Graph-link validation (Iteration 3): dangling references, self-links,
// duplicate links, and ancestry cycles. Used as a dev safety net, as a
// load-time warning for user files, and as a guard before LINK_EXISTING
// creates a link that would corrupt the tree (a person cannot be their
// own ancestor — ELK/kinship walks assume a DAG).

export function unionPartners(u: { partners?: string[]; husband?: string; wife?: string }): string[] {
  return u.partners ?? [u.husband, u.wife].filter(Boolean) as string[];
}

/** child id -> parent ids, from unions and bare child_of edges. */
export function parentMap(data: FamilyKnowledgeGraph): Map<string, Set<string>> {
  const parents = new Map<string, Set<string>>();
  const add = (child: string, parent: string) => {
    if (!parents.has(child)) parents.set(child, new Set());
    parents.get(child)!.add(parent);
  };
  for (const u of Object.values(data.unions)) {
    for (const c of u.children ?? []) for (const p of unionPartners(u)) add(c, p);
  }
  for (const e of data.edges) {
    if (e.type === "child_of" && !e.union) add(e.from, e.to);
  }
  return parents;
}

/** True if `ancestorId` is already an ancestor of `personId` (or itself). */
export function isAncestor(data: FamilyKnowledgeGraph, ancestorId: string, personId: string): boolean {
  if (ancestorId === personId) return true;
  const parents = parentMap(data);
  const seen = new Set<string>([personId]);
  const stack = [personId];
  while (stack.length) {
    const cur = stack.pop()!;
    for (const p of parents.get(cur) ?? []) {
      if (p === ancestorId) return true;
      if (!seen.has(p)) { seen.add(p); stack.push(p); }
    }
  }
  return false;
}

/**
 * Would making `parentId` a parent of `childId` create a self-link or an
 * ancestry cycle? Returns a human-readable reason, or null if safe.
 */
export function linkProblem(data: FamilyKnowledgeGraph, parentId: string, childId: string): string | null {
  if (parentId === childId) return "A person cannot be their own parent.";
  if (!data.people[parentId] || !data.people[childId]) return "One of these people is no longer in the tree.";
  if (isAncestor(data, childId, parentId)) {
    return `${data.people[childId]?.name || childId} is already an ancestor of ${data.people[parentId]?.name || parentId} — this link would create a cycle.`;
  }
  return null;
}

export function findIntegrityIssues(data: FamilyKnowledgeGraph): string[] {
  const issues: string[] = [];
  const peopleIds = new Set(Object.keys(data.people));
  const unionIds = new Set(Object.keys(data.unions));
  const name = (id: string) => data.people[id]?.name || id;

  const seenEdges = new Set<string>();
  for (const [idx, e] of data.edges.entries()) {
    if (!peopleIds.has(e.from)) issues.push(`edges[${idx}]: "from" person "${e.from}" not found`);
    if (!peopleIds.has(e.to)) issues.push(`edges[${idx}]: "to" person "${e.to}" not found`);
    if (e.union && !unionIds.has(e.union)) issues.push(`edges[${idx}]: union "${e.union}" not found`);
    if (e.from === e.to) issues.push(`edges[${idx}]: self-link on "${name(e.from)}"`);
    const key = `${e.type}:${e.from}->${e.to}:${e.union ?? ""}`;
    if (seenEdges.has(key)) issues.push(`edges[${idx}]: duplicate ${e.type} link ${name(e.from)} → ${name(e.to)}`);
    seenEdges.add(key);
  }

  for (const [id, u] of Object.entries(data.unions)) {
    const partners = unionPartners(u);
    if (new Set(partners).size !== partners.length) issues.push(`unions["${id}"].partners lists the same person twice`);
    for (const p of partners) {
      if (!peopleIds.has(p)) issues.push(`unions["${id}"].partners references missing person "${p}"`);
    }
    const children = u.children ?? [];
    if (new Set(children).size !== children.length) issues.push(`unions["${id}"].children lists the same person twice`);
    for (const c of children) {
      if (!peopleIds.has(c)) issues.push(`unions["${id}"].children references missing person "${c}"`);
      if (partners.includes(c)) issues.push(`unions["${id}"]: "${name(c)}" is both partner and child (self-link)`);
    }
  }

  for (const [id, p] of Object.entries(data.people)) {
    if (p.gotra && !data.gotras[p.gotra]) issues.push(`people["${id}"].gotra "${p.gotra}" is not a defined gotra`);
  }

  // Ancestry cycles: DFS over child->parents with a recursion stack.
  const parents = parentMap(data);
  const state = new Map<string, "visiting" | "done">();
  const reported = new Set<string>();
  function visit(id: string, path: string[]) {
    state.set(id, "visiting");
    for (const p of parents.get(id) ?? []) {
      if (!peopleIds.has(p)) continue;
      if (state.get(p) === "visiting") {
        const cycle = [...path.slice(path.indexOf(p)), p].map(name).join(" → ");
        if (!reported.has(cycle)) { reported.add(cycle); issues.push(`ancestry cycle: ${cycle}`); }
      } else if (!state.has(p)) {
        visit(p, [...path, p]);
      }
    }
    state.set(id, "done");
  }
  for (const id of peopleIds) if (!state.has(id)) visit(id, [id]);

  return issues;
}
