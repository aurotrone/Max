import { definePluginEntry, type MaxPluginApi } from "max/plugin-sdk/plugin-entry";
import { isBrowserMachineOutput } from "./cli-output-mode.js";

export function registerBrowserCliMetadata(api: MaxPluginApi) {
  api.registerCli(
    async ({ program }) => {
      const { registerBrowserCli } = await import("./src/cli/browser-cli.js");
      registerBrowserCli(program, process.argv, api.rootDir);
    },
    {
      commands: ["browser"],
      descriptors: [
        {
          name: "browser",
          description: "Manage Max's dedicated browser (Chrome/Chromium)",
          hasSubcommands: true,
          machineOutput: isBrowserMachineOutput,
        },
      ],
    },
  );
}

export default definePluginEntry({
  id: "browser",
  name: "Browser",
  description: "Default browser tool plugin",
  register: registerBrowserCliMetadata,
});
