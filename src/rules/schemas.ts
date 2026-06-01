/** Schema documentation rules. */

import { asObject, asString, isObject } from "../model.js";
import type { Issue } from "../types.js";
import { makeIssue, type Rule, type RuleContext } from "./context.js";

export const schemaPropertyDescription: Rule = {
  id: "schema-property-description",
  category: "schemas",
  severity: "info",
  run(ctx: RuleContext): Issue[] {
    const issues: Issue[] = [];
    const components = asObject(ctx.doc.components);
    const schemas = asObject(components.schemas);
    for (const [schemaName, schema] of Object.entries(schemas)) {
      const s = asObject(schema);
      if (s.$ref) continue;
      const properties = asObject(s.properties);
      let undocumented = 0;
      const undocumentedNames: string[] = [];
      for (const [propName, prop] of Object.entries(properties)) {
        if (!isObject(prop)) continue;
        if (prop.$ref) continue;
        if (!asString(prop.description)?.trim()) {
          undocumented++;
          if (undocumentedNames.length < 5) undocumentedNames.push(propName);
        }
      }
      if (undocumented > 0) {
        issues.push(
          makeIssue(this, ctx, {
            message: `Schema "${schemaName}" has ${undocumented} undocumented propert${undocumented === 1 ? "y" : "ies"}`,
            location: `components.schemas.${schemaName}`,
            detail: `Missing descriptions: ${undocumentedNames.join(", ")}${undocumented > 5 ? "…" : ""}`,
            fix: "Add a `description` to each property — it powers docs and SDKs.",
          }),
        );
      }
    }
    return issues;
  },
};
