import type { KinoTitle } from './kino';
import { buildUrl, safeFetchJson, type FetchLike } from './safe-fetch';
import type { VidsrcAvailability } from './vidsrc-embeds';
export type { VidsrcAvailability } from './vidsrc-embeds';

/**
 * VidSrc availability checker. SERVER ONLY: the page asks /api/web/kino/vidsrc.
 * Embed URL builders are in vidsrc-embeds.ts (browser-safe).
 */

const VIDSRC_HOST = 'vidsrc.sh';
const VIDSRC_INFO_TIMEOUT_MS = 5_000;

/** Whether VidSrc has a movie or show, by its info endpoint (200 = yes, 404 = no). */
async function checkOne(type: 'movie' | 'tv', tmdbId: number, fetchImpl: FetchLike): Promise<boolean> {
  const url = buildUrl(VIDSRC_HOST, ['info', type, `${tmdbId}.json`]);
  try {
    await safeFetchJson(url, {
      allowedHosts: [VIDSRC_HOST],
      fetchImpl,
      timeoutMs: VIDSRC_INFO_TIMEOUT_MS,
    });
    return true;
  } catch {
    return false;
  }
}

/** Every asked title's VidSrc availability, by `kinoTitleKey`. Never throws. */
export async function checkVidsrcAvailability(
  titles: readonly KinoTitle[],
  fetchImpl: FetchLike,
): Promise<Record<string, VidsrcAvailability>> {
  const results = await Promise.all(
    titles.map(async (title) => {
      const available = await checkOne(title.type, title.tmdbId, fetchImpl);
      return { key: `${title.type}-${title.tmdbId}`, available };
    }),
  );
  const answer: Record<string, VidsrcAvailability> = {};
  for (const result of results) {
    answer[result.key] = { available: result.available };
  }
  return answer;
}
