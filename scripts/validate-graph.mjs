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
    if (rawText[i] === "{") braceDepth++;
    else if (rawText[i] === "}") braceDepth--;
    i++;
  }
  const section = rawText.slice(start, i);

  // Only count keys that are direct children of the section (depth 0 inside
  // it), not nested object keys inside each entry (e.g. a person's own
  // "unnamedChildren": {...} sub-object).
  const idRegex = /"([^"]+)"\s*:\s*\{/g;
  const counts = new Map();
  let depth = 0;
  let m;
  let lastIndex = 0;
  idRegex.lastIndex = 0;
  while ((m = idRegex.exec(section)) !== null) {
    // Track brace depth for everything between the previous match and this one.
    for (let j = lastIndex; j < m.index; j++) {
      if (section[j] === "{") depth++;
      else if (section[j] === "}") depth--;
    }
    if (depth === 0) {
      const id = m[1];
      counts.set(id, (counts.get(id) || 0) + 1);
    }
    lastIndex = idRegex.lastIndex;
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
