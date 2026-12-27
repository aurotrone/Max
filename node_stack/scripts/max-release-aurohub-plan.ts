#!/usr/bin/env -S node --import tsx
import { pathToFileURL } from "node:url";
import {
  buildMaxReleaseAuroHubPlan,
  parseMaxReleaseAuroHubPlanArgs,
} from "./lib/max-release-aurohub-plan.ts";

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const args = parseMaxReleaseAuroHubPlanArgs(process.argv.slice(2));
  const plan = await buildMaxReleaseAuroHubPlan(args);
  console.log(JSON.stringify(plan, null, 2));
}
