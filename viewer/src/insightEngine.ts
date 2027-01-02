import type { FamilyKnowledgeGraph, Person } from "./graphTypes";
import { sameGotra } from "./gotraCatalog";

// Deterministic insight engine (Phase 9, Milestone 1).
//
// This is the "ground truth" layer of the agentic architecture: every
// insight is computed directly from the graph, with no LLM involved, so it
// can never hallucinate a relationship or a data problem. The future LLM
// layer may *explain* or *prioritise* these insights, but it must obtain
// them by calling this module as a tool (see AGENT_TOOLS in
// commandParser.ts), never by inventing its own.

export type InsightKind =
  | "discovery-bridges"
  | "discovery-generations"
  | "orphan"
  | "missing-parents"
  | "missing-spouse"
  | "possible-duplicate"
  | "gothram-mismatch"
  | "same-gothram-marriage"
  | "mother-gotra-match"
  | "surname-gotra-note"
  | "unknown-gothram"
  | "uncertain"
  | "placeholder";

/** Discoveries lead: celebrate what the tree reveals before listing fixes. */
export type InsightSeverity = "discovery" | "action" | "review" | "info";

export interface Insight {
  /** Stable id so the UI can remember dismissals across re-renders. */
  id: string;
  kind: InsightKind;
  severity: InsightSeverity;
  title: string;
  detail: string;
  personIds: string[];
  /** Plain-language next step the user can take (also fed to the chat). */
  suggestion: string;
}

const SEVERITY_ORDER: Record<InsightSeverity, number> = { discovery: 0, action: 1, review: 2, info: 3 };

function normalizeName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function nameTokens(name: string): Set<string> {
  return new Set(normalizeName(name).split(" ").filter((t) => t.length > 1));
}

/** Jaccard similarity over name tokens; 1 = same set of words. */
function tokenSimilarity(a: string, b: string): number {
  const ta = nameTokens(a);
  const tb = nameTokens(b);
  if (ta.size === 0 || tb.size === 0) return 0;
  let shared = 0;
  for (const t of ta) if (tb.has(t)) shared++;
  return shared / (ta.size + tb.size - shared);
}

export function computeInsights(data: FamilyKnowledgeGraph): Insight[] {
  const insights: Insight[] = [];
  const people = Object.values(data.people);
  if (people.length === 0) return insights;

  const connected = new Set<string>();
  for (const e of data.edges) {
    connected.add(e.from);
    connected.add(e.to);
  }
  const inUnion = new Set<string>();
  const childOfUnion = new Map<string, string>(); // childId -> unionId
  for (const u of Object.values(data.unions)) {
    for (const p of u.partners ?? []) inUnion.add(p);
    for (const c of u.children ?? []) {
      inUnion.add(c);
      childOfUnion.set(c, u.id);
    }
  }
  const hasSpouse = (id: string) =>
    Object.values(data.unions).some((u) => (u.partners ?? []).includes(id) && (u.partners ?? []).length >= 2);

  for (const p of people) {
    // Orphan: present in the file but connected to nobody.
    if (people.length > 1 && !connected.has(p.id) && !inUnion.has(p.id)) {
      insights.push({
        id: `orphan:${p.id}`,
        kind: "orphan",
        severity: "action",
        title: `${p.name} is not connected to anyone`,
        detail: "This person has no parents, spouse, or children in the tree yet.",
        personIds: [p.id],
        suggestion: `Try: "connect ${p.name} as child of …" or select them and use + Add Parents / + Add Spouse.`,
      });
    }

    // Freeform father/mother names recorded but never linked to real people.
    const unlinkedParents = [p.fatherName, p.motherName].filter(Boolean) as string[];
    if (unlinkedParents.length > 0 && !childOfUnion.has(p.id)) {
      insights.push({
        id: `missing-parents:${p.id}`,
        kind: "missing-parents",
        severity: "action",
        title: `${p.name}'s parents are named but not linked`,
        detail: `Recorded as ${unlinkedParents.join(" and ")}, but no parent relationship exists in the graph.`,
        personIds: [p.id],
        suggestion: `Select ${p.name} and use the "Link…" button next to Father's/Mother's Name, or + Add Parents.`,
      });
    }

    // Freeform spouse name recorded but no marriage union.
    if (p.spouseName && !hasSpouse(p.id)) {
      insights.push({
        id: `missing-spouse:${p.id}`,
        kind: "missing-spouse",
        severity: "action",
        title: `${p.name}'s spouse is named but not linked`,
        detail: `Recorded spouse "${p.spouseName}" has no marriage link in the graph.`,
        personIds: [p.id],
        suggestion: `Try: "add spouse ${p.spouseName} to ${p.name}", or link them if they already exist.`,
      });
    }

    if (p.gotra && !data.gotras[p.gotra]) {
      insights.push({
        id: `unknown-gothram:${p.id}`,
        kind: "unknown-gothram",
        severity: "review",
        title: `${p.name} has an unknown gothram`,
        detail: `Gothram "${p.gotra}" is not defined in this file, so no colour/legend entry exists for it.`,
        personIds: [p.id],
        suggestion: "Add the gothram from the sidebar, or correct the person's gothram in their details.",
      });
    }

    if (p.uncertain) {
      insights.push({
        id: `uncertain:${p.id}`,
        kind: "uncertain",
        severity: "info",
        title: `${p.name} is marked uncertain`,
        detail: "This record came from oral history or an unconfirmed source.",
        personIds: [p.id],
        suggestion: "Confirm with family, then clear the uncertain flag in their details.",
      });
    }

    if (p.placeholder) {
      insights.push({
        id: `placeholder:${p.id}`,
        kind: "placeholder",
        severity: "review",
        title: `${p.name} is a placeholder`,
        detail: "A stand-in record waiting for real details.",
        personIds: [p.id],
        suggestion: "Fill in the real name/details, or delete it if it is no longer needed.",
      });
    }
  }

  const sameGothramCouples: { a: (typeof people)[number]; b: (typeof people)[number]; gotraName: string }[] = [];
  const bridgeCouples: { a: (typeof people)[number]; b: (typeof people)[number] }[] = [];
  // Phase 11 (North India): surname/clan is not the gotra, and many North
  // Indian traditions also avoid the mother's gotra (the 3/4-gotra rule).
  const surnameNoteCouples: { a: Person; b: Person; surname: string }[] = [];
  const motherGotraCouples: { a: Person; b: Person; gotraName: string }[] = [];
  const surnameOf = (p: Person) => (p.surname ?? p.clan ?? p.lastName ?? "").trim().toLowerCase();
  const gotraNameOf = (p: Person) => (p.gotra ? data.gotras[p.gotra]?.name : undefined);

  // Single-partner unions with children: one parent is missing.
  for (const u of Object.values(data.unions)) {
    const partners = u.partners ?? [];
    const children = u.children ?? [];
    if (partners.length === 1 && children.length > 0) {
      const parent = data.people[partners[0]];
      if (parent) {
        insights.push({
          id: `missing-spouse:union:${u.id}`,
          kind: "missing-spouse",
          severity: "review",
          title: `Only one parent recorded for ${children.length} child${children.length === 1 ? "" : "ren"}`,
          detail: `${parent.name} is the sole recorded parent; the other parent is missing from the tree.`,
          personIds: [parent.id, ...children],
          suggestion: `Select ${parent.name} and use + Add Spouse to record the other parent.`,
        });
      }
    }

    // Same-gothram marriages are collected and reported as ONE review
    // card (below) so they never dominate the panel.
    if (partners.length >= 2) {
      const [a, b] = partners.map((id) => data.people[id]);
      if (a?.gotra && b?.gotra && a.gotra === b.gotra && data.gotras[a.gotra]) {
        sameGothramCouples.push({ a, b, gotraName: data.gotras[a.gotra].name });
      }
      if (a?.gotra && b?.gotra && a.gotra !== b.gotra && data.gotras[a.gotra] && data.gotras[b.gotra]) {
        bridgeCouples.push({ a, b });
        if (surnameOf(a) && surnameOf(a) === surnameOf(b)) {
          surnameNoteCouples.push({ a, b, surname: a.surname ?? a.clan ?? a.lastName ?? surnameOf(a) });
        }
      }
      if (a && b) {
        const aGotra = gotraNameOf(a);
        const bGotra = gotraNameOf(b);
        if (aGotra && b.motherGotra && sameGotra(aGotra, b.motherGotra)) {
          motherGotraCouples.push({ a, b, gotraName: aGotra });
        } else if (bGotra && a.motherGotra && sameGotra(bGotra, a.motherGotra)) {
          motherGotraCouples.push({ a: b, b: a, gotraName: bGotra });
        }
      }
    }

    // Child whose gothram matches neither parent (gothram is normally
    // inherited patrilineally, so this usually signals a data slip).
    const parentGotras = new Set(partners.map((id) => data.people[id]?.gotra).filter(Boolean) as string[]);
    if (parentGotras.size > 0) {
      for (const childId of children) {
        const child = data.people[childId];
        if (child?.gotra && data.gotras[child.gotra] && !parentGotras.has(child.gotra)) {
          insights.push({
            id: `gothram-mismatch:${childId}`,
            kind: "gothram-mismatch",
            severity: "review",
            title: `${child.name}'s gothram matches neither parent`,
            detail: `Child is ${data.gotras[child.gotra].name}; parents are ${[...parentGotras]
              .map((g) => data.gotras[g]?.name ?? g)
              .join(" / ")}. Gothram is usually inherited from the father.`,
            personIds: [childId, ...partners],
            suggestion: "Check whether the child's gothram was entered correctly (adoption is a legitimate exception).",
          });
        }
      }
    }
  }

  // --- Discoveries first: what the tree reveals, before corrections. ---
  if (bridgeCouples.length > 0) {
    const pairs = bridgeCouples
      .slice(0, 4)
      .map(({ a, b }) => `${a.name} (${data.gotras[a.gotra!].name}) ↔ ${b.name} (${data.gotras[b.gotra!].name})`)
      .join("; ");
    insights.push({
      id: "discovery:bridges",
      kind: "discovery-bridges",
      severity: "discovery",
      title: `${bridgeCouples.length} marriage${bridgeCouples.length === 1 ? "" : "s"} bridge different gothrams`,
      detail: `The red dashed lines on the canvas are these bridges: ${pairs}${bridgeCouples.length > 4 ? `; and ${bridgeCouples.length - 4} more` : ""}.`,
      personIds: bridgeCouples.flatMap(({ a, b }) => [a.id, b.id]),
      suggestion: "Click a name to see that branch, or ask: \u201chow is … related to …?\u201d across a bridge.",
    });
  }

  // Longest parent chain = generations present.
  const parentsOf = new Map<string, string[]>();
  for (const e of data.edges) {
    if (e.type === "child_of") parentsOf.set(e.from, [...(parentsOf.get(e.from) ?? []), e.to]);
  }
  const depthMemo = new Map<string, number>();
  const depthOf = (id: string, seen: Set<string>): number => {
    if (depthMemo.has(id)) return depthMemo.get(id)!;
    if (seen.has(id)) return 0;
    seen.add(id);
    const parents = parentsOf.get(id) ?? [];
    const d = parents.length === 0 ? 1 : 1 + Math.max(...parents.map((p) => depthOf(p, seen)));
    depthMemo.set(id, d);
    return d;
  };
  const generations = Math.max(...people.map((p) => depthOf(p.id, new Set())));
  if (generations >= 3) {
    insights.push({
      id: "discovery:generations",
      kind: "discovery-generations",
      severity: "discovery",
      title: `${generations} generations in one connected tree`,
      detail: `${people.length} people across ${Object.keys(data.gotras).length} gothram${Object.keys(data.gotras).length === 1 ? "" : "s"}, from the eldest ancestors down to the youngest children.`,
      personIds: [people[0].id],
      suggestion: "Export a PNG/PDF poster of the whole tree, or ask how the youngest is related to the eldest.",
    });
  }

  if (sameGothramCouples.length > 0) {
    insights.push({
      id: "same-gothram-marriage:all",
      kind: "same-gothram-marriage",
      severity: "review",
      title: `${sameGothramCouples.length} couple${sameGothramCouples.length === 1 ? "" : "s"} share a gothram — worth a check`,
      detail:
        sameGothramCouples.map(({ a, b, gotraName }) => `${a.name} & ${b.name} (${gotraName})`).join("; ") +
        ". Same-gothram marriages are traditionally uncommon — this may be correct, or a data slip.",
      personIds: sameGothramCouples.flatMap(({ a, b }) => [a.id, b.id]),
      suggestion: "Verify these gothrams with family; correct whichever is wrong.",
    });
  }

  if (motherGotraCouples.length > 0) {
    insights.push({
      id: "mother-gotra-match:all",
      kind: "mother-gotra-match",
      severity: "review",
      title: `${motherGotraCouples.length} marriage${motherGotraCouples.length === 1 ? "" : "s"} match a spouse's mother's gotra — worth a check`,
      detail:
        motherGotraCouples.map(({ a, b, gotraName }) => `${a.name} (${gotraName}) married ${b.name}, whose mother's gotra is also ${gotraName}`).join("; ") +
        ". Many North Indian traditions avoid the mother's gotra too (the 3/4-gotra rule); South Indian practice usually checks only the father's. This may be correct for your family, or a data slip.",
      personIds: motherGotraCouples.flatMap(({ a, b }) => [a.id, b.id]),
      suggestion: "Verify the mother's-gotra entries with family; correct whichever is wrong.",
    });
  }

  if (surnameNoteCouples.length > 0) {
    insights.push({
      id: "surname-gotra-note:all",
      kind: "surname-gotra-note",
      severity: "info",
      title: "Same surname, different gotra — that's normal",
      detail:
        surnameNoteCouples.map(({ a, b, surname }) => `${a.name} & ${b.name} share the surname/clan "${surname}" but are ${gotraNameOf(a)} and ${gotraNameOf(b)}`).join("; ") +
        ". Surname is not gotra: one surname (Sharma, Gupta…) spans many gotras, so this is not a same-gotra marriage.",
      personIds: surnameNoteCouples.flatMap(({ a, b }) => [a.id, b.id]),
      suggestion: "No action needed — recorded so nobody mistakes surname for gotra later.",
    });
  }

  // Possible duplicates: identical normalised names, alias collisions, or
  // very similar token sets. O(n²) is fine at family-tree scale (hundreds).
  for (let i = 0; i < people.length; i++) {
    for (let j = i + 1; j < people.length; j++) {
      const a = people[i];
      const b = people[j];
      const exact = normalizeName(a.name) === normalizeName(b.name) && normalizeName(a.name) !== "";
      const aliasHit =
        normalizeName(a.aka ?? "") === normalizeName(b.name) ||
        normalizeName(b.aka ?? "") === normalizeName(a.name);
      const similar = !exact && tokenSimilarity(a.name, b.name) >= 0.75;
      if (exact || aliasHit || similar) {
        const [first, second] = [a.id, b.id].sort();
        insights.push({
          id: `possible-duplicate:${first}:${second}`,
          kind: "possible-duplicate",
          severity: "review",
          title: `${a.name} and ${b.name} may be the same person`,
          detail: exact
            ? "Identical names appear twice in the tree."
            : aliasHit
              ? "One record's alternate name matches the other's name."
              : "Very similar names — possible duplicate from merging sources.",
          personIds: [a.id, b.id],
          suggestion: "Compare both records; if they are one person, move the links to one record and delete the other.",
        });
      }
    }
  }

  return insights.sort(
    (x, y) => SEVERITY_ORDER[x.severity] - SEVERITY_ORDER[y.severity] || x.title.localeCompare(y.title)
  );
}

export function summarizeInsights(insights: Insight[]): string {
  if (insights.length === 0) return "Nothing to flag yet — add people and insights will appear here.";
  const counts = { discovery: 0, action: 0, review: 0, info: 0 } as Record<InsightSeverity, number>;
  for (const i of insights) counts[i.severity]++;
  const parts: string[] = [];
  if (counts.discovery) parts.push(`${counts.discovery} ${counts.discovery === 1 ? "discovery" : "discoveries"}`);
  if (counts.action) parts.push(`${counts.action} need${counts.action === 1 ? "s" : ""} action`);
  if (counts.review) parts.push(`${counts.review} to review`);
  if (counts.info) parts.push(`${counts.info} for information`);
  return `${insights.length} insight${insights.length === 1 ? "" : "s"}: ${parts.join(", ")}.`;
}
