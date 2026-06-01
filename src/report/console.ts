import pc from "picocolors";
import type { Report, Severity } from "../types.js";

const MARK: Record<Severity, (s: string) => string> = {
  error: (s) => pc.red(s),
  warning: (s) => pc.yellow(s),
  info: (s) => pc.blue(s),
};
const SIGN: Record<Severity, string> = { error: "✗", warning: "⚠", info: "ℹ" };

function gradeColor(grade: string, text: string): string {
  if (grade === "A") return pc.green(text);
  if (grade === "B") return pc.cyan(text);
  if (grade === "C") return pc.yellow(text);
  return pc.red(text);
}

/** Print a report to the console. When `quiet`, info-level issues are hidden. */
export function printReport(report: Report, quiet = false): void {
  const head = gradeColor(report.grade, `${report.score}/100 (${report.grade})`);
  const title = report.apiTitle ? pc.dim(` ${report.apiTitle}`) : "";
  console.log(`\n${pc.bold(report.source)}  ${head}${title}`);

  const s = report.stats;
  console.log(
    pc.dim(
      `  ${s.paths} paths · ${s.operations} operations · ${s.schemas} schemas · ${s.tags} tags`,
    ),
  );

  for (const c of report.categories) {
    console.log(`  ${pc.dim(c.label.padEnd(20))} ${String(c.score).padStart(3)}`);
  }

  const issues = quiet ? report.issues.filter((i) => i.severity !== "info") : report.issues;
  if (issues.length > 0) {
    console.log("");
    for (const i of issues) {
      const loc = i.location ? pc.dim(` (${i.location})`) : "";
      console.log(`  ${MARK[i.severity](SIGN[i.severity])} ${i.message}${loc}`);
      if (i.fix) console.log(`      ${pc.dim("→ " + i.fix)}`);
    }
  }

  console.log(
    `\n${pc.bold("Overall")}  ${head}  ` +
      `${pc.red(`${report.counts.error} error(s)`)}, ` +
      `${pc.yellow(`${report.counts.warning} warning(s)`)}, ${report.counts.info} info`,
  );
}
