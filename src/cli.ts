#!/usr/bin/env node
/** apilint command-line interface. */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { cac } from "cac";
import pkg from "../package.json";
import { DEFAULT_CONFIG, loadConfig } from "./config.js";
import { analyze } from "./index.js";
import { loadInputs } from "./loader.js";
import { printReport } from "./report/console.js";
import { toJSON } from "./report/json.js";
import { toMarkdown } from "./report/markdown.js";
import type { Report } from "./types.js";

const CONFIG_FILE = "apilint.config.json";
const cli = cac("apilint");

interface ScanOptions {
  config?: string;
  json?: string;
  md?: string;
  minScore?: string;
  quiet?: boolean;
}

cli
  .command("scan [...targets]", "Lint OpenAPI spec files or directories")
  .option("--config <file>", "Path to a config file")
  .option("--json <file>", "Write a JSON report (first spec, or array)")
  .option("--md <file>", "Write a Markdown report")
  .option("--min-score <n>", "Exit non-zero if any spec scores below this (CI gate)")
  .option("--quiet", "Hide info-level issues in the console")
  .example("  apilint scan openapi.yaml")
  .example("  apilint scan ./specs --min-score 80")
  .example("  apilint scan openapi.json --json report.json --md report.md")
  .action((targets: string[], options: ScanOptions) => {
    if (!targets || targets.length === 0) {
      console.error("apilint: provide at least one spec file or directory.");
      process.exit(2);
    }
    try {
      const config = loadConfig(options.config);
      const inputs = loadInputs(targets);
      const reports = inputs.map((input) =>
        analyze(input.content, config, { source: input.source, version: pkg.version }),
      );

      for (const report of reports) printReport(report, Boolean(options.quiet));

      if (options.json) {
        const payload = reports.length === 1 ? toJSON(reports[0]!) : JSON.stringify(reports, null, 2) + "\n";
        writeFileSync(resolve(options.json), payload);
        console.log(`\nWrote JSON report → ${options.json}`);
      }
      if (options.md) {
        const md = reports.map(toMarkdown).join("\n\n---\n\n");
        writeFileSync(resolve(options.md), md);
        console.log(`Wrote Markdown report → ${options.md}`);
      }

      const minScore = options.minScore !== undefined ? Number(options.minScore) : config.minScore;
      const lowest = Math.min(...reports.map((r) => r.score));
      if (lowest < minScore) {
        console.error(`\napilint: lowest score ${lowest} is below the minimum ${minScore}.`);
        process.exit(1);
      }
    } catch (e) {
      console.error(`apilint: ${(e as Error).message}`);
      process.exit(2);
    }
  });

cli
  .command("report <input>", "Re-render a saved JSON report as Markdown")
  .option("--md <file>", "Write Markdown to this path instead of stdout")
  .action((input: string, options: { md?: string }) => {
    try {
      const parsed = JSON.parse(readFileSync(resolve(input), "utf8")) as Report | Report[];
      const reports = Array.isArray(parsed) ? parsed : [parsed];
      const md = reports.map(toMarkdown).join("\n\n---\n\n");
      if (options.md) {
        writeFileSync(resolve(options.md), md);
        console.log(`Wrote ${options.md}`);
      } else {
        process.stdout.write(md);
      }
    } catch (e) {
      console.error(`apilint: ${(e as Error).message}`);
      process.exit(2);
    }
  });

cli
  .command("init", "Create an apilint config file with the defaults")
  .option("--force", "Overwrite an existing config")
  .action((options: { force?: boolean }) => {
    const file = resolve(CONFIG_FILE);
    if (existsSync(file) && !options.force) {
      console.error(`apilint: ${CONFIG_FILE} already exists (use --force to overwrite).`);
      process.exit(1);
    }
    writeFileSync(file, JSON.stringify(DEFAULT_CONFIG, null, 2) + "\n");
    console.log(`Created ${CONFIG_FILE}`);
  });

cli.help();
cli.version(pkg.version);
cli.parse();
