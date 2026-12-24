/**
 * What a source says beyond the item itself, read from the answer it already sent (never an extra ask). Only SEARCH shows
 * counts (MEDIA never does; keeping them out of MEDIA was the recommended default, not asked of Luke), so they never join `WebItem`: they travel beside it, only when asked for.
 */
export type SourceFacts = {
  count?: { n: number; of: 'views' | 'watching' | 'downloads' };
  bytes?: number;
  width?: number;
  height?: number;
  /** The source's own badge (`4K`), where it gives no size in dots. */
  badge?: '4K' | '8K' | 'HD';
  /** The maker's own icon: SERVER's name for it (app/lib/web/icons/). */
  makerIcon?: string;
};

const whole = (value: unknown, most: number): number | undefined => (typeof value === 'number' && Number.isSafeInteger(value) && value > 0 && value <= most ? value : undefined);

/** A source's facts read back through one door: anything odd is dropped. */
export function readFacts(value: unknown): SourceFacts {
  const facts = (typeof value === 'object' && value !== null ? value : {}) as Record<string, unknown>;
  const count = (typeof facts.count === 'object' && facts.count !== null ? facts.count : {}) as Record<string, unknown>;
  const n = count.n === 0 ? 0 : whole(count.n, Number.MAX_SAFE_INTEGER);
  const of = count.of === 'views' || count.of === 'watching' || count.of === 'downloads' ? count.of : undefined;
  return {
    ...(n !== undefined && of !== undefined ? { count: { n, of } } : {}),
    ...(whole(facts.bytes, 2 ** 50) === undefined ? {} : { bytes: facts.bytes as number }),
    ...(whole(facts.width, 100_000) === undefined || whole(facts.height, 100_000) === undefined ? {} : { width: facts.width as number, height: facts.height as number }),
    ...(facts.badge === '4K' || facts.badge === '8K' || facts.badge === 'HD' ? { badge: facts.badge } : {}),
    ...(typeof facts.makerIcon === 'string' && /^[0-9a-f]{32}$/.test(facts.makerIcon) ? { makerIcon: facts.makerIcon } : {}),
  };
}

