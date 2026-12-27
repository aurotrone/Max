import type { GatewayBrowserClient } from "../../api/gateway.ts";
import type { ApplicationGateway } from "../../app/gateway.ts";
import { retryControlUiImport } from "../../app/stale-chunk-reload.ts";
import { registerMaxIdEnglish } from "../../i18n/locales/en-max-id.ts";
import { copyToClipboard } from "../../lib/clipboard.ts";
import { openExternalUrlSafe } from "../../lib/open-external-url.ts";
import {
  openAuroIdAccount,
  signInWithMaxId,
  signOutOfMaxId,
} from "../../lib/max-id/account.ts";
import { usesMembership } from "../../lib/max-id/membership.ts";
import { signOutOfRemoteMaxId } from "../../lib/max-id/remote-sign-out.ts";
import type {
  MaxIdPublication,
  MaxIdSignedIn,
  MaxIdStatusResult,
} from "../../lib/max-id/types.ts";
import { openAuroIdUiError, type MaxIdErrorContext } from "../../lib/max-id/ui-error.ts";
import { registerEnglishCatalog, t } from "../../lib/reactive/i18n.ts";
import { showToast } from "../../lib/toast.ts";
import { accessPageHref } from "../../pages/access/access-location.ts";
import { renderSidebarMenuAction } from "../app-sidebar-dropdown.tsx";
import { showConfirmDialog } from "../confirm-dialog.ts";
import { Icon, type IconName } from "../solid/icon.tsx";
import type { MenuEntry } from "../solid/menu.tsx";
import { StrokeIcon } from "../solid/stroke-icon.tsx";
import { auroNameFromHostname } from "./auro-name.ts";

registerEnglishCatalog(registerMaxIdEnglish);
const VALUE_PREFIX = "max-id:";
const SIGN_IN = `${VALUE_PREFIX}sign-in`;
const MAKE_REACHABLE = `${VALUE_PREFIX}make-reachable`;
const APPROVE_DEVICE = `${VALUE_PREFIX}approve-device`;
const ENROLL = `${VALUE_PREFIX}enroll`;
const DEVICES = `${VALUE_PREFIX}devices`;
const SIGN_OUT = `${VALUE_PREFIX}sign-out`;
const COPY_LINK = `${VALUE_PREFIX}copy-link`;
const MOVE_KEYS = `${VALUE_PREFIX}move-keys`;
const PUBLISH_KEYS = `${VALUE_PREFIX}publish-keys`;
const RESET = `${VALUE_PREFIX}reset`;
const UNLINK = `${VALUE_PREFIX}unlink`;

export function openAuroIdMenuIdentity(status: MaxIdStatusResult) {
  const identity = status.connection;
  if (status.channel === "tunnel") {
    if (identity?.kind === "member") {
      const role =
        identity.role === "operator"
          ? t("maxId.roleOperator")
          : identity.role === "viewer"
            ? t("maxId.roleViewer")
            : identity.role;
      return {
        name: identity.email || t("maxId.accountFallback"),
        detail: t("maxId.memberRoleOnAuro", {
          role,
          auro: status.link.hostname
            ? auroNameFromHostname(status.link.hostname)
            : t("maxId.thisAuro"),
        }),
      };
    }
    if (identity?.kind !== "owner") {
      return { name: t("maxId.accountFallback"), detail: t("maxId.encryptedConnection") };
    }
    const email = identity.accountEmail;
    const name = identity.accountName;
    return {
      name: name || email || t("maxId.accountFallback"),
      detail: email ? `${email} · ${t("maxId.ownerRole")}` : t("maxId.ownerRole"),
    };
  }
  const account = openAuroIdAccount();
  if (status.accountSignIn === "device") {
    return account
      ? {
          name: account.name || account.email || t("maxId.accountFallback"),
          detail: account.email
            ? `${account.email} · ${t("maxId.menuTitle")}`
            : t("maxId.menuTitle"),
        }
      : null;
  }
  if (account) {
    const email = identity?.kind === "local" ? identity.accountEmail : null;
    const name = identity?.kind === "local" ? identity.accountName : null;
    return {
      name: name || email || t("maxId.accountFallback"),
      detail: email ? `${email} · ${t("maxId.localOperator")}` : t("maxId.localOperator"),
    };
  }
  return { name: t("maxId.localOperator"), detail: t("maxId.thisComputer") };
}

function statusRow(
  id: string,
  label: string,
  icon: IconName,
  detail?: string | null,
  online?: boolean,
  attention?: boolean,
): MenuEntry {
  return {
    kind: "content",
    id: `max-id-${id}`,
    content: (
      <div
        class="sidebar-max-id__status"
        data-attention={attention ? "true" : undefined}
        role={attention ? "status" : undefined}
      >
        <span
          class="nav-item__icon"
          aria-hidden="true"
          style={{ color: attention ? "var(--warn)" : undefined }}
        >
          <Icon name={icon} />
        </span>
        <span class="sidebar-max-id__lines">
          <span>{label}</span>
          {detail ? <span class="sidebar-max-id__detail">{detail}</span> : undefined}
        </span>
        {online !== undefined ? (
          <span class="sidebar-max-id__pill" data-online={online ? "true" : "false"}>
            {t(online ? "maxId.online" : "maxId.offline")}
          </span>
        ) : undefined}
      </div>
    ),
  };
}

function makeReachableBlocker(status: MaxIdStatusResult): string | undefined {
  if (!status.remoteAccessSetup) {
    return t(
      status.accountSignIn === "device"
        ? "maxId.makeReachableAdminOnly"
        : "maxId.makeReachableLocalOnly",
    );
  }
  return status.services.loaderDomain ? undefined : t("maxId.needsLoaderDomain");
}

function keyAttentionEntries(
  status: MaxIdStatusResult,
  publication: MaxIdPublication | null | undefined,
): MenuEntry[] {
  const failed = publication?.state === "failed" ? publication.code : undefined;
  const refused = status.status.state === "keys_refused";
  const warning = refused
    ? "keys-refused"
    : failed === "binding_superseded"
      ? "binding-superseded"
      : failed === "needs_link_code"
        ? "needs-link-code"
        : null;
  if (!warning) {
    return [];
  }
  const label = refused
    ? status.status.reason === "key_mismatch"
      ? "keysMismatch"
      : "keysMissing"
    : failed === "binding_superseded"
      ? "bindingSuperseded"
      : "needsLinkCode";
  const detail = refused ? "keysRefusedDetail" : `${label}Detail`;
  const entries = [
    statusRow(
      warning,
      t(`maxId.${label}`),
      "alertTriangle",
      t(`maxId.${detail}`),
      undefined,
      true,
    ),
  ];
  if (warning === "needs-link-code") {
    entries.push(renderSidebarMenuAction(PUBLISH_KEYS, t("maxId.publishNewKeys"), "radio"));
  }
  return entries;
}

function standbyRow(status: MaxIdStatusResult): MenuEntry | null {
  if (status.status.state !== "standby" || (status.link.version === 2 && !status.link.linked)) {
    return null;
  }
  const reason = status.status.reason;
  const label =
    reason === "held_elsewhere"
      ? "standbyHeldElsewhere"
      : reason === "stale"
        ? "standbyStale"
        : reason === "unreachable"
          ? "standbyUnreachable"
          : undefined;
  const quiet = !label;
  return statusRow(
    "standby",
    t(`maxId.${label ?? "standbyChecking"}`),
    quiet ? "radio" : "alertTriangle",
    t(`maxId.${label ?? "standbyChecking"}Detail`, {
      hostname: status.status.hostname ?? status.link.hostname ?? t("maxId.thisAuro"),
    }),
    undefined,
    !quiet,
  );
}

function unlinkEntries(status: MaxIdStatusResult): MenuEntry[] {
  if (status.link.version === 2 && !status.link.accountUnlinkUrl) {
    return [];
  }
  const gatewayKeyRefused =
    status.status.state === "keys_refused" && status.status.key !== "endpoint";
  return status.channel === "local_operator" && status.link.linked && !gatewayKeyRefused
    ? [renderSidebarMenuAction(UNLINK, t("maxId.unlinkFromMaxId"), "circleX")]
    : [];
}

function isTunnelMember(status: MaxIdStatusResult): boolean {
  return status.channel === "tunnel" && status.connection?.kind === "member" && !status.owner;
}

export function openAuroIdMenuEntries(
  status: MaxIdStatusResult | null,
  publication?: MaxIdPublication | null,
  copied: () => boolean = () => false,
  canManageDevices = false,
): MenuEntry[] {
  if (!status || status.status.state === "off") {
    return [];
  }
  const reset =
    canManageDevices && status.channel === "local_operator"
      ? renderSidebarMenuAction(RESET, t("maxId.resetRemoteAccess"), "key")
      : null;
  const enrollment =
    canManageDevices && status.channel
      ? [renderSidebarMenuAction(ENROLL, t("maxId.approveAnotherDevice"), "plus")]
      : [];
  const membershipDevices =
    usesMembership(status.link) &&
    (isTunnelMember(status) ||
      (status.channel === "tunnel" && status.owner) ||
      (status.channel === "local_operator" && canManageDevices))
      ? [renderSidebarMenuAction(DEVICES, t("maxId.yourDevices"), "monitor")]
      : [];
  const standbyWarning = status.channel === "local_operator" ? standbyRow(status) : null;
  if (status.channel !== "tunnel" && !openAuroIdAccount()) {
    const blocker = !status.accountSignIn
      ? t("maxId.signInLocalOnly")
      : !status.services.clientId
        ? t("maxId.signInUnconfigured")
        : undefined;
    return [
      ...(standbyWarning
        ? [
            {
              kind: "group" as const,
              id: "max-id-standby",
              class: "sidebar-max-id__card",
              items: [standbyWarning],
            },
          ]
        : []),
      {
        id: SIGN_IN,
        label: t("maxId.signIn"),
        disabled: Boolean(blocker),
        render: (attributes) => (
          <button
            {...attributes}
            type="button"
            role="button"
            class="oc-menu-item sidebar-max-id__card sidebar-max-id__status sidebar-max-id__sign-in"
            aria-description={blocker}
            disabled={attributes["aria-disabled"] === "true"}
          >
            <span class="nav-item__icon" aria-hidden="true">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <path d="m10 17 5-5-5-5M15 12H3M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
              </svg>
            </span>
            <span class="sidebar-max-id__lines">
              <span>{t("maxId.signIn")}</span>
              {blocker ? <span class="sidebar-max-id__detail">{blocker}</span> : undefined}
            </span>
            {!blocker ? (
              <span class="oc-menu-item__details">
                <Icon name="arrowRight" />
              </span>
            ) : undefined}
          </button>
        ),
      },
      ...enrollment,
      ...membershipDevices,
      ...(reset ? [reset] : []),
      ...unlinkEntries(status),
    ];
  }
  if (reset && !status.link.linked && !standbyWarning) {
    return [...enrollment, reset];
  }
  const card: MenuEntry[] = [];
  if (standbyWarning) {
    card.push(standbyWarning);
  } else if (status.channel === "tunnel") {
    const connection = status.connection;
    const detail =
      connection?.kind === "owner"
        ? t("maxId.thisDevice", {
            label: connection.deviceLabel || t("maxId.unnamedDevice"),
          })
        : connection?.kind === "member" && connection.invitedBy
          ? t("maxId.invitedBy", {
              owner:
                connection.invitedBy.name ||
                connection.invitedBy.email ||
                t("maxId.accountFallback"),
            })
          : null;
    card.push(statusRow("encrypted", t("maxId.encryptedConnection"), "lock", detail));
  } else if (status.link.linked && status.link.hostname && openAuroIdAccount()) {
    const local = status.channel === "local_operator";
    if (local && status.status.state !== "keys_refused") {
      card.push({
        id: COPY_LINK,
        label: t("maxId.copyRemoteLink"),
        closeOnSelect: false,
        class: "sidebar-max-id__card sidebar-max-id__linked",
        attributes: {
          "aria-description": status.link.hostname,
          get "data-copied"() {
            return copied() ? "true" : undefined;
          },
        },
        content: (
          <span class="sidebar-max-id__linked-content">
            <span class="nav-item__icon" aria-hidden="true">
              <Icon name="radio" />
            </span>
            <span class="sidebar-max-id__label">{t("maxId.remoteAccessOn")}</span>
            <span class="sidebar-max-id__trailing">
              <span
                class="sidebar-max-id__pill"
                data-online={status.status.tunnel?.relayOnline === true ? "true" : "false"}
              >
                {t(
                  status.status.tunnel?.relayOnline === true
                    ? "maxId.online"
                    : "maxId.offline",
                )}
              </span>
              <span class="sidebar-max-id__copy" aria-hidden="true">
                <span class="sidebar-max-id__copy-a">
                  <Icon name="copy" />
                </span>
                <span class="sidebar-max-id__copy-b">
                  <Icon name="check" />
                </span>
              </span>
            </span>
            <span class="sidebar-max-id__detail">{status.link.hostname}</span>
          </span>
        ),
      });
    } else {
      if (status.status.state !== "keys_refused") {
        card.push(
          statusRow(
            "reachable",
            t("maxId.remoteAccessOn"),
            "radio",
            status.link.hostname,
            status.status.tunnel?.relayOnline === true,
          ),
        );
      }
      if (local) {
        card.push(renderSidebarMenuAction(COPY_LINK, t("maxId.copyRemoteLink"), "link"));
      }
    }
  } else {
    const blocker = makeReachableBlocker(status);
    card.push(
      renderSidebarMenuAction(MAKE_REACHABLE, t("maxId.makeReachable"), "radio", {
        disabled: Boolean(blocker),
        title: blocker,
        details: <Icon name="arrowRight" />,
      }),
    );
  }
  const entries: MenuEntry[] = [
    {
      kind: "group",
      id: "max-id-card",
      class:
        status.channel === "local_operator" &&
        status.link.linked &&
        status.status.state !== "keys_refused" &&
        status.status.state !== "standby"
          ? undefined
          : "sidebar-max-id__card",
      items: card,
    },
    ...enrollment,
  ];
  if (reset || status.link.version === 2) {
    if (reset) {
      entries.push(reset);
    }
    entries.push(...unlinkEntries(status));
  } else if (status.channel === "local_operator" && status.link.linked && openAuroIdAccount()) {
    entries.push(...keyAttentionEntries(status, publication));
    entries.push(renderSidebarMenuAction(MOVE_KEYS, t("maxId.moveToNewKeys"), "key"));
    entries.push(...unlinkEntries(status));
  } else if (
    status.remoteAccessSetup === "personal_admin" &&
    status.link.linked &&
    openAuroIdAccount()
  ) {
    entries.push(...keyAttentionEntries(status, publication ?? status.publication));
  }
  if (usesMembership(status.link)) {
    entries.push(...membershipDevices);
  } else if (isTunnelMember(status)) {
    entries.push(
      renderSidebarMenuAction(APPROVE_DEVICE, t("maxId.approveNewDevice"), "plus"),
      renderSidebarMenuAction(DEVICES, t("maxId.yourDevices"), "monitor"),
    );
  } else if (
    status.owner &&
    status.link.version !== 2 &&
    status.link.linked &&
    (status.channel === "tunnel" || openAuroIdAccount())
  ) {
    entries.push(renderSidebarMenuAction(DEVICES, t("maxId.yourDevices"), "monitor"));
  }
  return entries;
}

export function openAuroIdSignOutEntries(status: MaxIdStatusResult | null): MenuEntry[] {
  if (!status || status.status.state === "off") {
    return [];
  }
  const available =
    status.channel === "tunnel"
      ? Boolean(navigator.serviceWorker?.controller)
      : Boolean(status.accountSignIn && openAuroIdAccount());
  return available
    ? [
        {
          id: SIGN_OUT,
          label: t("maxId.signOut"),
          class: "sidebar-customize-menu__item",
          icon: (
            <span class="nav-item__icon" aria-hidden="true">
              <StrokeIcon>
                <path d="m16 17 5-5-5-5M21 12H9M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              </StrokeIcon>
            </span>
          ),
          content: <span class="sidebar-customize-menu__text">{t("maxId.signOut")}</span>,
        },
      ]
    : [];
}

function openDialog(open: () => Promise<unknown>, context: MaxIdErrorContext = "open") {
  open().catch((error: unknown) =>
    showToast({
      severity: "error",
      message: openAuroIdUiError(error, context).message,
      durationMs: 12_000,
    }),
  );
}

function startMakeReachable(
  client: GatewayBrowserClient,
  loaderDomain: string,
  status: MaxIdStatusResult,
) {
  openDialog(async () =>
    (
      await retryControlUiImport(() => import("./make-reachable-dialog.tsx"))
    ).showMakeReachableDialog({
      client,
      loaderDomain,
      signedIn: openAuroIdAccount(),
      linkProfile: status.remoteAccessSetup === "personal_admin",
    }),
  );
}

function offerMakeReachable(
  client: GatewayBrowserClient,
  status: MaxIdStatusResult | null,
  account: string,
) {
  const loaderDomain = status?.services.loaderDomain;
  if (!status || status.link.linked || !loaderDomain || makeReachableBlocker(status)) {
    showToast({ severity: "success", message: t("maxId.signedIn", { account }) });
    return;
  }
  showToast({
    severity: "info",
    message: t("maxId.reachOffer", { account }),
    actionLabel: t("maxId.makeReachable"),
    onAction: () => startMakeReachable(client, loaderDomain, status),
    durationMs: 30_000,
  });
}

function localSignedIn(status: MaxIdStatusResult): MaxIdSignedIn | null {
  return status.channel === "local_operator" ? openAuroIdAccount() : null;
}

function setupSignedIn(status: MaxIdStatusResult): MaxIdSignedIn | null {
  return status.remoteAccessSetup ? openAuroIdAccount() : null;
}

export function selectMaxIdMenuValue(
  value: string,
  context: {
    status: MaxIdStatusResult | null;
    client: GatewayBrowserClient | null | undefined;
    basePath: string;
    deviceGateway?: ApplicationGateway;
    onKeysChanged?: () => void;
    onLinkCopied?: () => void;
  },
): boolean {
  if (!value.startsWith(VALUE_PREFIX) || !context.status || context.status.status.state === "off") {
    return false;
  }
  const { client, status } = context;
  if (value === ENROLL && client && context.deviceGateway) {
    const gateway = context.deviceGateway;
    const revision = gateway.connectionRevision;
    openDialog(async () => {
      const { showEnrollmentDialog } = await retryControlUiImport(
        () => import("./enrollment-dialog.tsx"),
      );
      await showEnrollmentDialog({ client, gateway, revision });
    });
  } else if (value === DEVICES && usesMembership(status.link)) {
    window.location.assign(accessPageHref(context.basePath));
  } else if ((value === APPROVE_DEVICE || value === DEVICES) && isTunnelMember(status)) {
    window.location.assign(
      `/_loader/?stay=1&view=${value === APPROVE_DEVICE ? "approve" : "devices"}`,
    );
  } else if (value === DEVICES && client && status.owner && status.link.version !== 2) {
    openDialog(async () =>
      (
        await retryControlUiImport(() => import("./owner-devices-dialog.tsx"))
      ).showOwnerDevicesDialog({ client }),
    );
  } else if (value === COPY_LINK && status?.channel === "local_operator" && status.link.hostname) {
    void copyToClipboard(`https://${status.link.hostname}`).then((copied) => {
      if (copied) {
        context.onLinkCopied?.();
      }
      showToast({
        severity: copied ? "success" : "error",
        message: t(copied ? "maxId.remoteLinkCopied" : "maxId.remoteLinkCopyFailed"),
      });
    });
  } else if (value === SIGN_OUT) {
    if (status?.channel === "tunnel") {
      openDialog(signOutOfRemoteMaxId, "signOut");
    } else {
      openDialog(async () => {
        const confirmed = await showConfirmDialog({
          title: t("maxId.signOut"),
          message: t("maxId.signOutReachability"),
          confirmLabel: t("maxId.signOut"),
        });
        if (confirmed) {
          signOutOfMaxId();
        }
      }, "signOut");
    }
  } else if (value === SIGN_IN && client && status.accountSignIn === "device") {
    openDialog(
      async () =>
        (
          await retryControlUiImport(() => import("./device-sign-in-dialog.tsx"))
        ).showDeviceSignInDialog({
          client,
          basePath: context.basePath,
        }),
      "signIn",
    );
  } else if (value === SIGN_IN && client && status.accountSignIn === "popup") {
    signInWithMaxId({ client, basePath: context.basePath }).then(
      (signedIn) =>
        offerMakeReachable(client, status, signedIn.email ?? t("maxId.accountFallback")),
      (error: unknown) =>
        showToast({
          severity: "error",
          message: openAuroIdUiError(error, "signIn").message,
          durationMs: 12_000,
        }),
    );
  } else if (value === MAKE_REACHABLE && client && status?.services.loaderDomain) {
    startMakeReachable(client, status.services.loaderDomain, status);
  } else if (
    value === RESET &&
    client &&
    status.channel === "local_operator" &&
    context.deviceGateway
  ) {
    const gateway = context.deviceGateway;
    const revision = gateway.connectionRevision;
    openDialog(async () => {
      const { showResetDialog } = await retryControlUiImport(() => import("./reset-dialog.tsx"));
      if (await showResetDialog({ client, gateway, revision })) {
        context.onKeysChanged?.();
      }
    });
  } else if (value === MOVE_KEYS && client && status.link.hostname) {
    const signedIn = localSignedIn(status);
    const hostname = status.link.hostname;
    if (signedIn) {
      openDialog(async () => {
        if (
          await (
            await retryControlUiImport(() => import("./move-keys-dialog.tsx"))
          ).showMoveKeysDialog({ client, signedIn, hostname })
        ) {
          context.onKeysChanged?.();
        }
      });
    }
  } else if (
    value === UNLINK &&
    client &&
    status.channel === "local_operator" &&
    status.link.linked &&
    status.link.hostname
  ) {
    if (status.link.version === 2) {
      if (status.link.accountUnlinkUrl) {
        openExternalUrlSafe(status.link.accountUnlinkUrl);
      }
      return true;
    }
    const hostname = status.link.hostname;
    openDialog(async () => {
      if (
        await (
          await retryControlUiImport(() => import("./unlink-dialog.tsx"))
        ).showUnlinkDialog({ client, hostname })
      ) {
        context.onKeysChanged?.();
      }
    });
  } else if (value === PUBLISH_KEYS && client) {
    const signedIn = setupSignedIn(status);
    if (signedIn) {
      openDialog(async () => {
        const { publishWithLinkCode } = await retryControlUiImport(
          () => import("../../lib/max-id/rebind.ts"),
        );
        const { publication } = await publishWithLinkCode(client, signedIn);
        if (publication?.state === "failed") {
          throw Object.assign(new Error("Max ID publication failed"), publication);
        }
        context.onKeysChanged?.();
        showToast({ severity: "success", message: t("maxId.newKeysPublished") });
      }, "linkCode");
    }
  }
  return true;
}
