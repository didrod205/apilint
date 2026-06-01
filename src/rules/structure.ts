/** Structural rules: version, paths, broken refs. */

import { asObject, collectRefs, openapiVersion, resolveRef } from "../model.js";
import type { Issue } from "../types.js";
import { makeIssue, type Rule, type RuleContext } from "./context.js";

export const openapiVersionRule: Rule = {
  id: "no-openapi-version",
  category: "structure",
  severity: "error",
  run(ctx: RuleContext): Issue[] {
    const v = openapiVersion(ctx.doc);
    if (!v) {
      return [
        makeIssue(this, ctx, {
          message: "Missing `openapi` version field",
          location: "openapi",
          fix: 'Add `openapi: "3.0.3"` (or 3.1.0) at the top level.',
        }),
      ];
    }
    return [];
  },
};

export const unsupportedVersion: Rule = {
  id: "unsupported-version",
  category: "structure",
  severity: "warning",
  run(ctx: RuleContext): Issue[] {
    const v = openapiVersion(ctx.doc);
    if (v && v.startsWith("swagger-")) {
      return [
        makeIssue(this, ctx, {
          message: "Document uses Swagger 2.0",
          location: "swagger",
          detail: "apilint targets OpenAPI 3.x; some rules won't apply to 2.0.",
          fix: "Convert the spec to OpenAPI 3.x.",
        }),
      ];
    }
    if (v && !v.startsWith("3.")) {
      return [
        makeIssue(this, ctx, {
          message: `Unsupported OpenAPI version "${v}"`,
          location: "openapi",
          fix: "Use OpenAPI 3.0.x or 3.1.x.",
        }),
      ];
    }
    return [];
  },
};

export const noPaths: Rule = {
  id: "no-paths",
  category: "structure",
  severity: "error",
  run(ctx: RuleContext): Issue[] {
    const paths = asObject(ctx.doc.paths);
    if (Object.keys(paths).length === 0) {
      return [
        makeIssue(this, ctx, {
          message: "No paths are defined",
          location: "paths",
          fix: "Document at least one endpoint under `paths`.",
        }),
      ];
    }
    return [];
  },
};

export const brokenRef: Rule = {
  id: "broken-ref",
  category: "structure",
  severity: "error",
  run(ctx: RuleContext): Issue[] {
    const issues: Issue[] = [];
    for (const { ref, location } of collectRefs(ctx.doc)) {
      if (ref.startsWith("#/")) {
        if (resolveRef(ctx.doc, ref) === undefined) {
          issues.push(
            makeIssue(this, ctx, {
              message: `Broken $ref "${ref}"`,
              location,
              detail: "The referenced component does not exist in this document.",
              fix: "Fix the pointer or add the missing component.",
            }),
          );
        }
      }
    }
    return issues;
  },
};
