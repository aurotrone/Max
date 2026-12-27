import { describe, expect, it } from "vitest";
import { resolveMaxIdClientChannel } from "./channel.js";

describe("Max ID client channel", () => {
  it("treats only handshake-attested direct loopback as the local operator", () => {
    expect(resolveMaxIdClientChannel({ internal: { isLocalClient: true } })).toBe(
      "local_operator",
    );
    expect(resolveMaxIdClientChannel({ internal: {} })).toBeUndefined();
    expect(resolveMaxIdClientChannel(undefined)).toBeUndefined();
  });

  it("never lets a relayed client act as the local operator", () => {
    expect(
      resolveMaxIdClientChannel({
        internal: { isLocalClient: true, maxIdPeerKey: `iroh:${"ab".repeat(32)}` },
      }),
    ).toBe("tunnel");
  });
});
