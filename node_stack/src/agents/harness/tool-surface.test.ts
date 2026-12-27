import { expect, it } from "vitest";
import {
  agentHarnessBuildsMaxTools,
  agentHarnessExposesMaxTools,
} from "./tool-surface.js";

it.each([
  { harness: "max", builds: false, exposes: true },
  { harness: "codex", builds: true, exposes: true },
  { harness: "copilot", builds: true, exposes: true },
  { harness: "custom", builds: false, exposes: false },
])("identifies the $harness tool surface", ({ harness, builds, exposes }) => {
  expect(agentHarnessBuildsMaxTools(harness)).toBe(builds);
  expect(agentHarnessExposesMaxTools(harness)).toBe(exposes);
});
