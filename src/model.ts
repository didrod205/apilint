/** Typed, defensive accessors over a parsed OpenAPI document. */

import type { OpenApiDoc } from "./parse/index.js";

export const HTTP_METHODS = ["get", "put", "post", "delete", "options", "head", "patch", "trace"];

export function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

export function asObject(v: unknown): Record<string, unknown> {
  return isObject(v) ? v : {};
}

export function asArray(v: unknown): unknown[] {
  return Array.isArray(v) ? v : [];
}

export function asString(v: unknown): string | null {
  return typeof v === "string" ? v : null;
}

export interface OperationRef {
  path: string;
  method: string;
  op: Record<string, unknown>;
}

/** Iterate every operation (method + path) in the document. */
export function eachOperation(doc: OpenApiDoc): OperationRef[] {
  const out: OperationRef[] = [];
  const paths = asObject(doc.paths);
  for (const [path, item] of Object.entries(paths)) {
    const pathItem = asObject(item);
    for (const method of HTTP_METHODS) {
      if (method in pathItem && isObject(pathItem[method])) {
        out.push({ path, method, op: pathItem[method] as Record<string, unknown> });
      }
    }
  }
  return out;
}

/** Resolve a local `#/a/b/c` JSON pointer; returns undefined if broken. */
export function resolveRef(doc: OpenApiDoc, ref: string): unknown {
  if (!ref.startsWith("#/")) return undefined; // external refs not resolved
  const parts = ref
    .slice(2)
    .split("/")
    .map((p) => p.replace(/~1/g, "/").replace(/~0/g, "~"));
  let current: unknown = doc;
  for (const part of parts) {
    if (!isObject(current) && !Array.isArray(current)) return undefined;
    current = (current as Record<string, unknown>)[part];
    if (current === undefined) return undefined;
  }
  return current;
}

/** Collect every `$ref` string in the document with its location path. */
export function collectRefs(doc: unknown, location = ""): { ref: string; location: string }[] {
  const refs: { ref: string; location: string }[] = [];
  const walk = (node: unknown, loc: string): void => {
    if (Array.isArray(node)) {
      node.forEach((item, i) => walk(item, `${loc}[${i}]`));
    } else if (isObject(node)) {
      for (const [key, value] of Object.entries(node)) {
        if (key === "$ref" && typeof value === "string") {
          refs.push({ ref: value, location: loc });
        } else {
          walk(value, loc ? `${loc}.${key}` : key);
        }
      }
    }
  };
  walk(doc, location);
  return refs;
}

/** Detect the OpenAPI major version family. */
export function openapiVersion(doc: OpenApiDoc): string | null {
  return asString(doc.openapi) ?? (doc.swagger ? `swagger-${asString(doc.swagger)}` : null);
}
