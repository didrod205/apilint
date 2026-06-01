/** Load an OpenAPI document from JSON or YAML text. */

import { parseYaml, type YamlValue } from "./yaml.js";

export type OpenApiDoc = Record<string, unknown>;

export interface LoadResult {
  doc: OpenApiDoc | null;
  format: "json" | "yaml";
  error?: string;
}

function stripBom(s: string): string {
  return s.charCodeAt(0) === 0xfeff ? s.slice(1) : s;
}

/** Parse a spec file's text, auto-detecting JSON vs YAML. */
export function loadSpec(content: string, filename = ""): LoadResult {
  const text = stripBom(content);
  const looksJson = /\.json$/i.test(filename) || text.trimStart().startsWith("{");
  if (looksJson) {
    try {
      return { doc: JSON.parse(text) as OpenApiDoc, format: "json" };
    } catch (e) {
      // Fall through to YAML — some .json files are actually YAML, and vice versa.
      if (/\.json$/i.test(filename)) {
        return { doc: null, format: "json", error: `invalid JSON: ${(e as Error).message}` };
      }
    }
  }
  try {
    const parsed = parseYaml(text) as YamlValue;
    if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { doc: null, format: "yaml", error: "document is not a mapping" };
    }
    return { doc: parsed as OpenApiDoc, format: "yaml" };
  } catch (e) {
    return { doc: null, format: "yaml", error: `invalid YAML: ${(e as Error).message}` };
  }
}

export { parseYaml } from "./yaml.js";
