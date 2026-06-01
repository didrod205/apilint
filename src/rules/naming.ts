/** Path naming convention rules. */

import { asObject } from "../model.js";
import type { Issue } from "../types.js";
import { makeIssue, type Rule, type RuleContext } from "./context.js";

const VERBS = [
  "get", "list", "create", "update", "delete", "remove", "fetch", "retrieve",
  "add", "set", "make", "do", "post", "put",
];
const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)*$/;

function segments(path: string): string[] {
  return path.split("/").filter((s) => s !== "");
}

export const noTrailingSlash: Rule = {
  id: "no-trailing-slash",
  category: "paths",
  severity: "warning",
  run(ctx: RuleContext): Issue[] {
    const issues: Issue[] = [];
    for (const path of Object.keys(asObject(ctx.doc.paths))) {
      if (path.length > 1 && path.endsWith("/")) {
        issues.push(
          makeIssue(this, ctx, {
            message: `Path "${path}" has a trailing slash`,
            location: `paths.${path}`,
            detail: "Trailing slashes create duplicate, inconsistent endpoints.",
            fix: `Use "${path.replace(/\/+$/, "")}".`,
          }),
        );
      }
    }
    return issues;
  },
};

export const pathKebabCase: Rule = {
  id: "path-kebab-case",
  category: "naming",
  severity: "info",
  run(ctx: RuleContext): Issue[] {
    const issues: Issue[] = [];
    for (const path of Object.keys(asObject(ctx.doc.paths))) {
      for (const seg of segments(path)) {
        if (seg.startsWith("{") && seg.endsWith("}")) continue; // path param
        if (!KEBAB.test(seg)) {
          issues.push(
            makeIssue(this, ctx, {
              message: `Path segment "${seg}" in "${path}" is not kebab-case`,
              location: `paths.${path}`,
              detail: "Mixed casing/underscores in URLs are inconsistent and error-prone.",
              fix: "Use lower kebab-case, e.g. /user-profiles.",
            }),
          );
          break; // one issue per path is enough
        }
      }
    }
    return issues;
  },
};

export const pathNoVerb: Rule = {
  id: "path-no-verb",
  category: "naming",
  severity: "warning",
  run(ctx: RuleContext): Issue[] {
    const issues: Issue[] = [];
    for (const path of Object.keys(asObject(ctx.doc.paths))) {
      for (const seg of segments(path)) {
        if (seg.startsWith("{")) continue;
        const lower = seg.toLowerCase().replace(/[-_]/g, "");
        const verb = VERBS.find((v) => lower === v || lower.startsWith(v));
        if (verb && lower !== "settings" && lower !== "posts") {
          issues.push(
            makeIssue(this, ctx, {
              message: `Path segment "${seg}" in "${path}" looks like a verb ("${verb}")`,
              location: `paths.${path}`,
              detail: "REST paths should be nouns; the HTTP method is the verb.",
              fix: "Model the resource as a noun, e.g. GET /users not /getUsers.",
            }),
          );
          break;
        }
      }
    }
    return issues;
  },
};
