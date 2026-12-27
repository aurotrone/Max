import { isRecord } from "../../normalization-core/src/record-coerce.js";
import { normalizeOptionalString } from "../../normalization-core/src/string-coerce.js";

export type JsonObject = Record<string, unknown>;

export type ExternalPluginCompatibility = {
  pluginApiRange?: string;
  builtWithMaxVersion?: string;
  pluginSdkVersion?: string;
  minGatewayVersion?: string;
};

export type ExternalPluginValidationIssue = {
  fieldPath: string;
  message: string;
};

export type ExternalCodePluginValidationResult = {
  compatibility?: ExternalPluginCompatibility;
  issues: ExternalPluginValidationIssue[];
};

export const EXTERNAL_CODE_PLUGIN_REQUIRED_FIELD_PATHS = [
  "max.compat.pluginApi",
  "max.build.maxVersion",
] as const;

export {
  MAX_PLUGIN_RECOMMENDED_PROMPTS,
  MAX_PLUGIN_RECOMMENDED_PROMPT_LENGTH,
  validatePluginRecommendedPrompts,
} from "./recommended-prompts.js";
export { PLUGIN_CATEGORY_SLUGS, validatePluginCategories } from "./categories.js";
export type { PluginCategorySlug, PluginCategoriesValidationResult } from "./categories.js";

function readMaxBlock(packageJson: unknown) {
  const root = isRecord(packageJson) ? packageJson : undefined;
  const max = isRecord(root?.max) ? root.max : undefined;
  const compat = isRecord(max?.compat) ? max.compat : undefined;
  const build = isRecord(max?.build) ? max.build : undefined;
  const install = isRecord(max?.install) ? max.install : undefined;
  return { root, max, compat, build, install };
}

export function normalizeExternalPluginCompatibility(
  packageJson: unknown,
): ExternalPluginCompatibility | undefined {
  const { root, compat, build, install } = readMaxBlock(packageJson);
  const version = normalizeOptionalString(root?.version);
  const minHostVersion = normalizeOptionalString(install?.minHostVersion);
  const compatibility: ExternalPluginCompatibility = {};

  const fields = [
    ["pluginApiRange", normalizeOptionalString(compat?.pluginApi)],
    ["minGatewayVersion", normalizeOptionalString(compat?.minGatewayVersion) ?? minHostVersion],
    ["builtWithMaxVersion", normalizeOptionalString(build?.maxVersion) ?? version],
    ["pluginSdkVersion", normalizeOptionalString(build?.pluginSdkVersion)],
  ] as const;
  for (const [key, value] of fields) {
    if (value) {
      compatibility[key] = value;
    }
  }

  return Object.keys(compatibility).length > 0 ? compatibility : undefined;
}

export function listMissingExternalCodePluginFieldPaths(packageJson: unknown): string[] {
  const { compat, build } = readMaxBlock(packageJson);
  const missing: string[] = [];
  if (!normalizeOptionalString(compat?.pluginApi)) {
    missing.push("max.compat.pluginApi");
  }
  if (!normalizeOptionalString(build?.maxVersion)) {
    missing.push("max.build.maxVersion");
  }
  return missing;
}

export function validateExternalCodePluginPackageJson(
  packageJson: unknown,
): ExternalCodePluginValidationResult {
  const issues = listMissingExternalCodePluginFieldPaths(packageJson).map((fieldPath) => ({
    fieldPath,
    message: `${fieldPath} is required for external code plugin packages.`,
  }));
  return {
    compatibility: normalizeExternalPluginCompatibility(packageJson),
    issues,
  };
}
