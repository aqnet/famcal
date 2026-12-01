import net from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import postgres from "postgres";
import { DB_OPTIONS } from "./db";

// A pooler that accepts TCP and then never answers: what the Supabase pooler looked like from Cloud Run
// during the 2026-12-01 outage. Queries must fail within seconds, not hang until the request times out.
let server: net.Server;
let port: number;
const sockets = new Set<net.Socket>();

beforeAll(async () => {
  server = net.createServer((s) => {
    sockets.add(s);
    s.on("error", () => undefined);
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  port = (server.address() as net.AddressInfo).port;
});
afterAll(async () => {
  sockets.forEach((s) => s.destroy());
  await new Promise((r) => server.close(r));
});

describe("db pool options", () => {
  it("fails every queued query fast when the pooler goes silent", async () => {
    const sql = postgres(`postgres://u:p@127.0.0.1:${port}/db`, { ...DB_OPTIONS, ssl: false });
    const started = Date.now();
    // More queries than connections, as when the display, config and weather polls land together.
    const results = await Promise.allSettled(Array.from({ length: 6 }, () => sql`select 1`));
    const elapsed = Date.now() - started;
    await sql.end({ timeout: 0 });

    expect(results.every((r) => r.status === "rejected")).toBe(true);
    const codes = results.map((r) => (r as PromiseRejectedResult).reason.code);
    expect(codes.every((c) => ["CONNECT_TIMEOUT", "QUEUE_TIMEOUT", "QUERY_TIMEOUT"].includes(c))).toBe(true);
    expect(elapsed).toBeLessThan(10_000); // well inside Cloud Run's 60 s request timeout
  }, 20_000);
});
