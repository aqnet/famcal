import "server-only";
import postgres from "postgres";
import { env } from "@/lib/env";

// famcal is not exposed to the Data API, so the server talks to Postgres directly.
// One small pool per server instance, through Supabase's session pooler (port 5432). The transaction
// pooler (6543) left pooled connections waiting forever for replies, hanging every request behind them.
// Queries always name the famcal schema explicitly.
//
// Fail fast: when the network path to the pooler breaks, queries must error within seconds rather
// than hang until Cloud Run's 60 s request timeout (the 2026-12-01 outage). A query that waits
// `queue_timeout` for a connection or runs past `query_timeout` is canceled; if the cancel goes
// unanswered for `cancel_timeout` the connection is closed, so the pool reconnects instead of
// queuing behind a dead socket. Callers fall back to their last good reads (lib/last-good).
const globalForDb = globalThis as unknown as { famcalSql?: postgres.Sql };

export const DB_OPTIONS = {
  max: 3,
  idle_timeout: 20,
  connect_timeout: 5,
  queue_timeout: 5,
  query_timeout: 5,
  cancel_timeout: 2,
  keep_alive: 15,
  max_lifetime: 30 * 60,
} satisfies postgres.Options<Record<string, never>>;

export function db(): postgres.Sql {
  if (!globalForDb.famcalSql) {
    globalForDb.famcalSql = postgres(env("DATABASE_URL"), DB_OPTIONS);
  }
  return globalForDb.famcalSql;
}
