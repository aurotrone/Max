import type { ReplyOperation, SessionControllerInput } from "./session-controller.contracts.js";

const networkChildResult = Symbol.for("max.sessionController.networkChildResult");
type HandoffOwner = (SessionControllerInput | ReplyOperation) & { [networkChildResult]?: true };

export function markNetworkChildResult(owner: HandoffOwner): void {
  owner[networkChildResult] = true;
}

export function hasNetworkChildResult(owner: HandoffOwner | undefined): boolean {
  return owner?.[networkChildResult] === true;
}
