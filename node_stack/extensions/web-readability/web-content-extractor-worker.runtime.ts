import {
  createPluginRuntimeProcessEntrypoint,
  resolveRuntimeWorkerUrl,
  WorkerTaskPool,
} from "max/plugin-sdk/process-runtime";
import type {
  WebContentExtractionRequest,
  WebContentExtractionResult,
} from "max/plugin-sdk/web-content-extractor";

const pool = new WorkerTaskPool<WebContentExtractionRequest, WebContentExtractionResult | null>({
  workerUrl: resolveRuntimeWorkerUrl(
    createPluginRuntimeProcessEntrypoint("webReadability", import.meta.url),
  ),
  workerClass: "compute",
  sharedCompute: true,
});

export function extractInWorker({ signal, ...request }: WebContentExtractionRequest) {
  return pool.run(request, { signal, inputBytes: request.html.length * 2 });
}
