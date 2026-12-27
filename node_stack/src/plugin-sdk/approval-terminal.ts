import type { ResolvedApprovalView } from "../infra/approval-view-model.types.js";

type SystemAgentResolvedView = Extract<ResolvedApprovalView, { approvalKind: "system-agent" }>;
type ApprovalTerminalOutcome =
  | ResolvedApprovalView["decision"]
  | "cancelled"
  | "applied"
  | "not-applied";

const TERMINAL_LABELS = {
  "allow-once": "Allowed once",
  "allow-always": "Allowed always",
  deny: "Denied",
  cancelled: "Cancelled",
  applied: "Applied",
  "not-applied": "Completion unconfirmed",
};

export function formatApprovalDecisionLabel(decision: ResolvedApprovalView["decision"]): string {
  return TERMINAL_LABELS[decision];
}

function interpretApprovalTerminalOutcome(
  view: ResolvedApprovalView,
  precedence: "application" | "denial",
): ApprovalTerminalOutcome {
  if (view.approvalKind !== "system-agent") {
    return view.decision;
  }
  if (view.terminalStatus === "cancelled") {
    return "cancelled";
  }
  return view.decision === "deny" &&
    (precedence === "denial" || view.applicationStatus === "not-applied")
    ? "deny"
    : (view.applicationStatus ?? view.decision);
}

export function formatChannelApprovalResolvedLabel(
  view: ResolvedApprovalView,
  formatDecision?: (decision: ResolvedApprovalView["decision"]) => string,
): string {
  const outcome = interpretApprovalTerminalOutcome(view, "application");
  return formatDecision && outcome === view.decision
    ? formatDecision(view.decision)
    : TERMINAL_LABELS[outcome];
}

export function buildSystemAgentApprovalResolvedText(view: SystemAgentResolvedView): string {
  const outcome = interpretApprovalTerminalOutcome(view, "denial");
  return outcome === "cancelled"
    ? "⚠️ Max change was cancelled because its run ended. No change was made. Retry."
    : outcome === "deny"
      ? "❌ Max change denied. No change was made."
      : outcome === "applied"
        ? `✅ Max change approved and applied: ${view.operationSummary}`
        : outcome === "not-applied"
          ? "⚠️ Max change approved, but completion could not be confirmed. Check the current settings before retrying."
          : `✅ Max change approved. Applying: ${view.operationSummary}`;
}

export const SYSTEM_AGENT_APPROVAL_EXPIRED_TEXT = "⏱️ Max change expired. No change was made.";
