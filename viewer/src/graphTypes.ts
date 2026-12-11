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
  gender?: string;
  gotra?: string;
  tree?: string;
  family?: string | null;
  uncertain?: boolean;
  deceased?: boolean;
  placeholder?: boolean;
  aka?: string;
  aliases?: string[];
  notes?: string[] | string;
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
}

// Explicit (non-indexed) shape for creating a new person via the UI forms.
// Deliberately NOT `Omit<Person, "id">`: Person's `[key: string]: unknown`
// index signature makes `keyof Person` collapse to `string`, which silently
// degrades `Omit<Person, "id">` to just the index signature (losing the
// required `name` field and all other named props).
export interface NewPersonInput {
  name: string;
  gender?: string;
  gotra?: string;
  uncertain?: boolean;
  deceased?: boolean;
}

export interface CrossFamilyMarriage {
  union: string;
  partners: string[];
  names?: string[];
  families?: string[];
}

export interface FamilyKnowledgeGraph {
  schema: string;
  title?: string;
  gotras: Record<string, Gotra>;
  trees: Tree[];
  people: Record<string, Person>;
  unions: Record<string, Union>;
  edges: Edge[];
  crossFamilyMarriages?: CrossFamilyMarriage[];
  [key: string]: unknown;
}
