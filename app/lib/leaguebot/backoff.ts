/**
 * Backing off a source that says "slow down" (R1201-28). When U.GG or OP.GG answers LEAGUEBOT's server with HTTP 429 (too
 * many asks) or 403 (refused), that source is not asked again for 2 minutes. If it refuses again once that wait is over,
 * the wait doubles (4, 8, 16 ...) up to 30 minutes; one good answer clears it. While a source waits, an ask fails at once
 * without touching it, so the other source answers exactly as it does when the first one is down. Memory only: a restart
 * forgets it. Pure apart from the clock it is handed, so the checks can drive it.
 */

/** The first wait after a refusal. */
export const BACKOFF_FIRST_MS = 2 * 60 * 1000;
/** The longest wait, however often the source refuses. */
export const BACKOFF_MOST_MS = 30 * 60 * 1000;
/** The answers that mean "slow down" or "not you": too many asks, and refused. */
export const SLOW_DOWN_STATUSES: readonly number[] = [429, 403];

/** Thrown instead of asking a source that is waiting out a refusal. Carries no `status`: nothing was asked. */
export class SourceWaiting extends Error {
  readonly source: string;
  readonly untilMs: number;

  constructor(source: string, refusedWith: number, untilMs: number) {
    super(`waiting after HTTP ${refusedWith}`);
    this.name = 'SourceWaiting';
    this.source = source;
    this.untilMs = untilMs;
  }
}

export type Backoff = {
  /** What this source is waiting out, or null when it may be asked now. */
  waiting(source: string): { untilMs: number; status: number } | null;
  /** A 429 or 403 came back: wait 2 minutes, or twice the last wait (30 minutes at most). */
  refused(source: string, status: number): void;
  /** How many times this source has refused so far: an ask notes it before it goes, and hands it to `answered`. */
  refusals(source: string): number;
  /**
   * A good answer: the source is asked normally again, and the next refusal starts at 2 minutes. An answer to an ask
   * that went BEFORE the source's latest refusal (`refusalsBefore` is lower than the count now) clears nothing: asks
   * sent just before a limit trips still come back good, and must not wipe out the wait the refusal started.
   */
  answered(source: string, refusalsBefore?: number): void;
};

export function createBackoff(now: () => number = Date.now): Backoff {
  const sources = new Map<string, { untilMs: number; waitMs: number; status: number }>();
  const refusedTimes = new Map<string, number>();
  return {
    waiting(source) {
      const state = sources.get(source);
      return state && state.untilMs > now() ? { untilMs: state.untilMs, status: state.status } : null;
    },
    refused(source, status) {
      const t = now();
      refusedTimes.set(source, (refusedTimes.get(source) ?? 0) + 1);
      const before = sources.get(source);
      // Several asks can be in the air when the source starts refusing: they count as one refusal, not five doublings.
      if (before && before.untilMs > t) return;
      // A source left alone for a long while after its wait starts again from the first wait.
      const carriesOn = before !== undefined && t - before.untilMs <= BACKOFF_MOST_MS;
      const waitMs = carriesOn ? Math.min(before.waitMs * 2, BACKOFF_MOST_MS) : BACKOFF_FIRST_MS;
      sources.set(source, { untilMs: t + waitMs, waitMs, status });
    },
    refusals(source) {
      return refusedTimes.get(source) ?? 0;
    },
    answered(source, refusalsBefore) {
      if (refusalsBefore !== undefined && refusalsBefore < (refusedTimes.get(source) ?? 0)) return;
      sources.delete(source);
    },
  };
}

/** The one backoff LEAGUEBOT's server shares between all its routes. */
export const sourceBackoff: Backoff = createBackoff();

/**
 * Asks a source through its backoff: fails at once with `SourceWaiting` while the source waits out a refusal; notes a
 * 429 or 403 (and passes the error on, so the caller's fallback runs as before); clears the wait on a good answer, unless
 * the source refused another ask while this one was in the air. Any other failure (a timeout, a 500, "not found")
 * changes nothing.
 */
export async function askSource<T>(source: string, ask: () => Promise<T>, backoff: Backoff = sourceBackoff): Promise<T> {
  const waiting = backoff.waiting(source);
  if (waiting) throw new SourceWaiting(source, waiting.status, waiting.untilMs);
  const refusalsBefore = backoff.refusals(source);
  let answer: T;
  try {
    answer = await ask();
  } catch (error) {
    const status = error !== null && typeof error === 'object' ? (error as { status?: unknown }).status : undefined;
    if (typeof status === 'number' && SLOW_DOWN_STATUSES.includes(status)) backoff.refused(source, status);
    throw error;
  }
  backoff.answered(source, refusalsBefore);
  return answer;
}
