import "server-only";

import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";

import * as schema from "./schema";

/**
 * Server-only Neon client. Never import this from a Client Component —
 * `server-only` will throw at build time if that happens.
 */
function createDb() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is not set. Copy .env.example to .env.local and fill it in.",
    );
  }
  const sql = neon(connectionString);
  return drizzle(sql, { schema });
}

export const db = createDb();
export { schema };
