import type { GatewayBrowserClient } from "../../api/gateway.ts";
import type { ApplicationGateway } from "../../app/gateway.ts";
import { retryControlUiImport } from "../../app/stale-chunk-reload.ts";
import { registerMaxIdEnglish } from "../../i18n/locales/en-max-id.ts";
import { registerEnglishCatalog, t } from "../reactive/i18n.ts";
import { showToast } from "../toast.ts";
import { openAuroIdUiError } from "./ui-error.ts";

export function bindOwnerApprovalNotifications(gateway: ApplicationGateway) {
  registerEnglishCatalog(registerMaxIdEnglish);
  let disposed = false;
  let stop = () => {};
  const failed = (error: unknown) =>
    showToast({ severity: "error", message: openAuroIdUiError(error, "open").message });
  const openDevices = (client: GatewayBrowserClient) => {
    if (disposed) {
      return;
    }
    void retryControlUiImport(() => import("../../components/max-id/owner-devices-dialog.tsx"))
      .then(({ showOwnerDevicesDialog }) =>
        disposed ? undefined : showOwnerDevicesDialog({ client }),
      )
      .catch(failed);
  };
  const openApproval = (client: GatewayBrowserClient) => {
    if (disposed) {
      return;
    }
    void retryControlUiImport(
      () => import("../../components/max-id/owner-approval-dialog.tsx"),
    )
      .then(({ showOwnerApprovalDialog }) => {
        if (!disposed) {
          void showOwnerApprovalDialog({ client, onDevices: () => openDevices(client) });
        }
      })
      .catch(failed);
  };
  void import("./owner-approval-lifetime.ts")
    .then(({ bindOwnerApproval }) => {
      if (disposed) {
        return;
      }
      stop = bindOwnerApproval(
        gateway,
        (client, request) =>
          showToast({
            severity: "info",
            message: request.member
              ? t("maxId.approvalMemberClaim", { member: request.member.name })
              : t("maxId.approvalNotice"),
            actionLabel: t("maxId.approveNewDevice"),
            durationMs: 30_000,
            onAction: () => openApproval(client),
          }),
        (client, device) =>
          showToast({
            severity: "warning",
            message: device
              ? t("maxId.kitUsedNotice", { device })
              : t("maxId.kitUsedNoticeUnknown"),
            description: t("maxId.kitUsedNoticeBody"),
            actionLabel: t("maxId.yourDevices"),
            durationMs: 30_000,
            onAction: () => openDevices(client),
          }),
        (use) =>
          showToast({
            severity: "info",
            message: use
              ? t("maxId.memberKitUsedNotice", { name: use.memberName })
              : t("maxId.memberDeviceAddedNotice"),
            description: use
              ? t("maxId.memberKitUsedNoticeBody", { device: use.deviceLabel })
              : t("maxId.memberDeviceAddedNoticeBody"),
            durationMs: 30_000,
          }),
      );
    })
    .catch((error: unknown) => {
      if (!disposed) {
        failed(error);
      }
    });
  return () => {
    disposed = true;
    stop();
  };
}
