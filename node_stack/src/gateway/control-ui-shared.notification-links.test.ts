import { afterEach, describe, expect, it } from "vitest";
import type { MaxConfig } from "../config/types.max.js";
import { resolveControlUiWebPushUrl, resolveNotificationLinkUrl } from "./control-ui-shared.js";
import { setMaxIdLinkOriginResolver } from "./max-id/auro-origin.js";

const PATHS = [
  "chat/research/thread%2E1",
  "ask/q1",
  "approve/exec%3Aa1",
  "automations?job=nightly&run=r1",
  "?maxId=approve-browser",
  "?maxId=move-keys",
  "access?member=member&device=iroh%3Apeer",
];
const publicOrigin = { gateway: { publicOrigin: "https://gateway.tailnet.example" } };

afterEach(() => setMaxIdLinkOriginResolver(undefined));

describe("notification link origin", () => {
  it.each(PATHS)("uses the auro's Max ID origin while remote access serves it: %s", (path) => {
    setMaxIdLinkOriginResolver(() => "https://studio-k7x2q.auros.example");
    expect(resolveNotificationLinkUrl(publicOrigin as MaxConfig, path)).toBe(
      `https://studio-k7x2q.auros.example/${path}`,
    );
  });

  it("keeps the Gateway's Control UI base path, which the loader forwards unchanged", () => {
    setMaxIdLinkOriginResolver(() => "https://studio-k7x2q.auros.example");
    const cfg = { gateway: { controlUi: { basePath: "/operator/" } } } as MaxConfig;
    expect(resolveNotificationLinkUrl(cfg, "ask/q1")).toBe(
      "https://studio-k7x2q.auros.example/operator/ask/q1",
    );
  });

  it.each(PATHS)(
    "falls back to gateway.publicOrigin when remote access is not serving: %s",
    (path) => {
      setMaxIdLinkOriginResolver(() => undefined);
      expect(resolveNotificationLinkUrl(publicOrigin as MaxConfig, path)).toBe(
        `https://gateway.tailnet.example/${path}`,
      );
    },
  );

  it("has no link without either origin", () => {
    expect(resolveNotificationLinkUrl({} as MaxConfig, "ask/q1")).toBeUndefined();
  });

  it("opens Web Push in the subscribing browser; loader browsers get no Gateway handoff", () => {
    const cfg = publicOrigin as MaxConfig;
    expect(resolveControlUiWebPushUrl(cfg, "ask/q1")).toBe(
      "ask/q1#gatewayUrl=wss%3A%2F%2Fgateway.tailnet.example",
    );
    expect(resolveControlUiWebPushUrl(cfg, "ask/q1", true)).toBe("ask/q1");
  });
});
