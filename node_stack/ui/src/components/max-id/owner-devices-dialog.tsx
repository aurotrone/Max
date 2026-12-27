import "./owner-devices-dialog.css";
import { createMemo, createSignal, createUniqueId, For, onSettled, Show } from "solid-js";
import {
  displayFingerprint,
  fingerprint,
} from "../../../../packages/max-id-protocol/src/index.ts";
import type { GatewayBrowserClient } from "../../api/gateway.ts";
import { registerMaxIdDialogsEnglish } from "../../i18n/locales/en-max-id-dialogs.ts";
import { registerMaxIdEnglish } from "../../i18n/locales/en-max-id.ts";
import { openAuroIdFeatureSignal } from "../../lib/max-id/feature-lifetime.ts";
import {
  approverOf,
  devicesApprovedBy,
  signOwnerDeviceRevocation,
  thisOwnerDevice,
} from "../../lib/max-id/owner-devices.ts";
import type {
  MaxIdStatusResult,
  MaxIdOwnerDevice,
  MaxIdPeopleLink,
} from "../../lib/max-id/types.ts";
import { openAuroIdUiError, type MaxIdUiError } from "../../lib/max-id/ui-error.ts";
import { getLocale, registerEnglishCatalog, t } from "../../lib/reactive/i18n.ts";
import { showToast } from "../../lib/toast.ts";
import { withPromiseModalHost } from "../promise-modal-host.ts";
import { IconButton } from "../solid/icon-button.tsx";
import { Icon } from "../solid/icon.tsx";
import { MaxIdErrorMessage } from "./error-message.tsx";
import { showOwnerApprovalDialog } from "./owner-approval-dialog.tsx";
import { createOwnerDialogMotion } from "./owner-dialog-motion.ts";

registerEnglishCatalog(registerMaxIdDialogsEnglish);
registerEnglishCatalog(registerMaxIdEnglish);

type Link = MaxIdPeopleLink;

async function readLink(client: GatewayBrowserClient): Promise<Link> {
  return (await client.request<{ link: Link }>("maxId.people", {})).link;
}

async function ownerFingerprint(link: Link): Promise<string | null> {
  try {
    // SAFETY: fingerprint rejects a malformed key, which the catch below turns into null.
    return link.rootPub ? displayFingerprint(await fingerprint(link.rootPub as never)) : null;
  } catch {
    return null;
  }
}

function DeviceRow(props: {
  device: MaxIdOwnerDevice;
  isThisBrowser: boolean;
  approver: ReturnType<typeof approverOf>;
  approved: MaxIdOwnerDevice[];
  canRevoke: boolean;
  busy: boolean;
  confirming: boolean;
  morph: (element: HTMLElement) => void;
  registerElement: (element: HTMLDivElement) => () => void;
  onConfirm: (confirming: boolean) => void;
  onRevoke: () => void;
}) {
  let rowElement: HTMLDivElement | undefined;
  onSettled(() => props.registerElement(rowElement!));
  const explanation = createMemo(() => {
    const message =
      props.approved.length > 0
        ? t("maxId.revokeCascade", {
            device: props.device.label,
            devices: props.approved.map((device) => device.label).join(", "),
          })
        : t("maxId.revokeOne", { device: props.device.label });
    const sentences = [
      ...new Intl.Segmenter(getLocale(), { granularity: "sentence" }).segment(message),
    ];
    const recoveryStart = sentences.at(-1)?.index ?? 0;
    const node = props.device.nodePeerKey
      ? [t("maxId.revokeNode", { device: props.device.label })]
      : [];
    return recoveryStart
      ? [message.slice(0, recoveryStart), ...node, message.slice(recoveryStart)]
      : [message, ...node];
  });
  return (
    <div
      ref={(element) => {
        rowElement = element;
        props.morph(element);
      }}
      role="listitem"
      class={[
        "row max-id-devices__row",
        { "max-id-devices__row--confirming": props.confirming },
      ]}
    >
      <div class="stack max-id-devices__text">
        <strong class="max-id-devices__label">
          <span class="max-id-devices__name" title={props.device.label}>
            {props.device.label}
          </span>
        </strong>
        <div class="muted max-id-devices__hint">
          {props.device.peerKeys.length > 0
            ? t("maxId.deviceRemote")
            : t("maxId.deviceLocal")}
          {" · "}
          {props.approver.kind === "kit"
            ? t("maxId.approvedByKit")
            : props.approver.kind === "device"
              ? t("maxId.approvedByDevice", { device: props.approver.label })
              : t("maxId.approvedByRemoved")}
        </div>
      </div>
      <Show when={props.device.nodePeerKey}>
        <span class="chip">{t("maxId.runsTools")}</span>
      </Show>
      <Show when={props.isThisBrowser}>
        <span class="chip">{t("maxId.thisBrowser")}</span>
      </Show>
      <Show when={props.canRevoke && !props.isThisBrowser}>
        <Show
          when={props.confirming}
          fallback={
            <button
              type="button"
              class="max-id-devices__revoke"
              disabled={props.busy}
              onClick={() => props.onConfirm(true)}
            >
              {t("maxId.revoke")}
            </button>
          }
        >
          <div class="max-id-devices__confirmation max-id-owner-enter">
            <div role="note">
              <For each={explanation()}>{(sentence) => <p>{sentence}</p>}</For>
            </div>
            <max-modal-actions>
              <button
                type="button"
                class="btn btn--sm"
                disabled={props.busy}
                onClick={() => props.onConfirm(false)}
              >
                {t("common.cancel")}
              </button>
              <button
                type="button"
                class="btn btn--sm danger max-id-devices__confirm-revoke"
                disabled={props.busy}
                onClick={() => props.onRevoke()}
              >
                {t("maxId.revokeConfirm", { device: props.device.label })}
              </button>
            </max-modal-actions>
          </div>
        </Show>
      </Show>
    </div>
  );
}

export function showOwnerDevicesDialog(params: { client: GatewayBrowserClient }): Promise<void> {
  const lifetime = { signal: openAuroIdFeatureSignal(), value: undefined };
  return withPromiseModalHost<void>(lifetime, (modal) => {
    modal.render(() => {
      const [link, setLink] = createSignal<Link | null>(null);
      const [ownPub, setOwnPub] = createSignal<string | null>(null);
      const [ownerFp, setOwnerFp] = createSignal<string | null>(null);
      const [localOperator, setLocalOperator] = createSignal(false);
      const [remoteOwner, setRemoteOwner] = createSignal(false);
      const [busy, setBusy] = createSignal(false);
      const [confirming, setConfirming] = createSignal<string | null>(null);
      const [securityOpen, setSecurityOpen] = createSignal(false);
      const securityId = createUniqueId();
      const [error, setError] = createSignal<MaxIdUiError | null>(null);
      const motion = createOwnerDialogMotion();
      const rowElements = new Map<string, HTMLDivElement>();
      let revocationPending = false;
      const refresh = async () => {
        try {
          const [next, status] = await Promise.all([
            readLink(params.client),
            params.client.request<MaxIdStatusResult>("maxId.status", {}),
          ]);
          setLocalOperator(status.channel === "local_operator" && next.linked);
          setRemoteOwner(status.channel === "tunnel" && status.owner === true && next.linked);
          setOwnPub((await thisOwnerDevice(next).catch(() => undefined))?.devicePub ?? null);
          setOwnerFp(await ownerFingerprint(next));
          if (revocationPending && !modal.settled) {
            const remaining = new Set(next.ownerDevices?.map((device) => device.devicePub));
            await motion.collapse(
              [...rowElements].filter(([key]) => !remaining.has(key)).map(([, row]) => row),
            );
          }
          setLink(next);
          if (!next.ownerDevices?.some((device) => device.devicePub === confirming())) {
            setConfirming(null);
          }
        } catch (failure) {
          setError(openAuroIdUiError(failure, "devices"));
        }
      };
      const revoke = async (device: MaxIdOwnerDevice) => {
        const current = link();
        if (!current || revocationPending) {
          return;
        }
        revocationPending = true;
        setBusy(true);
        setError(null);
        try {
          const statement = await signOwnerDeviceRevocation(current, device);
          await params.client.request("maxId.authority", { action: "submit", statement });
        } catch (failure) {
          if (!modal.settled) {
            showToast({ severity: "error", message: openAuroIdUiError(failure, "remove").message });
          }
        } finally {
          await refresh();
          revocationPending = false;
          setBusy(false);
        }
      };
      onSettled(() => {
        void refresh();
      });
      const devices = createMemo(() => {
        const current = ownPub();
        return (link()?.ownerDevices ?? []).toSorted(
          (a, b) => Number(b.devicePub === current) - Number(a.devicePub === current),
        );
      });
      return (
        <max-modal-dialog
          class="max-id-owner-dialog max-id-owner-dialog--devices"
          label={t("maxId.yourDevices")}
          description={t("maxId.yourDevicesBody")}
          onModal-cancel={() => modal.finish(undefined)}
        >
          <div ref={motion.card} class="exec-approval-card max-id-devices">
            <h2 class="exec-approval-title max-id-devices__title">
              {t("maxId.yourDevices")}
            </h2>
            <IconButton
              class="max-id-devices__close"
              icon="x"
              label={t("common.close")}
              tooltip={false}
              onClick={() => modal.finish(undefined)}
            />
            <p class="max-id-devices__description">{t("maxId.yourDevicesBody")}</p>
            <Show when={error()}>
              {(message) => (
                <div class="max-id-devices__error max-id-owner-enter" role="alert">
                  <MaxIdErrorMessage error={message()} />
                </div>
              )}
            </Show>
            <div
              class={[
                "list max-id-devices__list",
                { "max-id-owner-enter": devices().length > 0 },
              ]}
              role="list"
              tabindex={0}
              aria-label={t("maxId.yourDevices")}
            >
              <For each={devices()} keyed={(device) => device.devicePub}>
                {(device) => (
                  <DeviceRow
                    device={device()}
                    isThisBrowser={device().devicePub === ownPub()}
                    approver={approverOf(devices(), device())}
                    approved={
                      confirming() === device().devicePub
                        ? devicesApprovedBy(devices(), device())
                        : []
                    }
                    canRevoke={Boolean(ownPub())}
                    busy={busy()}
                    confirming={confirming() === device().devicePub}
                    morph={motion.section}
                    registerElement={(element) => {
                      const initialDevicePub = device().devicePub;
                      rowElements.set(initialDevicePub, element);
                      return () => {
                        rowElements.delete(initialDevicePub);
                      };
                    }}
                    onConfirm={(value) => setConfirming(value ? device().devicePub : null)}
                    onRevoke={() => void revoke(device())}
                  />
                )}
              </For>
            </div>
            <div
              ref={motion.section}
              id={securityId}
              class={["max-id-devices__kit", { "max-id-owner-enter": securityOpen() }]}
              hidden={!securityOpen()}
            >
              <Show when={ownerFp()}>
                {(fp) => (
                  <>
                    <dl>
                      <dt>{t("maxId.kitOwnerFingerprint")}</dt>
                      <dd>{fp()}</dd>
                    </dl>
                    <p>{t("maxId.recoveryKitLine")}</p>
                  </>
                )}
              </Show>
            </div>
            <div class="max-id-devices__footer max-id-owner-enter">
              <Show when={ownerFp()}>
                <button
                  type="button"
                  class="max-id-devices__security"
                  aria-expanded={securityOpen() ? "true" : "false"}
                  aria-controls={securityId}
                  onClick={() => setSecurityOpen((open) => !open)}
                >
                  {t("maxId.securityDetails")}
                  <Icon name="chevronDown" />
                </button>
              </Show>
              <Show when={remoteOwner()}>
                <max-modal-actions>
                  <a class="btn primary" href="/_loader/?stay=1&view=approve">
                    {t("maxId.approveNewDevice")}
                  </a>
                </max-modal-actions>
              </Show>
              <Show when={localOperator() && ownPub()}>
                <max-modal-actions>
                  <button
                    type="button"
                    class="btn primary"
                    onClick={() => {
                      modal.finish(undefined);
                      void showOwnerApprovalDialog({
                        client: params.client,
                        onDevices: () => void showOwnerDevicesDialog(params),
                      });
                    }}
                  >
                    {t("maxId.approveNewDevice")}
                  </button>
                </max-modal-actions>
              </Show>
            </div>
          </div>
        </max-modal-dialog>
      );
    });
  });
}
