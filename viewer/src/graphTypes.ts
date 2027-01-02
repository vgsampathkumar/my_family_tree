// Shape of a family-knowledge-graph/2 file. Only the fields the viewer
// actually uses are typed strictly; everything else on a Person/Union is
// kept under `extra` so the Details panel can still show it.

export interface Gotra {
  name: string;
  tamil?: string;
  color: string;
}

export interface Tree {
  id: string;
  name: string;
  side?: string;
  source?: string;
  roots: string[];
}

export interface Person {
  id: string;
  name: string;
  firstName?: string;
  lastName?: string;
  gender?: string;
  gotra?: string;
  // North-India coverage (Phase 11): surname/clan is NOT the gotra — same
  // surname can span gotras and vice versa — so it is its own optional
  // field. motherGotra (display name) enables the 3/4-gotra-rule check
  // common in North Indian traditions. All optional; old files unaffected.
  surname?: string;
  clan?: string;
  motherGotra?: string;
  tree?: string;
  family?: string | null;
  uncertain?: boolean;
  deceased?: boolean;
  placeholder?: boolean;
  aka?: string;
  aliases?: string[];
  notes?: string[] | string;
  dob?: string;
  birthStar?: string;
  placeOfBirth?: string;
  // Freeform text fallbacks for before the real person/relationship is
  // linked in the graph (see LinkPersonModal's lockedRelation prop) --
  // once linked, the union/edge is the source of truth, not these strings.
  fatherName?: string;
  motherName?: string;
  spouseName?: string;
  numberOfKids?: number;
  numberOfSons?: number;
  numberOfDaughters?: number;
  [key: string]: unknown;
}

export interface Union {
  id: string;
  partners?: string[];
  children?: string[];
  husband?: string;
  wife?: string;
  lineage?: string;
  basis?: string;
  [key: string]: unknown;
}

export interface Edge {
  from: string;
  to: string;
  type: "spouse_of" | "child_of" | string;
  union?: string;
  relationshipNote?: string;
  adopted?: boolean;
}

// Explicit (non-indexed) shape for creating a new person via the UI forms.
// Deliberately NOT `Omit<Person, "id">`: Person's `[key: string]: unknown`
// index signature makes `keyof Person` collapse to `string`, which silently
// degrades `Omit<Person, "id">` to just the index signature (losing the
// required `name` field and all other named props).
export interface NewPersonInput {
  name: string;
  firstName?: string;
  lastName?: string;
  gender?: string;
  gotra?: string;
  /** Gotra display name from the combobox; reducer ensures a gotra record. */
  gotraName?: string;
  surname?: string;
  clan?: string;
  motherGotra?: string;
  uncertain?: boolean;
  deceased?: boolean;
  aka?: string;
  dob?: string;
  birthStar?: string;
  placeOfBirth?: string;
  fatherName?: string;
  motherName?: string;
  spouseName?: string;
  numberOfKids?: number;
  numberOfSons?: number;
  numberOfDaughters?: number;
}

export interface CrossFamilyMarriage {
  union: string;
  partners: string[];
  names?: string[];
  families?: string[];
}

export type LayoutMode = "vertical" | "horizontal" | "hybrid";

export interface StyleSettings {
  backgroundColor?: string;
  nodeShape?: "rounded" | "rectangle" | "pill";
  nodeFontSize?: number;
  nodeFontColor?: string;
  edgeColor?: string;
  edgeArrow?: "none" | "arrow" | "arrowclosed";
}

export type RegionProfile = "south" | "north" | "pan-india";

export interface FamilyKnowledgeGraph {
  schema: string;
  title?: string;
  /** Optional regional conventions profile (Phase 11). Absent = pan-india. */
  regionProfile?: RegionProfile;
  gotras: Record<string, Gotra>;
  trees: Tree[];
  people: Record<string, Person>;
  unions: Record<string, Union>;
  edges: Edge[];
  crossFamilyMarriages?: CrossFamilyMarriage[];
  // Manual drag-position overrides, keyed by React Flow node id
  // ("union:<id>" for union nodes). Overlaid on top of ELK's computed
  // layout in layout.ts; cleared by the Reset Layout action.
  layoutOverrides?: Record<string, { x: number; y: number }>;
  // Automatic-layout direction/algorithm preset; defaults to "vertical" if unset.
  layoutMode?: LayoutMode;
  // Purely cosmetic canvas-wide styling, independent of layoutMode/layoutOverrides.
  styleSettings?: StyleSettings;
  [key: string]: unknown;
}
