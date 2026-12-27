import { createSignal, onSettled } from "solid-js";
import type { RecoveryKitDetails } from "../../lib/max-id/kit-export.ts";
import { mountOnePasswordKit } from "../../lib/max-id/onepassword-save.ts";
import { t } from "../../lib/reactive/i18n.ts";
import { auroNameFromHostname } from "./auro-name.ts";

export function OnePasswordKitSave(props: {
  details: RecoveryKitDetails;
  accountEmail?: string | null;
}) {
  const [enabled, setEnabled] = createSignal(false);
  let host!: HTMLDivElement;
  onSettled(() => {
    const name = auroNameFromHostname(props.details.hostname);
    const url = `https://${props.details.hostname}`;
    return mountOnePasswordKit(
      host,
      {
        title: t("maxId.kitAccountFallback", { name }),
        username: props.accountEmail || t("maxId.kitAccountFallback", { name }),
        code: props.details.kit.text,
        url,
        notes: t("maxId.kitOnePasswordNotes", {
          url,
          id: props.details.kit.rootFingerprint,
        }),
      },
      setEnabled,
    );
  });
  return (
    <div class="secret-reveal__body" hidden={!enabled()}>
      <div ref={(element) => (host = element)} />
      <p class="secret-reveal__note">{t("maxId.kitOtherPasswordManagers")}</p>
    </div>
  );
}
