import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { bestEffort, clearLastGood, lastGood } from "./last-good";

const down = () =>
  Promise.reject(Object.assign(new Error("write CONNECT_TIMEOUT"), { code: "CONNECT_TIMEOUT" }));

beforeEach(() => {
  clearLastGood();
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("lastGood", () => {
  it("reads through to the database every time it's up", async () => {
    const load = vi.fn().mockResolvedValueOnce(1).mockResolvedValueOnce(2);
    expect(await lastGood("k", load)).toBe(1);
    expect(await lastGood("k", load)).toBe(2);
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("serves the last good value while the database is down", async () => {
    await lastGood("k", async () => ["family"]);
    expect(await lastGood("k", down)).toEqual(["family"]);
    expect(console.warn).toHaveBeenCalled();
  });

  it("rethrows when it has nothing to serve", async () => {
    await expect(lastGood("k", down)).rejects.toThrow("CONNECT_TIMEOUT");
    await lastGood("other", async () => 1);
    await expect(lastGood("k", down)).rejects.toThrow("CONNECT_TIMEOUT");
  });

  it("stops serving a value older than maxStaleMs", async () => {
    vi.useFakeTimers();
    await lastGood("k", async () => 1);
    vi.advanceTimersByTime(60_000);
    expect(await lastGood("k", down, 120_000)).toBe(1);
    vi.advanceTimersByTime(61_000);
    await expect(lastGood("k", down, 120_000)).rejects.toThrow("CONNECT_TIMEOUT");
  });
});

describe("bestEffort", () => {
  it("swallows and logs a failed write", async () => {
    await expect(bestEffort("write", down)).resolves.toBeUndefined();
    expect(console.warn).toHaveBeenCalledWith(
      "bestEffort: write failed:",
      "CONNECT_TIMEOUT: write CONNECT_TIMEOUT",
    );
  });
});
