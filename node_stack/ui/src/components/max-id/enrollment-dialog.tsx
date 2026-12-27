import { createSignal, onSettled, Show } from "solid-js";
import "./owner-devices-dialog.css";
import "./reset-dialog.css";
import type { GatewayBrowserClient } from "../../api/gateway.ts";
import type { ApplicationGateway } from "../../app/gateway.ts";
import { registerMaxIdDialogsEnglish } from "../../i18n/locales/en-max-id-dialogs.ts";
import { registerMaxIdEnglish } from "../../i18n/locales/en-max-id.ts";
import { openAuroIdFeatureSignal } from "../../lib/max-id/feature-lifetime.ts";
import { signedMembership } from "../../lib/max-id/signed-membership.ts";
import { registerEnglishCatalog, t } from "../../lib/reactive/i18n.ts";
import { createTimeout } from "../../lib/reactive/timers.ts";
import { withPromiseModalHost } from "../promise-modal-host.ts";

registerEnglishCatalog(registerMaxIdDialogsEnglish);
registerEnglishCatalog(registerMaxIdEnglish);

type PendingDevice = {
  operationId: string;
  code: string;
  expiresAtMs: number;
  role: "owner" | "member";
  accountId?: string;
};
type EnrollmentView =
  | PendingDevice
  | "common.loading"
  | "maxId.enrollmentEmpty"
  | "maxId.enrollmentApproved"
  | "maxId.enrollmentDenied"
  | "maxId.enrollmentReadError"
  | "maxId.enrollmentApprovalError"
  | "maxId.errorApprovalExpired";

export function showEnrollmentDialog({
  gateway,
  client,
  revision,
}: {
  gateway: ApplicationGateway;
  client: GatewayBrowserClient;
  revision: number;
}) {
  const current = () =>
    gateway.snapshot.phase === "connected" &&
    gateway.snapshot.client === client &&
    gateway.connectionRevision === revision;
  return withPromiseModalHost<void>(
    { signal: openAuroIdFeatureSignal(), value: undefined },
    (modal) => {
      modal.render(() => {
        const [view, setView] = createSignal<EnrollmentView>("common.loading");
        const [confirmed, setConfirmed] = createSignal(false);
        const pending = () => {
          const state = view();
          return typeof state === "object" ? state : null;
        };
        const message = () => {
          const state = view();
          return typeof state === "string" ? t(state) : "";
        };
        const failed = () =>
          view() === "maxId.enrollmentReadError" ||
          view() === "maxId.enrollmentApprovalError";
        const close = () => modal.finish();
        const expire = () => setView("maxId.errorApprovalExpired");
        const expiry = createTimeout(expire);
        let active = false;
        const update = async (device?: PendingDevice, deny = false) => {
          if (active || modal.settled || !current()) {
            return;
          }
          if (device && (device !== pending() || (!deny && !confirmed()))) {
            return;
          }
          expiry.cancel();
          if (device && device.expiresAtMs <= Date.now()) {
            expire();
            return;
          }
          active = true;
          setConfirmed(false);
          setView("common.loading");
          try {
            if (device) {
              const { ok } = await signedMembership<{ ok: boolean }>(
                client.request.bind(client),
                "maxId.enrollment.approve",
                {
                  operationId: device.operationId,
                  code: device.code,
                  ...(deny ? { deny: true } : {}),
                },
              );
              if (!modal.settled && current()) {
                setView(
                  ok
                    ? deny
                      ? "maxId.enrollmentDenied"
                      : "maxId.enrollmentApproved"
                    : "maxId.enrollmentApprovalError",
                );
              }
              return;
            }
            const { pending: next } = await client.request<{ pending: PendingDevice | null }>(
              "maxId.enrollment.pending",
              {},
            );
            if (modal.settled || !current()) {
              return;
            }
            if (!next) {
              setView("maxId.enrollmentEmpty");
            } else if (
              (next.role !== "owner" && (next.role !== "member" || !next.accountId?.trim())) ||
              !next.code ||
              !next.operationId ||
              !Number.isFinite(next.expiresAtMs)
            ) {
              setView("maxId.enrollmentReadError");
            } else if (next.expiresAtMs <= Date.now()) {
              expire();
            } else {
              setView(next);
              expiry.schedule(next.expiresAtMs - Date.now());
            }
          } catch {
            if (!modal.settled && current()) {
              setView(
                device ? "maxId.enrollmentApprovalError" : "maxId.enrollmentReadError",
              );
            }
          } finally {
            active = false;
          }
        };
        onSettled(() => {
          if (!current()) {
            close();
            return undefined;
          }
          const stop = gateway.subscribe(() => {
            if (!current()) {
              close();
            }
          });
          void update();
          return stop;
        });
        return (
          <max-modal-dialog
            class="max-id-owner-dialog"
            label={t("maxId.approveAnotherDevice")}
            onModal-cancel={close}
          >
            <div class="exec-approval-card max-id-devices">
              <h2 class="max-id-devices__title">{t("maxId.approveAnotherDevice")}</h2>
              <div class="id-reset__body">
                <Show
                  when={pending()}
                  keyed
                  fallback={
                    <p
                      role={failed() ? "alert" : "status"}
                      class={{ "max-id-devices__error": failed() }}
                    >
                      {message()}
                    </p>
                  }
                >
                  {(device) => (
                    <>
                      <strong>
                        {device.role === "member"
                          ? t("maxId.enrollmentMemberScope", {
                              account: device.accountId ?? "",
                            })
                          : t("maxId.enrollmentScope")}
                      </strong>
                      <p>
                        {t(
                          device.role === "member"
                            ? "maxId.enrollmentMemberCompare"
                            : "maxId.enrollmentCompare",
                        )}
                      </p>
                      <div class="max-id-approval__number" dir="ltr">
                        <span class="mono">{device.code}</span>
                      </div>
                      <span class="muted">
                        {t("maxId.resetExpires", {
                          time: new Date(device.expiresAtMs).toLocaleTimeString(),
                        })}
                      </span>
                      <label class="id-reset__confirm">
                        <input
                          type="checkbox"
                          checked={confirmed()}
                          onChange={(event) => setConfirmed(event.currentTarget.checked)}
                        />
                        {t("maxId.enrollmentConfirm")}
                      </label>
                    </>
                  )}
                </Show>
              </div>
              <max-modal-actions class="exec-approval-actions">
                <button type="button" class="btn" onClick={close}>
                  {t("common.close")}
                </button>
                <Show when={view() !== "maxId.enrollmentApproved"}>
                  <button
                    type="button"
                    class="btn"
                    disabled={view() === "common.loading"}
                    onClick={() => void update()}
                  >
                    {t("common.refresh")}
                  </button>
                </Show>
                <Show when={pending()} keyed>
                  {(device) => (
                    <>
                      <button
                        type="button"
                        class="btn danger"
                        onClick={() => void update(device, true)}
                      >
                        {t("maxId.enrollmentDeny")}
                      </button>
                      <button
                        type="button"
                        class="btn primary"
                        disabled={!confirmed()}
                        onClick={() => void update(device)}
                      >
                        {t("maxId.enrollmentApprove")}
                      </button>
                    </>
                  )}
                </Show>
              </max-modal-actions>
            </div>
          </max-modal-dialog>
        );
      });
    },
  );
}
