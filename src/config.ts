/** Configuration loading & defaults. */

import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { ApilintConfig } from "./types.js";

export const DEFAULT_CONFIG: ApilintConfig = {
  disableCategories: [],
  disableRules: [],
  requireSecurity: true,
  requireTags: true,
  operationIdStyle: "camelCase",
  minScore: 0,
  ruleSeverity: {},
  categoryWeights: {
    structure: 1.4,
    responses: 1.2,
    operations: 1.1,
    info: 1,
    parameters: 1,
    schemas: 0.9,
    security: 1,
    paths: 0.9,
    naming: 0.7,
  },
};

export const CONFIG_FILENAMES = ["apilint.config.json", ".apilintrc.json", ".apilintrc"];

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function deepMerge<T>(base: T, override: Partial<T>): T {
  const out = { ...base } as Record<string, unknown>;
  for (const [key, value] of Object.entries(override ?? {})) {
    const current = out[key];
    if (isPlainObject(value) && isPlainObject(current)) {
      out[key] = deepMerge(current, value as Record<string, unknown>);
    } else if (value !== undefined) {
      out[key] = value;
    }
  }
  return out as T;
}

export function loadConfig(explicitPath?: string, cwd = process.cwd()): ApilintConfig {
  let file: string | undefined = explicitPath ? resolve(cwd, explicitPath) : undefined;
  if (!file) {
    for (const name of CONFIG_FILENAMES) {
      const candidate = resolve(cwd, name);
      if (existsSync(candidate)) {
        file = candidate;
        break;
      }
    }
  }
  if (!file) return DEFAULT_CONFIG;
  if (!existsSync(file)) {
    throw new Error(`config file not found: ${file}`);
  }
  let parsed: Partial<ApilintConfig>;
  try {
    parsed = JSON.parse(readFileSync(file, "utf8")) as Partial<ApilintConfig>;
  } catch (e) {
    throw new Error(`invalid JSON in config ${file}: ${(e as Error).message}`);
  }
  return deepMerge(DEFAULT_CONFIG, parsed);
}
