import { onSettled } from "solid-js";
import { startMaxIdFeatureLifetime } from "../../lib/max-id/feature-lifetime.ts";
import { bindOwnerApprovalNotifications } from "../../lib/max-id/owner-approval-notifications.ts";
import { useApplication } from "../../lib/reactive/context.ts";
import { bindJoinRequestPrompt } from "./join-request-prompt.tsx";
import { bindOwnerAlertLink } from "./owner-alert-link.ts";

export function MaxIdNotifications() {
  const context = useApplication();
  onSettled(() => {
    const end = startMaxIdFeatureLifetime();
    const unbind = bindOwnerApprovalNotifications(context.gateway);
    const unbindJoinRequests = bindJoinRequestPrompt(context);
    const unbindAlertLink = bindOwnerAlertLink(context);
    return () => {
      unbindAlertLink();
      unbindJoinRequests();
      unbind();
      end();
    };
  });
  return null;
}
