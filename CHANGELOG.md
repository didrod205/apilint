# Changelog

All notable changes are documented here. The format is based on
[Keep a Changelog](https://keepachangelog.com/) and this project adheres to
[Semantic Versioning](https://semver.org/).

## [0.1.0] - 2026-06-01

### Added

- Initial public release.
- `scan` command: lint OpenAPI 3.x spec files / directories (JSON and YAML).
- `report` command: re-render a saved JSON report as Markdown.
- `init` command: scaffold an `apilint.config.json`.
- Dependency-free YAML subset parser (block mappings/sequences, scalars, quotes,
  flow collections, block scalars) + JSON auto-detection.
- 25+ rules across 9 categories: structure (version, paths, `$ref` integrity),
  info/servers metadata, operations (`operationId` presence/uniqueness, summary,
  tags, success & error responses), parameters (descriptions, declared path
  params), naming (no trailing slash, kebab-case, no verbs, `operationId` style),
  schemas (property descriptions), and security (schemes, per-operation auth).
- Per-category + weighted overall score with an A–F grade.
- JSON (`--json`) and Markdown (`--md`) export; colored console output.
- CI gate: `--min-score` (non-zero exit).
- Config: disable categories/rules, severities, weights, `require*` toggles,
  `operationIdStyle`.
- Programmatic API: `analyze`, `analyzeDoc`, `loadSpec`, `parseYaml`,
  `eachOperation`, `toJSON`, `toMarkdown`.
- Deterministic; runs entirely locally. ESM + CJS + TypeScript types.

[0.1.0]: https://github.com/didrod205/apilint/releases/tag/v0.1.0
