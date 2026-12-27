import "./styles.css";
import "./styles/settings-native-controls.css";
import "./styles/checkbox.css";
import { unsupportedControlUiBrowser } from "./app/boot-capabilities.ts";
import { prepareApplicationStartup } from "./app/bootstrap-connection.ts";
import { initializeControlUiDocumentHead } from "./app/control-ui-document-head.ts";
import { startEarlyApplicationGateway } from "./app/early-gateway.ts";
import { openAuroIdDocumentConfig } from "./app/max-id-document.ts";
import { MAX_ID_CALLBACK_PATH } from "./lib/max-id/callback-contract.ts";

const maxIdDocument = openAuroIdDocumentConfig();
if (
  maxIdDocument &&
  window.location.pathname.replace(/\/+$/, "") ===
    `${maxIdDocument.basePath.replace(/\/+$/, "")}${MAX_ID_CALLBACK_PATH}`
) {
  void import("./lib/max-id/sign-in-callback.ts").then((callback) =>
    callback.finishMaxIdCallback(),
  );
} else if (!unsupportedControlUiBrowser) {
  const initial = prepareApplicationStartup();
  initializeControlUiDocumentHead();
  const early = startEarlyApplicationGateway(initial);
  initial.prewarmChatSnapshot();
  void (
    early?.credentials && !early.credentials.hasWarmBoot
      ? early.transport.client.initialConnectSent
      : Promise.resolve()
  )
    .then(() => import("./main.runtime.ts"))
    .then(({ startControlUi }) => startControlUi(initial, early));
}
