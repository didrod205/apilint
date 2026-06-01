import { describe, it, expect } from "vitest";
import { eachOperation, resolveRef, collectRefs, openapiVersion } from "../src/model.js";
import type { OpenApiDoc } from "../src/parse/index.js";

const doc: OpenApiDoc = {
  openapi: "3.0.3",
  paths: {
    "/pets": {
      get: { operationId: "listPets", responses: { "200": { description: "ok" } } },
      post: { operationId: "createPet", responses: { "201": { description: "made" } } },
    },
    "/pets/{id}": {
      get: { operationId: "getPet", responses: {} },
    },
  },
  components: {
    schemas: { Pet: { type: "object" } },
  },
};

describe("eachOperation", () => {
  it("enumerates all method+path combos", () => {
    const ops = eachOperation(doc).map((o) => `${o.method} ${o.path}`);
    expect(ops).toEqual(["get /pets", "post /pets", "get /pets/{id}"]);
  });
});

describe("resolveRef", () => {
  it("resolves a valid local pointer", () => {
    expect(resolveRef(doc, "#/components/schemas/Pet")).toEqual({ type: "object" });
  });

  it("returns undefined for broken pointers", () => {
    expect(resolveRef(doc, "#/components/schemas/Missing")).toBeUndefined();
    expect(resolveRef(doc, "https://external")).toBeUndefined();
  });
});

describe("collectRefs", () => {
  it("finds every $ref with a location", () => {
    const withRef: OpenApiDoc = {
      paths: { "/x": { get: { responses: { "200": { schema: { $ref: "#/c/S" } } } } } },
    };
    const refs = collectRefs(withRef);
    expect(refs).toHaveLength(1);
    expect(refs[0]!.ref).toBe("#/c/S");
    expect(refs[0]!.location).toContain("paths");
  });
});

describe("openapiVersion", () => {
  it("reads openapi and swagger fields", () => {
    expect(openapiVersion({ openapi: "3.1.0" })).toBe("3.1.0");
    expect(openapiVersion({ swagger: "2.0" })).toBe("swagger-2.0");
    expect(openapiVersion({})).toBeNull();
  });
});
