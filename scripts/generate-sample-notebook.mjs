// Generates viewer/public/sample-handwritten-tree.svg — the fictional
// handwritten notebook page used by the Phase 10 ingestion demo (FR-38).
// Programmatic on purpose: ruled paper, shaky handwriting-style text
// (cursive font stack + per-name rotation/jitter), Tamil + English names,
// hand-drawn (jittered-path) connecting lines, marginalia, and a crossed-
// out correction. The people here must match
// viewer/src/handwritten/sampleExtraction.ts — a test checks that.
// Run: node scripts/generate-sample-notebook.mjs

import { writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const outPath = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../viewer/public/sample-handwritten-tree.svg",
);

const W = 1400;
const H = 920;
const INK = "#26386b";
const INK2 = "#1d4e5f"; // different pen, later additions
const PENCIL = "#6b7280";

// Deterministic jitter so the asset is reproducible byte-for-byte.
let seed = 42;
function rand() {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed / 2147483648;
}
function jitter(amount) {
  return (rand() * 2 - 1) * amount;
}

function esc(text) {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** A hand-drawn line: polyline with jittered intermediate points. */
function wobblyLine(x1, y1, x2, y2, { color = INK, width = 2.2, opacity = 0.85 } = {}) {
  const steps = Math.max(2, Math.round(Math.hypot(x2 - x1, y2 - y1) / 46));
  const points = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const end = i === 0 || i === steps;
    points.push(
      `${(x1 + (x2 - x1) * t + (end ? 0 : jitter(2.6))).toFixed(1)},${(
        y1 +
        (y2 - y1) * t +
        (end ? 0 : jitter(2.6))
      ).toFixed(1)}`,
    );
  }
  return `<polyline points="${points.join(" ")}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" opacity="${opacity}"/>`;
}

/** Couple line + drop to a children bar + drops to each child. */
function familyLines(coupleCenterX, coupleY, childXs, childY) {
  const barY = coupleY + (childY - coupleY) * 0.52;
  let svg = wobblyLine(coupleCenterX, coupleY + 26, coupleCenterX, barY);
  if (childXs.length > 1) {
    svg += wobblyLine(Math.min(...childXs), barY, Math.max(...childXs), barY);
  }
  for (const x of childXs) svg += wobblyLine(x, barY, x, childY - 34);
  return svg;
}

function coupleLine(x1, x2, y) {
  return wobblyLine(x1 + 78, y - 6, x2 - 78, y - 6);
}

// name, tamil, years, x, y, options
const people = [
  ["K. Devanathan", "தேவநாதன்", "1931 – 2018", 560, 150, {}],
  ["Mangalam", "மங்களம்", "1937 –", 845, 150, {}],
  ["Rajaraman", "ராஜாராமன்", "1959", 275, 370, {}],
  ["Padma", "பத்மா", "1962 · Kashyapa", 465, 370, {}],
  ["Revathi", "ரேவதி", "1962", 700, 370, {}],
  ["Kannan", "கண்ணன்", "1958 · Gautama", 890, 370, {}],
  ["Selvam", "செல்வம்", "1965?", 1095, 370, {}],
  ["Vasanthi", "வசந்தி", "1968", 1280, 370, {}],
  ["Karthikeyan", "கார்த்திகேயன்", "1987", 255, 600, {}],
  ["Anitha", "அனிதா", "1989 · Gautama", 440, 600, {}],
  ["Nithya", "நித்யா", "1990", 625, 600, {}],
  ["Deepak", "தீபக்", "1989", 795, 600, {}],
  ["Shruthi", "ஸ்ருதி", "1993", 975, 600, { crossed: "Sruthi" }],
  ["Muthu", "முத்து", "1996", 1190, 600, {}],
  ["Yaazhini", "யாழினி", "2018", 348, 800, { ink: INK2 }],
];

function personText([name, tamil, years, x, y, opts]) {
  const ink = opts.ink ?? INK;
  const rotate = jitter(1.6).toFixed(2);
  const dx = jitter(3).toFixed(1);
  let svg = `<g transform="translate(${x + Number(dx)} ${y}) rotate(${rotate})">`;
  if (opts.crossed) {
    // Crossed-out first attempt, rewritten above it — the classic notebook
    // correction the review screen then has to ask about.
    svg += `<text x="-6" y="-26" text-anchor="middle" font-size="24" fill="${ink}" opacity="0.55">${esc(opts.crossed)}</text>`;
    svg += wobblyLine(-52, -34, 42, -20, { color: ink, width: 2 });
  }
  svg += `<text x="0" y="0" text-anchor="middle" font-size="31" font-weight="600" fill="${ink}">${esc(name)}</text>`;
  svg += `<text x="${jitter(4).toFixed(1)}" y="27" text-anchor="middle" font-size="21" fill="${ink}" opacity="0.88" font-family="'Noto Sans Tamil','Segoe UI',sans-serif">${esc(tamil)}</text>`;
  svg += `<text x="${jitter(4).toFixed(1)}" y="52" text-anchor="middle" font-size="19" fill="${PENCIL}">${esc(years)}</text>`;
  svg += "</g>";
  return svg;
}

const ruled = [];
for (let y = 64; y < H - 24; y += 36) {
  ruled.push(
    `<line x1="0" y1="${y + jitter(0.7).toFixed(1)}" x2="${W}" y2="${y + jitter(0.7).toFixed(1)}" stroke="#b9cbe8" stroke-width="1.4" opacity="0.75"/>`,
  );
}
const holes = [140, 460, 780]
  .map(
    (y) =>
      `<circle cx="42" cy="${y}" r="15" fill="#e8e2d4" stroke="#c9c0aa" stroke-width="2"/><circle cx="42" cy="${y}" r="15" fill="none" stroke="#00000018" stroke-width="5"/>`,
  )
  .join("");

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Fictional handwritten family tree notebook page: the Devanathan family of Mayiladuthurai">
  <title>Sample handwritten notebook page — Devanathan family (fictional)</title>
  <rect width="${W}" height="${H}" fill="#fdfaf0"/>
  <rect width="${W}" height="${H}" fill="#f3ecd9" opacity="0.35"/>
  ${ruled.join("\n  ")}
  <line x1="92" y1="0" x2="94" y2="${H}" stroke="#e58a8a" stroke-width="2.4" opacity="0.8"/>
  ${holes}
  <g font-family="'Segoe Script','Bradley Hand','Comic Sans MS','Comic Neue',cursive">
    <g transform="translate(150 58) rotate(-0.8)">
      <text font-size="34" font-weight="700" fill="${INK}">Devanathan family — Mayiladuthurai</text>
      <text x="690" y="2" font-size="26" fill="${INK}" opacity="0.9" font-family="'Noto Sans Tamil','Segoe UI',sans-serif">தேவநாதன் குடும்பம்</text>
    </g>
    <g transform="translate(1135 96) rotate(1.4)">
      <text font-size="23" fill="${INK}">Bharadwaja gotram</text>
      <ellipse cx="92" cy="-8" rx="118" ry="26" fill="none" stroke="${INK}" stroke-width="2" opacity="0.65" transform="rotate(-1.5)"/>
    </g>
    <g transform="translate(126 300) rotate(-1.2)">
      <text font-size="20" fill="${PENCIL}">Kumbakonam →</text>
      <text y="26" font-size="20" fill="${PENCIL}">Mayiladuthurai</text>
    </g>

    ${coupleLine(560, 845, 150)}
    <text x="702" y="128" text-anchor="middle" font-size="20" fill="${PENCIL}" transform="rotate(-1 702 128)">m. 1956?</text>
    ${familyLines(702, 150, [275, 700, 1095], 370)}

    ${coupleLine(275, 465, 370)}
    ${familyLines(370, 370, [255, 625], 600)}
    ${coupleLine(700, 890, 370)}
    ${familyLines(795, 370, [795, 975], 600)}
    ${coupleLine(1095, 1280, 370)}
    ${familyLines(1188, 370, [1190], 600)}

    ${coupleLine(255, 440, 600)}
    ${familyLines(348, 600, [348], 800)}

    ${people.map(personText).join("\n    ")}

    <path d="M 1188 668 l 10 12 l 20 -26" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round" opacity="0.8"/>
    <g transform="translate(520 812) rotate(-1)">
      <text font-size="20" fill="${INK2}">← added 2019, different pen</text>
    </g>
    <g transform="translate(1010 862) rotate(0.7)">
      <text font-size="20" fill="${PENCIL}">ask Amma about Selvam year!!</text>
    </g>
    <g transform="translate(150 878) rotate(-0.5)">
      <text font-size="18" fill="${PENCIL}">(fictional sample page for Paramparai demo)</text>
    </g>
  </g>
</svg>
`;

writeFileSync(outPath, svg);
console.log(`Wrote ${outPath} (${svg.length} bytes, ${people.length} people)`);
