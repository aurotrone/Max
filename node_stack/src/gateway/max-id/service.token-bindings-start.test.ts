import { afterEach, describe, expect, it, vi } from "vitest";
import { createEnteredGate } from "../../agents/entered-gate.test-support.js";
import { createMaxIdAuthority } from "./authority.js";
import type { MaxIdAuthority } from "./authority.js";
import {
  checkDeviceTokenPeer,
  recordDeviceTokenPeer,
  setDeviceTokenBindingOwner,
  setDeviceTokenBindingsLoading,
} from "./device-token-binding.js";
import { linkedAuro, serviceFor, TEST_K_SRV } from "./max-id.test-support.js";
import { createMaxIdService } from "./service.js";
import {
  prepareMaxIdTunnelPrincipal,
  isMaxIdTunnelPrincipalCurrent,
  setMaxIdTunnelPrincipalLookup,
  setMaxIdTunnelPrincipalResolver,
} from "./tunnel-principal.js";

const tunnel = vi.hoisted(() => ({ started: undefined as (() => Promise<void>) | undefined }));
// mock-isolation: the native tunnel child stays out of these service lifecycle tests.
vi.mock("./tunnel-runtime.js", () => ({
  startTunnelRuntime: async (params: { settings: unknown }) => {
    await tunnel.started?.();
    return {
      settings: params.settings,
      supervisor: { status: () => ({ state: "running", endpointKey: TEST_K_SRV }) },
      pushMembership: vi.fn(),
      stop: async () => {},
    };
  },
}));

afterEach(() => {
  tunnel.started = undefined;
  setMaxIdTunnelPrincipalLookup(undefined);
  setMaxIdTunnelPrincipalResolver(undefined);
  setDeviceTokenBindingOwner(undefined);
  setDeviceTokenBindingsLoading(Promise.resolve());
});

const ordinary = (deviceId: string) =>
  checkDeviceTokenPeer({ deviceId, role: "operator", peerKey: undefined });

describe("saved device-token bindings at Gateway start", () => {
  it("keep a tunnel-issued token refused on ordinary ingress after a restart with the switch off", async () => {
    const auro = await linkedAuro();
    await auro.authority.bindToken("browser-a", "operator", auro.w1);
    const { service, log } = serviceFor(auro.authority, { enabled: false });
    void service.loadTokenBindings();
    await service.reconcileRuntimePolicy();
    expect(service.status()).toEqual({ state: "off" });
    expect(await ordinary("browser-a")).toEqual({
      ok: false,
      reason: "device-token-peer-mismatch",
    });
    expect(log.warn).toHaveBeenCalledWith(expect.stringContaining("refused device token"));
    expect(await ordinary("laptop")).toEqual({ ok: true });
  });

  it("make a check that arrives before the read finishes wait for it", async () => {
    const auro = await linkedAuro();
    await auro.authority.bindToken("browser-a", "operator", auro.w1);
    let release = () => {};
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const service = createMaxIdService({
      getConfig: () => ({ enabled: false }),
      getStateDir: () => auro.stateDir,
      getGatewayServer: () => undefined,
      log: { info: () => {}, warn: () => {} },
      createAuthority: async () => {
        await gate;
        return auro.authority;
      },
    });
    const loaded = service.loadTokenBindings();
    const early = ordinary("browser-a");
    release();
    await loaded;
    await expect(early).resolves.toMatchObject({ ok: false });
  });

  it("publish the writer before the tunnel can issue a device token", async () => {
    const auro = await linkedAuro();
    const { service } = serviceFor(auro.authority, {
      enabled: true,
      relayUrl: "https://relay.test/",
    });
    await service.loadTokenBindings();
    tunnel.started = () =>
      recordDeviceTokenPeer({ deviceId: "early-phone", role: "operator", peerKey: auro.w1 });
    try {
      await service.reconcileRuntimePolicy();
      expect(service.status()).toMatchObject({ state: "on", tunnel: { state: "running" } });
      expect(auro.authority.tokenBinding("early-phone", "operator")).toBe(auro.w1);
      expect(await ordinary("early-phone")).toMatchObject({ ok: false });
    } finally {
      await service.stop();
    }
  });

  it("publish nothing when the auro record holds no bindings", async () => {
    const auro = await linkedAuro();
    const { service } = serviceFor(auro.authority, { enabled: false });
    await service.loadTokenBindings();
    await auro.authority.bindToken("browser-a", "operator", auro.w1);
    expect(await ordinary("browser-a")).toEqual({ ok: true });
  });

  it("refuse every device token when the auro record cannot be read", async () => {
    const unreadable = {
      load: async () => {
        throw new Error("state database is locked");
      },
    } as unknown as MaxIdAuthority;
    const { service, log } = serviceFor(unreadable, { enabled: false });
    await service.loadTokenBindings();
    expect(await ordinary("laptop")).toEqual({
      ok: false,
      reason: "device-token-bindings-unreadable",
    });
    expect(log.warn).toHaveBeenCalledWith(
      expect.stringContaining("could not read device-token bindings"),
    );
  });
});

it("hydrates recovery authority locally before tunnel startup and keeps it through an unconfigured relay", async () => {
  const auro = await linkedAuro();
  const principal = (await auro.authority.resolvePeer(auro.w1))!;
  const before = structuredClone((await auro.authority.load())?.authority);
  const enteredGate = createEnteredGate();
  const service = createMaxIdService({
    getConfig: () => ({ enabled: true }),
    getStateDir: () => auro.stateDir,
    getGatewayServer: () => {
      throw new Error("recovery must not start a tunnel");
    },
    log: { info: () => {}, warn: () => {} },
    createAuthority: async () => {
      await enteredGate.hold();
      return auro.authority;
    },
  });
  try {
    const pending = prepareMaxIdTunnelPrincipal(principal);
    await enteredGate.entered;
    expect(isMaxIdTunnelPrincipalCurrent(principal)).toBe(false);
    enteredGate.release();
    await pending;
    await service.reconcileRuntimePolicy();
    expect(service.status()).toMatchObject({ state: "unconfigured" });
    expect(isMaxIdTunnelPrincipalCurrent(principal)).toBe(true);
    expect((await auro.authority.load())?.authority).toEqual(before);
  } finally {
    enteredGate.release();
    await service.stop();
  }
  await expect(prepareMaxIdTunnelPrincipal(principal)).rejects.toThrow();
});

it("makes concurrent source recovery join the same pending authority load", async () => {
  const auro = await linkedAuro();
  const principal = (await auro.authority.resolvePeer(auro.w1))!;
  const owner = createMaxIdAuthority(auro.store);
  const load = owner.load;
  const enteredGate = createEnteredGate();
  vi.spyOn(owner, "load").mockImplementation(async () => {
    await enteredGate.hold();
    return await load();
  });
  const service = createMaxIdService({
    getConfig: () => ({ enabled: true }),
    getStateDir: () => auro.stateDir,
    getGatewayServer: () => undefined,
    log: { info: () => {}, warn: () => {} },
    createAuthority: async () => owner,
  });
  const first = prepareMaxIdTunnelPrincipal(principal);
  const pending = [first];
  try {
    await enteredGate.entered;
    const second = prepareMaxIdTunnelPrincipal(principal);
    pending.push(second);
    const joined = Promise.all(pending);
    void joined.catch(() => {});
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
    enteredGate.release();
    await joined;
  } finally {
    enteredGate.release();
    await Promise.allSettled(pending);
    await service.stop();
  }
});

it("keeps a stopped Gateway from observing or publishing after a late cold load", async () => {
  const auro = await linkedAuro();
  await auro.authority.bindToken("browser-a", "operator", auro.w1);
  const principal = (await auro.authority.resolvePeer(auro.w1))!;
  const owner = createMaxIdAuthority(auro.store);
  const observe = vi.spyOn(owner, "onPeopleChanged");
  const expiry = vi.spyOn(owner, "nextOwnerExpiry");
  const enteredGate = createEnteredGate();
  const service = createMaxIdService({
    getConfig: () => ({ enabled: true }),
    getStateDir: () => auro.stateDir,
    getGatewayServer: () => undefined,
    log: { info: () => {}, warn: () => {} },
    createAuthority: async () => {
      await enteredGate.hold();
      return owner;
    },
  });
  const late = [prepareMaxIdTunnelPrincipal(principal), service.loadTokenBindings()];
  await enteredGate.entered;
  await service.stop();
  enteredGate.release();
  await Promise.allSettled(late);
  await service.reconcileRuntimePolicy();
  expect(observe).not.toHaveBeenCalled();
  expect(expiry).not.toHaveBeenCalled();
  expect(isMaxIdTunnelPrincipalCurrent(principal)).toBe(false);
  expect(await ordinary("browser-a")).toEqual({ ok: true });
  expect(service.status()).toEqual({ state: "off" });
});
