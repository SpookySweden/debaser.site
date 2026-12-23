import { KINO_SOURCES_MAX, parseKinoTitleKey, type KinoTitle } from '../../../../lib/web/kino';
import { checkVidsrcAvailability } from '../../../../lib/web/vidsrc';
import { cachedFetch } from '../../../../lib/web/search/cached-fetch';
import { clientAddress, makeRateLimiter } from '../../../../lib/web/search/rate-limit';

/**
 * Whether VidSrc has each KINO title:
 *
 *   GET /api/web/kino/vidsrc?titles=movie-157336,tv-1399   ->  { vidsrc: { 'movie-157336': { available: true }, ... } }
 *
 * The page asks once per page of rows, after the rows are drawn, alongside the kino/sources request.
 * Open to signed-out visitors too, like all of MEDIA since 2026-11-09.
 */

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 15;

const perAddress = makeRateLimiter(60, 60_000);

function json(body: Record<string, unknown>, status: number): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'private, no-store' } });
}

export async function GET(request: Request): Promise<Response> {
  if (!perAddress.allow(clientAddress(request.headers))) return json({ error: 'Too many requests. Wait a minute and try again.' }, 429);

  const asked = (new URL(request.url).searchParams.get('titles') ?? '').split(',').filter((part) => part.length > 0);
  if (asked.length === 0 || asked.length > KINO_SOURCES_MAX) return json({ error: 'Ask for 1 to 20 titles.' }, 400);
  const titles = asked.map(parseKinoTitleKey);
  if (titles.some((title) => title === null)) return json({ error: 'Those are not titles.' }, 400);

  const vidsrc = await checkVidsrcAvailability(titles as KinoTitle[], cachedFetch);
  return json({ vidsrc }, 200);
}
