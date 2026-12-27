import { buildChannelInboundEventContext as build } from "max/plugin-sdk/channel-inbound";
declare const injected: typeof build | undefined;
const builder = injected ?? build;
build({});
void builder;
