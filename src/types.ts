/** Core types for apilint. */

export type Severity = "error" | "warning" | "info";

export type Category =
  | "structure"
  | "info"
  | "paths"
  | "operations"
  | "parameters"
  | "responses"
  | "schemas"
  | "security"
  | "naming";

export const CATEGORIES: Category[] = [
  "structure",
  "info",
  "paths",
  "operations",
  "parameters",
  "responses",
  "schemas",
  "security",
  "naming",
];

export const CATEGORY_LABELS: Record<Category, string> = {
  structure: "Document structure",
  info: "Info & metadata",
  paths: "Paths",
  operations: "Operations",
  parameters: "Parameters",
  responses: "Responses",
  schemas: "Schemas",
  security: "Security",
  naming: "Naming conventions",
};

export type RuleId =
  | "parse-error"
  | "no-openapi-version"
  | "unsupported-version"
  | "no-paths"
  | "broken-ref"
  | "info-title"
  | "info-version"
  | "info-description"
  | "no-servers"
  | "operation-operationid"
  | "operationid-unique"
  | "operationid-style"
  | "operation-summary"
  | "operation-description"
  | "operation-tags"
  | "operation-success-response"
  | "operation-error-response"
  | "response-description"
  | "parameter-description"
  | "path-params-defined"
  | "no-trailing-slash"
  | "path-kebab-case"
  | "path-no-verb"
  | "schema-property-description"
  | "no-security-scheme"
  | "operation-no-security";

export const RULE_LABELS: Record<RuleId, string> = {
  "parse-error": "Parse error",
  "no-openapi-version": "Missing openapi version",
  "unsupported-version": "Unsupported OpenAPI version",
  "no-paths": "No paths defined",
  "broken-ref": "Broken $ref",
  "info-title": "Missing info.title",
  "info-version": "Missing info.version",
  "info-description": "Missing info.description",
  "no-servers": "No servers defined",
  "operation-operationid": "Missing operationId",
  "operationid-unique": "Duplicate operationId",
  "operationid-style": "operationId style",
  "operation-summary": "Missing operation summary",
  "operation-description": "Missing operation description",
  "operation-tags": "Missing operation tags",
  "operation-success-response": "No success (2xx) response",
  "operation-error-response": "No error (4xx/5xx) response",
  "response-description": "Missing response description",
  "parameter-description": "Missing parameter description",
  "path-params-defined": "Undeclared path parameter",
  "no-trailing-slash": "Trailing slash in path",
  "path-kebab-case": "Path segment not kebab-case",
  "path-no-verb": "Verb in path",
  "schema-property-description": "Missing schema property description",
  "no-security-scheme": "No security schemes",
  "operation-no-security": "Operation has no security",
};

export interface Issue {
  rule: RuleId;
  severity: Severity;
  category: Category;
  message: string;
  /** JSON-pointer-ish location, e.g. "paths./users.get". */
  location?: string;
  detail?: string;
  fix?: string;
}

export interface CategoryScore {
  category: Category;
  label: string;
  score: number;
  error: number;
  warning: number;
  info: number;
}

export interface Stats {
  paths: number;
  operations: number;
  schemas: number;
  parameters: number;
  tags: number;
}

export interface Report {
  tool: "apilint";
  version: string;
  generatedAt: string;
  source: string;
  apiTitle: string | null;
  apiVersion: string | null;
  openapiVersion: string | null;
  score: number;
  grade: string;
  counts: { error: number; warning: number; info: number };
  stats: Stats;
  categories: CategoryScore[];
  issues: Issue[];
}

export interface ApilintConfig {
  disableCategories: Category[];
  disableRules: RuleId[];
  /** Require every operation to declare security. */
  requireSecurity: boolean;
  /** Require operations to be tagged. */
  requireTags: boolean;
  /** Naming style for operationId: "camelCase" | "snake_case" | "any". */
  operationIdStyle: "camelCase" | "snake_case" | "any";
  minScore: number;
  ruleSeverity: Partial<Record<RuleId, Severity>>;
  categoryWeights: Partial<Record<Category, number>>;
}
