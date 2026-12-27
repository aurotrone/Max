import path from "node:path";
import acpCorePackageJson from "../../packages/acp-core/package.json" with { type: "json" };
import normalizationCorePackageJson from "../../packages/normalization-core/package.json" with { type: "json" };
import { pluginSdkSubpaths } from "../../scripts/lib/plugin-sdk-entries.mts";
import privateLocalOnlyPluginSdkSubpaths from "../../scripts/lib/plugin-sdk-private-local-only-subpaths.json" with { type: "json" };
import { createVitestSourcePackageAliases } from "./vitest.source-package-alias.ts";

const sourcePluginSdkSubpaths = [
  ...new Set([...pluginSdkSubpaths, ...privateLocalOnlyPluginSdkSubpaths]),
].toSorted((left, right) => left.localeCompare(right));

export function createVitestResolveConfig(repoRoot: string) {
  const { sourcePackageAlias, sourcePackageAliasesFromExports } =
    createVitestSourcePackageAliases(repoRoot);

  return {
    alias: [
      {
        find: /^zod$/u,
        replacement: path.join(repoRoot, "test", "vitest", "zod-runtime.ts"),
      },
      {
        find: /^undici$/u,
        replacement: "undici/index.js",
      },
      {
        find: /^ws$/u,
        replacement: path.join(repoRoot, "node_modules", "ws", "wrapper.mjs"),
      },
      {
        find: "discord-api-types/v10",
        replacement: path.join(
          repoRoot,
          "extensions",
          "discord",
          "test",
          "discord-api-types-v10-runtime.ts",
        ),
      },
      {
        find: "discord-api-types/payloads/v10",
        replacement: path.join(
          repoRoot,
          "extensions",
          "discord",
          "test",
          "discord-api-types-payloads-v10-runtime.ts",
        ),
      },
      {
        find: "@max/qa-channel/api.js",
        replacement: path.join(repoRoot, "extensions", "qa-channel", "api.ts"),
      },
      {
        find: "@max/discord/api.js",
        replacement: path.join(repoRoot, "extensions", "discord", "api.ts"),
      },
      {
        find: "@max/matrix/test-api.js",
        replacement: path.join(repoRoot, "extensions", "matrix", "test-api.ts"),
      },
      {
        find: "@max/memory-core/api.js",
        replacement: path.join(repoRoot, "extensions", "memory-core", "api.ts"),
      },
      {
        find: "@max/slack/api.js",
        replacement: path.join(repoRoot, "extensions", "slack", "api.ts"),
      },
      {
        find: "@max/slack/test-api.js",
        replacement: path.join(repoRoot, "extensions", "slack", "test-api.ts"),
      },
      {
        find: "@max/whatsapp/api.js",
        replacement: path.join(repoRoot, "extensions", "whatsapp", "api.ts"),
      },
      {
        find: "@max/gateway-client/browser",
        replacement: path.join(repoRoot, "packages", "gateway-client", "src", "browser.ts"),
      },
      {
        find: "@max/gateway-client/readiness",
        replacement: path.join(repoRoot, "packages", "gateway-client", "src", "readiness.ts"),
      },
      {
        find: "@max/gateway-client/scope-upgrade",
        replacement: path.join(repoRoot, "packages", "gateway-client", "src", "scope-upgrade.ts"),
      },
      {
        find: "@max/gateway-client/timeouts",
        replacement: path.join(repoRoot, "packages", "gateway-client", "src", "timeouts.ts"),
      },
      {
        find: "@max/gateway-client/websocket-data",
        replacement: path.join(repoRoot, "packages", "gateway-client", "src", "websocket-data.ts"),
      },
      {
        find: "@max/gateway-client",
        replacement: path.join(repoRoot, "packages", "gateway-client", "src", "index.ts"),
      },
      {
        find: "@max/gateway-protocol/client-info",
        replacement: path.join(repoRoot, "packages", "gateway-protocol", "src", "client-info.ts"),
      },
      {
        find: "@max/gateway-protocol/connect-error-details",
        replacement: path.join(
          repoRoot,
          "packages",
          "gateway-protocol",
          "src",
          "connect-error-details.ts",
        ),
      },
      {
        find: "@max/gateway-protocol/frame-guards",
        replacement: path.join(repoRoot, "packages", "gateway-protocol", "src", "frame-guards.ts"),
      },
      {
        find: "@max/gateway-protocol/gateway-error-details",
        replacement: path.join(
          repoRoot,
          "packages",
          "gateway-protocol",
          "src",
          "gateway-error-details.ts",
        ),
      },
      {
        find: "@max/gateway-protocol/restart-unavailable",
        replacement: path.join(
          repoRoot,
          "packages",
          "gateway-protocol",
          "src",
          "restart-unavailable.ts",
        ),
      },
      {
        find: "@max/gateway-protocol/schema",
        replacement: path.join(repoRoot, "packages", "gateway-protocol", "src", "schema.ts"),
      },
      {
        find: "@max/gateway-protocol/session-row-deltas",
        replacement: path.join(
          repoRoot,
          "packages",
          "gateway-protocol",
          "src",
          "session-row-deltas.ts",
        ),
      },
      {
        find: "@max/gateway-protocol/startup-unavailable",
        replacement: path.join(
          repoRoot,
          "packages",
          "gateway-protocol",
          "src",
          "startup-unavailable.ts",
        ),
      },
      {
        find: "@max/gateway-protocol/system-agent-context",
        replacement: path.join(
          repoRoot,
          "packages",
          "gateway-protocol",
          "src",
          "system-agent-context.ts",
        ),
      },
      {
        find: "@max/gateway-protocol/version",
        replacement: path.join(repoRoot, "packages", "gateway-protocol", "src", "version.ts"),
      },
      {
        find: "@max/gateway-protocol",
        replacement: path.join(repoRoot, "packages", "gateway-protocol", "src", "index.ts"),
      },
      {
        find: "@max/ai/internal/model-request-body",
        replacement: path.join(
          repoRoot,
          "packages",
          "ai",
          "src",
          "transports",
          "model-request-body.ts",
        ),
      },
      {
        find: "@max/ai/internal/session-resources",
        replacement: path.join(repoRoot, "packages", "ai", "src", "session-resources.ts"),
      },
      {
        find: /^@max\/ai\/internal\/(.+)$/,
        replacement: path.join(repoRoot, "packages", "ai", "src", "internal", "$1.ts"),
      },
      {
        find: "@max/ai/diagnostics",
        replacement: path.join(repoRoot, "packages", "ai", "src", "utils", "diagnostics.ts"),
      },
      {
        find: "@max/ai/event-stream",
        replacement: path.join(repoRoot, "packages", "ai", "src", "utils", "event-stream.ts"),
      },
      {
        find: "@max/ai/providers",
        replacement: path.join(repoRoot, "packages", "ai", "src", "providers.ts"),
      },
      {
        find: "@max/ai/types",
        replacement: path.join(repoRoot, "packages", "ai", "src", "types.ts"),
      },
      {
        find: "@max/ai/validation",
        replacement: path.join(repoRoot, "packages", "ai", "src", "validation.ts"),
      },
      {
        find: /^@max\/ai\/(.+)$/,
        replacement: path.join(repoRoot, "packages", "ai", "src", "$1.ts"),
      },
      {
        find: "@max/ai",
        replacement: path.join(repoRoot, "packages", "ai", "src", "index.ts"),
      },
      {
        find: "@max/llm-core/diagnostics",
        replacement: path.join(repoRoot, "packages", "llm-core", "src", "utils", "diagnostics.ts"),
      },
      {
        find: "@max/llm-core/event-stream",
        replacement: path.join(repoRoot, "packages", "llm-core", "src", "utils", "event-stream.ts"),
      },
      {
        find: "@max/llm-core/validation",
        replacement: path.join(repoRoot, "packages", "llm-core", "src", "validation.ts"),
      },
      sourcePackageAlias("llm-core", "types"),
      sourcePackageAlias("llm-core", "model-contracts/anthropic"),
      {
        find: "@max/llm-core",
        replacement: path.join(repoRoot, "packages", "llm-core", "src", "index.ts"),
      },
      {
        find: "@max/model-catalog-core/configured-model-refs",
        replacement: path.join(
          repoRoot,
          "packages",
          "model-catalog-core",
          "src",
          "configured-model-refs.ts",
        ),
      },
      {
        find: "@max/model-catalog-core/model-catalog-refs",
        replacement: path.join(
          repoRoot,
          "packages",
          "model-catalog-core",
          "src",
          "model-catalog-refs.ts",
        ),
      },
      {
        find: "@max/model-catalog-core/model-catalog-normalize",
        replacement: path.join(
          repoRoot,
          "packages",
          "model-catalog-core",
          "src",
          "model-catalog-normalize.ts",
        ),
      },
      sourcePackageAlias("model-catalog-core", "model-catalog-pricing"),
      sourcePackageAlias("model-catalog-core", "model-inference-capabilities"),
      {
        find: "@max/model-catalog-core/model-catalog-types",
        replacement: path.join(
          repoRoot,
          "packages",
          "model-catalog-core",
          "src",
          "model-catalog-types.ts",
        ),
      },
      {
        find: "@max/model-catalog-core/provider-id",
        replacement: path.join(repoRoot, "packages", "model-catalog-core", "src", "provider-id.ts"),
      },
      {
        find: "@max/model-catalog-core/provider-model-id-normalization",
        replacement: path.join(
          repoRoot,
          "packages",
          "model-catalog-core",
          "src",
          "provider-model-id-normalization.ts",
        ),
      },
      {
        find: "@max/model-catalog-core/provider-model-id-normalize",
        replacement: path.join(
          repoRoot,
          "packages",
          "model-catalog-core",
          "src",
          "provider-model-id-normalize.ts",
        ),
      },
      {
        find: "@max/model-catalog-core",
        replacement: path.join(repoRoot, "packages", "model-catalog-core", "src", "index.ts"),
      },
      {
        find: "@max/net-policy/ip",
        replacement: path.join(repoRoot, "packages", "net-policy", "src", "ip.ts"),
      },
      {
        find: "@max/net-policy/ipv4",
        replacement: path.join(repoRoot, "packages", "net-policy", "src", "ipv4.ts"),
      },
      {
        find: "@max/net-policy/redact-sensitive-url",
        replacement: path.join(
          repoRoot,
          "packages",
          "net-policy",
          "src",
          "redact-sensitive-url.ts",
        ),
      },
      {
        find: "@max/net-policy/url-protocol",
        replacement: path.join(repoRoot, "packages", "net-policy", "src", "url-protocol.ts"),
      },
      {
        find: "@max/net-policy/url-userinfo",
        replacement: path.join(repoRoot, "packages", "net-policy", "src", "url-userinfo.ts"),
      },
      {
        find: "@max/net-policy",
        replacement: path.join(repoRoot, "packages", "net-policy", "src", "index.ts"),
      },
      ...sourcePackageAliasesFromExports(
        "normalization-core",
        normalizationCorePackageJson.exports,
      ),
      sourcePackageAlias("markdown-core", "code-spans"),
      sourcePackageAlias("markdown-core", "fences"),
      sourcePackageAlias("media-core", "attachment-classify"),
      sourcePackageAlias("media-core", "base64"),
      sourcePackageAlias("media-core", "constants"),
      sourcePackageAlias("media-core", "content-length"),
      sourcePackageAlias("media-core", "file-name"),
      sourcePackageAlias("media-core", "inbound-path-policy"),
      sourcePackageAlias("media-core", "inline-image-data-url"),
      sourcePackageAlias("media-core", "media-source-url"),
      sourcePackageAlias("media-core", "mime"),
      sourcePackageAlias("media-core", "read-byte-stream-with-limit"),
      sourcePackageAlias("media-core"),
      sourcePackageAlias("retry"),
      sourcePackageAlias("worker-runtime", "worker"),
      sourcePackageAlias("worker-runtime", "lifecycle"),
      sourcePackageAlias("worker-runtime"),
      sourcePackageAlias("session-url-contract", "parse"),
      sourcePackageAlias("session-url-contract", "session-key-normalization"),
      sourcePackageAlias("session-url-contract", "share-build"),
      sourcePackageAlias("session-url-contract", "public-share"),
      sourcePackageAlias("session-url-contract"),
      sourcePackageAlias("workboard-contract"),
      sourcePackageAlias("max-id-protocol", "testing"),
      sourcePackageAlias("max-id-protocol"),
      ...sourcePackageAliasesFromExports("acp-core", acpCorePackageJson.exports),
      {
        find: "#test/session-transcript-lock-runtime",
        replacement: path.join(repoRoot, "src", "plugin-sdk", "session-transcript-lock-runtime.ts"),
      },
      ...sourcePluginSdkSubpaths.map((subpath) => ({
        find: `max/plugin-sdk/${subpath}`,
        replacement: path.join(repoRoot, "src", "plugin-sdk", `${subpath}.ts`),
      })),
      ...pluginSdkSubpaths.map((subpath) => ({
        find: `@max/plugin-sdk/${subpath}`,
        replacement: path.join(repoRoot, "packages", "plugin-sdk", "src", `${subpath}.ts`),
      })),
    ],
  };
}
