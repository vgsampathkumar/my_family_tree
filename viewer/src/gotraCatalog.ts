// Comprehensive gotra catalogue for the searchable combobox (Phase 11).
//
// Gotra exogamy is pan-Indian and, if anything, strongest in North India
// (see docs/north-india-gotra-research.md). The catalogue therefore mixes:
//   - the Saptarishi + Agastya root gotras,
//   - other widely attested Brahmin gotras,
//   - Agarwal community gotras (the traditional "17.5 gotras"), and
//   - a few Jat/Punjabi "got" clan names,
// each tagged with its group so the UI can label community entries.
// Aliases capture common spelling variants (Bharadwaj = Bharadwaja) so
// typing any variant finds — and normalises to — the canonical name.
// The list is a starting point, never a straitjacket: the combobox always
// allows a custom entry.

export type GotraGroup =
  | "Saptarishi & roots"
  | "Common gotras"
  | "Agarwal gotras (community)"
  | "Jat / Punjabi got (community)";

export interface GotraCatalogEntry {
  name: string;
  group: GotraGroup;
  aliases?: string[];
}

const roots = (names: [string, string[]?][]): GotraCatalogEntry[] =>
  names.map(([name, aliases]) => ({ name, group: "Saptarishi & roots", aliases }));
const common = (names: [string, string[]?][]): GotraCatalogEntry[] =>
  names.map(([name, aliases]) => ({ name, group: "Common gotras", aliases }));
const agarwal = (names: string[]): GotraCatalogEntry[] =>
  names.map((name) => ({ name, group: "Agarwal gotras (community)" }));
const jat = (names: string[]): GotraCatalogEntry[] =>
  names.map((name) => ({ name, group: "Jat / Punjabi got (community)" }));

export const GOTRA_CATALOG: GotraCatalogEntry[] = [
  ...roots([
    ["Agastya", ["Agasthya", "Agasti"]],
    ["Angirasa", ["Angiras", "Aangirasa"]],
    ["Atreya", ["Atri", "Atrey"]],
    ["Bharadwaja", ["Bharadwaj", "Bharadvaja", "Bharadwaza"]],
    ["Gautama", ["Gauthama", "Gotama", "Gautam"]],
    ["Jamadagni", ["Jamadagnya"]],
    ["Kashyapa", ["Kashyap", "Kasyapa", "Kashyab"]],
    ["Vasishtha", ["Vashistha", "Vasistha", "Vashisht", "Vasishth"]],
    ["Vishvamitra", ["Viswamitra", "Vishwamitra", "Kaushika-Vishvamitra"]],
  ]),
  ...common([
    ["Bhargava", ["Bhargav"]],
    ["Gargya", ["Garga"]],
    ["Harita", ["Harit", "Haritas"]],
    ["Kanva", ["Kanv"]],
    ["Kapila", ["Kapil"]],
    ["Kaundinya", ["Koundinya", "Kaundilya", "Koundilya"]],
    ["Kaushika", ["Kausika", "Kaushik"]],
    ["Kutsa", ["Kautsa"]],
    ["Maitreya", ["Maitrey"]],
    ["Maudgalya", ["Moudgalya", "Maudgal", "Mudgal"]],
    ["Naidhruva", ["Naidhruv", "Nidhruva"]],
    ["Parashara", ["Parasara", "Parashar", "Parasar"]],
    ["Pulastya", ["Pulast"]],
    ["Sandilya", ["Shandilya", "Sandil", "Shandil"]],
    ["Shaunaka", ["Saunaka", "Shaunak"]],
    ["Srivatsa", ["Srivats", "Shreevatsa", "Srivathsa"]],
    ["Upamanyu", ["Upamany"]],
    ["Vadhula", ["Vadhoola", "Vadhul"]],
    ["Vatsa", ["Vats", "Vatsya"]],
    ["Agniveshya", ["Agnivesh"]],
    ["Alambayana", ["Alambayan"]],
    ["Bhrigu", ["Bhrigu"]],
    ["Chyavana", ["Chyavan"]],
    ["Devarata", ["Devarat"]],
    ["Galava", ["Galav"]],
    ["Kapi", ["Kapi"]],
    ["Krishnatreya", ["Krishnatri"]],
    ["Laugakshi", ["Laugaksh"]],
    ["Lohita", ["Lohit"]],
    ["Markandeya", ["Markandey"]],
    ["Panchajanya", ["Panchajanya"]],
    ["Rathitara", ["Rathitar"]],
    ["Sankritya", ["Sankrity"]],
    ["Shakalya", ["Shakalya"]],
    ["Vishnuvardhana", ["Vishnuvardhan"]],
    ["Yaska", ["Yask"]],
  ]),
  // The Agarwal community traditionally counts 17.5 gotras; these are the
  // widely listed ones. Note they double as surnames — which is exactly
  // why surname and gotra must be separate fields (see research doc).
  ...agarwal([
    "Bansal",
    "Garg",
    "Goyal",
    "Mittal",
    "Jindal",
    "Singhal",
    "Kansal",
    "Mangal",
    "Tayal",
    "Bindal",
    "Airan",
    "Kuchhal",
    "Nangal",
    "Dharan",
    "Madhukul",
    "Tingal",
    "Goyan",
  ]),
  ...jat(["Ahlawat", "Chahal", "Dhillon", "Gill", "Hooda", "Malik", "Punia", "Sangwan", "Tomar"]),
];

function fold(s: string): string {
  return s
    .trim()
    .toLowerCase()
    .replace(/[^a-z]/g, "");
}

/** Canonical catalogue name for a typed variant, or undefined if unknown. */
export function canonicalGotraName(input: string): string | undefined {
  const key = fold(input);
  if (!key) return undefined;
  for (const entry of GOTRA_CATALOG) {
    if (fold(entry.name) === key) return entry.name;
    if (entry.aliases?.some((a) => fold(a) === key)) return entry.name;
  }
  return undefined;
}

/**
 * Normalise a user-typed gotra for storage/comparison: known variants
 * collapse to the canonical spelling; unknown (custom) names are kept
 * as typed, trimmed. Two gotras are "the same" iff their normalised
 * forms fold to the same key.
 */
export function normalizeGotraName(input: string): string {
  return canonicalGotraName(input) ?? input.trim();
}

export function gotraKey(input: string): string {
  return fold(normalizeGotraName(input));
}

export function sameGotra(a: string, b: string): boolean {
  return gotraKey(a) !== "" && gotraKey(a) === gotraKey(b);
}

/**
 * Type-to-filter search over the catalogue plus any names already in the
 * user's tree (`existingNames`, shown first as "In this tree").
 * Prefix matches rank above substring matches; aliases are searchable.
 */
export function searchGotras(
  query: string,
  existingNames: string[] = [],
  limit = 12,
): { name: string; group: GotraGroup | "In this tree" }[] {
  const q = fold(query);
  const seen = new Set<string>();
  const scored: { name: string; group: GotraGroup | "In this tree"; score: number }[] = [];

  const consider = (name: string, group: GotraGroup | "In this tree", aliases: string[] = []) => {
    const key = gotraKey(name);
    if (seen.has(key)) return;
    const haystacks = [name, ...aliases].map(fold);
    let score: number;
    if (!q) score = group === "In this tree" ? 0 : 2;
    else if (haystacks.some((h) => h === q)) score = 0;
    else if (haystacks.some((h) => h.startsWith(q))) score = 1;
    else if (haystacks.some((h) => h.includes(q))) score = 3;
    else return;
    seen.add(key);
    scored.push({ name, group, score: group === "In this tree" ? score - 0.5 : score });
  };

  for (const name of existingNames) consider(normalizeGotraName(name), "In this tree");
  for (const entry of GOTRA_CATALOG) consider(entry.name, entry.group, entry.aliases);

  return scored
    .sort((a, b) => a.score - b.score || a.name.localeCompare(b.name))
    .slice(0, limit)
    .map(({ name, group }) => ({ name, group }));
}
