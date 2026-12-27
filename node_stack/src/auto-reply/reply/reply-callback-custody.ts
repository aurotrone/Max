export const replyCallbackCustody = Symbol.for("max.replyCallbackCustody");
export type ReplyCallbackCustodyBinding = {
  [replyCallbackCustody]?: { retain: () => () => void };
};
