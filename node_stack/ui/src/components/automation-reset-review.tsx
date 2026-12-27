import { For, Show } from "solid-js";
import type { ApplicationGateway } from "../app/gateway.ts";
import { registerMaxIdDialogsEnglish } from "../i18n/locales/en-max-id-dialogs.ts";
import { registerSidebarAttentionEnglish } from "../i18n/locales/en-sidebar-attention.ts";
import { automationRecovery, canRestoreAutomation } from "../lib/cron/reset-recovery.ts";
import { registerEnglishCatalog, t } from "../lib/reactive/i18n.ts";
import { createSharedOwnerProjection } from "../lib/reactive/shared-owner-projection.ts";
import { showConfirmDialog } from "./confirm-dialog.ts";
import { InlineAlert } from "./solid/inline-alert.tsx";
import "./automation-reset-review.css";

registerEnglishCatalog(registerMaxIdDialogsEnglish);
registerEnglishCatalog(registerSidebarAttentionEnglish);

const projectRecovery = createSharedOwnerProjection(
  (owner: ReturnType<typeof automationRecovery>) => owner.state,
);

export function AutomationResetReview(props: { gateway: ApplicationGateway }) {
  const owner = () => automationRecovery(props.gateway);
  const state = () => projectRecovery(owner()).read();
  const count = () => state().jobs.length;
  const canRestore = () => state().jobs.some(canRestoreAutomation);
  const restoreLabel = () =>
    t(
      state().jobs.some((job) => job.blocked)
        ? "maxId.automationsRestoreEligible"
        : "maxId.automationsRestore",
    );
  const restore = () => {
    const confirmLabel = restoreLabel();
    return owner().restore((signal) =>
      showConfirmDialog({
        title: t("maxId.automationsConfirm"),
        message: t("maxId.automationsExplain"),
        confirmLabel,
        signal,
      }),
    );
  };
  return (
    <Show when={count() > 0 || state().error || state().result}>
      <section
        class="automation-reset-review"
        data-test-id="automation-reset-review"
        aria-label={t("attention.resetReview")}
      >
        <Show when={state().result}>
          {(result) => (
            <InlineAlert
              tone={result().skipped.length ? "warning" : "success"}
              data-test-id="automation-reset-result"
              onDismiss={() => owner().dismissResult()}
            >
              {t("maxId.automationsResult", {
                enabled: String(result().enabled),
                disabled: String(result().disabled),
                skipped: String(result().skipped.length),
              })}
              <Show when={result().skipped.length > 0}>
                <ul>
                  <For each={result().skipped}>
                    {(job) => (
                      <li>
                        <strong>{job.name}</strong> —{" "}
                        {t(`maxId.automationsSkipped.${job.reason}`)}
                      </li>
                    )}
                  </For>
                </ul>
              </Show>
            </InlineAlert>
          )}
        </Show>
        <Show when={state().error}>
          <InlineAlert
            tone="danger"
            action={
              state().error === "load" ? (
                <button type="button" class="btn btn--sm" onClick={() => void owner().refresh()}>
                  {t("common.retry")}
                </button>
              ) : undefined
            }
          >
            {t(
              state().error === "load"
                ? "maxId.automationsLoadError"
                : "maxId.automationsRestoreError",
            )}
          </InlineAlert>
        </Show>
        <Show when={count() > 0}>
          <InlineAlert
            tone="warning"
            role="note"
            title={t(count() === 1 ? "attention.resetPausedOne" : "attention.resetPaused", {
              count: String(count()),
            })}
          >
            <Show when={canRestore()}>{t("maxId.automationsExplain")}</Show>
            <ul data-test-id="automation-reset-jobs">
              <For each={state().jobs} keyed={(job) => job.id}>
                {(job) => (
                  <li>
                    <strong>{job().name}</strong> —{" "}
                    {t(
                      job().recreate
                        ? "maxId.automationRecreate"
                        : job().blocked === "unknown"
                          ? "maxId.automationUnverified"
                          : job().blocked === "admin"
                            ? "maxId.automationAdminRequired"
                            : job().wasEnabled
                              ? "maxId.automationWasOn"
                              : "maxId.automationWasOff",
                    )}
                  </li>
                )}
              </For>
            </ul>
            <div class="row">
              <Show
                when={
                  state().error !== "load" && state().jobs.some((job) => job.blocked === "unknown")
                }
              >
                <button
                  type="button"
                  class="btn btn--sm"
                  data-test-id="automation-reset-retry"
                  aria-label={t("maxId.automationsRetryVerification")}
                  disabled={state().busy}
                  onClick={() => void owner().refresh()}
                >
                  {t("common.retry")}
                </button>
              </Show>
              <Show when={canRestore()}>
                <button
                  type="button"
                  class="btn primary"
                  data-test-id="automation-reset-restore"
                  disabled={state().busy || state().error === "load"}
                  onClick={() => void restore()}
                >
                  {restoreLabel()}
                </button>
              </Show>
            </div>
          </InlineAlert>
        </Show>
      </section>
    </Show>
  );
}
