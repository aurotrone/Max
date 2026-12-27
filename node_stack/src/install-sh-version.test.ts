import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { cleanupTempDirs, makeTempDir } from "../test/helpers/temp-dir.js";

const tempRoots: string[] = [];
const installerPath = path.join(process.cwd(), "scripts", "install.sh");
const installerBash = process.platform === "darwin" ? "/bin/bash" : "bash";
const installerSource = fs.readFileSync(installerPath, "utf-8");
const versionHelperSource = installerSource.match(
  /^load_install_version_helpers\(\) \{.*?^resolve_max_version\(\) \{.*?^\}$/ms,
)?.[0];

if (!versionHelperSource) {
  throw new Error("install.sh version helper block not found");
}

function resolveInstallerVersionCases(params: { stdinCwd: string }): string[] {
  const output = execFileSync(
    installerBash,
    [
      "-c",
      `${versionHelperSource}
fake_max_decorated() { printf '%s\\n' 'Max 2026.3.10 (abcdef0)'; }
fake_max_raw() { printf '%s\\n' "Max dev's build"; }
MAX_BIN=fake_max_decorated resolve_max_version
MAX_BIN=fake_max_raw resolve_max_version
(
  cd "$1"
  source /dev/stdin <<'MAX_STDIN_INSTALLER'
${versionHelperSource}
fake_max_stdin() { printf '%s\\n' 'Max 2026.3.10 (abcdef0)'; }
MAX_BIN=fake_max_stdin
resolve_max_version
MAX_STDIN_INSTALLER
)`,
      "max-version-test",
      params.stdinCwd,
    ],
    {
      cwd: process.cwd(),
      encoding: "utf-8",
      env: {
        ...process.env,
        MAX_INSTALL_SH_NO_RUN: "1",
      },
    },
  );
  return output.trimEnd().split("\n");
}

describe("install.sh version resolution", () => {
  afterEach(() => {
    cleanupTempDirs(tempRoots);
  });

  it.runIf(process.platform !== "win32")(
    "parses CLI versions and keeps stdin helpers isolated from cwd",
    () => {
      const hostileCwd = makeTempDir(tempRoots, "max-install-stdin-");
      const hostileHelper = path.join(
        hostileCwd,
        "docker",
        "install-sh-common",
        "version-parse.sh",
      );
      fs.mkdirSync(path.dirname(hostileHelper), { recursive: true });
      fs.writeFileSync(
        hostileHelper,
        `#!/usr/bin/env bash
extract_max_semver() {
  printf '%s' 'poisoned'
}
`,
        "utf-8",
      );

      expect(
        resolveInstallerVersionCases({
          stdinCwd: hostileCwd,
        }),
      ).toEqual(["2026.3.10", "Max dev's build", "2026.3.10"]);
    },
  );
});
