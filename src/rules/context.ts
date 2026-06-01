/** Shared rule context, types, and helpers. */

import type { OpenApiDoc } from "../parse/index.js";
import type { ApilintConfig, Category, Issue, RuleId, Severity } from "../types.js";

export interface RuleContext {
  doc: OpenApiDoc;
  config: ApilintConfig;
}

export interface Rule {
  id: RuleId;
  category: Category;
  severity: Severity;
  run(ctx: RuleContext): Issue[];
}

export function severityOf(rule: Rule, config: ApilintConfig): Severity {
  return config.ruleSeverity[rule.id] ?? rule.severity;
}

export interface IssueFields {
  message: string;
  location?: string;
  detail?: string;
  fix?: string;
}

export function makeIssue(rule: Rule, ctx: RuleContext, fields: IssueFields): Issue {
  const issue: Issue = {
    rule: rule.id,
    severity: severityOf(rule, ctx.config),
    category: rule.category,
    message: fields.message,
  };
  if (fields.location !== undefined) issue.location = fields.location;
  if (fields.detail !== undefined) issue.detail = fields.detail;
  if (fields.fix !== undefined) issue.fix = fields.fix;
  return issue;
}
