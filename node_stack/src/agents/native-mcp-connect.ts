import { SdkError, SdkErrorCode, type Transport } from "@modelcontextprotocol/client";
import {
  collectErrorGraphCandidates,
  readErrorCauses,
} from "@max/normalization-core/error-coercion";
import { MaxStreamableHTTPClientTransport } from "./mcp-http-transport.js";
import { MaxStdioClientTransport } from "./mcp-stdio-transport.js";

type NativeMcpProbe = {
  canRestartLegacy(error: unknown): boolean;
  detach(): void;
};

function observeHttpProbe(transport: MaxStreamableHTTPClientTransport): NativeMcpProbe {
  let probing = false;
  const methods: {
    send: (
      this: MaxStreamableHTTPClientTransport,
      ...args: Parameters<Transport["send"]>
    ) => ReturnType<Transport["send"]>;
  } = transport;
  const originalSend = methods.send;
  const send: Transport["send"] = function (message, options) {
    probing = "method" in message && message.method === "server/discover";
    return originalSend.call(transport, message, options);
  };
  methods.send = send;
  return {
    canRestartLegacy(error) {
      if (!probing || transport.protocolVersion || transport.postRefused !== false) {
        return false;
      }
      return collectErrorGraphCandidates(error, readErrorCauses).some(
        (cause) =>
          (cause instanceof SdkError &&
            (cause.code === SdkErrorCode.EraNegotiationFailed ||
              cause.code === SdkErrorCode.RequestTimeout)) ||
          (cause instanceof DOMException && cause.name === "TimeoutError"),
      );
    },
    detach: () => {
      if (methods.send === send) {
        methods.send = originalSend;
      }
    },
  };
}

export function observeNativeMcpProbe(transport: MaxStdioClientTransport): NativeMcpProbe;
export function observeNativeMcpProbe(transport: Transport): NativeMcpProbe | undefined;
export function observeNativeMcpProbe(transport: Transport): NativeMcpProbe | undefined {
  if (transport instanceof MaxStreamableHTTPClientTransport) {
    return observeHttpProbe(transport);
  }
  if (!(transport instanceof MaxStdioClientTransport)) {
    return undefined;
  }
  let closeRequested = false;
  let spontaneousExit = false;
  let failedIo = false;
  let observing = true;
  const methods: {
    close: (this: MaxStdioClientTransport) => ReturnType<Transport["close"]>;
    send: (
      this: MaxStdioClientTransport,
      ...args: Parameters<Transport["send"]>
    ) => ReturnType<Transport["send"]>;
  } = transport;
  const originalClose = methods.close;
  const originalSend = methods.send;
  const close: typeof transport.close = function () {
    if (observing) {
      closeRequested = true;
    }
    return originalClose.call(transport);
  };
  const send: Transport["send"] = async function (message, options) {
    try {
      await originalSend.call(transport, message, options);
    } catch (error) {
      if (observing) {
        failedIo = true;
      }
      throw error;
    }
  };
  const onexit = () => {
    if (observing) {
      spontaneousExit = !closeRequested;
    }
  };
  const onerror = () => {
    if (observing) {
      failedIo = true;
    }
  };
  transport.close = close;
  transport.send = send;
  transport.addEventListener("exit", onexit);
  transport.addEventListener("error", onerror);
  return {
    canRestartLegacy(error: unknown): boolean {
      return (
        error instanceof SdkError &&
        error.code === SdkErrorCode.EraNegotiationFailed &&
        spontaneousExit &&
        !failedIo
      );
    },
    detach(): void {
      observing = false;
      if (transport.close === close) {
        transport.close = originalClose;
      }
      if (transport.send === send) {
        transport.send = originalSend;
      }
      transport.removeEventListener("exit", onexit);
      transport.removeEventListener("error", onerror);
    },
  };
}
