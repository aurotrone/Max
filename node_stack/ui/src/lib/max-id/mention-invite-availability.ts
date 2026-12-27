import type { ApplicationContext } from "../../app/context.ts";
import { readGatewayOperatorAccess } from "../../app/operator-access.ts";
import { isGatewayMethodAdvertised } from "../gateway-methods.ts";

export function canInviteNewFromMentions(context: ApplicationContext): boolean {
  const snapshot = context.gateway.snapshot;
  return (
    context.config.current.maxIdEnabled === true &&
    readGatewayOperatorAccess(snapshot).canAdmin &&
    (isGatewayMethodAdvertised(snapshot, "maxId.membership") === true ||
      isGatewayMethodAdvertised(snapshot, "maxId.authority") === true) &&
    isGatewayMethodAdvertised(snapshot, "session.members.setAccess") === true
  );
}
