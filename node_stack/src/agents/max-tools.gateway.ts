import type { MaxToolsOptions } from "./max-tools.types.js";
import type { AnyAgentTool } from "./tools/common.js";
import { createGatewayTool } from "./tools/gateway-tool.js";
import {
  createMaxDelegateToolsForRun,
  type MaxDelegation,
} from "./tools/max-delegate-tool.js";
import { createPersonalInstructionsTool } from "./tools/personal-instructions-tool.js";
import { createPluginsTool } from "./tools/plugins-tool.js";
import { createPresenceTool } from "./tools/presence-tool.js";

export function createHostedGatewayTools(
  embedded: boolean,
  sessionAgentId: string,
  options?: MaxToolsOptions,
  preparedDelegation?: MaxDelegation,
  personalInstructionsEnabled = false,
): AnyAgentTool[] {
  if (embedded) {
    return [];
  }
  const delegation =
    preparedDelegation ?? createMaxDelegateToolsForRun({ ...options, sessionAgentId });
  return [
    createPresenceTool({ runId: options?.runId }),
    createGatewayTool({
      allowManagementActions: options?.gatewayManagementActionsAllowed === true,
      senderIsOwner: options?.senderIsOwner,
      operatorAuthority: options?.pluginExecutionAuthority,
      requesterSenderId: options?.requesterSenderId,
    }),
    createPluginsTool({
      sessionId: options?.sessionId,
      runId: options?.runId,
      onYield: options?.onYield,
      assertAutoApproveChangesCurrent: delegation.assertAutoApproveChangesCurrent,
    }),
    ...delegation.tools,
    ...(personalInstructionsEnabled ? [createPersonalInstructionsTool(sessionAgentId)] : []),
  ];
}
