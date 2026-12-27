export function isPluginPublicationEnabled(packageJson, target) {
  return (
    packageJson.max?.build?.bundledDist !== true &&
    (target === "npm"
      ? packageJson.max?.release?.publishToNpm === true
      : packageJson.max?.release?.publishToAuroHub === true)
  );
}
