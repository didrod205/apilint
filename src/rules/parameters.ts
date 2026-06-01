/** Parameter rules: descriptions, path-param declaration. */

import { asArray, asObject, asString, eachOperation, isObject } from "../model.js";
import type { Issue } from "../types.js";
import { makeIssue, type Rule, type RuleContext } from "./context.js";

function collectParams(
  doc: Record<string, unknown>,
  pathItem: Record<string, unknown>,
  op: Record<string, unknown>,
): Record<string, unknown>[] {
  const merged = [...asArray(pathItem.parameters), ...asArray(op.parameters)];
  return merged.filter(isObject) as Record<string, unknown>[];
}

export const parameterDescription: Rule = {
  id: "parameter-description",
  category: "parameters",
  severity: "info",
  run(ctx: RuleContext): Issue[] {
    const issues: Issue[] = [];
    const paths = asObject(ctx.doc.paths);
    for (const { path, method, op } of eachOperation(ctx.doc)) {
      const pathItem = asObject(paths[path]);
      for (const param of collectParams(ctx.doc, pathItem, op)) {
        if (param.$ref) continue;
        const name = asString(param.name) ?? "(unnamed)";
        if (!asString(param.description)?.trim()) {
          issues.push(
            makeIssue(this, ctx, {
              message: `Parameter "${name}" of ${method.toUpperCase()} ${path} has no description`,
              location: `paths.${path}.${method}.parameters`,
              fix: "Describe what the parameter does.",
            }),
          );
        }
      }
    }
    return issues;
  },
};

export const pathParamsDefined: Rule = {
  id: "path-params-defined",
  category: "parameters",
  severity: "error",
  run(ctx: RuleContext): Issue[] {
    const issues: Issue[] = [];
    const paths = asObject(ctx.doc.paths);
    for (const { path, method, op } of eachOperation(ctx.doc)) {
      const declaredInPath = [...path.matchAll(/\{([^}]+)\}/g)].map((m) => m[1]!);
      if (declaredInPath.length === 0) continue;
      const pathItem = asObject(paths[path]);
      const defined = new Set(
        collectParams(ctx.doc, pathItem, op)
          .filter((p) => p.in === "path")
          .map((p) => asString(p.name))
          .filter((n): n is string => n !== null),
      );
      for (const name of declaredInPath) {
        if (!defined.has(name)) {
          issues.push(
            makeIssue(this, ctx, {
              message: `Path parameter "{${name}}" in ${method.toUpperCase()} ${path} is not declared`,
              location: `paths.${path}.${method}.parameters`,
              detail: "Every templated path segment needs a matching parameter object.",
              fix: `Add a parameter { name: "${name}", in: "path", required: true }.`,
            }),
          );
        }
      }
    }
    return issues;
  },
};
