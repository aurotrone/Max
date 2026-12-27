import { importFreshModule } from "max/plugin-sdk/test-fixtures";
import { afterEach, describe, expect, it, vi } from "vitest";

type LoggerModule = typeof import("./logger.js");

const originalGetBuiltinModule = (
  process as NodeJS.Process & { getBuiltinModule?: (id: string) => unknown }
).getBuiltinModule;

async function importLoggerWithMockedTempResolver(params?: {
  nodeFsAvailable?: boolean;
  resolvePreferredMaxTmpDir?: ReturnType<typeof vi.fn>;
}): Promise<{
  module: LoggerModule;
  resolvePreferredMaxTmpDir: ReturnType<typeof vi.fn>;
}> {
  vi.resetModules();
  const resolvePreferredMaxTmpDir =
    params?.resolvePreferredMaxTmpDir ??
    vi.fn(() => {
      throw new Error("resolvePreferredMaxTmpDir should not run during browser-safe import");
    });

  vi.doMock("../infra/tmp-max-dir.js", async () => {
    const actual = await vi.importActual<typeof import("../infra/tmp-max-dir.js")>(
      "../infra/tmp-max-dir.js",
    );
    return {
      ...actual,
      resolvePreferredMaxTmpDir,
    };
  });

  Object.defineProperty(process, "getBuiltinModule", {
    configurable: true,
    value: params?.nodeFsAvailable ? (id: string) => (id === "fs" ? {} : undefined) : undefined,
  });

  const module = await importFreshModule<LoggerModule>(
    import.meta.url,
    `./logger.js?scope=${params?.nodeFsAvailable ? "node-safe" : "browser-safe"}`,
  );
  return { module, resolvePreferredMaxTmpDir };
}

describe("logging/logger import", () => {
  afterEach(() => {
    vi.doUnmock("../infra/tmp-max-dir.js");
    Object.defineProperty(process, "getBuiltinModule", {
      configurable: true,
      value: originalGetBuiltinModule,
    });
  });

  it("does not qualify a file when constructing a silent logger", async () => {
    const resolvePreferredMaxTmpDir = vi.fn(() => {
      throw new Error("unexpected temp resolution");
    });
    const { module } = await importLoggerWithMockedTempResolver({
      nodeFsAvailable: true,
      resolvePreferredMaxTmpDir,
    });

    expect(resolvePreferredMaxTmpDir).not.toHaveBeenCalled();

    module.applyLoggingConfig(undefined);
    try {
      expect(module.getLogger().info("silent log")).toBeUndefined();
      expect(resolvePreferredMaxTmpDir).not.toHaveBeenCalled();
    } finally {
      module.resetLogger();
    }
  });

  it("disables file logging when imported in a browser-like environment", async () => {
    const { module, resolvePreferredMaxTmpDir } = await importLoggerWithMockedTempResolver();

    expect(await module.getResolvedLoggerSettings()).toStrictEqual({
      level: "silent",
      file: "/tmp/max/Max.log",
      maxFileBytes: 100 * 1024 * 1024,
    });
    expect(module.isFileLogLevelEnabled("info")).toBe(false);
    expect(module.getLogger().info("browser-safe")).toBeUndefined();
    expect(resolvePreferredMaxTmpDir).not.toHaveBeenCalled();
  });
});
