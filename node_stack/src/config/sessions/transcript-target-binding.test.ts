import path from "node:path";
import { expect, it } from "vitest";
import { captureSessionTranscriptStorageEnvironment } from "./transcript-target-binding.js";

it("preserves the selected profile when capturing default storage routing", () => {
  const home = path.resolve("synthetic-profile-home");
  expect(
    captureSessionTranscriptStorageEnvironment({
      HOME: home,
      MAX_HOME: home,
      MAX_PROFILE: "named-profile",
    }),
  ).toEqual({ MAX_STATE_DIR: path.join(home, ".max-named-profile") });
});

it.each([
  ["linux", "MAX_STATE_DIR"],
  ["win32", "MAX_STATE_DIR"],
  ["win32", "max_state_dir"],
] as const)("captures storage facts without reading unrelated values (%s, %s)", (platform, key) => {
  const stateDir = path.resolve("synthetic-state");
  const source: NodeJS.ProcessEnv = {
    max_state_dir: path.resolve("decoy-state"),
    [key]: stateDir,
    Max_Supervisor_Mode: "external",
  };
  Object.defineProperty(source, "UNRELATED_VALUE", {
    enumerable: true,
    get() {
      throw new Error("Storage capture must not read unrelated environment values");
    },
  });
  const descriptor = Object.getOwnPropertyDescriptor(process, "platform")!;
  Object.defineProperty(process, "platform", { value: platform });
  try {
    expect(structuredClone(captureSessionTranscriptStorageEnvironment(source))).toEqual({
      MAX_STATE_DIR: stateDir,
      ...(platform === "win32" ? { MAX_SUPERVISOR_MODE: "external" } : {}),
    });
  } finally {
    Object.defineProperty(process, "platform", descriptor);
  }
});
