import { describe, expect, it } from "vitest";
import { listStaleMaxMatrixDevices } from "./device-health.js";

describe("matrix device health", () => {
  it("summarizes stale Max-managed devices separately from the current device", () => {
    const devices = [
      {
        deviceId: "du314Zpw3A",
        displayName: "Max Gateway",
        current: true,
      },
      {
        deviceId: "BritdXC6iL",
        displayName: "Max Gateway",
        current: false,
      },
      {
        deviceId: "G6NJU9cTgs",
        displayName: "Max Debug",
        current: false,
      },
      {
        deviceId: "phone123",
        displayName: "Element iPhone",
        current: false,
      },
      { deviceId: "unnamed", displayName: null, current: false },
    ];

    expect(listStaleMaxMatrixDevices(devices)).toEqual([devices[1], devices[2]]);
  });
});
