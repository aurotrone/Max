import { createMemo, createSignal, onSettled, refresh } from "solid-js";
import type { GatewayEventListener } from "../../api/gateway.ts";
import { usesMembership } from "../../lib/max-id/membership.ts";
import type {
  MaxIdPeopleLink,
  MaxIdPublication,
  MaxIdStatusResult,
} from "../../lib/max-id/types.ts";
import { projectGateway } from "../../lib/reactive/application.ts";
import { useApplication } from "../../lib/reactive/context.ts";
import { createTimeout } from "../../lib/reactive/timers.ts";
import {
  renderSidebarIdentityMenu as SidebarIdentityMenu,
  type SidebarIdentityMenuParams,
} from "../app-sidebar-identity-menu.tsx";
import {
  openAuroIdMenuEntries,
  openAuroIdMenuIdentity,
  openAuroIdSignOutEntries,
  selectMaxIdMenuValue,
} from "./account-menu.tsx";

export function MaxIdIdentityMenu(props: SidebarIdentityMenuParams) {
  const context = useApplication();
  const gateway = projectGateway(context.gateway);
  const connection = createMemo(
    () => {
      const { snapshot, connectionRevision } = gateway.read();
      return snapshot.phase === "connected" && snapshot.client
        ? { client: snapshot.client, revision: connectionRevision }
        : null;
    },
    { equals: (a, b) => a?.client === b?.client && a?.revision === b?.revision },
  );
  const status = createMemo(
    async () =>
      connection()
        ?.client.request<MaxIdStatusResult>("maxId.status", {})
        .catch(() => null) ?? null,
    { loadingValue: null },
  );
  const deviceCapability = createMemo(() => {
    const owner = connection();
    const current = status();
    if (
      !owner ||
      !current?.channel ||
      current.link.rootPub ||
      (current.link.version === 2 && !current.link.linked) ||
      current.status.state === "off"
    ) {
      return null;
    }
    return createMemo(
      () =>
        current.channel === "local_operator"
          ? owner.client.request<{ state: string }>("maxId.reset", { action: "status" }).then(
              (result) => Boolean(result.state),
              () => false,
            )
          : owner.client.request<{ pending: unknown }>("maxId.enrollment.pending", {}).then(
              (result) => result.pending !== undefined,
              () => false,
            ),
      { loadingValue: false },
    );
  });
  const canManageDevices = () => deviceCapability()?.() ?? false;
  const publication = createMemo(() => {
    const owner = connection();
    const current = status();
    if (!owner || current?.channel !== "local_operator") {
      return null;
    }
    if (current.link.version === 2) {
      const refreshLink: GatewayEventListener = ({ event }) => {
        if (event === "maxId.people.changed") {
          void refresh(status);
        }
      };
      onSettled(() => context.gateway.subscribeEvents(refreshLink));
      return null;
    }
    if (!current.owner || !current.link.linked || usesMembership(current.link)) {
      return null;
    }
    const read = createMemo<MaxIdPublication | null>(
      (previous) =>
        owner.client
          .request<{ link: MaxIdPeopleLink }>("maxId.people", {})
          .then(({ link }) => link.publication ?? null)
          .catch(() => previous),
      { loadingValue: null },
    );
    const onGatewayEvent: GatewayEventListener = (event) => {
      if (event.event === "maxId.people.changed") {
        void refresh(read);
      }
    };
    onSettled(() => context.gateway.subscribeEvents(onGatewayEvent));
    return read;
  });
  const [copied, setCopied] = createSignal(false);
  const resetCopied = createTimeout(() => setCopied(false), 2200);
  const extension = createMemo(() => {
    const current = status();
    if (!current || current.status.state === "off") {
      return undefined;
    }
    return {
      identity: openAuroIdMenuIdentity(current),
      entries: openAuroIdMenuEntries(current, publication()?.(), copied, canManageDevices()),
      signOut: openAuroIdSignOutEntries(current),
      onSelect: (value: string) =>
        selectMaxIdMenuValue(value, {
          status: status(),
          deviceGateway: canManageDevices() ? context.gateway : undefined,
          client: context.gateway.snapshot.client,
          basePath: props.basePath,
          onLinkCopied: () => {
            setCopied(true);
            resetCopied.schedule();
          },
          onKeysChanged: () => context.sidebarAttention.refreshMaxId(),
        }),
    };
  });
  return <SidebarIdentityMenu {...props} extension={extension()} />;
}
