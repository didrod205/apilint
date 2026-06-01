/** Resolve CLI paths into OpenAPI spec files. */

import { readdirSync, readFileSync, statSync } from "node:fs";
import { basename, join } from "node:path";

const SPEC_FILE = /\.(ya?ml|json)$/i;
const SKIP_DIRS = new Set(["node_modules", ".git", "dist", "build", "coverage"]);
const SPEC_HINT = /(openapi|swagger|api)/i;

function walk(dir: string, out: string[]): void {
  let entries: import("node:fs").Dirent[];
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name) || entry.name.startsWith(".")) continue;
      walk(full, out);
    } else if (entry.isFile() && SPEC_FILE.test(entry.name) && SPEC_HINT.test(entry.name)) {
      out.push(full);
    }
  }
}

export interface SpecInput {
  source: string;
  content: string;
}

/** Resolve targets into spec inputs. Explicit files are always included;
 * directories are searched for openapi/swagger-named specs. */
export function loadInputs(targets: string[]): SpecInput[] {
  const files: string[] = [];
  for (const target of targets) {
    let st: import("node:fs").Stats;
    try {
      st = statSync(target);
    } catch {
      throw new Error(`path not found: ${target}`);
    }
    if (st.isDirectory()) walk(target, files);
    else if (st.isFile()) files.push(target);
  }
  const unique = [...new Set(files)].sort();
  if (unique.length === 0) {
    throw new Error("no OpenAPI spec files found (looked for *openapi*/*swagger*/*api*.{json,yaml}).");
  }
  return unique.map((source) => ({ source, content: readFileSync(source, "utf8") }));
}

export function fileName(path: string): string {
  return basename(path);
}
