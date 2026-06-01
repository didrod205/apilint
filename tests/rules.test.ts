import { describe, it, expect } from "vitest";
import { analyzeDoc } from "../src/index.js";
import { DEFAULT_CONFIG } from "../src/config.js";
import type { OpenApiDoc } from "../src/parse/index.js";
import type { ApilintConfig, RuleId } from "../src/types.js";

function rules(doc: OpenApiDoc, config: ApilintConfig = DEFAULT_CONFIG): Set<RuleId> {
  return new Set(analyzeDoc(doc, config).issues.map((i) => i.rule));
}

const base: OpenApiDoc = {
  openapi: "3.0.3",
  info: { title: "T", version: "1.0.0", description: "d" },
  servers: [{ url: "http://x" }],
  components: { securitySchemes: { a: { type: "http", scheme: "bearer" } } },
  security: [{ a: [] }],
};

function withPaths(paths: Record<string, unknown>): OpenApiDoc {
  return { ...base, paths };
}

describe("structure rules", () => {
  it("flags a missing openapi version and no paths", () => {
    const r = rules({ info: base.info, paths: {} });
    expect(r.has("no-openapi-version")).toBe(true);
    expect(r.has("no-paths")).toBe(true);
  });

  it("flags broken $refs", () => {
    const doc = withPaths({
      "/x": { get: { operationId: "x", responses: { "200": { description: "ok", schema: { $ref: "#/components/schemas/Nope" } } } } },
    });
    expect(rules(doc).has("broken-ref")).toBe(true);
  });
});

describe("operation rules", () => {
  it("flags missing success response and duplicate operationId", () => {
    const doc = withPaths({
      "/a": { get: { operationId: "dup", responses: { "500": { description: "e" } } } },
      "/b": { get: { operationId: "dup", responses: { "200": { description: "ok" } } } },
    });
    const r = rules(doc);
    expect(r.has("operation-success-response")).toBe(true);
    expect(r.has("operationid-unique")).toBe(true);
  });

  it("flags missing error response", () => {
    const doc = withPaths({
      "/a": { get: { operationId: "a", tags: ["t"], security: [{ a: [] }], summary: "s", responses: { "200": { description: "ok" } } } },
    });
    expect(rules(doc).has("operation-error-response")).toBe(true);
  });

  it("accepts a fully-documented operation", () => {
    const doc = withPaths({
      "/items": {
        get: {
          operationId: "listItems",
          summary: "List items",
          tags: ["items"],
          security: [{ a: [] }],
          responses: { "200": { description: "ok" }, "400": { description: "bad" } },
        },
      },
    });
    expect(rules(doc).size).toBe(0);
  });
});

describe("parameter rules", () => {
  it("flags undeclared path parameters", () => {
    const doc = withPaths({
      "/users/{id}": {
        get: { operationId: "getUser", summary: "s", tags: ["u"], security: [{ a: [] }], responses: { "200": { description: "ok" }, "404": { description: "no" } } },
      },
    });
    expect(rules(doc).has("path-params-defined")).toBe(true);
  });

  it("accepts a declared path parameter", () => {
    const doc = withPaths({
      "/users/{id}": {
        get: {
          operationId: "getUser",
          summary: "s",
          tags: ["u"],
          security: [{ a: [] }],
          parameters: [{ name: "id", in: "path", required: true, description: "the id" }],
          responses: { "200": { description: "ok" }, "404": { description: "no" } },
        },
      },
    });
    expect(rules(doc).has("path-params-defined")).toBe(false);
  });
});

describe("naming rules", () => {
  it("flags trailing slash, verbs and non-kebab segments", () => {
    const doc = withPaths({
      "/getUserList/": { get: { operationId: "g", summary: "s", tags: ["t"], security: [{ a: [] }], responses: { "200": { description: "ok" }, "400": { description: "b" } } } },
    });
    const r = rules(doc);
    expect(r.has("no-trailing-slash")).toBe(true);
    expect(r.has("path-no-verb")).toBe(true);
    expect(r.has("path-kebab-case")).toBe(true);
  });

  it("flags non-camelCase operationId only when style requires it", () => {
    const doc = withPaths({
      "/items": { get: { operationId: "List_Items", summary: "s", tags: ["t"], security: [{ a: [] }], responses: { "200": { description: "ok" }, "400": { description: "b" } } } },
    });
    expect(rules(doc).has("operationid-style")).toBe(true);
    expect(rules(doc, { ...DEFAULT_CONFIG, operationIdStyle: "any" }).has("operationid-style")).toBe(false);
  });
});

describe("config behaviour", () => {
  it("honours disableCategories and disableRules", () => {
    const doc = withPaths({ "/x": { get: { responses: {} } } });
    expect(rules(doc, { ...DEFAULT_CONFIG, disableCategories: ["responses"] }).has("operation-success-response")).toBe(false);
    expect(rules(doc, { ...DEFAULT_CONFIG, disableRules: ["operation-operationid"] }).has("operation-operationid")).toBe(false);
  });

  it("respects requireSecurity / requireTags toggles", () => {
    const doc: OpenApiDoc = {
      openapi: "3.0.3",
      info: base.info,
      servers: base.servers,
      components: base.components,
      paths: { "/x": { get: { operationId: "x", summary: "s", responses: { "200": { description: "ok" }, "400": { description: "b" } } } } },
    };
    expect(rules(doc, { ...DEFAULT_CONFIG, requireTags: false, requireSecurity: false }).has("operation-tags")).toBe(false);
    expect(rules(doc, { ...DEFAULT_CONFIG, requireTags: false, requireSecurity: false }).has("operation-no-security")).toBe(false);
  });
});
