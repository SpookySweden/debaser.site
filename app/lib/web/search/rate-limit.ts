/**
 * A small per-address limit for the search routes. In memory, so it is per server instance: on Vercel
 * each warm instance keeps its own count. That is enough to stop one visitor hammering the platforms
 * through us; the day-long fetch cache (cached-fetch.ts) keeps repeats free anyway.
 */
export type RateLimiter = { allow(key: string, now?: number): boolean };

const MAX_KEYS = 5_000;

export function makeRateLimiter(limit: number, windowMs: number): RateLimiter {
  const hits = new Map<string, number[]>();
  return {
    allow(key, now = Date.now()) {
      const recent = (hits.get(key) ?? []).filter((at) => now - at < windowMs);
      if (recent.length >= limit) {
        hits.set(key, recent);
        return false;
      }
      recent.push(now);
      hits.delete(key);
      hits.set(key, recent);
      // Oldest first in a Map: drop the longest-quiet addresses once there are too many.
      while (hits.size > MAX_KEYS) hits.delete(hits.keys().next().value as string);
      return true;
    },
  };
}

/** The key a search route counts by: the site's one reading of a visitor's address. */
export { visitorAddress as clientAddress } from '../../net/visitor-address';

const DAY_MS = 24 * 60 * 60 * 1000;

type Budgeted = { platform: string; dailyBudget?: { perAddress: number; perInstance: number } };

/**
 * Daily budgets for the quota-limited providers, per address and per instance, both in memory (so per warm
 * instance on Vercel). Returns, for one caller, the `spendBudget` a search hands its providers. A count shared
 * across instances would need a table; this keeps one visitor from spending a platform's whole day.
 */
export function makeDailyBudgets(providers: readonly Budgeted[]): (address: string) => (platform: string) => boolean {
  const limits = new Map<string, { address: RateLimiter; instance: RateLimiter }>();
  for (const provider of providers) {
    if (!provider.dailyBudget) continue;
    limits.set(provider.platform, {
      address: makeRateLimiter(provider.dailyBudget.perAddress, DAY_MS),
      instance: makeRateLimiter(provider.dailyBudget.perInstance, DAY_MS),
    });
  }
  return (address) => (platform) => {
    const limit = limits.get(platform);
    if (!limit) return true;
    // The address is asked first, so a visitor over their own budget does not use up the instance's.
    return limit.address.allow(address) && limit.instance.allow('all');
  };
}
