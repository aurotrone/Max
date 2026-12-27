export function createStandaloneSourceGlobals() {
  return `import type { Dirent, PathLike, Stats } from "node:fs";
import type { createRequire } from "node:module";

type StandaloneImageScope = {
  rootDir: string;
  relativePath: string;
  rootRealPath?: string;
};
type StandaloneImageEntry = {
  ok: true;
  path: string;
  rootRealPath: string;
  exists: true;
};
type StandaloneImageFile = {
  ok: true;
  path: string;
  rootRealPath: string;
  contents: Buffer;
  hash: string;
  signature: { size: number; mtimeMs: number; ctimeMs: number };
};
type StandaloneFileScope = {
  rootPath: string;
  rootRealPath?: string;
} & ({ filePath: string; absolutePath?: string } | { absolutePath: string; filePath?: string });
type StandaloneOperationArtifact = {
  rootDir: string;
  hasSource(source: string): boolean;
  resolve(source: string, rejectHardlinks?: boolean): string;
  prepareModule(filename: string): string[];
  linkHost(hostRoot: string): void;
  dispose(): void;
  disposeAsync(): Promise<void>;
};
type StandaloneNativeRequire = {
  (parent: string, specifier: string): unknown;
  resolve(parent: string, ...args: Parameters<NodeJS.RequireResolve>): string;
};

declare global {
  var __maxStandaloneRootUrl: string;
  var __maxStandaloneUnrenderedModuleUrl: (marker: string) => string;
  var __maxStandaloneExternalModulePath: (pathname: string) => string | undefined;
  var __maxStandaloneExternalModuleResolution: (pathname: string) => { path: string; namespace: string };
  var __maxStandaloneEmbeddedPath: (pathname: string) => string | undefined;
  var __maxStandaloneOriginalPath: (filename: string) => string;
  var __maxStandaloneResolve: (parent: string, specifier: string, from?: string) => string;
  var __maxStandaloneImport: <T>(
    parent: string,
    specifier: string,
    options: ImportCallOptions | undefined,
    original: () => Promise<T>,
  ) => Promise<T>;
  var __maxStandaloneCreateRequire: (
    create: typeof createRequire,
    ...args: Parameters<typeof createRequire>
  ) => ReturnType<typeof createRequire>;
  var __maxStandaloneNativePath: (relative: string) => string;
  var __maxStandaloneNativeResolve: (parent: string, specifier: unknown) => string | undefined;
  var __maxStandaloneNativeResolvePaths: (parent: string, specifier: unknown) => string[] | undefined;
  var __maxStandaloneNativeRequire: StandaloneNativeRequire;

  var __maxStandaloneImageStat: (filename: PathLike, lstat?: boolean) => Stats | undefined;
  var __maxStandaloneImageLstat: (filename: PathLike) => Stats | undefined;
  var __maxStandaloneImageExists: (filename: PathLike) => boolean | undefined;
  var __maxStandaloneImageRealpath: (filename: PathLike) => string | undefined;
  var __maxStandaloneImageDirectory: (directory: string, read: () => Dirent[]) => Dirent[];
  var __maxStandaloneImageCheck: <T extends StandaloneImageScope>(params: T) => StandaloneImageEntry | undefined;
  var __maxStandaloneImageRead: <T extends StandaloneImageScope>(params: T) => StandaloneImageFile | undefined;
  var __maxStandaloneModuleOpen: <T extends StandaloneFileScope>(params: T) => StandaloneImageEntry | undefined;
  var __maxStandaloneHookEntry: <T extends { rootPath: string; absolutePath: string; source: string }>(params: T) => { ok: true; path: string } | undefined;
  var __maxStandaloneSqliteWorkerModule: (sourceUrl: URL) => { modulePath: string; moduleUrl: string } | undefined;
  var __maxStandaloneDoctorHash: (filename: string) => string | undefined;

  var __maxStandaloneLoadPluginModule: (target: string) => { moduleExport: unknown } | undefined;
  var __maxStandaloneCaptureOperationArtifact: (
    capture: (rootDir: string, selected?: string | readonly string[]) => StandaloneOperationArtifact,
    rootDir: string,
    selected?: string | readonly string[],
  ) => StandaloneOperationArtifact;
}
`;
}
