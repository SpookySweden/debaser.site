/**
 * How much of the web one person may search through this site, so nobody can use the server as their own search engine, and how much
 * everybody together may, so the free sources are not leaned on. Counted in memory by the visitor's address (`clientAddress`), which is
 * only ever a counter's key: a restart starts the counts again. SERVER ONLY.
 */
import { makeRateLimiter } from './rate-limit';

export const SITES_LIMITS = { minuteEach: 10, dayEach: 150, minuteAll: 60, dayAll: 2_000 } as const;
const MINUTE_MS = 60_000;
const DAY_MS = 24 * 60 * MINUTE_MS;

/** Counts one search; which limit it is over, or null when it may go. A person's own limits are asked first, so one over theirs uses up nobody else's. */
export function makeSitesLimit(limits: { minuteEach: number; dayEach: number; minuteAll: number; dayAll: number } = SITES_LIMITS): (address: string, now?: number) => 'minute' | 'day' | null {
  const minuteEach = makeRateLimiter(limits.minuteEach, MINUTE_MS);
  const dayEach = makeRateLimiter(limits.dayEach, DAY_MS);
  const minuteAll = makeRateLimiter(limits.minuteAll, MINUTE_MS);
  const dayAll = makeRateLimiter(limits.dayAll, DAY_MS);
  return (address, now = Date.now()) => {
    if (!minuteEach.allow(address, now)) return 'minute';
    if (!dayEach.allow(address, now)) return 'day';
    if (!minuteAll.allow('all', now)) return 'minute';
    return dayAll.allow('all', now) ? null : 'day';
  };
}
