import "./owner-devices-dialog.css";
import { createSignal, For, Show } from "solid-js";
import type { GatewayBrowserClient } from "../../api/gateway.ts";
import { resolveControlUiPaths } from "../../app/browser.ts";
import { registerMaxIdDialogsEnglish } from "../../i18n/locales/en-max-id-dialogs.ts";
import { registerMaxIdEnglish } from "../../i18n/locales/en-max-id.ts";
import { shouldHandleNavigationClick } from "../../lib/navigation-click.ts";
import { openAuroIdFeatureSignal } from "../../lib/max-id/feature-lifetime.ts";
import { ownerApprovalFor } from "../../lib/max-id/owner-approval-lifetime.ts";
import type { OwnerApproval, OwnerApprovalRequest } from "../../lib/max-id/owner-approval.ts";
import { openAuroIdUiError } from "../../lib/max-id/ui-error.ts";
import { registerEnglishCatalog, t } from "../../lib/reactive/i18n.ts";
import { projectOwner } from "../../lib/reactive/projection.ts";
import { showToast } from "../../lib/toast.ts";
import { accessPageHref } from "../../pages/access/access-location.ts";
import { withPromiseModalHost } from "../promise-modal-host.ts";
import { IconButton } from "../solid/icon-button.tsx";
import { auroNameFromHostname } from "./auro-name.ts";
import { MaxIdErrorMessage } from "./error-message.tsx";
import { createOwnerDialogMotion } from "./owner-dialog-motion.ts";

registerEnglishCatalog(registerMaxIdDialogsEnglish);
registerEnglishCatalog(registerMaxIdEnglish);

function ApprovalRow(props: {
  request: OwnerApprovalRequest;
  auro: string;
  onDecide: (...args: Parameters<OwnerApproval["decide"]>) => void;
  onDevices: () => void;
  onClose: () => void;
}) {
  const [days, setDays] = createSignal("");
  const [comparedCode, setComparedCode] = createSignal("");
  const expiry = () => (days().trim() ? Number(days()) : null);
  const valid = () =>
    expiry() === null || (Number.isSafeInteger(expiry()) && expiry()! > 0 && expiry()! <= 3650);
  const inactive = () => props.request.expired || props.request.uncertain;
  return (
    <section class="max-id-approval__request">
      <strong class="max-id-approval__browser max-id-owner-enter">
        {props.request.label}
      </strong>
      <Show when={props.request.member}>
        {(member) => (
          <p class="max-id-devices__description">
            {t("maxId.approvalMemberClaim", { member: member().name })}
            <br />
            {t("maxId.approvalMemberRequest")}
            <Show when={member().email && member().email !== member().name}>
              <br />
              {member().email}
            </Show>
            <Show when={member().location}>
              <br />
              {t("maxId.approvalReportedLocation", { location: member().location! })}
            </Show>
          </p>
        )}
      </Show>
      <Show when={!props.request.error && !props.request.expired}>
        <p class="max-id-devices__description max-id-owner-enter">
          {props.request.member
            ? t("maxId.approvalMemberCompare", { member: props.request.member.name })
            : t("maxId.approvalCompare")}
        </p>
      </Show>
      <Show when={!props.request.error && !props.request.expired && props.request.tools}>
        {(tools) => (
          <p class="max-id-devices__description max-id-owner-enter">
            {t("maxId.approvalRunsTools", {
              device: props.request.label,
              auro: props.auro,
              surface:
                [...new Set([...tools().caps, ...tools().commands])].join(", ") ||
                t("maxId.approvalNoTools"),
            })}
          </p>
        )}
      </Show>
      <Show when={props.request.expired && !props.request.uncertain}>
        <p class="max-id-devices__description">{t("maxId.errorApprovalExpired")}</p>
      </Show>
      <Show when={!props.request.member && (props.request.code || !inactive())}>
        <div
          class={[
            "max-id-approval__number",
            { "max-id-approval__number--inactive": inactive() },
          ]}
          aria-live="polite"
        >
          <Show
            when={props.request.code}
            fallback={
              <span class="max-id-approval__waiting max-id-owner-enter">
                <span class="btn__spinner" aria-hidden="true" />
                {t("maxId.approvalWaiting")}
              </span>
            }
          >
            {(code) => (
              <span class="max-id-owner-enter">
                {code().replace(/^(\d{3})(\d{3})$/, "$1 $2")}
              </span>
            )}
          </Show>
        </div>
      </Show>
      <Show when={!inactive()}>
        <Show when={props.request.member}>
          <label class="field">
            <span>{t("maxId.approvalMemberCode")}</span>
            <input
              type="text"
              inputmode="numeric"
              maxlength="6"
              autocomplete="off"
              value={comparedCode()}
              onInput={(event) => setComparedCode(event.currentTarget.value)}
              disabled={props.request.busy}
            />
          </label>
        </Show>
        <Show when={!props.request.member}>
          <label class="max-id-approval__expiry max-id-owner-enter">
            <span>
              {t("maxId.regenExpiry")}
              <small>{t("maxId.regenExpiryHint")}</small>
            </span>
            <input
              type="number"
              min="1"
              max="3650"
              inputmode="numeric"
              value={days()}
              onInput={(event) => setDays(event.currentTarget.value)}
              disabled={props.request.busy}
            />
          </label>
        </Show>
        <max-modal-actions class="exec-approval-actions max-id-owner-enter">
          <button
            type="button"
            class="btn"
            disabled={props.request.busy}
            onClick={() => props.onDecide(props.request.id, false)}
          >
            {t(props.request.member ? "maxId.approvalMemberDeny" : "maxId.approvalDeny")}
          </button>
          <button
            type="button"
            class="btn primary"
            disabled={
              props.request.busy ||
              !props.request.code ||
              !valid() ||
              (Boolean(props.request.member) && comparedCode() !== props.request.code)
            }
            onClick={() => {
              const duration = expiry();
              props.onDecide(
                props.request.id,
                true,
                duration === null ? null : Math.floor(Date.now() / 1000) + duration * 86400,
                comparedCode(),
              );
            }}
          >
            {t(
              props.request.member
                ? "maxId.approvalMemberApprove"
                : "maxId.approvalApprove",
            )}
          </button>
        </max-modal-actions>
      </Show>
      <Show when={props.request.uncertain}>
        <max-modal-actions class="exec-approval-actions max-id-owner-enter">
          <Show
            when={props.request.memberDevice}
            fallback={
              <button type="button" class="btn primary" onClick={() => props.onDevices()}>
                {t("maxId.yourDevices")}
              </button>
            }
          >
            {(device) => (
              <a
                class="btn primary"
                href={accessPageHref(resolveControlUiPaths(window.location.pathname)[0], {
                  member: device().accountId,
                  device: device().peerKey,
                })}
                onClick={(event) => {
                  if (shouldHandleNavigationClick(event)) {
                    props.onClose();
                  }
                }}
              >
                {t("maxId.approvalMemberDevices")}
              </a>
            )}
          </Show>
        </max-modal-actions>
      </Show>
    </section>
  );
}

export function showOwnerApprovalDialog(params: {
  client: GatewayBrowserClient;
  onDevices: () => void;
}): Promise<void> {
  const owner = ownerApprovalFor(params.client);
  const lifetime = { signal: openAuroIdFeatureSignal(), value: undefined };
  return withPromiseModalHost<void>(lifetime, (modal) => {
    modal.render(() => {
      const motion = createOwnerDialogMotion();
      const projection = owner ? projectOwner(owner, (value) => value.read()) : null;
      const decide = async (...args: Parameters<OwnerApproval["decide"]>) => {
        const outcome = await owner?.decide(...args);
        if (!outcome || modal.settled) {
          return;
        }
        const [, approve] = args;
        const message = !approve
          ? t("maxId.approvalDenyUnconfirmed")
          : outcome.uncertain
            ? outcome.member
              ? t("maxId.approvalMemberUncertain", { member: outcome.member.name })
              : t("maxId.error_approval")
            : openAuroIdUiError(outcome.error, "approval").message;
        showToast({ severity: "error", message });
      };
      return (
        <max-modal-dialog
          class="max-id-owner-dialog max-id-owner-dialog--approval"
          label={t("maxId.approveNewDevice")}
          onModal-cancel={() => modal.finish(undefined)}
        >
          <div ref={motion.card} class="exec-approval-card max-id-devices">
            <h2 class="max-id-devices__title">
              <Show when={projection?.read().hostname} fallback={t("maxId.approveNewDevice")}>
                {(hostname) =>
                  t("maxId.approveNewDeviceFor", { auro: auroNameFromHostname(hostname()) })
                }
              </Show>
            </h2>
            <IconButton
              class="max-id-devices__close"
              icon="x"
              label={t("common.close")}
              tooltip={false}
              onClick={() => modal.finish(undefined)}
            />
            <Show when={!owner}>
              <p class="callout info max-id-owner-enter">
                {t("maxId.approvalRequiresKey")}
              </p>
            </Show>
            <Show when={projection?.read().error}>
              {(message) => (
                <div class="max-id-devices__error max-id-owner-enter" role="alert">
                  <MaxIdErrorMessage error={openAuroIdUiError(message(), "approvalRead")} />
                  <Show when={!projection?.read().requests.some((request) => request.uncertain)}>
                    <max-modal-actions class="exec-approval-actions">
                      <button type="button" class="btn primary" onClick={() => owner?.retry()}>
                        {t("common.retry")}
                      </button>
                    </max-modal-actions>
                  </Show>
                </div>
              )}
            </Show>
            <Show
              when={owner && !projection?.read().error && projection?.read().requests.length === 0}
            >
              <p class="max-id-devices__description max-id-approval__empty max-id-owner-enter">
                {t("maxId.approvalEmpty")}
              </p>
            </Show>
            <For each={projection?.read().requests ?? []} keyed={(request) => request.id}>
              {(request) => (
                <ApprovalRow
                  request={request()}
                  auro={
                    auroNameFromHostname(projection?.read().hostname ?? "") ||
                    t("maxId.yourAuro")
                  }
                  onDecide={(...args) => void decide(...args)}
                  onClose={() => modal.finish(undefined)}
                  onDevices={() => {
                    modal.finish(undefined);
                    params.onDevices();
                  }}
                />
              )}
            </For>
          </div>
        </max-modal-dialog>
      );
    });
  });
}
