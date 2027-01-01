// Human-review state for handwritten ingestion and its conversion into a
// FamilyKnowledgeGraph (Phase 10, FR-40/FR-43/FR-44). Pure functions: the
// review UI edits this state, validation gates the "Build my tree" button,
// and reviewToGraph() produces the graph that App loads through the
// existing LOAD reducer action.

import type {
  CrossFamilyMarriage,
  Edge,
  FamilyKnowledgeGraph,
  Person,
  Union,
} from "../graphTypes";
import {
  LOW_CONFIDENCE_THRESHOLD,
  type ExtractedPerson,
  type ExtractedRelationship,
  type ExtractionResult,
} from "./extractor";

export interface ReviewPerson extends ExtractedPerson {
  included: boolean;
  /** User has eyeballed this row (confirm/correct) in review. */
  confirmed: boolean;
}

export interface ReviewRelationship extends ExtractedRelationship {
  included: boolean;
  confirmed: boolean;
}

export interface ReviewState {
  people: ReviewPerson[];
  relationships: ReviewRelationship[];
  warnings: string[];
}

export function createReviewState(result: ExtractionResult): ReviewState {
  return {
    people: result.people.map((p) => ({ ...p, included: true, confirmed: false })),
    relationships: result.relationships.map((r) => ({
      ...r,
      included: true,
      confirmed: false,
    })),
    warnings: [...result.warnings],
  };
}

/** Empty review for manual entry when no local model is configured (FR-42). */
export function emptyReviewState(): ReviewState {
  return { people: [], relationships: [], warnings: [] };
}

let manualSeq = 0;
/** A blank person row for manual entry; confidence 1 = "the user typed it". */
export function newManualPerson(): ReviewPerson {
  manualSeq += 1;
  return {
    id: `manual-p${manualSeq}`,
    name: "",
    confidence: 1,
    included: true,
    confirmed: true,
  };
}

export function newManualRelationship(
  type: ExtractedRelationship["type"],
  fromId: string,
  toId: string,
): ReviewRelationship {
  manualSeq += 1;
  return {
    id: `manual-r${manualSeq}`,
    type,
    fromId,
    toId,
    confidence: 1,
    included: true,
    confirmed: true,
  };
}

export function updateReviewPerson(
  state: ReviewState,
  id: string,
  patch: Partial<ReviewPerson>,
): ReviewState {
  return {
    ...state,
    people: state.people.map((p) => (p.id === id ? { ...p, ...patch } : p)),
  };
}

export function updateReviewRelationship(
  state: ReviewState,
  id: string,
  patch: Partial<ReviewRelationship>,
): ReviewState {
  return {
    ...state,
    relationships: state.relationships.map((r) =>
      r.id === id ? { ...r, ...patch } : r,
    ),
  };
}

/**
 * Problems that must be fixed before building. Empty list = safe to build.
 * Deliberately plain-language: these strings are shown to the user as-is.
 */
export function validateReview(state: ReviewState): string[] {
  const issues: string[] = [];
  const included = state.people.filter((p) => p.included);
  if (included.length === 0) {
    issues.push("Include at least one person to build a tree.");
  }
  for (const p of included) {
    if (!p.name.trim()) {
      issues.push("An included person has no name — type the name as written, or exclude the row.");
    }
  }
  const includedIds = new Set(included.map((p) => p.id));
  const nameOf = (id: string) =>
    state.people.find((p) => p.id === id)?.name.trim() || id;
  for (const r of state.relationships.filter((rel) => rel.included)) {
    if (!includedIds.has(r.fromId) || !includedIds.has(r.toId)) {
      issues.push(
        `The ${r.type === "spouse" ? "marriage" : "parent–child"} link ${nameOf(r.fromId)} → ${nameOf(r.toId)} ` +
          "points at an excluded person — include them or exclude the link.",
      );
    }
    if (r.fromId === r.toId) {
      issues.push(`${nameOf(r.fromId)} cannot be linked to themselves.`);
    }
  }
  // A child with more than two recorded parents is almost certainly a
  // misread line on the page — surface it rather than guess.
  const parentsByChild = new Map<string, Set<string>>();
  for (const r of state.relationships) {
    if (!r.included || r.type !== "parent-child") continue;
    if (!parentsByChild.has(r.toId)) parentsByChild.set(r.toId, new Set());
    parentsByChild.get(r.toId)!.add(r.fromId);
  }
  for (const [childId, parents] of parentsByChild) {
    if (parents.size > 2) {
      issues.push(
        `${nameOf(childId)} has ${parents.size} recorded parents — check the lines on the page and exclude the wrong one.`,
      );
    }
  }
  return issues;
}

const GOTRA_COLORS = ["#2563eb", "#16a34a", "#d97706", "#9333ea", "#db2777", "#0f766e"];

function slugify(text: string): string {
  return (
    text
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "") || "person"
  );
}

/**
 * Convert a confirmed review into a graph. Assumes validateReview() is
 * clean (throws with the first issue otherwise). Rules (FR-44):
 * - excluded people/relationships vanish, leaving no dangling references;
 * - a child of two spouses attaches to that couple's union;
 * - a child with one recorded parent gets a single-parent union, so the
 *   parent's spouse is never silently implied to be a parent;
 * - two recorded parents who are not linked as spouses still share one
 *   parents' union for their child(ren);
 * - low-confidence people are marked `uncertain` with provenance notes.
 */
export function reviewToGraph(
  state: ReviewState,
  options: { title?: string } = {},
): FamilyKnowledgeGraph {
  const issues = validateReview(state);
  if (issues.length > 0) throw new Error(issues[0]);

  const includedPeople = state.people.filter((p) => p.included);
  const includedRels = state.relationships.filter((r) => r.included);

  // Graph ids: readable, prefixed, collision-free.
  const graphIdByTempId = new Map<string, string>();
  const usedIds = new Set<string>();
  for (const p of includedPeople) {
    let id = `handwritten-${slugify(p.name)}`;
    let suffix = 2;
    while (usedIds.has(id)) {
      id = `handwritten-${slugify(p.name)}-${suffix}`;
      suffix += 1;
    }
    usedIds.add(id);
    graphIdByTempId.set(p.id, id);
  }
  const gid = (tempId: string) => graphIdByTempId.get(tempId)!;

  // Gothrams read off the page become gotra records.
  const gotras: FamilyKnowledgeGraph["gotras"] = {};
  const gotraIdByName = new Map<string, string>();
  for (const p of includedPeople) {
    const name = p.gotraName?.trim();
    if (!name || gotraIdByName.has(name.toLowerCase())) continue;
    const id = slugify(name);
    gotraIdByName.set(name.toLowerCase(), id);
    gotras[id] = {
      name,
      color: GOTRA_COLORS[Object.keys(gotras).length % GOTRA_COLORS.length],
    };
  }

  const people: Record<string, Person> = {};
  for (const p of includedPeople) {
    const id = gid(p.id);
    const notes: string[] = [
      "Read from a handwritten family-tree photo and reviewed before import.",
    ];
    if (p.sourceText) notes.push(`As written: ${p.sourceText}`);
    if (p.notes) notes.push(p.notes);
    people[id] = {
      id,
      name: p.name.trim(),
      ...(p.tamilName ? { aka: p.tamilName } : {}),
      ...(p.gender && p.gender !== "unknown" ? { gender: p.gender } : {}),
      ...(p.gotraName?.trim()
        ? { gotra: gotraIdByName.get(p.gotraName.trim().toLowerCase()) }
        : {}),
      ...(p.birthYear ? { dob: String(p.birthYear) } : {}),
      ...(p.deceased ? { deceased: true } : {}),
      ...(p.confidence < LOW_CONFIDENCE_THRESHOLD ? { uncertain: true } : {}),
      notes,
    };
  }

  const unions: Record<string, Union> = {};
  const edges: Edge[] = [];
  const crossFamilyMarriages: CrossFamilyMarriage[] = [];
  let unionSeq = 0;
  const unionByPartnerKey = new Map<string, string>();

  function unionForPartners(partnerTempIds: string[]): string {
    const key = [...partnerTempIds].sort().join("|");
    const existing = unionByPartnerKey.get(key);
    if (existing) return existing;
    unionSeq += 1;
    const id = `handwritten-union-${unionSeq}`;
    const partners = partnerTempIds.map(gid);
    unions[id] = { id, partners, children: [] };
    unionByPartnerKey.set(key, id);
    if (partners.length === 2) {
      edges.push({ from: partners[0], to: partners[1], type: "spouse_of", union: id });
      edges.push({ from: partners[1], to: partners[0], type: "spouse_of", union: id });
      const [a, b] = partners.map((pid) => people[pid]);
      if (a.gotra && b.gotra && a.gotra !== b.gotra) {
        crossFamilyMarriages.push({ union: id, partners: [...partners] });
      }
    }
    return id;
  }

  // Marriages first, so children of a couple find the couple's union.
  for (const r of includedRels.filter((rel) => rel.type === "spouse")) {
    unionForPartners([r.fromId, r.toId]);
  }

  // Group parent-child links by child: the child's parent set decides the
  // union (couple union, two-parent union, or single-parent union).
  const parentsByChild = new Map<string, string[]>();
  for (const r of includedRels.filter((rel) => rel.type === "parent-child")) {
    const parents = parentsByChild.get(r.toId) ?? [];
    if (!parents.includes(r.fromId)) parents.push(r.fromId);
    parentsByChild.set(r.toId, parents);
  }
  for (const [childTempId, parentTempIds] of parentsByChild) {
    const unionId = unionForPartners(parentTempIds);
    const childId = gid(childTempId);
    unions[unionId] = {
      ...unions[unionId],
      children: [...(unions[unionId].children ?? []), childId],
    };
    for (const parentTempId of parentTempIds) {
      edges.push({
        from: childId,
        to: gid(parentTempId),
        type: "child_of",
        union: unionId,
      });
    }
  }

  // Roots: included people with no recorded parents (eldest generation).
  const childTempIds = new Set(parentsByChild.keys());
  const roots = includedPeople
    .filter((p) => !childTempIds.has(p.id))
    .map((p) => gid(p.id));

  return {
    schema: "family-knowledge-graph/2",
    title: options.title ?? "Handwritten family tree (reviewed import)",
    gotras,
    trees: [
      {
        id: "handwritten-tree",
        name: options.title ?? "Handwritten family tree",
        roots: roots.length > 0 ? roots : [gid(includedPeople[0].id)],
      },
    ],
    people,
    unions,
    edges,
    crossFamilyMarriages,
  };
}
