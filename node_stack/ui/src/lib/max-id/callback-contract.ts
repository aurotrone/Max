export const MAX_ID_CALLBACK_KEY_PREFIX = "max.maxId.callback.";
export const MAX_ID_CALLBACK_PATH = "/max-id/callback";

export type MaxIdCallbackMessage = {
  state: string | null;
  code: string | null;
  error: string | null;
};
