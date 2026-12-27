import "./owner-devices-dialog.css";
import { createSignal, onSettled, Show } from "solid-js";
import type { GatewayBrowserClient } from "../../api/gateway.ts";
import { registerMaxIdDialogsEnglish } from "../../i18n/locales/en-max-id-dialogs.ts";
import { registerMaxIdEnglish } from "../../i18n/locales/en-max-id.ts";
import {
  beginMaxIdDeviceSignIn,
  finishMaxIdDeviceSignIn,
  type MaxIdDeviceSignIn,
  type MaxIdLinkOutcome,
} from "../../lib/max-id/device-sign-in.ts";
import { openAuroIdFeatureSignal } from "../../lib/max-id/feature-lifetime.ts";
import type { MaxIdSignedIn } from "../../lib/max-id/types.ts";
import { openAuroIdUiError, type MaxIdUiError } from "../../lib/max-id/ui-error.ts";
import { registerEnglishCatalog, t } from "../../lib/reactive/i18n.ts";
import { showToast } from "../../lib/toast.ts";
import { withPromiseModalHost } from "../promise-modal-host.ts";
import { IconButton } from "../solid/icon-button.tsx";
import { MaxIdErrorMessage } from "./error-message.tsx";

registerEnglishCatalog(registerMaxIdDialogsEnglish);
registerEnglishCatalog(registerMaxIdEnglish);

export function showDeviceSignInDialog(params: {
  client: GatewayBrowserClient;
  basePath: string;
  link?: boolean;
}): Promise<{ signedIn: MaxIdSignedIn; link?: MaxIdLinkOutcome } | null> {
  const lifetime = { signal: openAuroIdFeatureSignal(), value: null };
  return withPromiseModalHost<{
    signedIn: MaxIdSignedIn;
    link?: MaxIdLinkOutcome;
  } | null>(lifetime, (modal) => {
    modal.render(() => {
      const [started, setStarted] = createSignal<MaxIdDeviceSignIn | null>(null);
      const [error, setError] = createSignal<MaxIdUiError | null>(null);
      onSettled(() => {
        const stop = new AbortController();
        void (async () => {
          try {
            const code = await beginMaxIdDeviceSignIn(params.client);
            stop.signal.throwIfAborted();
            setStarted(code);
            const done = await finishMaxIdDeviceSignIn({
              client: params.client,
              started: code,
              basePath: params.basePath,
              signal: stop.signal,
              link: params.link,
            });
            if (!params.link) {
              showToast({
                severity: "success",
                message: t("maxId.signedIn", {
                  account: done.signedIn.email ?? t("maxId.accountFallback"),
                }),
              });
            }
            modal.finish(done);
          } catch (cause) {
            if (!stop.signal.aborted && !modal.settled) {
              setError(openAuroIdUiError(cause, "signIn"));
            }
          }
        })();
        return () => stop.abort();
      });
      return (
        <max-modal-dialog
          class="max-id-owner-dialog max-id-owner-dialog--approval"
          label={t("maxId.deviceSignInTitle")}
          onModal-cancel={() => modal.finish(null)}
        >
          <div class="exec-approval-card max-id-devices">
            <h2 class="max-id-devices__title">{t("maxId.deviceSignInTitle")}</h2>
            <IconButton
              class="max-id-devices__close"
              icon="x"
              label={t("common.close")}
              tooltip={false}
              onClick={() => modal.finish(null)}
            />
            <Show
              when={error()}
              fallback={
                <>
                  <p class="max-id-devices__description">{t("maxId.deviceSignInBody")}</p>
                  <div class="max-id-approval__number" aria-live="polite">
                    <Show
                      when={started()}
                      fallback={
                        <span class="max-id-approval__waiting">
                          <span class="btn__spinner" aria-hidden="true" />
                        </span>
                      }
                    >
                      {(code) => <span class="mono">{code().userCode}</span>}
                    </Show>
                  </div>
                  <Show when={started()}>
                    {(code) => (
                      <>
                        <span class="max-id-approval__waiting">
                          <span class="btn__spinner" aria-hidden="true" />
                          {t("maxId.deviceSignInWaiting")}
                        </span>
                        <max-modal-actions class="exec-approval-actions">
                          <button type="button" class="btn" onClick={() => modal.finish(null)}>
                            {t("common.cancel")}
                          </button>
                          <a
                            class="btn primary"
                            data-link-reader-external
                            href={code().verificationUriComplete ?? code().verificationUri}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {t("maxId.deviceSignInOpen")}
                          </a>
                        </max-modal-actions>
                      </>
                    )}
                  </Show>
                </>
              }
            >
              {(message) => (
                <div class="max-id-devices__error" role="alert">
                  <MaxIdErrorMessage error={message()} />
                </div>
              )}
            </Show>
          </div>
        </max-modal-dialog>
      );
    });
  });
}
