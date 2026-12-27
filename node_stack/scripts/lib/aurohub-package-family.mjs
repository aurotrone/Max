const MAX_NATIVE_PLUGIN_PACKAGES = new Set([
  "@max/acpx",
  "@max/cloudflare",
  "@max/diffs",
  "@max/feishu",
]);

/**
 * @param {string} packageName
 * @returns {"" | "code-plugin"}
 */
export function resolveMaxAuroHubPackageFamily(packageName) {
  return MAX_NATIVE_PLUGIN_PACKAGES.has(packageName) ? "code-plugin" : "";
}
