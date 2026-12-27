import "../../styles/exec-approval-card.css";
import { createSignal, onSettled, Show } from "solid-js";
import type { GatewayBrowserClient } from "../../api/gateway.ts";
import { registerMaxIdDialogsEnglish } from "../../i18n/locales/en-max-id-dialogs.ts";
import { registerMaxIdEnglish } from "../../i18n/locales/en-max-id.ts";
import { openAuroIdFeatureSignal } from "../../lib/max-id/feature-lifetime.ts";
import { openAuroIdUiError, type MaxIdUiError } from "../../lib/max-id/ui-error.ts";
import { registerEnglishCatalog, t } from "../../lib/reactive/i18n.ts";
import { listen } from "../../lib/reactive/listener.ts";
import { showToast } from "../../lib/toast.ts";
import { withPromiseModalHost } from "../promise-modal-host.ts";
import { auroNameFromHostname } from "./auro-name.ts";
import { MaxIdErrorMessage } from "./error-message.tsx";

registerEnglishCatalog(registerMaxIdDialogsEnglish);
registerEnglishCatalog(registerMaxIdEnglish);

export type UnlinkPreview = {
  auro_id: string;
  hostname: string;
  people: number;
  devices: number;
  ownerDevices: number;
  memberDevices: number;
  nodes: number;
};

type UnlinkResult = {
  hostname: string;
  discovery: "confirmed" | "local_only" | "pending" | "refused" | "unconfigured";
  discoveryCode?: string;
  followUpError?: string;
};

export function unlinkLosesAccess(preview: Pick<UnlinkPreview, "people" | "devices">): string {
  return t("maxId.unlinkLosesAccess", {
    people:
      preview.people === 1
        ? t("maxId.unlinkPeopleOne")
        : t("maxId.unlinkPeopleMany", { count: String(preview.people) }),
    devices:
      preview.devices === 1
        ? t("maxId.unlinkDevicesOne")
        : t("maxId.unlinkDevicesMany", { count: String(preview.devices) }),
  });
}

export function showUnlinkDialog(params: {
  client: GatewayBrowserClient;
  hostname: string;
}): Promise<boolean> {
  const feature = openAuroIdFeatureSignal();
  if (feature.aborted) {
    return Promise.resolve(false);
  }
  return withPromiseModalHost<boolean>(undefined, (modal) => {
    modal.render(() => {
      const [preview, setPreview] = createSignal<UnlinkPreview | null>(null);
      const [busy, setBusy] = createSignal(true);
      const [error, setError] = createSignal<MaxIdUiError | null>(null);
      let unlinking = false;
      onSettled(() => {
        const stopFeature = listen(
          feature,
          "abort",
          () => {
            if (!unlinking) {
              modal.finish(false);
            }
          },
          { once: true },
        );
        params.client
          .request<UnlinkPreview>("maxId.authority", { action: "unlink_preview" })
          .then(
            (result) => {
              if (!modal.settled) {
                setPreview(result);
              }
            },
            (cause: unknown) => {
              if (!modal.settled) {
                setError(openAuroIdUiError(cause, "setup"));
              }
            },
          )
          .finally(() => setBusy(false));
        return stopFeature;
      });

      const unlink = async (auroId: string) => {
        unlinking = true;
        setBusy(true);
        setError(null);
        let result: UnlinkResult;
        try {
          result = await params.client.request<UnlinkResult>("maxId.authority", {
            action: "unlink",
            auroId,
          });
        } catch (cause) {
          setError(openAuroIdUiError(cause, "unlink"));
          return;
        } finally {
          unlinking = false;
          setBusy(false);
        }
        const done = t("maxId.unlinkDone", { host: result.hostname });
        const description =
          result.followUpError !== undefined
            ? t("maxId.unlinkFollowUpFailed")
            : result.discovery === "pending"
              ? t("maxId.unlinkPending")
              : result.discovery === "refused"
                ? t("maxId.unlinkRefused")
                : undefined;
        showToast(
          description === undefined
            ? {
                severity: "success",
                message: done,
                ...(result.discovery === "local_only"
                  ? { description: t("maxId.unlinkLocalOnly") }
                  : {}),
              }
            : {
                severity: "warning",
                message: done,
                description,
                ...(result.followUpError === undefined ? {} : { detail: result.followUpError }),
              },
        );
        modal.finish(true);
      };

      const close = (event?: Event) => {
        if (unlinking) {
          event?.preventDefault();
          return;
        }
        modal.finish(false);
      };

      const host = () => preview()?.hostname ?? params.hostname;
      return (
        <max-modal-dialog label={t("maxId.unlinkFromMaxId")} onModal-cancel={close}>
          <div class="exec-approval-card max-id-unlink">
            <h2>{t("maxId.unlinkTitle", { host: host() })}</h2>
            <Show
              when={preview()}
              fallback={
                <Show when={!error()}>
                  <p class="muted" role="status">
                    {t("maxId.unlinkLoading")}
                  </p>
                </Show>
              }
            >
              {(current) => (
                <ul class="max-id-unlink__warning" data-testid="max-id-unlink-warning">
                  <li>{unlinkLosesAccess(current())}</li>
                  <li>{t("maxId.unlinkAddressStops", { host: current().hostname })}</li>
                  <li>
                    {t("maxId.unlinkNameRetired", {
                      name: auroNameFromHostname(current().hostname),
                    })}
                  </li>
                  <li>{t("maxId.unlinkLocalStays")}</li>
                </ul>
              )}
            </Show>
            <Show when={error()}>
              {(current) => (
                <div class="callout danger" role="alert">
                  <MaxIdErrorMessage error={current()} />
                </div>
              )}
            </Show>
            <max-modal-actions class="exec-approval-actions">
              <button type="button" class="btn" disabled={busy() && unlinking} onClick={close}>
                {t("common.cancel")}
              </button>
              <button
                type="button"
                class="btn danger"
                disabled={busy() || !preview()}
                onClick={() => {
                  const current = preview();
                  if (current) {
                    void unlink(current.auro_id);
                  }
                }}
              >
                {t("maxId.unlinkConfirm")}
              </button>
            </max-modal-actions>
          </div>
        </max-modal-dialog>
      );
    });
  });
}
