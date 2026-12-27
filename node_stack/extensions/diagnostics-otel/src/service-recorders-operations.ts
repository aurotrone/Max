import { ROOT_CONTEXT, SpanKind, SpanStatusCode } from "@opentelemetry/api";
import {
  normalizeDiagnosticValue,
  normalizeDiagnosticLane,
} from "max/plugin-sdk/diagnostic-runtime";
import type { DiagnosticEventPayload } from "max/plugin-sdk/diagnostic-runtime";
import { redactSensitiveText } from "max/plugin-sdk/security-runtime";
import { assignOptionalNumberAttrs } from "./service-attributes.js";
import {
  assignOtelContentAttr,
  normalizeOtelErrorMessage,
} from "./service-content-normalization.js";
import { CONTROL_UI_TELEMETRY_EXPORT_METHOD } from "./service-control-ui-relay.js";
import type { DiagnosticHandlers } from "./service-events.js";
import type { DiagnosticsRecorderRuntime } from "./service-recorder-runtime.js";
import type { RpcDispatchSpans } from "./service-rpc-dispatch-spans.js";
import type { SessionRecoveryDiagnosticEvent } from "./service-types.js";

// Fixed floor so trivial SQLite worker round trips do not each become a span.
const SQLITE_WORKER_REQUEST_SPAN_MIN_MS = 1;

export function createOperationsRecorders(
  runtime: DiagnosticsRecorderRuntime,
  dispatchSpans: RpcDispatchSpans,
) {
  const rowSelections = runtime.sessionRowSelectionBaseline;
  const sessionRecoveryAttrs = (evt: SessionRecoveryDiagnosticEvent) => {
    const attrs: Record<string, string> = { "max.state": evt.state };
    if (evt.reason) {
      attrs["max.reason"] = redactSensitiveText(evt.reason);
    }
    if (evt.activeWorkKind) {
      attrs["max.active_work_kind"] = evt.activeWorkKind;
    }
    return attrs;
  };

  const recordMemoryUsageMetrics = (
    evt: Extract<
      DiagnosticEventPayload,
      { type: "diagnostic.memory.sample" | "diagnostic.memory.pressure" }
    >,
    attrs: Record<string, string> = {},
  ) => {
    runtime.memoryRssHistogram.record(evt.memory.rssBytes, attrs);
    runtime.memoryHeapUsedHistogram.record(evt.memory.heapUsedBytes, attrs);
    runtime.memoryHeapTotalHistogram.record(evt.memory.heapTotalBytes, attrs);
    runtime.memoryExternalHistogram.record(evt.memory.externalBytes, attrs);
    runtime.memoryArrayBuffersHistogram.record(evt.memory.arrayBuffersBytes, attrs);
  };

  return {
    "sessions.list.baseline.retired"(evt, metadata) {
      if (metadata.trusted) {
        runtime.sessionsListBaselineRetirementsCounter.add(1, { cause: evt.cause });
      }
    },
    "gateway.ws.event"(evt, metadata) {
      if (!metadata.trusted) {
        return;
      }
      const attrs = { "max.gateway.ws.event": evt.event };
      runtime.gatewayWsEventsCounter.add(evt.count, attrs);
      runtime.gatewayWsEventBytesCounter.add(evt.bytes, attrs);
      if (evt.wireBytes !== undefined) {
        runtime.gatewayWsEventWireBytesCounter.add(evt.wireBytes, attrs);
      }
      for (const [le, count] of Object.entries(evt.frameBytes ?? {})) {
        runtime.gatewayWsEventFrameBytesCounter.add(count, { ...attrs, le });
      }
      if (evt.presenceMode) {
        const presenceAttrs = { "max.gateway.ws.mode": evt.presenceMode };
        runtime.gatewayWsPresenceFramesCounter.add(evt.count, presenceAttrs);
        runtime.gatewayWsPresenceBytesCounter.add(evt.bytes, presenceAttrs);
      }
      if (evt.sessionEvent) {
        const sessionAttrs = {
          ...attrs,
          "max.gateway.ws.reason": evt.sessionEvent.reason,
          "max.gateway.ws.delivery": evt.sessionEvent.delivery,
        };
        runtime.gatewayWsSessionEventFramesCounter.add(evt.count, sessionAttrs);
        runtime.gatewayWsSessionEventBytesCounter.add(evt.bytes, sessionAttrs);
      }
    },
    "gateway.ws.connections"(evt, metadata) {
      if (metadata.trusted) {
        runtime.gatewayWsOperatorConnectionsGauge.record(evt.operators);
      }
    },
    "sessions.list.retention"(evt, metadata) {
      if (metadata.trusted) {
        runtime.sessionsListRetainedViewsGauge.record(evt.views);
        runtime.sessionsListRetainedRefsGauge.record(evt.refs);
        runtime.sessionsListRetainedBytesGauge.record(evt.estimatedBytes);
      }
    },
    "sessions.projection.retention"(evt, metadata) {
      if (metadata.trusted) {
        runtime.sessionProjectionOwnersGauge.record(evt.projections);
        runtime.sessionProjectionRowsRetainedEntriesGauge.record(evt.entries);
        runtime.sessionProjectionRowsRetainedBytesGauge.record(evt.estimatedBytes);
        runtime.sessionProjectionRowsEstimateTruncatedGauge.record(evt.truncatedProjections);
      }
    },
    "sessions.event.retention"(evt, metadata) {
      if (metadata.trusted) {
        runtime.sessionEventRowsRetainedEntriesGauge.record(evt.entries);
        runtime.sessionEventRowsRetainedBytesGauge.record(evt.estimatedBytes);
      }
    },
    "sessions.event.rows.reset"(evt, metadata) {
      if (metadata.trusted) {
        runtime.sessionEventRowsResetCounter.add(evt.count, { cause: evt.cause });
      }
    },
    "worker.request"(evt, metadata) {
      if (
        !runtime.tracesEnabled ||
        !metadata.trusted ||
        evt.phase !== "completed" ||
        (evt.kind !== "sqlite_read" && evt.kind !== "sqlite_writer") ||
        evt.durationMs === undefined ||
        evt.durationMs < SQLITE_WORKER_REQUEST_SPAN_MIN_MS
      ) {
        return;
      }
      const traceContext = runtime.internalOrTrustedTraceContext(evt, metadata);
      const parentContext =
        dispatchSpans.liveContext(traceContext) ??
        runtime.exportedInternalOrTrustedContext(evt, metadata) ??
        dispatchSpans.parentContext(traceContext) ??
        runtime.internalOrTrustedExplicitParentContext(evt, metadata);
      if (!parentContext) {
        return;
      }
      const attrs: Record<string, string | number> = {
        "db.system.name": "sqlite",
        "max.sqlite.kind": evt.kind === "sqlite_writer" ? "writer" : "read",
        "max.sqlite.request_class": evt.requestClass,
      };
      const timing = evt.timing;
      if (timing) {
        const between = (start?: number, end?: number) =>
          start === undefined || end === undefined
            ? undefined
            : Math.round(Math.max(0, end - start) * 10) / 10;
        assignOptionalNumberAttrs(attrs, "max.sqlite.", {
          queue_wait_ms: between(timing.enqueued, timing.dispatched),
          delivery_ms: between(timing.posted, timing.received),
          admission_wait_ms: timing.admissionWaitMs,
          lock_wait_ms: timing.lockWaitMs,
          execute_ms: between(timing.executeStarted, timing.executeFinished),
          commit_ms: timing.commitMs,
          native_commit_ms: timing.nativeCommitMs,
          wal_checkpoint_ms: timing.walCheckpointMs,
          wal_checkpoint_overlap_ms: timing.walCheckpointOverlapMs,
        });
      }
      if (evt.lockHolderOperation) {
        attrs["max.sqlite.lock_holder_operation"] = normalizeDiagnosticValue(
          evt.lockHolderOperation,
        );
      }
      runtime
        .spanWithDuration("max.sqlite.request", attrs, evt.durationMs, {
          endTimeMs: evt.ts,
          parentContext,
          kind: SpanKind.CLIENT,
        })
        .end(evt.ts);
    },
    "gateway.rpc"(evt, metadata) {
      if (!metadata.trusted || (evt.phase === "response" && evt.firstResponse === false)) {
        return;
      }
      const attrs = { "max.gateway.rpc.method": evt.method };
      // Relayed browser telemetry keeps its metrics but adds no Gateway spans for exported batches.
      const traced = runtime.tracesEnabled && evt.method !== CONTROL_UI_TELEMETRY_EXPORT_METHOD;
      if (evt.phase === "received") {
        runtime.gatewayRpcRequestsCounter.add(1, attrs);
        const traceContext = runtime.internalOrTrustedTraceContext(evt, metadata);
        if (traced && traceContext?.spanId && !dispatchSpans.has(traceContext)) {
          dispatchSpans.start(
            traceContext,
            runtime.spanWithDuration("max.gateway.rpc.dispatch", attrs, undefined, {
              startTimeMs: evt.ts,
              parentContext:
                runtime.internalOrTrustedExplicitParentContext(evt, metadata) ?? ROOT_CONTEXT,
            }),
            evt.ts,
          );
        }
        return;
      }
      const outcomeAttrs = {
        "max.gateway.rpc.phase": evt.phase,
        "max.gateway.rpc.outcome": evt.outcome,
      };
      runtime.gatewayRpcOutcomesCounter.add(1, outcomeAttrs);
      switch (evt.phase) {
        case "response":
          if (evt.outcome === "ok" && evt.sessionsList?.baseMissReason) {
            runtime.sessionsListBaseMissesCounter.add(1, {
              reason: evt.sessionsList.baseMissReason,
            });
          }
          if (evt.outcome === "ok" || evt.outcome === "error") {
            runtime.gatewayRpcFirstResponseHistogram.record(evt.durationMs, attrs);
          }
          break;
        case "handler":
          runtime.gatewayRpcHandlerHistogram.record(evt.durationMs, attrs);
          runtime.gatewayRpcAdmissionHistogram.record(evt.admissionMs, attrs);
          break;
        case "dispatch":
          if (evt.queueWaitMs !== undefined) {
            runtime.gatewayRpcQueueWaitHistogram.record(evt.queueWaitMs, attrs);
          }
          break;
      }
      if (!traced) {
        return;
      }
      const spanAttrs = {
        ...attrs,
        ...outcomeAttrs,
        ...(evt.phase === "handler"
          ? { "max.gateway.rpc.admission_ms": evt.admissionMs }
          : {}),
        ...(evt.phase === "dispatch" ? { "max.gateway.rpc.response": evt.response } : {}),
      };
      const liveDispatch =
        evt.phase === "dispatch"
          ? dispatchSpans.take(runtime.internalOrTrustedTraceContext(evt, metadata))
          : undefined;
      if (liveDispatch) {
        runtime.setSpanAttrs(liveDispatch.span, spanAttrs);
      }
      const span =
        liveDispatch?.span ??
        runtime.spanWithDuration(`max.gateway.rpc.${evt.phase}`, spanAttrs, evt.durationMs, {
          endTimeMs: evt.ts,
          parentContext:
            runtime.internalOrTrustedExplicitParentContext(evt, metadata) ?? ROOT_CONTEXT,
        });
      if (evt.outcome === "error" || evt.outcome === "threw") {
        span.setStatus({ code: SpanStatusCode.ERROR });
      }
      span.end(liveDispatch ? liveDispatch.startedAt + evt.durationMs : evt.ts);
    },
    "queue.lane.enqueue"(evt) {
      const attrs = { "max.lane": normalizeDiagnosticLane(evt.lane) };
      runtime.laneEnqueueCounter.add(1, attrs);
      runtime.queueDepthHistogram.record(evt.queueSize, attrs);
    },
    "queue.lane.dequeue"(evt) {
      const attrs = { "max.lane": normalizeDiagnosticLane(evt.lane) };
      runtime.laneDequeueCounter.add(1, attrs);
      runtime.queueDepthHistogram.record(evt.queueSize, attrs);
      if (typeof evt.waitMs === "number") {
        runtime.queueWaitHistogram.record(evt.waitMs, attrs);
      }
    },
    "session.state"(evt) {
      const attrs: Record<string, string> = { "max.state": evt.state };
      if (evt.reason) {
        attrs["max.reason"] = redactSensitiveText(evt.reason);
      }
      runtime.sessionStateCounter.add(1, attrs);
    },
    "session.turn.created"(evt) {
      runtime.sessionTurnCreatedCounter.add(1, {
        "max.agent": normalizeDiagnosticValue(evt.agentId, "unknown"),
        "max.channel": normalizeDiagnosticValue(evt.channel, "unknown"),
        "max.trigger": evt.trigger,
      });
    },
    "session.stuck"(evt) {
      const attrs: Record<string, string> = { "max.state": evt.state };
      runtime.sessionStuckCounter.add(1, attrs);
      if (typeof evt.ageMs === "number") {
        runtime.sessionStuckAgeHistogram.record(evt.ageMs, attrs);
      }
      if (!runtime.tracesEnabled) {
        return;
      }
      const spanAttrs: Record<string, string | number> = { ...attrs };
      spanAttrs["max.queueDepth"] = evt.queueDepth ?? 0;
      spanAttrs["max.ageMs"] = evt.ageMs;
      const span = runtime.tracer.startSpan("max.session.stuck", { attributes: spanAttrs });
      span.setStatus({ code: SpanStatusCode.ERROR, message: "session stuck" });
      span.end();
    },
    "session.recovery.requested"(evt) {
      const attrs = sessionRecoveryAttrs(evt);
      attrs["max.action"] = evt.allowActiveAbort ? "abort" : "recover";
      runtime.sessionRecoveryRequestedCounter.add(1, attrs);
      runtime.sessionRecoveryAgeHistogram.record(evt.ageMs, attrs);
    },
    "session.recovery.completed"(evt) {
      const attrs = sessionRecoveryAttrs(evt);
      attrs["max.status"] = evt.status;
      attrs["max.action"] = normalizeDiagnosticValue(evt.action, "unknown");
      if (evt.outcomeReason) {
        attrs["max.reason"] = redactSensitiveText(evt.outcomeReason);
      }
      runtime.sessionRecoveryCompletedCounter.add(1, attrs);
      runtime.sessionRecoveryAgeHistogram.record(evt.ageMs, attrs);
    },
    "talk.event"(evt, metadata) {
      if (!metadata.trusted) {
        return;
      }
      const attrs = {
        "max.talk.brain": normalizeDiagnosticValue(evt.brain),
        "max.talk.event_type": normalizeDiagnosticValue(evt.talkEventType),
        "max.talk.mode": normalizeDiagnosticValue(evt.mode),
        "max.talk.provider": normalizeDiagnosticValue(evt.provider),
        "max.talk.transport": normalizeDiagnosticValue(evt.transport),
      };
      runtime.talkEventCounter.add(1, attrs);
      if (typeof evt.durationMs === "number") {
        runtime.talkEventDurationHistogram.record(evt.durationMs, attrs);
      }
      if (typeof evt.byteLength === "number") {
        runtime.talkAudioBytesHistogram.record(evt.byteLength, attrs);
      }
    },
    "run.attempt"(evt) {
      runtime.runAttemptCounter.add(1, { "max.attempt": evt.attempt });
    },
    "tool.loop"(evt) {
      const attrs = {
        "max.toolName": normalizeDiagnosticValue(evt.toolName, "tool"),
        "max.loop.level": evt.level,
        "max.loop.action": evt.action,
        "max.loop.detector": evt.detector,
        "max.loop.count": evt.count,
        ...(evt.pairedToolName
          ? { "max.loop.paired_tool": normalizeDiagnosticValue(evt.pairedToolName, "tool") }
          : {}),
      };
      runtime.toolLoopCounter.add(1, attrs);
      if (!runtime.tracesEnabled) {
        return;
      }
      const spanAttrs: Record<string, string | number | boolean> = { ...attrs };
      runtime.addRunAttrs(spanAttrs, evt);
      const span = runtime.spanWithDuration("max.tool.loop", spanAttrs, 0, {
        endTimeMs: evt.ts,
      });
      if (evt.level === "critical" || evt.action === "block") {
        span.setStatus({
          code: SpanStatusCode.ERROR,
          message: `${evt.detector}:${evt.action}`,
        });
      }
      span.end(evt.ts);
    },
    "diagnostic.memory.sample": (evt, metadata) => {
      recordMemoryUsageMetrics(evt);
      const totals = metadata.trusted && evt.memory.sessionRowSelections;
      if (!totals) {
        return;
      }
      for (const selection of totals.selections) {
        const key = `${selection.kind}:${selection.task}`;
        const previous = rowSelections.selections.get(key);
        const attrs = { kind: selection.kind, task: selection.task };
        runtime.sessionRowSelectionsCounter.add(selection.calls - (previous?.calls ?? 0), attrs);
        runtime.sessionRowSelectionRowsCounter.add(selection.rows - (previous?.rows ?? 0), attrs);
        rowSelections.selections.set(key, selection);
      }
      runtime.sessionRowSelectionResetsCounter.add(totals.resets - rowSelections.resets);
      rowSelections.resets = totals.resets;
    },
    "diagnostic.memory.pressure"(evt) {
      const attrs = {
        "max.memory.level": evt.level,
        "max.memory.reason": evt.reason,
      };
      runtime.memoryPressureCounter.add(1, attrs);
      recordMemoryUsageMetrics(evt, attrs);
      if (!runtime.tracesEnabled) {
        return;
      }
      const spanAttrs: Record<string, string | number | boolean> = {
        ...attrs,
        "max.memory.rss_bytes": evt.memory.rssBytes,
        "max.memory.heap_used_bytes": evt.memory.heapUsedBytes,
        "max.memory.heap_total_bytes": evt.memory.heapTotalBytes,
        "max.memory.external_bytes": evt.memory.externalBytes,
        "max.memory.array_buffers_bytes": evt.memory.arrayBuffersBytes,
      };
      assignOptionalNumberAttrs(spanAttrs, "max.memory.", {
        threshold_bytes: evt.thresholdBytes,
        rss_growth_bytes: evt.rssGrowthBytes,
        window_ms: evt.windowMs,
      });
      const span = runtime.spanWithDuration("max.memory.pressure", spanAttrs, 0, {
        endTimeMs: evt.ts,
      });
      if (evt.level === "critical") {
        span.setStatus({
          code: SpanStatusCode.ERROR,
          message: evt.reason,
        });
      }
      span.end(evt.ts);
    },
    "diagnostic.async_queue.dropped"(evt) {
      runtime.asyncQueueDroppedCounter.add(evt.droppedEvents, {
        "max.diagnostic.async_queue.drop_class": "total",
      });
      for (const [dropClass, field] of [
        ["trusted", "droppedTrustedEvents"],
        ["untrusted", "droppedUntrustedEvents"],
        ["priority", "droppedPriorityEvents"],
      ] as const) {
        if (evt[field] !== undefined) {
          runtime.asyncQueueDroppedCounter.add(evt[field], {
            "max.diagnostic.async_queue.drop_class": dropClass,
          });
        }
      }
    },
    "run.completed"(evt, metadata, privateData) {
      const attrs: Record<string, string | number> = {
        "max.outcome": evt.outcome,
        "max.provider": evt.provider ?? "unknown",
        "max.model": evt.model ?? "unknown",
      };
      if (evt.channel) {
        attrs["max.channel"] = evt.channel;
      }
      if (evt.blockedBy) {
        attrs["max.blocked_by"] = normalizeDiagnosticValue(evt.blockedBy, "unknown");
      }
      runtime.durationHistogram.record(evt.durationMs, attrs);
      if (!runtime.tracesEnabled) {
        return;
      }
      const spanAttrs: Record<string, string | number | boolean> = {
        "max.outcome": evt.outcome,
      };
      runtime.addRunAttrs(spanAttrs, evt);
      if (evt.blockedBy) {
        spanAttrs["max.blocked_by"] = normalizeDiagnosticValue(evt.blockedBy, "unknown");
      }
      if (evt.errorCategory) {
        spanAttrs["max.errorCategory"] = normalizeDiagnosticValue(evt.errorCategory, "other");
      }
      const redactedError = normalizeOtelErrorMessage(privateData.errorMessage);
      if (redactedError) {
        spanAttrs["max.error"] = redactedError;
      }
      if (runtime.captureContent) {
        assignOtelContentAttr(spanAttrs, "input.value", privateData.messageContent?.userPrompt);
        assignOtelContentAttr(spanAttrs, "output.value", privateData.messageContent?.finalResponse);
      }
      const trustedTrace = runtime.trustedTraceContext(evt, metadata);
      const trackedSpan = trustedTrace?.spanId
        ? runtime.activeTrustedSpans.get(trustedTrace.spanId)
        : undefined;
      const span =
        trackedSpan ??
        runtime.spanWithDuration("max.run", spanAttrs, evt.durationMs, {
          parentContext: runtime.activeTrustedParentContext(evt, metadata),
          endTimeMs: evt.ts,
        });
      runtime.setSpanAttrs(span, spanAttrs);
      if (evt.outcome === "error") {
        const message =
          redactedError ?? (evt.errorCategory ? redactSensitiveText(evt.errorCategory) : undefined);
        span.setStatus({
          code: SpanStatusCode.ERROR,
          ...(message ? { message } : {}),
        });
      }
      runtime.completeTrackedLifecycleSpan(trackedSpan ? trustedTrace : undefined, span, evt.ts);
    },
  } satisfies DiagnosticHandlers;
}
