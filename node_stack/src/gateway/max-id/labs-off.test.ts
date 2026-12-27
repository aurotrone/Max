import { describe, expect, it } from "vitest";
import type { GatewayMaxIdConfig } from "../../config/types.gateway.js";
import { maxIdHandlers } from "../server-methods/max-id.js";
import type { GatewayRequestHandlerOptions } from "../server-methods/types.js";
import { linkedAuro, serviceFor } from "./max-id.test-support.js";

const loopback = { internal: { isLocalClient: true } };

describe.each<[string, GatewayMaxIdConfig | undefined]>([
  ["absent", undefined],
  ["explicitly off", { enabled: false }],
])("Max ID methods with the Labs switch %s", (_label, config) => {
  it("refuses people and every authority action and reports no link", async () => {
    const auro = await linkedAuro();
    const { service } = serviceFor(auro.authority, config ?? {});
    const call = async (method: string, params: Record<string, unknown> = {}) => {
      let response: { ok: boolean; payload?: Record<string, unknown> } | undefined;
      await maxIdHandlers[method]!({
        params,
        client: loopback,
        respond: (ok: boolean, payload?: Record<string, unknown>) => {
          response = { ok, payload };
        },
        context: {
          maxIdService: service,
          getRuntimeConfig: () => ({ gateway: { maxId: config } }),
        },
      } as unknown as GatewayRequestHandlerOptions);
      return response!;
    };

    for (const action of ["check_name", "prepare", "commit", "publish", "submit", "device_mail"]) {
      expect((await call("maxId.authority", { action })).ok, action).toBe(false);
    }
    expect((await call("maxId.people")).ok).toBe(false);
    for (const action of ["device_begin", "device_poll"]) {
      expect((await call("maxId.account", { action })).ok, action).toBe(false);
    }
    expect((await call("maxId.status")).payload).toMatchObject({
      status: { state: "off" },
      link: { linked: false },
      owner: false,
    });
  });
});
