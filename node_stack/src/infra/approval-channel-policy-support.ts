import type { ChannelApprovalCapability } from "../channels/plugins/types.adapters.js";
import type { MaxConfig } from "../config/types.max.js";

export function canChannelEnforcePluginReviewerPolicy(
  cfg: MaxConfig,
  channel: string,
  capability:
    | Pick<ChannelApprovalCapability, "supportsScopedPluginApprovalApprovers">
    | null
    | undefined,
): boolean {
  return (
    !Object.hasOwn(cfg.approvals?.plugin ?? {}, channel) ||
    capability?.supportsScopedPluginApprovalApprovers === true
  );
}
