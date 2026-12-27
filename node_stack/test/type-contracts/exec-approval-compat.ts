import type { GatewayRequestHandlerOptions } from "max/plugin-sdk/gateway-runtime";
import { expectTypeOf } from "vitest";

expectTypeOf<
  NonNullable<GatewayRequestHandlerOptions["sessionMutationCommitGuard"]>
>().toEqualTypeOf<() => void>();
