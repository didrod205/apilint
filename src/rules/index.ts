/** Registry of all rules, in report order. */

import type { Rule } from "./context.js";
import { brokenRef, noPaths, openapiVersionRule, unsupportedVersion } from "./structure.js";
import { infoDescription, infoTitle, infoVersion, noServers } from "./info.js";
import {
  errorResponse,
  operationId,
  operationIdStyle,
  operationIdUnique,
  operationSummary,
  operationTags,
  responseDescription,
  successResponse,
} from "./operations.js";
import { parameterDescription, pathParamsDefined } from "./parameters.js";
import { noTrailingSlash, pathKebabCase, pathNoVerb } from "./naming.js";
import { schemaPropertyDescription } from "./schemas.js";
import { noSecurityScheme, operationNoSecurity } from "./security.js";

export const RULES_REGISTRY: Rule[] = [
  // structure
  openapiVersionRule,
  unsupportedVersion,
  noPaths,
  brokenRef,
  // info
  infoTitle,
  infoVersion,
  infoDescription,
  noServers,
  // operations
  operationId,
  operationIdUnique,
  operationSummary,
  operationTags,
  successResponse,
  errorResponse,
  responseDescription,
  // parameters
  parameterDescription,
  pathParamsDefined,
  // naming
  operationIdStyle,
  noTrailingSlash,
  pathKebabCase,
  pathNoVerb,
  // schemas
  schemaPropertyDescription,
  // security
  noSecurityScheme,
  operationNoSecurity,
];

export type { Rule, RuleContext } from "./context.js";
