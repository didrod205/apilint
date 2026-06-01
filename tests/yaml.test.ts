import { describe, it, expect } from "vitest";
import { parseYaml } from "../src/parse/yaml.js";

describe("parseYaml — scalars", () => {
  it("parses booleans, numbers, null and strings", () => {
    expect(parseYaml("a: true")).toEqual({ a: true });
    expect(parseYaml("a: 42")).toEqual({ a: 42 });
    expect(parseYaml("a: 3.14")).toEqual({ a: 3.14 });
    expect(parseYaml("a: null")).toEqual({ a: null });
    expect(parseYaml("a: hello world")).toEqual({ a: "hello world" });
  });

  it("handles quoted strings", () => {
    expect(parseYaml('a: "1.0.0"')).toEqual({ a: "1.0.0" });
    expect(parseYaml("a: '200'")).toEqual({ a: "200" });
    expect(parseYaml('a: "he said \\"hi\\""')).toEqual({ a: 'he said "hi"' });
  });
});

describe("parseYaml — structure", () => {
  it("parses nested mappings", () => {
    const r = parseYaml("info:\n  title: X\n  version: 1.0.0");
    expect(r).toEqual({ info: { title: "X", version: "1.0.0" } });
  });

  it("parses sequences of scalars", () => {
    const r = parseYaml("tags:\n  - a\n  - b");
    expect(r).toEqual({ tags: ["a", "b"] });
  });

  it("parses sequences of mappings", () => {
    const r = parseYaml("servers:\n  - url: http://a\n  - url: http://b");
    expect(r).toEqual({ servers: [{ url: "http://a" }, { url: "http://b" }] });
  });

  it("parses deep nesting (paths -> method -> responses)", () => {
    const yaml = [
      "paths:",
      "  /pets:",
      "    get:",
      "      operationId: listPets",
      "      responses:",
      '        "200":',
      "          description: ok",
    ].join("\n");
    expect(parseYaml(yaml)).toEqual({
      paths: { "/pets": { get: { operationId: "listPets", responses: { "200": { description: "ok" } } } } },
    });
  });

  it("parses flow sequences and maps", () => {
    expect(parseYaml("security:\n  - bearerAuth: []")).toEqual({ security: [{ bearerAuth: [] }] });
    expect(parseYaml("x: [1, 2, 3]")).toEqual({ x: [1, 2, 3] });
    expect(parseYaml("x: {a: 1, b: 2}")).toEqual({ x: { a: 1, b: 2 } });
  });

  it("ignores comments and blank lines", () => {
    const r = parseYaml("# header\n\na: 1  # trailing\n\nb: 2");
    expect(r).toEqual({ a: 1, b: 2 });
  });

  it("handles block scalars", () => {
    const r = parseYaml("desc: |\n  line1\n  line2");
    expect(r).toEqual({ desc: "line1\nline2" });
  });

  it("throws on bad indentation", () => {
    expect(() => parseYaml("a: 1\n   b: 2")).toThrow(/indentation/);
  });
});
