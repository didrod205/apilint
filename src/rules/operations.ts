/** Operation-level rules: operationId, summary, tags, responses. */

import { asArray, asObject, asString, eachOperation } from "../model.js";
import type { Issue } from "../types.js";
import { makeIssue, type Rule, type RuleContext } from "./context.js";

const CAMEL = /^[a-z][a-zA-Z0-9]*$/;
const SNAKE = /^[a-z][a-z0-9_]*$/;

export const operationId: Rule = {
  id: "operation-operationid",
  category: "operations",
  severity: "warning",
  run(ctx: RuleContext): Issue[] {
    const issues: Issue[] = [];
    for (const { path, method, op } of eachOperation(ctx.doc)) {
      if (!asString(op.operationId)?.trim()) {
        issues.push(
          makeIssue(this, ctx, {
            message: `Operation ${method.toUpperCase()} ${path} has no operationId`,
            location: `paths.${path}.${method}`,
            detail: "operationId is used by SDK/code generators.",
            fix: "Add a unique operationId.",
          }),
        );
      }
    }
    return issues;
  },
};

export const operationIdUnique: Rule = {
  id: "operationid-unique",
  category: "operations",
  severity: "error",
  run(ctx: RuleContext): Issue[] {
    const seen = new Map<string, string>();
    const issues: Issue[] = [];
    for (const { path, method, op } of eachOperation(ctx.doc)) {
      const id = asString(op.operationId)?.trim();
      if (!id) continue;
      const where = `${method.toUpperCase()} ${path}`;
      if (seen.has(id)) {
        issues.push(
          makeIssue(this, ctx, {
            message: `Duplicate operationId "${id}"`,
            location: `paths.${path}.${method}`,
            detail: `Also used by ${seen.get(id)}.`,
            fix: "Make every operationId unique.",
          }),
        );
      } else {
        seen.set(id, where);
      }
    }
    return issues;
  },
};

export const operationIdStyle: Rule = {
  id: "operationid-style",
  category: "naming",
  severity: "info",
  run(ctx: RuleContext): Issue[] {
    const style = ctx.config.operationIdStyle;
    if (style === "any") return [];
    const re = style === "snake_case" ? SNAKE : CAMEL;
    const issues: Issue[] = [];
    for (const { path, method, op } of eachOperation(ctx.doc)) {
      const id = asString(op.operationId)?.trim();
      if (id && !re.test(id)) {
        issues.push(
          makeIssue(this, ctx, {
            message: `operationId "${id}" is not ${style}`,
            location: `paths.${path}.${method}.operationId`,
            fix: `Rename to ${style} (e.g. ${style === "snake_case" ? "get_user" : "getUser"}).`,
          }),
        );
      }
    }
    return issues;
  },
};

export const operationSummary: Rule = {
  id: "operation-summary",
  category: "operations",
  severity: "warning",
  run(ctx: RuleContext): Issue[] {
    const issues: Issue[] = [];
    for (const { path, method, op } of eachOperation(ctx.doc)) {
      if (!asString(op.summary)?.trim() && !asString(op.description)?.trim()) {
        issues.push(
          makeIssue(this, ctx, {
            message: `Operation ${method.toUpperCase()} ${path} has no summary or description`,
            location: `paths.${path}.${method}`,
            fix: "Add a short `summary` (shown in docs navigation).",
          }),
        );
      }
    }
    return issues;
  },
};

export const operationTags: Rule = {
  id: "operation-tags",
  category: "operations",
  severity: "info",
  run(ctx: RuleContext): Issue[] {
    if (!ctx.config.requireTags) return [];
    const issues: Issue[] = [];
    for (const { path, method, op } of eachOperation(ctx.doc)) {
      if (asArray(op.tags).length === 0) {
        issues.push(
          makeIssue(this, ctx, {
            message: `Operation ${method.toUpperCase()} ${path} has no tags`,
            location: `paths.${path}.${method}.tags`,
            detail: "Tags group endpoints in generated docs.",
            fix: "Add at least one tag.",
          }),
        );
      }
    }
    return issues;
  },
};

function statusCodes(op: Record<string, unknown>): string[] {
  return Object.keys(asObject(op.responses));
}

export const successResponse: Rule = {
  id: "operation-success-response",
  category: "responses",
  severity: "error",
  run(ctx: RuleContext): Issue[] {
    const issues: Issue[] = [];
    for (const { path, method, op } of eachOperation(ctx.doc)) {
      const codes = statusCodes(op);
      const hasSuccess = codes.some((c) => /^2\d\d$/.test(c) || c === "2XX" || c === "default");
      if (!hasSuccess) {
        issues.push(
          makeIssue(this, ctx, {
            message: `Operation ${method.toUpperCase()} ${path} has no success (2xx) response`,
            location: `paths.${path}.${method}.responses`,
            fix: "Document a 2xx response (e.g. 200 or 201).",
          }),
        );
      }
    }
    return issues;
  },
};

export const errorResponse: Rule = {
  id: "operation-error-response",
  category: "responses",
  severity: "warning",
  run(ctx: RuleContext): Issue[] {
    const issues: Issue[] = [];
    for (const { path, method, op } of eachOperation(ctx.doc)) {
      const codes = statusCodes(op);
      const hasError = codes.some(
        (c) => /^[45]\d\d$/.test(c) || c === "4XX" || c === "5XX" || c === "default",
      );
      if (!hasError) {
        issues.push(
          makeIssue(this, ctx, {
            message: `Operation ${method.toUpperCase()} ${path} documents no error (4xx/5xx) response`,
            location: `paths.${path}.${method}.responses`,
            detail: "Consumers can't handle failures they don't know about.",
            fix: "Document at least one error response (e.g. 400, 404, or a default).",
          }),
        );
      }
    }
    return issues;
  },
};

export const responseDescription: Rule = {
  id: "response-description",
  category: "responses",
  severity: "warning",
  run(ctx: RuleContext): Issue[] {
    const issues: Issue[] = [];
    for (const { path, method, op } of eachOperation(ctx.doc)) {
      const responses = asObject(op.responses);
      for (const [code, resp] of Object.entries(responses)) {
        const r = asObject(resp);
        if (r.$ref) continue;
        if (!asString(r.description)?.trim()) {
          issues.push(
            makeIssue(this, ctx, {
              message: `Response ${code} of ${method.toUpperCase()} ${path} has no description`,
              location: `paths.${path}.${method}.responses.${code}.description`,
              detail: "OpenAPI requires a description on every response.",
              fix: "Add a `description` to the response.",
            }),
          );
        }
      }
    }
    return issues;
  },
};
