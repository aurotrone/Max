import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { withEnv, withTempDir } from "max/plugin-sdk/test-env";
import { expect, it } from "vitest";
import { redactOtelAttributes } from "./service-attributes.js";
import { normalizeOtelContentValue } from "./service-content-normalization.js";

it("retains built-in credential masking in attributes and captured content with custom patterns", async () => {
  await withTempDir("otel-redaction-", async (dir) => {
    const configPath = join(dir, "max.json");
    await writeFile(configPath, JSON.stringify({ logging: { redactPatterns: ["sk-.*"] } }));
    withEnv({ MAX_CONFIG_PATH: configPath }, () => {
      const text = "max --token=fake-otel-token";
      const expected = "max --token=***";
      expect(redactOtelAttributes({ "max.error": text })).toEqual({
        "max.error": expected,
      });
      expect(normalizeOtelContentValue({ command: text })).toBe(
        JSON.stringify({ command: expected }),
      );
    });
  });
});
