import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it, vi } from "vitest";
import {
  OllamaVisionExtractorProvider,
  SampleExtractorProvider,
  TesseractExtractorProvider,
  WebLlmExtractorProvider,
  createExtractorProvider,
  normalizeExtraction,
  providerForUpload,
} from "./extractor";
import { sampleExtraction } from "./sampleExtraction";
import {
  createReviewState,
  emptyReviewState,
  newManualPerson,
  newManualRelationship,
  reviewToGraph,
  updateReviewPerson,
  updateReviewRelationship,
  validateReview,
} from "./reviewToGraph";
import { findIntegrityIssues } from "../graphIntegrity";
import { graphReducer } from "../graphReducer";
import { findRelationship } from "../relationshipFinder";

describe("sample notebook + bundled extraction (FR-38)", () => {
  it("has 12-18 fictional people across generations with relationships", () => {
    expect(sampleExtraction.people.length).toBeGreaterThanOrEqual(12);
    expect(sampleExtraction.people.length).toBeLessThanOrEqual(18);
    expect(sampleExtraction.relationships.length).toBeGreaterThan(10);
    const ids = new Set(sampleExtraction.people.map((p) => p.id));
    for (const r of sampleExtraction.relationships) {
      expect(ids.has(r.fromId)).toBe(true);
      expect(ids.has(r.toId)).toBe(true);
    }
    // Tamil + English mix, and at least one low-confidence item to review.
    expect(sampleExtraction.people.every((p) => p.tamilName)).toBe(true);
    expect(sampleExtraction.people.some((p) => p.confidence < 0.8)).toBe(true);
  });

  it("the generated SVG asset shows the same people as the extraction", () => {
    const svgPath = resolve(
      dirname(fileURLToPath(import.meta.url)),
      "../../public/sample-handwritten-tree.svg",
    );
    const svg = readFileSync(svgPath, "utf8");
    for (const p of sampleExtraction.people) {
      expect(svg).toContain(p.name);
      expect(svg).toContain(p.tamilName!);
    }
    expect(svg).toContain("fictional");
  });

  it("sample provider returns a deep copy and refuses uploads honestly", async () => {
    const provider = new SampleExtractorProvider();
    const result = await provider.extract({ source: "sample" });
    expect(result.status).toBe("ok");
    expect(result.people).toHaveLength(sampleExtraction.people.length);
    result.people[0].name = "Mutated";
    expect(sampleExtraction.people[0].name).not.toBe("Mutated");

    const upload = await provider.extract({
      source: "upload",
      fileName: "tree.jpg",
      mimeType: "image/jpeg",
    });
    expect(upload.status).toBe("unsupported");
    expect(upload.people).toEqual([]);
  });
});

describe("normalizeExtraction (untrusted provider output, FR-39)", () => {
  it("clamps confidence, drops dangling/self/duplicate relationships with warnings", () => {
    const result = normalizeExtraction(
      {
        people: [
          { id: "a", name: "Asha", confidence: 1.7 },
          { id: "b", name: "Bala", confidence: -0.2 },
          { id: "c", name: "  " },
          { name: "Chitra" },
        ],
        relationships: [
          { type: "spouse", fromId: "a", toId: "b", confidence: 0.9 },
          { type: "spouse", fromId: "b", toId: "a", confidence: 0.9 },
          { type: "parent-child", fromId: "a", toId: "a" },
          { type: "parent-child", fromId: "a", toId: "ghost" },
          { type: "cousin", fromId: "a", toId: "b" },
        ],
      },
      "webllm",
    );
    expect(result.status).toBe("ok");
    expect(result.people.map((p) => p.name)).toEqual(["Asha", "Bala", "Chitra"]);
    expect(result.people[0].confidence).toBe(1);
    expect(result.people[1].confidence).toBe(0);
    expect(result.relationships).toHaveLength(1);
    expect(result.warnings.length).toBeGreaterThanOrEqual(4);
  });

  it("rejects non-object output as an error, importing nothing", () => {
    const result = normalizeExtraction("not json at all", "tesseract");
    expect(result.status).toBe("error");
    expect(result.people).toEqual([]);
  });
});

describe("unconfigured providers never fake OCR (FR-42)", () => {
  it.each([
    ["tesseract", new TesseractExtractorProvider()],
    ["webllm", new WebLlmExtractorProvider()],
    ["vision-llm-ollama", new OllamaVisionExtractorProvider()],
  ] as const)("%s reports needs-configuration with guidance", async (kind, provider) => {
    expect(provider.kind).toBe(kind);
    expect(provider.isConfigured()).toBe(false);
    const result = await provider.extract({
      source: "upload",
      fileName: "notebook.jpg",
      mimeType: "image/jpeg",
      bytes: new Uint8Array([1, 2, 3]),
    });
    expect(result.status).toBe("needs-configuration");
    expect(result.people).toEqual([]);
    expect(result.message).toMatch(/not left this device|never uploaded|on your own/);
  });

  it("providerForUpload prefers a configured local reader, else guidance provider", () => {
    expect(providerForUpload().isConfigured()).toBe(false);
    const withRunner = providerForUpload({
      tesseractRunner: async () => ({ people: [], relationships: [] }),
    });
    expect(withRunner.kind).toBe("tesseract");
    expect(withRunner.isConfigured()).toBe(true);
    expect(createExtractorProvider("sample").kind).toBe("sample");
  });

  it("an injected runner's output is normalized like any provider", async () => {
    const provider = new WebLlmExtractorProvider(async () => ({
      people: [{ id: "x", name: "Xavier", confidence: 2 }],
      relationships: [{ type: "spouse", fromId: "x", toId: "missing" }],
    }));
    const result = await provider.extract({
      source: "upload",
      fileName: "a.png",
      mimeType: "image/png",
    });
    expect(result.people[0].confidence).toBe(1);
    expect(result.relationships).toEqual([]);
    expect(result.warnings).toHaveLength(1);
  });
});

describe("Ollama vision provider (FR-41 local-only)", () => {
  const upload = {
    source: "upload" as const,
    fileName: "tree.jpg",
    mimeType: "image/jpeg",
    bytes: new Uint8Array([255, 216, 255]),
  };

  it("refuses non-localhost endpoints without calling fetch", async () => {
    const fetchFn = vi.fn();
    const provider = new OllamaVisionExtractorProvider({
      endpoint: "https://api.example.com",
      model: "llava",
      fetchFn: fetchFn as unknown as typeof fetch,
    });
    const result = await provider.extract(upload);
    expect(result.status).toBe("unsupported");
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it("posts the image to localhost Ollama and normalizes the JSON reply", async () => {
    const fetchFn = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        response: JSON.stringify({
          people: [
            { id: "p1", name: "Devanathan", confidence: 0.9 },
            { id: "p2", name: "Mangalam", confidence: 0.88 },
          ],
          relationships: [{ type: "spouse", fromId: "p1", toId: "p2", confidence: 0.95 }],
        }),
      }),
    }));
    const provider = new OllamaVisionExtractorProvider({
      endpoint: "http://localhost:11434/",
      model: "qwen2.5vl",
      fetchFn: fetchFn as unknown as typeof fetch,
    });
    expect(provider.isConfigured()).toBe(true);
    const result = await provider.extract(upload);
    expect(result.status).toBe("ok");
    expect(result.people).toHaveLength(2);
    expect(result.relationships).toHaveLength(1);
    const [url, init] = fetchFn.mock.calls[0] as unknown as [string, { body: string }];
    expect(url).toBe("http://localhost:11434/api/generate");
    const body = JSON.parse(init.body) as { model: string; images: string[] };
    expect(body.model).toBe("qwen2.5vl");
    expect(body.images[0]).toBe(btoa("\xff\xd8\xff"));
  });

  it("unreachable Ollama is an honest error, not fabricated people", async () => {
    const provider = new OllamaVisionExtractorProvider({
      endpoint: "http://127.0.0.1:11434",
      model: "llava",
      fetchFn: (async () => {
        throw new Error("ECONNREFUSED");
      }) as unknown as typeof fetch,
    });
    const result = await provider.extract(upload);
    expect(result.status).toBe("error");
    expect(result.people).toEqual([]);
    expect(result.message).toMatch(/not left this device/);
  });
});

describe("review validation (FR-40)", () => {
  it("sample extraction validates clean", async () => {
    const result = await new SampleExtractorProvider().extract({ source: "sample" });
    expect(validateReview(createReviewState(result))).toEqual([]);
  });

  it("blocks empty names, excluded-person links, and empty reviews", async () => {
    const result = await new SampleExtractorProvider().extract({ source: "sample" });
    let state = createReviewState(result);
    state = updateReviewPerson(state, "devanathan", { name: "  " });
    expect(validateReview(state).join(" ")).toMatch(/no name/);

    state = createReviewState(result);
    state = updateReviewPerson(state, "mangalam", { included: false });
    expect(validateReview(state).join(" ")).toMatch(/excluded person/);

    expect(validateReview(emptyReviewState()).join(" ")).toMatch(/at least one person/);
  });

  it("flags a child with more than two recorded parents", () => {
    const a = { ...newManualPerson(), name: "A" };
    const b = { ...newManualPerson(), name: "B" };
    const c = { ...newManualPerson(), name: "C" };
    const kid = { ...newManualPerson(), name: "Kid" };
    const state = {
      people: [a, b, c, kid],
      relationships: [a, b, c].map((p) => newManualRelationship("parent-child", p.id, kid.id)),
      warnings: [],
    };
    expect(validateReview(state).join(" ")).toMatch(/3 recorded parents/);
  });
});

describe("reviewToGraph (FR-43/FR-44)", () => {
  it("builds an integrity-clean tree from the sample via the LOAD reducer path", async () => {
    const result = await new SampleExtractorProvider().extract({ source: "sample" });
    const graph = reviewToGraph(createReviewState(result), { title: "Sample" });
    expect(Object.keys(graph.people)).toHaveLength(15);
    expect(findIntegrityIssues(graph)).toEqual([]);
    expect(Object.keys(graph.gotras).sort()).toEqual(["bharadwaja", "gautama", "kashyapa"]);

    const loaded = graphReducer(null, { type: "LOAD", data: graph });
    expect(loaded).toBe(graph);

    const byName = (name: string) =>
      Object.values(graph.people).find((p) => p.name === name)!;
    // Eldest couple are roots; youngest is their great-grandchild.
    expect(graph.trees[0].roots).toContain(byName("K. Devanathan").id);
    const rel = findRelationship(graph, byName("K. Devanathan").id, byName("Yaazhini").id);
    expect(rel.found).toBe(true);
    // Cross-gothram marriages are tagged as bridges.
    expect(graph.crossFamilyMarriages!.length).toBeGreaterThan(0);
    // Low-confidence spelling stays uncertain; provenance is recorded.
    expect(byName("Shruthi").uncertain).toBe(true);
    expect(byName("Rajaraman").uncertain).toBeUndefined();
    expect(String(byName("Rajaraman").notes)).toMatch(/handwritten/);
    expect(byName("K. Devanathan").deceased).toBe(true);
    expect(byName("K. Devanathan").dob).toBe("1931");
  });

  it("renames and exclusions in review change the built tree, leaving no dangling refs", async () => {
    const result = await new SampleExtractorProvider().extract({ source: "sample" });
    let state = createReviewState(result);
    state = updateReviewPerson(state, "shruthi", { name: "Sruthi" });
    // Exclude Selvam's whole branch: people + their links.
    for (const id of ["selvam", "vasanthi", "muthu"]) {
      state = updateReviewPerson(state, id, { included: false });
    }
    for (const r of state.relationships) {
      if (["selvam", "vasanthi", "muthu"].includes(r.fromId) || ["selvam", "vasanthi", "muthu"].includes(r.toId)) {
        state = updateReviewRelationship(state, r.id, { included: false });
      }
    }
    const graph = reviewToGraph(state);
    const names = Object.values(graph.people).map((p) => p.name);
    expect(names).toContain("Sruthi");
    expect(names).not.toContain("Selvam");
    expect(names).toHaveLength(12);
    expect(findIntegrityIssues(graph)).toEqual([]);
  });

  it("a child with one recorded parent gets a single-parent union (spouse not implied)", () => {
    const mother = { ...newManualPerson(), name: "Mother" };
    const stepParent = { ...newManualPerson(), name: "Step Parent" };
    const kid = { ...newManualPerson(), name: "Kid" };
    const graph = reviewToGraph({
      people: [mother, stepParent, kid],
      relationships: [
        newManualRelationship("spouse", mother.id, stepParent.id),
        newManualRelationship("parent-child", mother.id, kid.id),
      ],
      warnings: [],
    });
    const kidId = Object.values(graph.people).find((p) => p.name === "Kid")!.id;
    const kidUnion = Object.values(graph.unions).find((u) => u.children?.includes(kidId))!;
    expect(kidUnion.partners).toHaveLength(1);
    expect(graph.people[kidUnion.partners![0]].name).toBe("Mother");
    expect(
      graph.edges.filter((e) => e.type === "child_of" && e.from === kidId),
    ).toHaveLength(1);
    expect(findIntegrityIssues(graph)).toEqual([]);
  });

  it("manual entry (no model) builds the same kind of tree", () => {
    const appa = { ...newManualPerson(), name: "Appa", gotraName: "Bharadwaja" };
    const amma = { ...newManualPerson(), name: "Amma", gotraName: "Kashyapa" };
    const child = { ...newManualPerson(), name: "Child" };
    const graph = reviewToGraph({
      people: [appa, amma, child],
      relationships: [
        newManualRelationship("spouse", appa.id, amma.id),
        newManualRelationship("parent-child", appa.id, child.id),
        newManualRelationship("parent-child", amma.id, child.id),
      ],
      warnings: [],
    });
    expect(Object.keys(graph.people)).toHaveLength(3);
    expect(Object.keys(graph.unions)).toHaveLength(1);
    expect(graph.crossFamilyMarriages).toHaveLength(1);
    expect(findIntegrityIssues(graph)).toEqual([]);
  });

  it("throws instead of building an invalid review", () => {
    expect(() => reviewToGraph(emptyReviewState())).toThrow(/at least one person/);
  });
});
