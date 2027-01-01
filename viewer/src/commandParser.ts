import type { FamilyKnowledgeGraph } from "./graphTypes";
import type { GraphAction } from "./graphReducer";
import { findRelationship } from "./relationshipFinder";
import { searchPeople } from "./peopleSearch";
import { computeInsights, summarizeInsights } from "./insightEngine";

// Deterministic command layer (Phase 9, Milestone 1).
//
// Architecture: the chat UI never talks to an LLM directly. It talks to
// this tool layer. Today a small rule-based parser maps typed/spoken
// commands onto tools; in Milestone 2 an open-weights LLM (local Ollama /
// in-browser WebLLM) will map free-form language onto the SAME tools via
// tool-calling, using AGENT_TOOLS below as its tool schema. Either way,
// every fact about relationships and every mutation goes through these
// deterministic functions — the LLM only translates language, it never
// invents genealogy.

export interface AgentTool {
  name: string;
  description: string;
  /** JSON-schema-ish parameter description for LLM tool-calling. */
  parameters: Record<string, { type: string; description: string; required?: boolean }>;
}

/** Tool schema handed to the LLM layer in Milestone 2. */
export const AGENT_TOOLS: AgentTool[] = [
  {
    name: "add_person",
    description: "Add a new, unconnected person to the tree.",
    parameters: {
      name: { type: "string", description: "Full name of the new person", required: true },
      gotra: { type: "string", description: "Gothram name if stated" },
    },
  },
  {
    name: "add_spouse",
    description: "Add a new person as the spouse of an existing person.",
    parameters: {
      spouse_name: { type: "string", description: "Name of the new spouse", required: true },
      person_name: { type: "string", description: "Existing person they married", required: true },
    },
  },
  {
    name: "add_child",
    description: "Add a new person as a child of an existing person (uses that person's marriage union).",
    parameters: {
      child_name: { type: "string", description: "Name of the new child", required: true },
      parent_name: { type: "string", description: "Existing parent", required: true },
    },
  },
  {
    name: "connect_spouses",
    description: "Link two existing people as spouses.",
    parameters: {
      person_a: { type: "string", description: "First existing person", required: true },
      person_b: { type: "string", description: "Second existing person", required: true },
    },
  },
  {
    name: "connect_parent_child",
    description: "Link an existing person as the parent of another existing person.",
    parameters: {
      parent_name: { type: "string", description: "Existing parent", required: true },
      child_name: { type: "string", description: "Existing child", required: true },
    },
  },
  {
    name: "find_relationship",
    description:
      "Explain how two people are related. ALWAYS use this tool for relationship questions; never answer from memory.",
    parameters: {
      person_a: { type: "string", description: "First person", required: true },
      person_b: { type: "string", description: "Second person", required: true },
    },
  },
  {
    name: "search_people",
    description: "Find people matching a name fragment.",
    parameters: { query: { type: "string", description: "Name fragment to search", required: true } },
  },
  {
    name: "get_insights",
    description: "List data-quality insights: orphans, missing parents/spouses, duplicates, gothram issues.",
    parameters: {},
  },
];

export type CommandResult =
  | { kind: "action"; action: GraphAction; reply: string }
  | { kind: "answer"; reply: string; selectPersonId?: string }
  | { kind: "ambiguous"; reply: string; candidates: string[] }
  | { kind: "error"; reply: string };

function titleCase(s: string): string {
  return s
    .trim()
    .replace(/\s+/g, " ")
    .split(" ")
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : w))
    .join(" ");
}

/** Resolve a spoken/typed name to exactly one person, or explain why not. */
function resolvePerson(
  data: FamilyKnowledgeGraph,
  rawName: string
): { id: string } | { error: CommandResult } {
  const name = rawName.trim().replace(/[?.!]+$/, "");
  const exact = Object.values(data.people).filter(
    (p) => p.name.toLowerCase() === name.toLowerCase() || (p.aka ?? "").toLowerCase() === name.toLowerCase()
  );
  if (exact.length === 1) return { id: exact[0].id };
  if (exact.length > 1) {
    return {
      error: {
        kind: "ambiguous",
        reply: `There are ${exact.length} people called "${exact[0].name}". Which one do you mean? Add a distinguishing detail, or select them on the canvas first.`,
        candidates: exact.map((p) => p.id),
      },
    };
  }
  const matches = searchPeople(data.people, name);
  if (matches.length === 1) return { id: matches[0] };
  if (matches.length > 1) {
    const names = matches.slice(0, 6).map((id) => data.people[id].name);
    return {
      error: {
        kind: "ambiguous",
        reply: `"${name}" matches several people: ${names.join(", ")}${matches.length > 6 ? "…" : ""}. Please use a fuller name.`,
        candidates: matches,
      },
    };
  }
  return {
    error: {
      kind: "error",
      reply: `I couldn't find anyone called "${titleCase(name)}" in this tree. Check the spelling, or add them first: "add person ${titleCase(name)}".`,
    },
  };
}

function gotraIdByName(data: FamilyKnowledgeGraph, raw: string): string | undefined {
  const q = raw.trim().toLowerCase();
  const hit = Object.entries(data.gotras).find(
    ([id, g]) => id.toLowerCase() === q || g.name.toLowerCase() === q || (g.tamil ?? "").toLowerCase() === q
  );
  return hit?.[0];
}

const HELP_REPLY = [
  "You can type or speak commands like:",
  "• “Add person Meena Iyer”",
  "• “Add spouse Ravi Kumar to Meena Iyer”",
  "• “Add child Ananya to Ravi Kumar”",
  "• “Connect Meena Iyer and Ravi Kumar as spouses”",
  "• “Ravi Kumar is the parent of Ananya”",
  "• “How is Ananya related to Meena Iyer?”",
  "• “Find Meena”  •  “What needs attention?”",
].join("\n");

export function parseCommand(data: FamilyKnowledgeGraph, rawInput: string): CommandResult {
  const input = rawInput.trim().replace(/\s+/g, " ");
  if (!input) return { kind: "error", reply: "Type a command, or tap the microphone and speak." };
  const lower = input.toLowerCase().replace(/[?.!]+$/, "");

  if (/^(help|what can you do|commands)$/.test(lower)) return { kind: "answer", reply: HELP_REPLY };

  if (/^(insights|what needs attention|check (the )?tree|any (issues|problems))$/.test(lower)) {
    const insights = computeInsights(data);
    const top = insights.slice(0, 5).map((i) => `• ${i.title}`);
    return {
      kind: "answer",
      reply: [summarizeInsights(insights), ...top, insights.length > 5 ? "Open the Insights panel for the full list." : ""]
        .filter(Boolean)
        .join("\n"),
    };
  }

  // How is A related to B? / relationship between A and B
  let m =
    lower.match(/^how (?:is|are) (.+?) related to (.+)$/) ||
    lower.match(/^(?:what is the )?relationship between (.+?) and (.+)$/) ||
    lower.match(/^how (?:is|are) (.+?) and (.+?) related$/);
  if (m) {
    const a = resolvePerson(data, m[1]);
    if ("error" in a) return a.error;
    const b = resolvePerson(data, m[2]);
    if ("error" in b) return b.error;
    const rel = findRelationship(data, a.id, b.id);
    const aName = data.people[a.id].name;
    const bName = data.people[b.id].name;
    if (!rel.found) {
      return {
        kind: "answer",
        reply: `No relationship path connects ${aName} and ${bName} in this tree yet — a linking marriage or parent may be missing.`,
        selectPersonId: a.id,
      };
    }
    const tamil = rel.tamilTerm ? ` — in Tamil, ${aName}'s ${rel.tamilTerm}` : "";
    const term = rel.simpleTerm ? `${bName} is ${aName}'s ${rel.simpleTerm.toLowerCase()}${tamil}. ` : "";
    return { kind: "answer", reply: `${term}Path: ${rel.description}.`, selectPersonId: b.id };
  }

  // find / search / show X
  m = lower.match(/^(?:find|search(?: for)?|show|where is) (.+)$/);
  if (m) {
    const matches = searchPeople(data.people, m[1]);
    if (matches.length === 0) return { kind: "error", reply: `No one matches "${titleCase(m[1])}".` };
    if (matches.length === 1) {
      const p = data.people[matches[0]];
      const gotra = p.gotra ? data.gotras[p.gotra]?.name : undefined;
      return {
        kind: "answer",
        reply: `Found ${p.name}${gotra ? ` (${gotra} gothram)` : ""} — selected on the canvas.`,
        selectPersonId: p.id,
      };
    }
    return {
      kind: "ambiguous",
      reply: `${matches.length} matches: ${matches.slice(0, 8).map((id) => data.people[id].name).join(", ")}. Use a fuller name to pick one.`,
      candidates: matches,
    };
  }

  // add spouse/wife/husband X to Y
  m = lower.match(/^add (?:spouse|wife|husband) (.+?) to (.+)$/);
  if (m) {
    const target = resolvePerson(data, m[2]);
    if ("error" in target) return target.error;
    const spouseName = titleCase(m[1]);
    return {
      kind: "action",
      action: { type: "ADD_SPOUSE", personId: target.id, newPerson: { name: spouseName } },
      reply: `Added ${spouseName} as spouse of ${data.people[target.id].name}.`,
    };
  }

  // add child/son/daughter X to Y
  m = lower.match(/^add (?:child|son|daughter) (.+?) to (.+)$/);
  if (m) {
    const parent = resolvePerson(data, m[2]);
    if ("error" in parent) return parent.error;
    const union = Object.values(data.unions).find((u) => (u.partners ?? []).includes(parent.id));
    if (!union) {
      return {
        kind: "error",
        reply: `${data.people[parent.id].name} has no recorded spouse yet, so I can't attach a child. Add a spouse first: "add spouse … to ${data.people[parent.id].name}".`,
      };
    }
    const childName = titleCase(m[1]);
    const partners = (union.partners ?? []).map((id) => data.people[id]?.name).filter(Boolean).join(" & ");
    return {
      kind: "action",
      action: { type: "ADD_CHILD", unionId: union.id, newPerson: { name: childName } },
      reply: `Added ${childName} as child of ${partners}.`,
    };
  }

  // add person X [gotra/gothram Y]
  m = lower.match(/^add (?:person )?(.+?)(?:,? (?:gotra|gothram) (.+))?$/);
  if (m && lower.startsWith("add ")) {
    const name = titleCase(m[1]);
    const gotra = m[2] ? gotraIdByName(data, m[2]) : undefined;
    if (m[2] && !gotra) {
      return {
        kind: "error",
        reply: `I don't know a gothram called "${titleCase(m[2])}" in this tree. Known: ${Object.values(data.gotras)
          .map((g) => g.name)
          .join(", ") || "none yet"}.`,
      };
    }
    return {
      kind: "action",
      action: { type: "ADD_PERSON", person: { name, ...(gotra ? { gotra } : {}) } },
      reply: `Added ${name}${gotra ? ` (${data.gotras[gotra].name} gothram)` : ""}. Connect them with "connect …" when ready.`,
    };
  }

  // connect A and B as spouses / A married B
  m =
    lower.match(/^connect (.+?) and (.+?) as spouses$/) ||
    lower.match(/^(.+?) (?:married|is married to|is the spouse of) (.+)$/);
  if (m) {
    const a = resolvePerson(data, m[1]);
    if ("error" in a) return a.error;
    const b = resolvePerson(data, m[2]);
    if ("error" in b) return b.error;
    if (a.id === b.id) return { kind: "error", reply: "A person can't be their own spouse." };
    return {
      kind: "action",
      action: { type: "LINK_EXISTING", relation: "spouse", personId: a.id, otherId: b.id },
      reply: `Linked ${data.people[a.id].name} and ${data.people[b.id].name} as spouses.`,
    };
  }

  // A is the parent/father/mother of B ; connect A as parent of B
  m =
    lower.match(/^(?:connect )?(.+?) (?:is )?(?:the )?(?:parent|father|mother) of (.+)$/) ||
    lower.match(/^connect (.+?) as (?:the )?parent of (.+)$/);
  if (m) {
    const parent = resolvePerson(data, m[1]);
    if ("error" in parent) return parent.error;
    const child = resolvePerson(data, m[2]);
    if ("error" in child) return child.error;
    if (parent.id === child.id) return { kind: "error", reply: "A person can't be their own parent." };
    return {
      kind: "action",
      action: { type: "LINK_EXISTING", relation: "child", personId: parent.id, otherId: child.id },
      reply: `Linked ${data.people[parent.id].name} as parent of ${data.people[child.id].name}.`,
    };
  }

  return {
    kind: "error",
    reply: `I didn't understand "${input}".\n${HELP_REPLY}`,
  };
}
