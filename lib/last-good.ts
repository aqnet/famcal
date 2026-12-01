// Stale-on-error reads for a database outage. Every call still goes to the database; when that
// fails, the last value this server instance read successfully is served instead, for up to
// `maxStaleMs`. The display keeps running on a warm instance while Postgres is unreachable.
const values = new Map<string, { value: unknown; at: number }>();

export const LAST_GOOD_MAX_STALE_MS = 6 * 3600_000;

export async function lastGood<T>(
  key: string,
  load: () => Promise<T>,
  maxStaleMs = LAST_GOOD_MAX_STALE_MS,
): Promise<T> {
  try {
    const value = await load();
    values.set(key, { value, at: Date.now() });
    return value;
  } catch (err) {
    const kept = values.get(key);
    if (!kept || Date.now() - kept.at > maxStaleMs) throw err;
    console.warn(
      `lastGood: serving ${key} from ${Math.round((Date.now() - kept.at) / 1000)}s ago:`,
      errorText(err),
    );
    return kept.value as T;
  }
}

// Logs and swallows the failure of a write that the response doesn't depend on.
export async function bestEffort(what: string, write: () => Promise<unknown>): Promise<void> {
  try {
    await write();
  } catch (err) {
    console.warn(`bestEffort: ${what} failed:`, errorText(err));
  }
}

function errorText(err: unknown): string {
  return err instanceof Error
    ? `${(err as { code?: string }).code ?? err.name}: ${err.message}`
    : String(err);
}

export function clearLastGood() {
  values.clear();
}
