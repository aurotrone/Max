import type { MaxConfig } from "../config/types.max.js";
import type { PluginCapabilityConsentHandler } from "../plugins/capability-consent.js";
import type { PluginPackageInstall } from "../plugins/manifest.js";
import type { RuntimeEnv } from "../runtime.js";
import type { WizardPrompter } from "../wizard/prompts.js";

export type OnboardingPluginInstallEntry = {
  pluginId: string;
  label: string;
  install: PluginPackageInstall;
  trustedSourceLinkedOfficialInstall?: boolean;
  versionBoundToMax?: boolean;
};

export type OnboardingPluginInstallOptions = {
  cfg: MaxConfig;
  entry: OnboardingPluginInstallEntry;
  prompter: WizardPrompter;
  runtime: RuntimeEnv;
  workspaceDir?: string;
  promptInstall?: boolean;
  promptLocalFallback?: boolean;
  failureOutput?: "caller";
  autoConfirmSingleSource?: boolean;
  beforePersistentEffect?: () => void | Promise<void>;
  beforePersistentApply?: () => void;
  onCapabilityConsent?: PluginCapabilityConsentHandler;
  recordOfficialCapabilities?: boolean;
};

export type OnboardingPluginInstallResult = {
  cfg: MaxConfig;
  installed: boolean;
  pluginId: string;
  status: "installed" | "skipped" | "failed" | "timed_out";
  error?: string;
};
