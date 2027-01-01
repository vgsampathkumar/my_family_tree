import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, describe, expect, it } from "vitest";
import { sampleGraph } from "./sampleGraph";

// scripts/validate-graph.mjs is a CLI (argv in, exit code out), so test it
// the way users run it: spawn node on fixture files.
const scriptPath = resolve(dirname(fileURLToPath(import.meta.url)), "../../scripts/validate-graph.mjs");
const tmp = mkdtempSync(join(tmpdir(), "validate-graph-test-"));

afterAll(() => rmSync(tmp, { recursive: true, force: true }));

function runValidator(contents: string): { status: number; stdout: string } {
  const file = join(tmp, `fixture-${Math.random().toString(36).slice(2)}.json`);
  writeFileSync(file, contents);
  const result = spawnSync(process.execPath, [scriptPath, file], { encoding: "utf8" });
  return { status: result.status ?? -1, stdout: result.stdout };
}

const base = {
  schema: "family-knowledge-graph/2",
  gotras: { bharadwaja: { name: "Bharadwaja", color: "#2563eb" } },
  trees: [{ id: "t1", name: "Tree", roots: ["a"] }],
  people: {
    a: { id: "a", name: "Asha Sample", gotra: "bharadwaja" },
    b: { id: "b", name: "Bala Sample", gotra: "bharadwaja" },
  },
  unions: { u1: { id: "u1", partners: ["a", "b"], children: [] } },
  edges: [{ from: "a", to: "b", type: "spouse_of", union: "u1" }],
};

describe("scripts/validate-graph.mjs", () => {
  it("passes a consistent graph with exit 0", () => {
    const { status, stdout } = runValidator(JSON.stringify(base));
    expect(status).toBe(0);
    expect(stdout).toContain("Errors: 0");
    expect(stdout).toContain("Warnings: 0");
  });

  it("passes the bundled sample graph", () => {
    const { status, stdout } = runValidator(JSON.stringify(sampleGraph));
    expect(status).toBe(0);
    expect(stdout).toContain("50 people");
    expect(stdout).toContain("Errors: 0");
  });

  it("fails on dangling edge, union, and tree-root references", () => {
    const broken = {
      ...base,
      trees: [{ id: "t1", name: "Tree", roots: ["ghost-root"] }],
      unions: { u1: { id: "u1", partners: ["a", "ghost-partner"], children: ["ghost-child"] } },
      edges: [{ from: "a", to: "ghost-edge", type: "spouse_of", union: "ghost-union" }],
    };
    const { status, stdout } = runValidator(JSON.stringify(broken));
    expect(status).toBe(1);
    expect(stdout).toContain('"to" person not found');
    expect(stdout).toContain('union "ghost-union" not found');
    expect(stdout).toContain('partners references missing person "ghost-partner"');
    expect(stdout).toContain('children references missing person "ghost-child"');
    expect(stdout).toContain('roots references missing person "ghost-root"');
  });

  it("detects duplicate ids that JSON.parse would silently hide", () => {
    const raw = `{
      "schema": "family-knowledge-graph/2",
      "gotras": {}, "trees": [], "unions": {}, "edges": [],
      "people": {
        "a": { "id": "a", "name": "First" },
        "a": { "id": "a", "name": "Second" }
      }
    }`;
    const { status, stdout } = runValidator(raw);
    expect(status).toBe(1);
    expect(stdout).toContain('Duplicate person id');
  });

  it("warns (but still passes) on undefined gothram and nameless people", () => {
    const warnOnly = {
      ...base,
      people: {
        a: { id: "a", name: "Asha Sample", gotra: "not-defined" },
        b: { id: "b", name: "" },
      },
    };
    const { status, stdout } = runValidator(JSON.stringify(warnOnly));
    expect(status).toBe(0);
    expect(stdout).toContain("Warnings: 2");
  });
});
