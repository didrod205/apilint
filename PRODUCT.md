# apilint — Product & Launch Strategy

The strategy brief behind apilint, so the project can be maintained, marketed,
and grown by one person.

## 1. Idea & rationale

An OpenAPI spec is the single source of truth for an API — docs, SDKs, mock
servers, partner integrations and client code all derive from it. Hand-written
or code-generated specs drift into a mess (broken `$ref`s, missing responses,
duplicate `operationId`s, inconsistent paths), which breaks SDK generation,
documentation, and consumer onboarding. apilint is a **zero-config, deterministic,
static** linter that scores spec quality and drops into CI.

## 2. Competitor analysis

| Tool | Focus | Gap apilint fills |
| --- | --- | --- |
| **Spectral** | Powerful, extensible API linter | Steep learning curve, ruleset config overhead, heavier deps |
| **swagger-cli / swagger-parser** | Validate/bundle specs | Validity only — no design-quality rules, no score |
| **openapi-validator (IBM)** | Config-driven validation | Config-heavy; less opinionated default scoring |
| **redocly lint** | Lint + docs platform | Tied to its ecosystem; heavier |
| **Manual review** | — | Doesn't scale, not deterministic, not CI-able |

**White space:** an **opinionated, zero-config** linter that returns a graded,
per-category report with a tiny dependency footprint and built-in YAML parsing.

## 3. Differentiation

- **Zero-config opinionated ruleset** — install, run, get a graded report.
- **Score + A–F grade** per category and overall — gate-able and trackable.
- **Built-in YAML+JSON parser** — no heavyweight YAML dependency.
- **Deterministic & static** — same spec → same report; perfect for CI.
- **Actionable** — every issue has a JSON-pointer location and a fix.

## 4. Folder structure

```
apilint/
├─ src/
│  ├─ parse/{yaml,index}.ts        # YAML subset parser + JSON/YAML detection
│  ├─ model.ts                     # eachOperation, resolveRef, collectRefs
│  ├─ rules/                       # structure/info/operations/parameters/
│  │                               #   naming/schemas/security + registry
│  ├─ score.ts, config.ts, types.ts
│  ├─ report/{json,markdown,console}.ts
│  ├─ index.ts, loader.ts, cli.ts
├─ tests/                          # vitest specs (incl. the YAML parser)
├─ examples/ petstore-good.yaml, petstore-bad.yaml, config + sample reports
└─ .github/, README.md, CONTRIBUTING.md, CHANGELOG.md, LICENSE, package.json
```

## 5. Source

Full TypeScript in `src/` (ESM+CJS via tsup), MIT-licensed. See README
"Programmatic API" and CONTRIBUTING "Adding a rule".

## 6. README

See [README.md](./README.md): one-liner, why-it-exists, features, install,
quick start, CLI usage, example result, config, 3 use cases, roadmap, FAQ,
contributing, license, sponsor (Lemon Squeezy), screenshot placeholder.

## 7. License

[MIT](./LICENSE).

## 8. GitHub topics

`openapi`, `swagger`, `api-linter`, `openapi-validator`, `rest-api`,
`api-design`, `spectral-alternative`, `openapi-lint`, `swagger-lint`,
`api-quality`, `oas`, `json-schema`, `cli`, `typescript`.

## 9. Product Hunt blurb

> **apilint — lint your OpenAPI specs, zero config.**
> A free, deterministic CLI that checks your OpenAPI/Swagger 3.x spec for the
> things that actually break SDKs and docs: broken `$ref`s, duplicate
> `operationId`s, missing responses, undeclared path params, REST naming,
> security gaps — with a score, A–F grade and JSON/Markdown reports. Works on
> JSON and YAML. `npx @didrod2539/apilint scan openapi.yaml`. Gate CI with
> `--min-score`.

## 10. npm name

Package `@didrod2539/apilint`, bin `apilint`. Scoped to satisfy npm's
name-similarity policy while keeping the memorable `*lint` brand and the
high-intent `api` keyword. ESM+CJS+types.

## 11. SEO/keyword strategy

- **Primary:** openapi linter, swagger lint, api linter, openapi validator, rest
  api design, spectral alternative, api quality.
- **Long-tail:** "lint openapi in CI", "find broken $ref openapi", "duplicate
  operationId checker", "openapi naming conventions", "score my API spec".
- **Channels:** README (keyword-rich + FAQ), npm keywords, GitHub topics, a
  dev.to post ("The OpenAPI mistakes that break your SDK — and a linter that
  catches them"), Product Hunt, r/node, r/webdev, API-focused communities
  (APIs You Won't Hate), Hacker News.
- **Content moat:** an "OpenAPI quality checklist" page that doubles as docs and
  ranks for "openapi best practices".

## 12. Monetization

- **Sponsorship via Lemon Squeezy only** (one-time/recurring) — FUNDING.yml +
  README. Funds: more rules, external `$ref` resolution, SARIF output, a GitHub
  Action, custom rule plugins, issue triage.
- **Future optional paid tier (never gates the OSS):** a hosted dashboard that
  tracks API-spec quality over time and comments on PRs with the spec diff. CLI
  + library stay free and MIT forever.

## 13. Maintenance plan (one person)

- Each rule is an isolated pure function with its own test → low-risk changes.
- The YAML parser and model helpers are small and fully unit-tested.
- CI matrix (Node 18/20/22) + committed good/bad fixtures guard regressions.
- Tagged releases auto-publish via `release.yml`.
- Determinism + committed sample reports make output changes obvious in diffs.
