/** Info & server metadata rules. */

import { asArray, asObject, asString } from "../model.js";
import type { Issue } from "../types.js";
import { makeIssue, type Rule, type RuleContext } from "./context.js";

export const infoTitle: Rule = {
  id: "info-title",
  category: "info",
  severity: "error",
  run(ctx: RuleContext): Issue[] {
    const info = asObject(ctx.doc.info);
    if (!asString(info.title)?.trim()) {
      return [
        makeIssue(this, ctx, {
          message: "Missing `info.title`",
          location: "info.title",
          fix: "Add a human-readable API title.",
        }),
      ];
    }
    return [];
  },
};

export const infoVersion: Rule = {
  id: "info-version",
  category: "info",
  severity: "error",
  run(ctx: RuleContext): Issue[] {
    const info = asObject(ctx.doc.info);
    if (!asString(info.version)?.trim()) {
      return [
        makeIssue(this, ctx, {
          message: "Missing `info.version`",
          location: "info.version",
          fix: "Add an API version, e.g. `1.0.0`.",
        }),
      ];
    }
    return [];
  },
};

export const infoDescription: Rule = {
  id: "info-description",
  category: "info",
  severity: "warning",
  run(ctx: RuleContext): Issue[] {
    const info = asObject(ctx.doc.info);
    if (!asString(info.description)?.trim()) {
      return [
        makeIssue(this, ctx, {
          message: "Missing `info.description`",
          location: "info.description",
          fix: "Describe what the API does — it shows up in docs.",
        }),
      ];
    }
    return [];
  },
};

export const noServers: Rule = {
  id: "no-servers",
  category: "info",
  severity: "warning",
  run(ctx: RuleContext): Issue[] {
    const servers = asArray(ctx.doc.servers);
    if (servers.length === 0) {
      return [
        makeIssue(this, ctx, {
          message: "No `servers` defined",
          location: "servers",
          detail: "Clients won't know the base URL.",
          fix: "Add at least one server URL.",
        }),
      ];
    }
    return [];
  },
};
