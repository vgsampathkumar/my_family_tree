#!/usr/bin/env node
// Validates a family-knowledge-graph/2 JSON file for structural integrity.
// Usage: node scripts/validate-graph.mjs path/to/file.json

import { readFileSync } from "node:fs";

const path = process.argv[2];
if (!path) {
  console.error("Usage: node scripts/validate-graph.mjs <path-to-json>");
  process.exit(1);
}

const raw = readFileSync(path, "utf8");
const data = JSON.parse(raw);

const errors = [];
const warnings = [];

function findDuplicateKeys(rawText, sectionKey) {
  // JSON.parse silently keeps the last of any duplicate object key, so we
  // scan the raw text for a section and count key occurrences directly.
  const sectionMatch = rawText.match(
    new RegExp(`"${sectionKey}"\\s*:\\s*\\{`)
  );
  if (!sectionMatch) return [];
  const start = sectionMatch.index + sectionMatch[0].length;
  let braceDepth = 1;
  let i = start;
  while (braceDepth > 0 && i < rawText.length) {
    const ch = rawText[i];
    if (ch === '"') {
      // Skip string contents so braces inside names/notes don't count.
      i++;
      while (i < rawText.length && rawText[i] !== '"') {
        if (rawText[i] === "\\") i++;
        i++;
      }
    } else if (ch === "{") braceDepth++;
    else if (ch === "}") braceDepth--;
    i++;
  }
  const section = rawText.slice(start, i);

  // Only count keys that are direct children of the section, not nested
  // object keys inside each entry (e.g. a person's own
  // "unnamedChildren": {...} sub-object). Walk the section once, tracking
  // brace depth and skipping string contents; a direct-child key is a
  // string token at depth 1 (inside the section's braces) followed by
  // ":" and an opening "{".
  const counts = new Map();
  let depth = 1;
  for (let j = 0; j < section.length; j++) {
    const ch = section[j];
    if (ch === "{") depth++;
    else if (ch === "}") depth--;
    else if (ch === '"') {
      let k = j + 1;
      let token = "";
      while (k < section.length && section[k] !== '"') {
        if (section[k] === "\\") k++;
        if (k < section.length) token += section[k++];
      }
      if (depth === 1) {
        let m = k + 1;
        while (m < section.length && /\s/.test(section[m])) m++;
        if (section[m] === ":") {
          m++;
          while (m < section.length && /\s/.test(section[m])) m++;
          if (section[m] === "{") counts.set(token, (counts.get(token) || 0) + 1);
        }
      }
      j = k;
    }
  }
  return [...counts.entries()].filter(([, count]) => count > 1).map(([id]) => id);
}

const people = data.people || {};
const unions = data.unions || {};
const gotras = data.gotras || {};
const trees = data.trees || [];
const edges = data.edges || [];

const peopleIds = new Set(Object.keys(people));
const unionIds = new Set(Object.keys(unions));
const gotraIds = new Set(Object.keys(gotras));

// 1. Duplicate IDs (JSON.parse hides these, so check raw text)
for (const dup of findDuplicateKeys(raw, "people")) {
  errors.push(`Duplicate person id in source JSON (last one silently won): "${dup}"`);
}
for (const dup of findDuplicateKeys(raw, "unions")) {
  errors.push(`Duplicate union id in source JSON (last one silently won): "${dup}"`);
}

// 2. Dangling edge references
edges.forEach((e, idx) => {
  if (!peopleIds.has(e.from)) {
    errors.push(`edges[${idx}] ("${e.from}" -> "${e.to}"): "from" person not found`);
  }
  if (!peopleIds.has(e.to)) {
    errors.push(`edges[${idx}] ("${e.from}" -> "${e.to}"): "to" person not found`);
  }
  if (e.union && !unionIds.has(e.union)) {
    errors.push(`edges[${idx}] ("${e.from}" -> "${e.to}"): union "${e.union}" not found`);
  }
});

// 3. Dangling union references
for (const [id, u] of Object.entries(unions)) {
  (u.partners || []).forEach((p) => {
    if (!peopleIds.has(p)) errors.push(`unions["${id}"].partners references missing person "${p}"`);
  });
  (u.children || []).forEach((c) => {
    if (!peopleIds.has(c)) errors.push(`unions["${id}"].children references missing person "${c}"`);
  });
  if (u.husband && !peopleIds.has(u.husband)) {
    errors.push(`unions["${id}"].husband references missing person "${u.husband}"`);
  }
  if (u.wife && !peopleIds.has(u.wife)) {
    errors.push(`unions["${id}"].wife references missing person "${u.wife}"`);
  }
}

// 4. Unknown gotra / tree references on people
for (const [id, p] of Object.entries(people)) {
  if (p.gotra && !gotraIds.has(p.gotra)) {
    warnings.push(`people["${id}"].gotra "${p.gotra}" is not a defined gotra`);
  }
  if (!p.name || !p.name.trim()) {
    warnings.push(`people["${id}"] has no name (placeholder node?)`);
  }
}

// 4b. Phase 11 optional fields: regionProfile + surname/clan/motherGotra.
// All optional for backward compatibility; only type/enum sanity is checked.
if (data.regionProfile && !["south", "north", "pan-india"].includes(data.regionProfile)) {
  warnings.push(`regionProfile "${data.regionProfile}" is not south|north|pan-india`);
}
for (const [id, p] of Object.entries(people)) {
  for (const field of ["surname", "clan", "motherGotra"]) {
    if (p[field] !== undefined && typeof p[field] !== "string") {
      warnings.push(`people["${id}"].${field} should be a string`);
    }
  }
}

// 5. Tree roots must exist
trees.forEach((t) => {
  (t.roots || []).forEach((r) => {
    if (!peopleIds.has(r)) errors.push(`trees["${t.id}"].roots references missing person "${r}"`);
  });
});

console.log(`Checked: ${peopleIds.size} people, ${unionIds.size} unions, ${edges.length} edges, ${trees.length} trees, ${gotraIds.size} gotras.`);
console.log(`Errors: ${errors.length}`);
errors.forEach((e) => console.log("  ERROR:", e));
console.log(`Warnings: ${warnings.length}`);
warnings.forEach((w) => console.log("  WARN: ", w));

process.exit(errors.length > 0 ? 1 : 0);
