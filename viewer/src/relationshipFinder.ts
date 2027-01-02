import type { FamilyKnowledgeGraph } from "./graphTypes";
import { tamilKinshipTerm } from "./kinship";

type Relation = "spouse" | "parent" | "child";

interface Hop {
  to: string;
  relation: Relation;
}

// Simple-term lookup for common short relation chains. Anything not listed
// here falls back to a plain-English hop-by-hop description -- this is a
// best-effort labeler, not a full kinship-term calculator (which would need
// to account for culturally-specific maternal/paternal distinctions etc.).
const ORDINALS = ["", "first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth"];
const REMOVED = ["", "once removed", "twice removed", "three times removed", "four times removed"];

/**
 * Plain-English kinship label for any up/down path (Phase 12 fix: cousin
 * answers previously gave only the hop-by-hop path, no label).
 * Shape: [spouse?] parent^up child^down [spouse?]. Cousins: degree =
 * min(up,down)-1, removed = |up-down| — e.g. parent,parent,child,child is
 * "First cousin"; parent,parent,child,child,child is "First cousin once
 * removed". Labels are singular: they name one person relative to another
 * ("Deepak is Karthikeyan's first cousin", never "first cousins").
 * Returns undefined for shapes it cannot name honestly.
 */
export function kinshipLabel(relations: Relation[]): string | undefined {
  let rels = [...relations];
  let inLaw = false;
  if (rels[0] === "spouse" && rels.length > 1) { inLaw = true; rels = rels.slice(1); }
  if (rels[rels.length - 1] === "spouse" && rels.length > 1) { inLaw = true; rels = rels.slice(0, -1); }
  let up = 0; while (rels[up] === "parent") up++;
  let down = 0; while (rels[up + down] === "child") down++;
  if (up + down !== rels.length) return undefined;
  const suffix = inLaw ? "-in-law" : "";
  const greats = (n: number) => "great-".repeat(Math.max(0, n));
  let base: string | undefined;
  if (up === 0 && down === 0) base = inLaw ? "Spouse" : "Same person";
  else if (down === 0) base = up === 1 ? "Parent" : `${greats(up - 2)}grandparent`;
  else if (up === 0) base = down === 1 ? "Child" : `${greats(down - 2)}grandchild`;
  else if (up === 1 && down === 1) base = "Sibling";
  else if (down === 1) base = up === 2 ? "Aunt/Uncle" : `${greats(up - 3)}great-aunt/uncle`;
  else if (up === 1) base = down === 2 ? "Niece/Nephew" : `${greats(down - 3)}great-niece/nephew`;
  else {
    const degree = Math.min(up, down) - 1;
    const removed = Math.abs(up - down);
    const ord = ORDINALS[degree] ?? `${degree}th`;
    const rem = REMOVED[removed] ?? `${removed} times removed`;
    base = `${ord} cousin${inLaw ? suffix : ""}${rem ? ` ${rem}` : ""}`;
    return base.charAt(0).toUpperCase() + base.slice(1);
  }
  if (!base) return undefined;
  const titled = base.charAt(0).toUpperCase() + base.slice(1);
  return inLaw && titled !== "Spouse" ? `${titled}${suffix}` : titled;
}

const SIMPLE_TERMS: Record<string, string> = {
  "": "Same person",
  spouse: "Spouse",
  parent: "Parent",
  child: "Child",
  "parent,parent": "Grandparent",
  "child,child": "Grandchild",
  "parent,child": "Sibling",
  "spouse,parent": "Parent-in-law",
  "child,spouse": "Child's spouse",
  "parent,parent,parent": "Great-grandparent",
  "child,child,child": "Great-grandchild",
  "spouse,parent,child": "Sibling-in-law",
  "parent,child,child": "Niece/Nephew",
  "parent,parent,child": "Aunt/Uncle",
};

export interface RelationshipResult {
  found: boolean;
  path: string[]; // person ids, start..end inclusive
  relations: Relation[]; // one shorter than path
  simpleTerm?: string;
  /** Tamil kinship term when determinable from path + gender + seniority. */
  tamilTerm?: string;
  description: string;
}

function buildAdjacency(data: FamilyKnowledgeGraph): Map<string, Hop[]> {
  const adjacency = new Map<string, Hop[]>();
  function add(from: string, to: string, relation: Relation) {
    if (!adjacency.has(from)) adjacency.set(from, []);
    adjacency.get(from)!.push({ to, relation });
  }
  for (const e of data.edges) {
    if (e.type === "spouse_of") {
      add(e.from, e.to, "spouse");
      add(e.to, e.from, "spouse");
    } else if (e.type === "child_of") {
      // from = child, to = parent
      add(e.from, e.to, "parent");
      add(e.to, e.from, "child");
    }
  }
  return adjacency;
}

export function findRelationship(data: FamilyKnowledgeGraph, startId: string, endId: string): RelationshipResult {
  if (startId === endId) {
    return { found: true, path: [startId], relations: [], simpleTerm: SIMPLE_TERMS[""], description: "Same person." };
  }

  const adjacency = buildAdjacency(data);
  const visited = new Set<string>([startId]);
  const queue: string[] = [startId];
  const prev = new Map<string, { from: string; relation: Relation }>();

  let reached = false;
  while (queue.length > 0) {
    const current = queue.shift()!;
    if (current === endId) {
      reached = true;
      break;
    }
    for (const hop of adjacency.get(current) ?? []) {
      if (visited.has(hop.to)) continue;
      visited.add(hop.to);
      prev.set(hop.to, { from: current, relation: hop.relation });
      queue.push(hop.to);
    }
  }

  if (!reached && !visited.has(endId)) {
    return { found: false, path: [], relations: [], description: "No relationship path found between these two people in the current graph." };
  }

  const path: string[] = [endId];
  const relations: Relation[] = [];
  let cursor = endId;
  while (cursor !== startId) {
    const step = prev.get(cursor);
    if (!step) break;
    relations.unshift(step.relation);
    path.unshift(step.from);
    cursor = step.from;
  }

  const key = relations.join(",");
  const simpleTerm = SIMPLE_TERMS[key] ?? kinshipLabel(relations);

  const names = path.map((id) => data.people[id]?.name || id);
  const sentenceParts: string[] = [];
  for (let i = 0; i < relations.length; i++) {
    // A hop's relation describes what the *target* (names[i+1]) is relative
    // to the source (names[i]) -- e.g. relation "parent" means names[i+1] is
    // names[i]'s parent, so the sentence verb is the inverse ("is the child of").
    const verb = relations[i] === "spouse" ? "is the spouse of" : relations[i] === "parent" ? "is the child of" : "is the parent of";
    sentenceParts.push(`${names[i]} ${verb} ${names[i + 1]}`);
  }

  return {
    found: true,
    path,
    relations,
    simpleTerm,
    tamilTerm: tamilKinshipTerm(data, path, relations),
    description: sentenceParts.join("; "),
  };
}
