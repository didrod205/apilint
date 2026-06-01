import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { analyze, toJSON, toMarkdown, gradeFor } from "../src/index.js";
import { DEFAULT_CONFIG } from "../src/config.js";

const good = readFileSync(resolve(__dirname, "../examples/petstore-good.yaml"), "utf8");
const bad = readFileSync(resolve(__dirname, "../examples/petstore-bad.yaml"), "utf8");

describe("analyze — example specs", () => {
  it("scores a clean spec 100 with no issues", () => {
    const r = analyze(good, DEFAULT_CONFIG, { source: "good.yaml" });
    expect(r.issues).toHaveLength(0);
    expect(r.score).toBe(100);
    expect(r.grade).toBe("A");
    expect(r.apiTitle).toBe("Pet Store API");
    expect(r.openapiVersion).toBe("3.0.3");
  });

  it("finds many issues in the messy spec", () => {
    const r = analyze(bad, DEFAULT_CONFIG, { source: "bad.yaml" });
    expect(r.counts.error).toBeGreaterThan(3);
    const rules = new Set(r.issues.map((i) => i.rule));
    expect(rules.has("broken-ref")).toBe(true);
    expect(rules.has("operationid-unique")).toBe(true);
    expect(rules.has("path-params-defined")).toBe(true);
  });

  it("computes stats", () => {
    const r = analyze(bad, DEFAULT_CONFIG);
    expect(r.stats.paths).toBe(3);
    expect(r.stats.operations).toBe(4);
    expect(r.stats.schemas).toBe(1);
  });

  it("is deterministic", () => {
    const now = new Date("2026-01-01T00:00:00Z");
    const a = analyze(bad, DEFAULT_CONFIG, { now });
    const b = analyze(bad, DEFAULT_CONFIG, { now });
    expect(toJSON(a)).toBe(toJSON(b));
  });

  it("returns a parse-error report on malformed input", () => {
    const r = analyze("openapi: 3.0.3\ninfo:\n  title: X\n   bad: indent\n", DEFAULT_CONFIG);
    expect(r.issues[0]!.rule).toBe("parse-error");
    expect(r.score).toBe(0);
  });

  it("parses JSON specs too", () => {
    const json = JSON.stringify({
      openapi: "3.0.3",
      info: { title: "J", version: "1.0.0", description: "d" },
      servers: [{ url: "http://x" }],
      paths: {
        "/items": {
          get: {
            operationId: "listItems",
            summary: "List",
            tags: ["items"],
            security: [{ a: [] }],
            responses: { "200": { description: "ok" }, "400": { description: "bad" } },
          },
        },
      },
      components: { securitySchemes: { a: { type: "http", scheme: "bearer" } } },
    });
    const r = analyze(json, DEFAULT_CONFIG, { source: "api.json" });
    expect(r.score).toBe(100);
  });
});

describe("report renderers", () => {
  const report = analyze(bad, DEFAULT_CONFIG, {
    source: "bad.yaml",
    version: "1.0.0",
    now: new Date("2026-01-01T00:00:00Z"),
  });

  it("renders JSON", () => {
    expect(JSON.parse(toJSON(report)).tool).toBe("apilint");
  });

  it("renders Markdown with overview, categories and issues", () => {
    const md = toMarkdown(report);
    expect(md).toContain("# apilint report");
    expect(md).toContain("## Overview");
    expect(md).toContain("## Category scores");
    expect(md).toContain("## Issues");
  });
});

describe("gradeFor", () => {
  it("maps scores to grades", () => {
    expect(gradeFor(95)).toBe("A");
    expect(gradeFor(0)).toBe("F");
  });
});
