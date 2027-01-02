# North India, gotra, surname — research & naming (Phase 11)

_Question from Sampath (2027-01-01): gothram is mostly a South Indian
framing; in North India people go by surnames — do they marry within the
same surname or different? Should Vamsavali cover North India, and is
there a catchier name for the Hindi-speaking market?_

## Findings

1. **Gotra exogamy is pan-Indian — and strongest in North India.**
   The rule "don't marry within your own gotra" is not a Tamil/South
   speciality. In much of North India it is enforced more strictly than
   in the South: khap panchayats in Haryana, western UP and Rajasthan
   have historically policed same-gotra (and same-village) marriages.
2. **The 3/4-gotra rule.** Many North Indian traditions avoid not only
   the father's gotra but also the mother's gotra (and sometimes the
   paternal/maternal grandmothers') — the "three/four gotra" rule.
   South Indian practice typically checks only the father's gothram.
   → Product: optional `motherGotra` field + a review insight when a
   marriage matches a spouse's mother's gotra.
3. **Surname ≠ gotra.** This is the key correction to the intuition.
   One surname spans many gotras (Sharma, Gupta, Verma families belong
   to dozens of different gotras), and one gotra spans many surnames.
   So "same surname" tells you almost nothing about marriage
   eligibility — the gotra does. Some communities blur the line:
   Agarwal gotras (Bansal, Goyal, Mittal, Garg… — traditionally
   "17.5 gotras") double as surnames, and Jat/Punjabi "got" clan names
   work similarly. That overlap is exactly why surname and gotra must
   be **separate fields**, not one.
   → Product: optional `surname`/`clan` field, and an info insight
   "Same surname, different gotra — that's normal" so nobody mistakes
   surname for gotra later.
4. **Law:** the Hindu Marriage Act, 1955 does not bar same-gotra
   marriage (it bars sapinda/prohibited-degree relationships). Gotra
   exogamy is custom, not statute — so the app flags it as "worth a
   check", never as an error. (Already the insight engine's stance.)

**Conclusion:** the gotra core is right for all of India. North coverage
means adding surname/clan + mother's-gotra + region profile on top —
not replacing gotra with surname. Shipped in Phase 11.

## Naming for the Hindi-speaking market

| Candidate | Meaning | Verdict |
|---|---|---|
| **Vamsavali / वंशावली** | "Genealogical record/lineage list" — the actual Hindi/Sanskrit word families use for a written vansh record | ✅ **Keep as pan-India brand.** Instantly understood in the North, dignified, searchable, already shipped |
| VanshVriksh / वंशवृक्ष | "Lineage tree" | Catchy and visual; great as a *tagline/descriptor*, slightly generic as a brand |
| KulVriksh / कुलवृक्ष | "Clan tree" | Warm, but "kul" skews caste/clan-politics connotations |
| ParivarVriksh / परिवारवृक्ष | "Family tree" (literal) | Friendly but generic; many apps could claim it |
| VanshParampara / वंश परंपरा | "Lineage tradition" | Evocative, long to type/say |
| Kutumb / कुटुंब | "Extended family" | Short and emotional; doesn't say "tree/record" |

**Recommendation:** **Paramparai** for Tamil, **Vamsavali (वंशावली)**
pan-India, with the Hindi tagline **"आपके परिवार का वंश वृक्ष"** ("your
family's lineage tree") — borrowing VanshVriksh's catchiness as the
descriptor while keeping Vamsavali's authenticity as the name. Shipped:
the Vamsavali brand header now shows exactly that tagline. Revisit a
full Hindi rebrand only if North-Indian user traction demands it;
splitting into three brands now would dilute recognition.

## What shipped (Phase 11)

- `regionProfile` on the graph (`south` | `north` | `pan-india`,
  optional, sidebar selector): South = gothram-led; North = gotra +
  surname with mother's-gotra checks; Pan-India = gotra everywhere,
  extras optional.
- Optional person fields `surname`, `clan`, `motherGotra` — schema
  stays `family-knowledge-graph/2`, old files load unchanged, validator
  accepts (type/enum sanity only).
- Searchable gotra combobox everywhere a gotra is edited (add person,
  details, handwritten review, sidebar add-gothram): ~70 catalogue
  entries (Saptarishi + Agastya roots, common gotras, Agarwal and
  Jat/Punjabi community gotras, labelled by group), alias
  normalisation (Bharadwaj → Bharadwaja), custom entries allowed,
  existing tree gotras listed first.
- Insights: mother's-gotra marriage check (review), same-surname/
  different-gotra note (info).
- Hindi tagline under the Vamsavali brand.
