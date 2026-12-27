import type { TSchema } from "typebox";

export function withSince<T extends TSchema>(train: string, schema: T): T {
  Object.assign(schema, { "x-max-since": train });
  return schema;
}
