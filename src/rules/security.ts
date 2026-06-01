/** Security definition rules. */

import { asArray, asObject, eachOperation } from "../model.js";
import type { Issue } from "../types.js";
import { makeIssue, type Rule, type RuleContext } from "./context.js";

export const noSecurityScheme: Rule = {
  id: "no-security-scheme",
  category: "security",
  severity: "warning",
  run(ctx: RuleContext): Issue[] {
    const components = asObject(ctx.doc.components);
    const schemes = asObject(components.securitySchemes);
    if (Object.keys(schemes).length === 0) {
      return [
        makeIssue(this, ctx, {
          message: "No security schemes defined",
          location: "components.securitySchemes",
          detail: "Most APIs need authentication; an undocumented one is a red flag.",
          fix: "Define at least one scheme (e.g. bearer/JWT, API key, OAuth2).",
        }),
      ];
    }
    return [];
  },
};

export const operationNoSecurity: Rule = {
  id: "operation-no-security",
  category: "security",
  severity: "info",
  run(ctx: RuleContext): Issue[] {
    if (!ctx.config.requireSecurity) return [];
    // If a global security requirement exists, operations inherit it.
    const globalSecurity = asArray(ctx.doc.security).length > 0;
    const issues: Issue[] = [];
    for (const { path, method, op } of eachOperation(ctx.doc)) {
      const hasLocal = asArray(op.security).length > 0;
      if (!hasLocal && !globalSecurity) {
        issues.push(
          makeIssue(this, ctx, {
            message: `Operation ${method.toUpperCase()} ${path} declares no security`,
            location: `paths.${path}.${method}.security`,
            detail: "No global `security` is set either, so this endpoint is open.",
            fix: "Add a `security` requirement, or set a global default.",
          }),
        );
      }
    }
    return issues;
  },
};
