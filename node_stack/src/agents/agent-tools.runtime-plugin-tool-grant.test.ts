import { expectDefined } from "@max/normalization-core";
import { expect, it, vi } from "vitest";
import type { MaxConfig } from "../config/types.max.js";
import { createPluginToolAllowlist } from "../plugins/tool-grant-allowlist.js";
import "./test-helpers/fast-bash-tools.js";
import "./test-helpers/fast-coding-tools.js";
import "./test-helpers/fast-max-tools.js";
import { createMaxCodingTools } from "./agent-tools.js";
import { prepareConversationCapabilityProfile } from "./conversation-capability-profile.js";
import { createMaxTools } from "./max-tools.js";

it("materializes additive runtime tools while preserving normal deny policy", async () => {
  const createMaxToolsMock = vi.mocked(createMaxTools);
  createMaxToolsMock.mockClear();
  const config: MaxConfig = { tools: { profile: "coding", deny: ["workboard_block"] } };

  createMaxCodingTools({
    config,
    conversationCapabilityProfile: await prepareConversationCapabilityProfile({
      config,
      runtimePluginToolGrant: {
        pluginId: "workboard",
        toolNames: ["workboard_heartbeat", "workboard_complete"],
      },
    }),
  });

  expect(createMaxToolsMock).toHaveBeenCalledTimes(1);
  const options = expectDefined(createMaxToolsMock.mock.lastCall?.[0], "tool options");
  expect(options.pluginToolAllowlist).not.toContain("workboard_heartbeat");
  expect(
    createPluginToolAllowlist(options.pluginToolAllowlist).allowsTool(
      "workboard",
      "workboard_heartbeat",
    ),
  ).toBe(true);
  expect(options).not.toHaveProperty("runtimePluginToolGrant");
  expect(options).toHaveProperty("runtimePluginToolOwnerId", "workboard");
  expect(options.pluginToolDenylist).toContain("workboard_block");
});
