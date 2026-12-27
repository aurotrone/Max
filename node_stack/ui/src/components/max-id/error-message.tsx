import { Show } from "solid-js";
import type { MaxIdUiError } from "../../lib/max-id/ui-error.ts";
import { t } from "../../lib/reactive/i18n.ts";

export function MaxIdErrorMessage(props: { error: MaxIdUiError }) {
  return (
    <>
      <div>{props.error.message}</div>
      <Show when={props.error.detail}>
        <details>
          <summary>{t("maxId.technicalDetails")}</summary>
          <div style={{ "overflow-wrap": "anywhere" }}>{props.error.detail}</div>
        </details>
      </Show>
    </>
  );
}
