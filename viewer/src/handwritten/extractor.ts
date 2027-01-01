// Handwritten family-tree photo ingestion (Phase 10, FR-37..FR-44).
//
// Everything that "reads" a notebook photo goes through the
// ExtractorProvider interface below. Providers are local / open-weights
// only (FR-41): bundled sample data, in-browser OCR (Tesseract), a vision
// model on the user's own machine (Ollama on localhost), or an in-browser
// WebLLM model. There is deliberately no cloud provider.
//
// Provider output is UNTRUSTED. It is normalized/validated here and then
// shown on a human review screen; nothing becomes a tree until the user
// explicitly confirms (FR-40). A provider that is not configured says so
// (status "needs-configuration") instead of inventing results (FR-42).

import { sampleExtraction } from "./sampleExtraction";

export type ExtractorKind = "sample" | "tesseract" | "vision-llm-ollama" | "webllm";

export interface ExtractedPerson {
  /** Temporary id, unique within one extraction (not a graph id). */
  id: string;
  name: string;
  tamilName?: string;
  gender?: "male" | "female" | "unknown";
  birthYear?: number;
  deceased?: boolean;
  gotraName?: string;
  /** 0..1 — how sure the extractor is about this person as written. */
  confidence: number;
  /** What the extractor thought it saw, e.g. "Sruthi? (crossed out)". */
  sourceText?: string;
  notes?: string;
}

export interface ExtractedRelationship {
  id: string;
  type: "spouse" | "parent-child";
  /** spouse: one partner. parent-child: the parent. */
  fromId: string;
  /** spouse: the other partner. parent-child: the child. */
  toId: string;
  confidence: number;
  label?: string;
}

export type ExtractionStatus = "ok" | "needs-configuration" | "unsupported" | "error";

export interface ExtractionResult {
  status: ExtractionStatus;
  provider: ExtractorKind;
  people: ExtractedPerson[];
  relationships: ExtractedRelationship[];
  warnings: string[];
  /** Plain-language explanation for non-ok statuses / guidance. */
  message?: string;
}

export type ExtractionInput =
  | { source: "sample" }
  | {
      source: "upload";
      fileName: string;
      mimeType: string;
      /** Raw image bytes, when a provider needs them (e.g. Ollama). */
      bytes?: Uint8Array;
    };

export interface ExtractorProvider {
  kind: ExtractorKind;
  label: string;
  /** True when this provider can actually run right now. */
  isConfigured(): boolean;
  extract(input: ExtractionInput): Promise<ExtractionResult>;
}

/** Below this, an extraction is flagged for a second look in review and
 *  marked `uncertain` in the built graph (FR-43). */
export const LOW_CONFIDENCE_THRESHOLD = 0.8;

function clampConfidence(value: unknown): number {
  const n = typeof value === "number" && Number.isFinite(value) ? value : 0.5;
  return Math.min(1, Math.max(0, n));
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function cleanString(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed ? trimmed : undefined;
}

/**
 * Validate/normalize raw provider output (a model can return anything).
 * People without a usable id/name are dropped, confidences are clamped to
 * 0..1, and self / duplicate / dangling relationships are dropped — each
 * drop is reported in `warnings`, never silent.
 */
export function normalizeExtraction(
  raw: unknown,
  provider: ExtractorKind,
): ExtractionResult {
  const warnings: string[] = [];
  const root = asRecord(raw);
  if (!root) {
    return {
      status: "error",
      provider,
      people: [],
      relationships: [],
      warnings,
      message: "The extractor returned something unreadable, so nothing was imported.",
    };
  }

  const people: ExtractedPerson[] = [];
  const seenPersonIds = new Set<string>();
  const rawPeople = Array.isArray(root.people) ? root.people : [];
  rawPeople.forEach((entry, index) => {
    const p = asRecord(entry);
    const name = p ? cleanString(p.name) : undefined;
    if (!p || !name) {
      warnings.push(`Dropped extracted person #${index + 1}: no readable name.`);
      return;
    }
    let id = cleanString(p.id) ?? `p${index + 1}`;
    if (seenPersonIds.has(id)) {
      warnings.push(`Duplicate extracted id "${id}" for ${name}; renamed to keep both.`);
      id = `${id}-${index + 1}`;
    }
    seenPersonIds.add(id);
    const birthYear =
      typeof p.birthYear === "number" && Number.isFinite(p.birthYear)
        ? Math.trunc(p.birthYear)
        : undefined;
    people.push({
      id,
      name,
      tamilName: cleanString(p.tamilName),
      gender:
        p.gender === "male" || p.gender === "female" || p.gender === "unknown"
          ? p.gender
          : undefined,
      birthYear,
      deceased: p.deceased === true ? true : undefined,
      gotraName: cleanString(p.gotraName),
      confidence: clampConfidence(p.confidence),
      sourceText: cleanString(p.sourceText),
      notes: cleanString(p.notes),
    });
  });

  const relationships: ExtractedRelationship[] = [];
  const seenRelKeys = new Set<string>();
  const rawRels = Array.isArray(root.relationships) ? root.relationships : [];
  rawRels.forEach((entry, index) => {
    const r = asRecord(entry);
    const type = r?.type === "spouse" || r?.type === "parent-child" ? r.type : undefined;
    const fromId = r ? cleanString(r.fromId) : undefined;
    const toId = r ? cleanString(r.toId) : undefined;
    if (!r || !type || !fromId || !toId) {
      warnings.push(`Dropped extracted relationship #${index + 1}: incomplete.`);
      return;
    }
    if (fromId === toId) {
      warnings.push(`Dropped a relationship from ${fromId} to themselves.`);
      return;
    }
    if (!seenPersonIds.has(fromId) || !seenPersonIds.has(toId)) {
      warnings.push(
        `Dropped a ${type} relationship pointing at a person who was not extracted (${fromId} → ${toId}).`,
      );
      return;
    }
    // Spouse pairs are unordered; parent-child direction matters.
    const key =
      type === "spouse"
        ? `spouse:${[fromId, toId].sort().join("|")}`
        : `parent-child:${fromId}|${toId}`;
    if (seenRelKeys.has(key)) {
      warnings.push(`Dropped a duplicate ${type} relationship (${fromId} → ${toId}).`);
      return;
    }
    seenRelKeys.add(key);
    relationships.push({
      id: cleanString(r.id) ?? `r${index + 1}`,
      type,
      fromId,
      toId,
      confidence: clampConfidence(r.confidence),
      label: cleanString(r.label),
    });
  });

  return { status: "ok", provider, people, relationships, warnings };
}

function needsConfiguration(
  provider: ExtractorKind,
  message: string,
): ExtractionResult {
  return { status: "needs-configuration", provider, people: [], relationships: [], warnings: [], message };
}

// ---------------------------------------------------------------- sample

/** Bundled fictional notebook extraction (FR-38). Honest sample data —
 *  the UI labels it as such; it never pretends OCR ran on an upload. */
export class SampleExtractorProvider implements ExtractorProvider {
  kind = "sample" as const;
  label = "Sample notebook (bundled demo data)";

  isConfigured(): boolean {
    return true;
  }

  async extract(input: ExtractionInput): Promise<ExtractionResult> {
    if (input.source !== "sample") {
      return {
        status: "unsupported",
        provider: this.kind,
        people: [],
        relationships: [],
        warnings: [],
        message:
          "The sample reader only reads the bundled sample notebook — it cannot read your photo, and it will not pretend to.",
      };
    }
    // Deep-clone so review edits never mutate the bundled data.
    return normalizeExtraction(structuredClone(sampleExtraction), this.kind);
  }
}

// ------------------------------------------------- injected-runner providers

/** A runner that turns an uploaded image into raw extraction JSON. This is
 *  the integration point for in-browser engines (Tesseract.js OCR +
 *  layout parsing, WebLLM vision) without bundling a model in this phase. */
export type ExtractionRunner = (input: ExtractionInput) => Promise<unknown>;

abstract class RunnerProvider implements ExtractorProvider {
  abstract kind: ExtractorKind;
  abstract label: string;
  protected abstract setupHint: string;

  protected runner?: ExtractionRunner;

  constructor(runner?: ExtractionRunner) {
    this.runner = runner;
  }

  isConfigured(): boolean {
    return typeof this.runner === "function";
  }

  async extract(input: ExtractionInput): Promise<ExtractionResult> {
    if (!this.runner) return needsConfiguration(this.kind, this.setupHint);
    try {
      return normalizeExtraction(await this.runner(input), this.kind);
    } catch (e) {
      return {
        status: "error",
        provider: this.kind,
        people: [],
        relationships: [],
        warnings: [],
        message: e instanceof Error ? e.message : "The local extractor failed.",
      };
    }
  }
}

export class TesseractExtractorProvider extends RunnerProvider {
  kind = "tesseract" as const;
  label = "Tesseract OCR (in-browser)";
  protected setupHint =
    "In-browser OCR (Tesseract) is not bundled yet, so Paramparai cannot read your photo automatically. " +
    "Your photo has not left this device. You can type the people you see into the review screen instead — " +
    "or run a local vision model with Ollama and connect it here.";
}

export class WebLlmExtractorProvider extends RunnerProvider {
  kind = "webllm" as const;
  label = "WebLLM (in-browser open-weights model)";
  protected setupHint =
    "No in-browser model (WebLLM) is downloaded yet, so Paramparai cannot read your photo automatically. " +
    "Your photo has not left this device. You can type the people you see into the review screen instead — " +
    "or run a local vision model with Ollama and connect it here.";
}

// ----------------------------------------------------------------- ollama

export interface OllamaConfig {
  /** e.g. "http://localhost:11434" — localhost only (FR-41). */
  endpoint?: string;
  /** Open-weights vision model name, e.g. "llava" / "qwen2.5vl". */
  model?: string;
  fetchFn?: typeof fetch;
}

const OLLAMA_PROMPT = [
  "You are reading a photo of a handwritten family tree (names may mix Tamil and English).",
  "Return ONLY JSON with this shape:",
  '{"people":[{"id":"p1","name":"...","tamilName":"...","gender":"male|female|unknown","birthYear":1931,"deceased":false,"gotraName":"...","confidence":0.9,"sourceText":"what you saw"}],',
  '"relationships":[{"id":"r1","type":"spouse|parent-child","fromId":"p1","toId":"p2","confidence":0.9}]}',
  "For parent-child, fromId is the parent and toId is the child.",
  "Use low confidence when handwriting is unclear. Never invent people who are not written on the page.",
].join("\n");

function isLocalhostEndpoint(endpoint: string): boolean {
  try {
    const url = new URL(endpoint);
    return (
      (url.protocol === "http:" || url.protocol === "https:") &&
      (url.hostname === "localhost" || url.hostname === "127.0.0.1" || url.hostname === "[::1]")
    );
  } catch {
    return false;
  }
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

/**
 * Vision-LLM extraction via Ollama running on the user's own machine.
 * Non-localhost endpoints are refused outright: a notebook photo of living
 * relatives must not be sent to a remote server by default (FR-41).
 */
export class OllamaVisionExtractorProvider implements ExtractorProvider {
  kind = "vision-llm-ollama" as const;
  label = "Local vision model (Ollama)";

  private config: OllamaConfig;

  constructor(config: OllamaConfig = {}) {
    this.config = config;
  }

  isConfigured(): boolean {
    return Boolean(this.config.endpoint && this.config.model);
  }

  async extract(input: ExtractionInput): Promise<ExtractionResult> {
    const { endpoint, model } = this.config;
    if (!endpoint || !model) {
      return needsConfiguration(
        this.kind,
        "No local vision model is connected yet. If you run Ollama on this computer, " +
          "point Paramparai at it (http://localhost:11434) with an open-weights vision model — " +
          "your photo is then read on your own machine and never uploaded. " +
          "Until then, you can type the people you see into the review screen.",
      );
    }
    if (!isLocalhostEndpoint(endpoint)) {
      return {
        status: "unsupported",
        provider: this.kind,
        people: [],
        relationships: [],
        warnings: [],
        message:
          "Refusing to send your family photo to a non-localhost endpoint. " +
          "Paramparai only reads handwritten trees with models on your own device.",
      };
    }
    if (input.source !== "upload" || !input.bytes) {
      return {
        status: "unsupported",
        provider: this.kind,
        people: [],
        relationships: [],
        warnings: [],
        message: "The local vision model needs an uploaded photo to read.",
      };
    }
    const fetchFn = this.config.fetchFn ?? fetch;
    try {
      const response = await fetchFn(`${endpoint.replace(/\/$/, "")}/api/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          prompt: OLLAMA_PROMPT,
          images: [bytesToBase64(input.bytes)],
          stream: false,
          format: "json",
        }),
      });
      if (!response.ok) {
        return {
          status: "error",
          provider: this.kind,
          people: [],
          relationships: [],
          warnings: [],
          message: `Your local Ollama answered with HTTP ${response.status}. Is the model "${model}" pulled?`,
        };
      }
      const payload = (await response.json()) as { response?: unknown };
      const text = typeof payload.response === "string" ? payload.response : "";
      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch {
        return {
          status: "error",
          provider: this.kind,
          people: [],
          relationships: [],
          warnings: [],
          message: "Your local model replied, but not with readable structured data, so nothing was imported.",
        };
      }
      return normalizeExtraction(parsed, this.kind);
    } catch {
      return {
        status: "error",
        provider: this.kind,
        people: [],
        relationships: [],
        warnings: [],
        message:
          "Could not reach Ollama on this computer. Is it running? Your photo has not left this device.",
      };
    }
  }
}

// ---------------------------------------------------------------- registry

export interface ExtractorConfig {
  tesseractRunner?: ExtractionRunner;
  webLlmRunner?: ExtractionRunner;
  ollama?: OllamaConfig;
}

export function createExtractorProvider(
  kind: ExtractorKind,
  config: ExtractorConfig = {},
): ExtractorProvider {
  switch (kind) {
    case "sample":
      return new SampleExtractorProvider();
    case "tesseract":
      return new TesseractExtractorProvider(config.tesseractRunner);
    case "webllm":
      return new WebLlmExtractorProvider(config.webLlmRunner);
    case "vision-llm-ollama":
      return new OllamaVisionExtractorProvider(config.ollama);
  }
}

/**
 * The provider used for a real upload: the first configured local reader.
 * With none configured this returns the Ollama provider, whose
 * needs-configuration result carries the setup guidance (FR-42).
 */
export function providerForUpload(config: ExtractorConfig = {}): ExtractorProvider {
  const candidates: ExtractorProvider[] = [
    createExtractorProvider("vision-llm-ollama", config),
    createExtractorProvider("webllm", config),
    createExtractorProvider("tesseract", config),
  ];
  return candidates.find((p) => p.isConfigured()) ?? candidates[0];
}
