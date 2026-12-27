export const INBOUND_CONTEXT_MARKER = "⟦max:ctx⟧";

export function markInboundContextLabel(label: string): string {
  return `${label} ${INBOUND_CONTEXT_MARKER}`;
}
