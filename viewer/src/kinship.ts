import type { FamilyKnowledgeGraph, Person } from "./graphTypes";

// Tamil kinship terms (Phase 9, new-user experience).
//
// Deterministic, like everything else in the ground-truth layer: the term
// is derived only from the relationship path plus recorded gender and
// birth year. When the data cannot disambiguate (unknown gender, unknown
// seniority where Tamil distinguishes elder/younger), we return undefined
// and the UI falls back to the English term — never a guess.
//
// Path convention matches relationshipFinder: path[0] is the asker,
// path[path.length - 1] is the relative being named, and relations[i]
// describes what path[i+1] is relative to path[i]
// ("parent" = path[i+1] is path[i]'s parent, etc.).

export type Relation = "spouse" | "parent" | "child";

function genderOf(person: Person | undefined): "male" | "female" | undefined {
  const g = (person?.gender ?? "").toString().trim().toLowerCase();
  if (g === "male" || g === "m" || g === "man") return "male";
  if (g === "female" || g === "f" || g === "woman") return "female";
  return undefined;
}

function birthYear(person: Person | undefined): number | undefined {
  const m = (person?.dob ?? "").toString().match(/(\d{4})/);
  return m ? Number(m[1]) : undefined;
}

/** true if a is older than b, false if younger, undefined if unknown/equal. */
function isOlder(a: Person | undefined, b: Person | undefined): boolean | undefined {
  const ya = birthYear(a);
  const yb = birthYear(b);
  if (ya === undefined || yb === undefined || ya === yb) return undefined;
  return ya < yb;
}

export function tamilKinshipTerm(
  data: FamilyKnowledgeGraph,
  path: string[],
  relations: Relation[]
): string | undefined {
  if (path.length < 2 || relations.length !== path.length - 1) return undefined;
  const people = path.map((id) => data.people[id]);
  const target = people[people.length - 1];
  const targetGender = genderOf(target);
  const key = relations.join(",");

  switch (key) {
    case "spouse":
      return targetGender === "male" ? "Kanavan" : targetGender === "female" ? "Manaivi" : undefined;
    case "parent":
      return targetGender === "male" ? "Appa" : targetGender === "female" ? "Amma" : undefined;
    case "child":
      return targetGender === "male" ? "Magan" : targetGender === "female" ? "Magal" : undefined;
    case "parent,parent":
      return targetGender === "male" ? "Thatha" : targetGender === "female" ? "Paatti" : undefined;
    case "parent,parent,parent":
      return targetGender === "male"
        ? "Kollu Thatha"
        : targetGender === "female"
          ? "Kollu Paatti"
          : undefined;
    case "child,child":
      return targetGender === "male" ? "Peran" : targetGender === "female" ? "Pethi" : undefined;
    case "parent,child": {
      // Sibling: Tamil distinguishes elder/younger and gender.
      const older = isOlder(target, people[0]);
      if (older === undefined || !targetGender) return undefined;
      if (targetGender === "male") return older ? "Anna" : "Thambi";
      return older ? "Akka" : "Thangai";
    }
    case "spouse,parent":
      return targetGender === "male" ? "Mamanar" : targetGender === "female" ? "Mamiyar" : undefined;
    case "child,spouse":
      return targetGender === "male" ? "Marumagan" : targetGender === "female" ? "Marumagal" : undefined;
    case "parent,parent,child": {
      // Aunt/uncle: side (father's vs mother's) comes from the middle
      // person's gender; seniority vs that parent picks elder/younger terms.
      const sideParent = people[1];
      const side = genderOf(sideParent);
      if (!side || !targetGender) return undefined;
      const older = isOlder(target, sideParent);
      if (side === "male") {
        // Father's side
        if (targetGender === "female") return "Athai";
        if (older === undefined) return undefined;
        return older ? "Periyappa" : "Chithappa";
      }
      // Mother's side
      if (targetGender === "male") return "Mama";
      if (older === undefined) return undefined;
      return older ? "Periyamma" : "Chithi";
    }
    case "spouse,parent,child": {
      // Spouse's sibling
      const spouse = people[1];
      const older = isOlder(target, spouse);
      if (older === undefined || !targetGender) return undefined;
      if (genderOf(spouse) === "female") {
        // Wife's brother/sister
        return targetGender === "male" ? "Machaan" : older ? "Anni" : "Kozhundhiyaal";
      }
      // Husband's brother/sister
      return targetGender === "male" ? (older ? "Mama" : "Kozhundhan") : "Naathanaar";
    }
    default:
      return undefined;
  }
}
