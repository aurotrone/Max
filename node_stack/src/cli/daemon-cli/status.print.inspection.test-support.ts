import { expect, it, vi } from "vitest";
import type { ExtraGatewayService } from "../../daemon/inspect.js";
import { printDaemonStatus } from "./status.print.js";

export function registerServiceInspectionHintTests(params: {
  renderHints: {
    mockImplementation(renderer: (services: readonly ExtraGatewayService[]) => string[]): unknown;
  };
  output: () => string;
  errors: () => string;
  jsonValue: () => unknown;
}) {
  it.each([
    {
      platform: "linux",
      scope: "user",
      label: "max.service",
      detail: "unit: /home/test/.config/systemd/user/max.service",
      hints: [
        "systemctl --user status -- max.service",
        "systemctl --user cat -- max.service",
      ],
    },
    {
      platform: "win32",
      scope: "system",
      label: "\\Max Node",
      detail: "task: \\Max Node",
      hints: ['schtasks /Query /TN "\\Max Node" /V /FO LIST'],
    },
  ] satisfies Array<ExtraGatewayService & { hints: string[] }>)(
    "requires inspection for a detected $scope $platform service",
    async ({ hints, ...service }) => {
      const { renderGatewayServiceCleanupHints } =
        await vi.importActual<typeof import("../../daemon/inspect.js")>("../../daemon/inspect.js");
      params.renderHints.mockImplementation(renderGatewayServiceCleanupHints);

      printDaemonStatus(
        {
          service: {
            label: service.platform === "linux" ? "systemd" : "Scheduled Task",
            loaded: null,
            loadState: { status: "unknown", detail: "ownership not verified" },
            loadedText: "enabled",
            notLoadedText: "disabled",
          },
          extraServices: [service],
        },
        { json: false, deep: true },
      );

      const output = params.output();
      expect(output).toContain(service.label);
      expect(output).not.toContain("disable --now");
      expect(output).not.toContain("rm ");
      expect(output).not.toContain("/Delete");
      for (const hint of hints) {
        expect(output).toContain(`Inspection hint: ${hint}`);
      }
    },
  );

  it("prints query-only recovery guidance and sanitizes human inspection errors", async () => {
    const { renderGatewayServiceCleanupHints } =
      await vi.importActual<typeof import("../../daemon/inspect.js")>("../../daemon/inspect.js");
    params.renderHints.mockImplementation(renderGatewayServiceCleanupHints);
    const label = "\\Max Gateway Example";
    const status = {
      service: {
        label: "Scheduled Task",
        loaded: null,
        loadState: { status: "unknown", detail: "ownership not verified" },
        loadedText: "enabled",
        notLoadedText: "disabled",
      },
      extraServices: [
        {
          platform: "win32",
          scope: "system",
          label,
          detail: "missing recovery launcher: C:\\missing\\max-gateway-recovery.exe",
        },
      ],
      extraServiceInspectionErrors: [
        {
          source: "\\Max Gateway Unreadable\u001b[0m",
          message: "Gateway recovery launcher could not be inspected.\n",
        },
      ],
    } as Parameters<typeof printDaemonStatus>[0];
    printDaemonStatus(status, { json: false, deep: true });

    const output = params.output();
    expect(output).toContain(`Inspection hint: schtasks /Query /TN "${label}" /V /FO LIST`);
    expect(output).not.toContain("/Delete");
    expect(params.errors()).toContain("Gateway service inspection failed:");
    expect(params.errors()).toContain(
      "- \\Max Gateway Unreadable: Gateway recovery launcher could not be inspected.\\n",
    );
    expect(params.errors()).not.toContain("\u001b");

    printDaemonStatus(status, { json: true, deep: true });
    expect(params.jsonValue()).toMatchObject({
      extraServiceInspectionErrors: status.extraServiceInspectionErrors,
    });
  });
}
