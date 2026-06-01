/**
 * apilint — lint OpenAPI (Swagger) 3.x specs for quality & consistency.
 * Checks structure, info, paths, operations, parameters, responses, schemas,
 * security and naming — with a score, grade and JSON/Markdown reports. Pure
 * static analysis, no network, fully deterministic.
 *
 * This module is the programmatic API; see `cli.ts` for the command line.
 */

import { DEFAULT_CONFIG } from "./config.js";
import { loadSpec, type OpenApiDoc } from "./parse/index.js";
import { asArray, asObject, asString, eachOperation, openapiVersion } from "./model.js";
import { RULES_REGISTRY } from "./rules/index.js";
import { gradeFor, overallScore, scoreCategory } from "./score.js";
import {
  CATEGORIES,
  type ApilintConfig,
  type Issue,
  type Report,
  type Stats,
} from "./types.js";

export * from "./types.js";
export { DEFAULT_CONFIG, loadConfig } from "./config.js";
export { loadSpec, parseYaml } from "./parse/index.js";
export { eachOperation, resolveRef, collectRefs } from "./model.js";
export { gradeFor } from "./score.js";
export { toJSON } from "./report/json.js";
export { toMarkdown } from "./report/markdown.js";

function computeStats(doc: OpenApiDoc): Stats {
  const paths = asObject(doc.paths);
  const components = asObject(doc.components);
  const tags = new Set<string>();
  for (const { op } of eachOperation(doc)) {
    for (const t of asArray(op.tags)) if (typeof t === "string") tags.add(t);
  }
  let parameters = 0;
  for (const { op } of eachOperation(doc)) parameters += asArray(op.parameters).length;
  return {
    paths: Object.keys(paths).length,
    operations: eachOperation(doc).length,
    schemas: Object.keys(asObject(components.schemas)).length,
    parameters,
    tags: tags.size,
  };
}

export interface AnalyzeOptions {
  source?: string;
  version?: string;
  now?: Date;
}

/** Analyze an already-parsed OpenAPI document. */
export function analyzeDoc(
  doc: OpenApiDoc,
  config: ApilintConfig = DEFAULT_CONFIG,
  options: AnalyzeOptions = {},
): Report {
  const ctx = { doc, config };
  const issues: Issue[] = [];
  for (const rule of RULES_REGISTRY) {
    if (config.disableRules.includes(rule.id)) continue;
    if (config.disableCategories.includes(rule.category)) continue;
    issues.push(...rule.run(ctx));
  }

  const categories = CATEGORIES.filter((c) => !config.disableCategories.includes(c))
    .map((c) => scoreCategory(issues, c))
    .filter((cs) => issues.some((i) => i.category === cs.category));

  const score = overallScore(categories, config);
  const counts = { error: 0, warning: 0, info: 0 };
  for (const i of issues) counts[i.severity]++;

  const info = asObject(doc.info);
  return {
    tool: "apilint",
    version: options.version ?? "0.0.0",
    generatedAt: (options.now ?? new Date()).toISOString(),
    source: options.source ?? "(memory)",
    apiTitle: asString(info.title),
    apiVersion: asString(info.version),
    openapiVersion: openapiVersion(doc),
    score,
    grade: gradeFor(score),
    counts,
    stats: computeStats(doc),
    categories,
    issues,
  };
}

/** Parse spec text and analyze it. Returns a report (with a parse-error issue
 * if the document can't be parsed). */
export function analyze(
  content: string,
  config: ApilintConfig = DEFAULT_CONFIG,
  options: AnalyzeOptions = {},
): Report {
  const { doc, error } = loadSpec(content, options.source ?? "");
  if (!doc) {
    const now = options.now ?? new Date();
    return {
      tool: "apilint",
      version: options.version ?? "0.0.0",
      generatedAt: now.toISOString(),
      source: options.source ?? "(memory)",
      apiTitle: null,
      apiVersion: null,
      openapiVersion: null,
      score: 0,
      grade: "F",
      counts: { error: 1, warning: 0, info: 0 },
      stats: { paths: 0, operations: 0, schemas: 0, parameters: 0, tags: 0 },
      categories: [],
      issues: [
        {
          rule: "parse-error",
          severity: "error",
          category: "structure",
          message: `Could not parse spec: ${error ?? "unknown error"}`,
          fix: "Fix the JSON/YAML syntax so the spec can be linted.",
        },
      ],
    };
  }
  return analyzeDoc(doc, config, options);
}
