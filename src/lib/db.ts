import "server-only";
import { neon } from "@neondatabase/serverless";
import { env } from "./env";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let client: any = null;

/** Tagged-template SQL: await sql`select * from titles where id = ${id}` (values are always parameterised). */
export function sql(strings: TemplateStringsArray, ...values: unknown[]) {
  if (!client) client = neon(env.databaseUrl);
  return client(strings, ...values) as Promise<Record<string, any>[]>;
}
