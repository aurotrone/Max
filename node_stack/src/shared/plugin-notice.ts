import { asOptionalRecord } from "@max/normalization-core/record-coerce";
import { isPluginInlineViewVersion } from "./plugin-inline-view.js";
import {
  isMaxDeliveryMirrorAssistantMessage,
  MAX_TRANSCRIPT_ARTIFACT_API,
  PLUGIN_NOTICE_KIND,
} from "./transcript-only-max-assistant.js";

export type PluginNotice = {
  kind: typeof PLUGIN_NOTICE_KIND;
  pluginId: string;
  type: string;
  data: Record<string, unknown>;
  viewVersion?: number;
};

export function readPluginNoticeView(message: unknown) {
  const row = asOptionalRecord(message);
  const marker = asOptionalRecord(row?.maxDeliveryMirror);
  const data = asOptionalRecord(marker?.data);
  if (
    marker?.kind === PLUGIN_NOTICE_KIND &&
    row?.api === MAX_TRANSCRIPT_ARTIFACT_API &&
    isMaxDeliveryMirrorAssistantMessage(row) &&
    typeof marker.pluginId === "string" &&
    typeof marker.type === "string" &&
    isPluginInlineViewVersion(marker.viewVersion) &&
    data
  ) {
    return { pluginId: marker.pluginId, type: marker.type, version: marker.viewVersion, data };
  }
  return undefined;
}

export function readPluginNoticeData(
  message: unknown,
  pluginId: string,
  type: string,
): Record<string, unknown> | undefined {
  const marker = asOptionalRecord(asOptionalRecord(message)?.maxDeliveryMirror);
  if (marker?.kind !== PLUGIN_NOTICE_KIND || marker.pluginId !== pluginId || marker.type !== type) {
    return undefined;
  }
  return asOptionalRecord(marker.data);
}
