import { afterEach, expect, it } from "vitest";
import { readConfigFileSnapshot } from "../config/io.js";
import { writeMaxConfig } from "../config/test-helpers.js";
import { captureUpdateDoctorConfigWrites } from "../infra/update-doctor-result.js";
import { renderUpdateRunSummary } from "../infra/update-run-notice.js";
import type { UpdateRunRecord } from "../infra/update-run-record.js";
import { projectUpdateRunResultSteps } from "../infra/update-run-step.js";
import { closeMaxStateDatabaseForTest } from "../state/max-state-db.js";
import { withEnvAsync } from "../test-utils/env.js";
import {
  commitAutomaticHeartbeatRepair,
  prepareAutomaticHeartbeatRepair,
} from "./doctor-automatic-heartbeat-repair.js";
import { withDoctorConfigMaintenance } from "./doctor-config-flow.test-support.js";
import { withDoctorConfigPreflightHome } from "./doctor-config-preflight.test-support.js";

afterEach(() => closeMaxStateDatabaseForTest());

const aurosMove =
  "Moved gateway.controlUi.experimental.auros to gateway.controlUi.experimental.templates.";
const heartbeatMove =
  "Moved legacy heartbeat settings to Automations after verifying the converted automation data.";

it.each([false, true])(
  "records only the settings the automatic repair changed (heartbeat: %s)",
  (heartbeat) =>
    withDoctorConfigPreflightHome((home) =>
      withEnvAsync(
        {
          MAX_DISABLE_BUNDLED_PLUGINS: "1",
          MAX_UPDATE_IN_PROGRESS: "1",
          MAX_UPDATE_PARENT_SUPPORTS_DOCTOR_CONFIG_WRITE: "1",
        },
        async () => {
          const configPath = await writeMaxConfig(home, {
            agents: {
              ownership: "explicit",
              entries: { main: {} },
              ...(heartbeat
                ? { defaults: { heartbeat: { every: "30m", target: "none", prompt: "Check in." } } }
                : {}),
            },
            gateway: { mode: "local", controlUi: { experimental: { auros: true } } },
            plugins: { enabled: false },
          });
          const admission = await prepareAutomaticHeartbeatRepair({ nonInteractive: true });
          expect(admission).toBeDefined();
          const configChanges = await captureUpdateDoctorConfigWrites(configPath, (capture) =>
            withDoctorConfigMaintenance(async () => {
              await commitAutomaticHeartbeatRepair(admission!, await readConfigFileSnapshot());
              return capture.configChanges;
            }),
          );
          const saved = await readConfigFileSnapshot();
          expect(saved.sourceConfig.gateway?.controlUi?.experimental).toEqual({ templates: true });
          expect(saved.sourceConfig.agents?.defaults?.heartbeat).toBeUndefined();
          const { steps } = projectUpdateRunResultSteps<Pick<UpdateRunRecord, "steps">>(
            { steps: [] },
            [
              {
                name: "max doctor",
                command: "max doctor",
                cwd: home,
                durationMs: 1,
                exitCode: 0,
                configChanges,
              },
            ],
          );
          const summary = renderUpdateRunSummary({
            status: "succeeded",
            phase: "finished",
            reason: null,
            steps,
          });
          const settings = summary.split("\n").filter((line) => line.startsWith("- "));
          expect(settings).toEqual([
            `- ${aurosMove}`,
            ...(heartbeat ? [`- ${heartbeatMove}`] : []),
          ]);
        },
      ),
    ),
);
