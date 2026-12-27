import { SpanStatusCode } from "@opentelemetry/api";
import {
  normalizeDiagnosticValue,
  normalizeDiagnosticLane,
} from "max/plugin-sdk/diagnostic-runtime";
import type {
  DiagnosticEventMetadata,
  DiagnosticEventPayload,
  DiagnosticEventPrivateData,
} from "max/plugin-sdk/diagnostic-runtime";
import { redactOtelAttributes } from "./service-attributes.js";
import {
  assignOtelContentAttr,
  normalizeOtelErrorMessage,
} from "./service-content-normalization.js";
import type { DiagnosticHandlers } from "./service-events.js";
import { assignOtelModelContentAttributes } from "./service-genai-content.js";
import type { DiagnosticsRecorderRuntime } from "./service-recorder-runtime.js";
import type { HarnessRunDiagnosticEvent } from "./service-types.js";

export function createHarnessRecorders(runtime: DiagnosticsRecorderRuntime) {
  const harnessRunMetricAttrs = (evt: HarnessRunDiagnosticEvent) => ({
    "max.harness.id": normalizeDiagnosticValue(evt.harnessId, "unknown"),
    "max.harness.plugin": normalizeDiagnosticValue(evt.pluginId),
    ...(evt.type === "harness.run.started"
      ? {}
      : {
          "max.outcome": evt.type === "harness.run.error" ? "error" : evt.outcome,
        }),
    "max.provider": normalizeDiagnosticValue(evt.provider, "unknown"),
    "max.model": normalizeDiagnosticValue(evt.model, "unknown"),
    ...(evt.channel ? { "max.channel": normalizeDiagnosticValue(evt.channel) } : {}),
  });

  function recordHarnessRunFinished(
    evt: Extract<DiagnosticEventPayload, { type: "harness.run.completed" | "harness.run.error" }>,
    metadata: DiagnosticEventMetadata,
    privateData: DiagnosticEventPrivateData,
  ) {
    const errorType =
      evt.type === "harness.run.error"
        ? normalizeDiagnosticValue(evt.errorCategory, "other")
        : "error";
    const attrs = {
      ...harnessRunMetricAttrs(evt),
      ...(evt.type === "harness.run.error"
        ? { "max.harness.phase": evt.phase, "max.errorCategory": errorType }
        : {}),
    };
    runtime.harnessDurationHistogram.record(evt.durationMs, attrs);
    if (!runtime.tracesEnabled) {
      return;
    }
    const spanAttrs: Record<string, string | number | boolean> = { ...attrs };
    runtime.addRunAttrs(spanAttrs, evt);
    if (evt.type === "harness.run.completed") {
      if (evt.resultClassification) {
        spanAttrs["max.harness.result_classification"] = normalizeDiagnosticValue(
          evt.resultClassification,
        );
      }
      if (typeof evt.yieldDetected === "boolean") {
        spanAttrs["max.harness.yield_detected"] = evt.yieldDetected;
      }
      if (evt.itemLifecycle) {
        spanAttrs["max.harness.items.started"] = evt.itemLifecycle.startedCount;
        spanAttrs["max.harness.items.completed"] = evt.itemLifecycle.completedCount;
        spanAttrs["max.harness.items.active"] = evt.itemLifecycle.activeCount;
      }
    } else {
      spanAttrs["error.type"] = errorType;
      if (evt.cleanupFailed) {
        spanAttrs["max.harness.cleanup_failed"] = true;
      }
    }
    const redactedError = normalizeOtelErrorMessage(privateData.errorMessage);
    if (redactedError) {
      spanAttrs["max.error"] = redactedError;
    }
    if (runtime.captureContent) {
      assignOtelContentAttr(spanAttrs, "input.value", privateData.harnessContent?.userPrompt);
      assignOtelContentAttr(spanAttrs, "output.value", privateData.harnessContent?.finalResponse);
    }
    const trustedTrace = runtime.trustedTraceContext(evt, metadata);
    const trackedSpan = trustedTrace?.spanId
      ? runtime.activeTrustedSpans.get(trustedTrace.spanId)
      : undefined;
    const span =
      trackedSpan ??
      runtime.spanWithDuration("max.harness.run", spanAttrs, evt.durationMs, {
        parentContext: runtime.activeTrustedParentContext(evt, metadata),
        endTimeMs: evt.ts,
      });
    runtime.setSpanAttrs(span, spanAttrs);
    if (evt.type === "harness.run.error" || evt.outcome === "error") {
      span.setStatus({ code: SpanStatusCode.ERROR, message: redactedError ?? errorType });
    }
    runtime.completeTrackedLifecycleSpan(trackedSpan ? trustedTrace : undefined, span, evt.ts);
  }

  return {
    "agent.commentary"(evt, metadata, privateData) {
      if (!runtime.tracesEnabled || !metadata.trusted) {
        return;
      }
      const span = runtime.getTrackedInternalOrTrustedSpan(evt, metadata);
      if (!span) {
        return;
      }
      const attrs: Record<string, string | number | boolean> = {
        "max.harness.id": normalizeDiagnosticValue(evt.harnessId, "unknown"),
        "max.commentary.sequence": evt.sourceSequence,
        "max.commentary.text_length": evt.textLength,
        "max.commentary.content_truncated": evt.contentTruncated,
      };
      assignOtelModelContentAttributes(attrs, privateData.modelContent, runtime.captureContent);
      span.addEvent(
        "max.agent.commentary",
        redactOtelAttributes(attrs),
        evt.sourceTimestampMs,
      );
    },
    "harness.run.started"(evt, metadata, privateData) {
      if (!runtime.tracesEnabled || !metadata.trusted) {
        return;
      }
      const spanAttrs: Record<string, string | number | boolean> = {
        ...harnessRunMetricAttrs(evt),
      };
      runtime.addRunAttrs(spanAttrs, evt);
      if (runtime.captureContent) {
        assignOtelContentAttr(spanAttrs, "input.value", privateData.harnessContent?.userPrompt);
      }
      runtime.trackInternalOrTrustedSpan(
        evt,
        metadata,
        runtime.spanWithDuration("max.harness.run", spanAttrs, undefined, {
          parentContext: runtime.activeTrustedParentContext(evt, metadata),
          startTimeMs: evt.ts,
        }),
      );
    },
    "context.assembled"(evt, metadata) {
      if (!runtime.tracesEnabled) {
        return;
      }
      const spanAttrs: Record<string, string | number | boolean> = {
        "max.context.message_count": evt.messageCount,
        "max.context.history_text_chars": evt.historyTextChars,
        "max.context.history_image_blocks": evt.historyImageBlocks,
        "max.context.max_message_text_chars": evt.maxMessageTextChars,
        "max.context.system_prompt_chars": evt.systemPromptChars,
        "max.context.prompt_chars": evt.promptChars,
        "max.context.prompt_images": evt.promptImages,
      };
      runtime.addRunAttrs(spanAttrs, evt);
      if (evt.contextTokenBudget !== undefined) {
        spanAttrs["max.context.token_budget"] = evt.contextTokenBudget;
      }
      if (evt.reserveTokens !== undefined) {
        spanAttrs["max.context.reserve_tokens"] = evt.reserveTokens;
      }
      const span = runtime.spanWithDuration("max.context.assembled", spanAttrs, 0, {
        parentContext: runtime.activeTrustedParentContext(evt, metadata),
        endTimeMs: evt.ts,
      });
      span.end(evt.ts);
    },
    "model.failover"(evt, metadata) {
      const metricAttrs: Record<string, string> = {
        "max.failover.reason": normalizeDiagnosticValue(evt.reason, "unknown"),
        "max.failover.suspended":
          evt.suspended === undefined ? "unknown" : String(evt.suspended),
        "max.lane": normalizeDiagnosticLane(evt.lane, "unknown"),
        "max.model": normalizeDiagnosticValue(evt.fromModel),
        "max.provider": normalizeDiagnosticValue(evt.fromProvider),
        "max.failover.to_model": normalizeDiagnosticValue(evt.toModel),
        "max.failover.to_provider": normalizeDiagnosticValue(evt.toProvider),
      };
      runtime.modelFailoverCounter.add(1, metricAttrs);
      if (!runtime.tracesEnabled) {
        return;
      }
      const spanAttrs: Record<string, string | number | boolean> = {
        "max.failover.reason": normalizeDiagnosticValue(evt.reason, "unknown"),
      };
      if (evt.fromProvider) {
        spanAttrs["max.provider"] = evt.fromProvider;
      }
      if (evt.fromModel) {
        spanAttrs["max.model"] = evt.fromModel;
      }
      if (evt.toProvider) {
        spanAttrs["max.failover.to_provider"] = evt.toProvider;
      }
      if (evt.toModel) {
        spanAttrs["max.failover.to_model"] = evt.toModel;
      }
      if (evt.lane) {
        spanAttrs["max.lane"] = normalizeDiagnosticLane(evt.lane, "unknown");
      }
      if (evt.suspended !== undefined) {
        spanAttrs["max.failover.suspended"] = evt.suspended;
      }
      if (evt.cascadeDepth !== undefined) {
        spanAttrs["max.failover.cascade_depth"] = evt.cascadeDepth;
      }
      const span = runtime.spanWithDuration("max.model.failover", spanAttrs, 0, {
        parentContext: runtime.activeTrustedParentContext(evt, metadata),
        endTimeMs: evt.ts,
      });
      span.end(evt.ts);
    },
    "harness.run.completed": recordHarnessRunFinished,
    "harness.run.error": recordHarnessRunFinished,
  } satisfies DiagnosticHandlers;
}
