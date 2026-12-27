import { createSubsystemLogger } from "max/plugin-sdk/runtime-env";

export const slackInboundLog = createSubsystemLogger("gateway/channels/slack").child("inbound");
