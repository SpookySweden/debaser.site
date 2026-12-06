// Owner: GRAVITY (R1206-08, SPEC-starfield-3 push 4, "THE SERVER HELPS").
import { bakeCache } from '../../../../../lib/backdrops/shared/bake-cache';
import { sumOf } from '../../../../../lib/backdrops/shared/bakers';
import { clientAddress, makeRateLimiter } from '../../../../../lib/web/search/rate-limit';

/**
 * CYCLICAL OMEGA's seed fields, baked once on SERVER and kept (app/lib/backdrops/shared/bake-cache.ts):
 *
 *   GET /api/omega/bake/<kind>/v<version>-<rest>
 *     -> 200 with the bytes (the same a page would bake for itself, app/lib/backdrops/shared/bakers.ts), kept by the
 *        browser for a year (the version is in the address), X-Bake-Sum to check them by;
 *        400 for an unknown kind, a bad key or an old version; 429 past 60 a minute or 600 an hour from one address;
 *        503 when 8 bakes already wait (come back in a few seconds; the page bakes for itself meanwhile).
 */

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const perMinute = makeRateLimiter(60, 60_000);
const perHour = makeRateLimiter(600, 60 * 60_000);

const words = (status: number, text: string, more: Record<string, string> = {}) =>
  new Response(text, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', ...more } });

export async function GET(request: Request, context: { params: Promise<{ kind: string; key: string }> }): Promise<Response> {
  // For this site's own pages only (as the sound relay): another site's page can't spend this server's processor.
  const site = request.headers.get('sec-fetch-site');
  if (site !== null && site !== 'same-origin') return words(403, 'not from this site');
  const address = clientAddress(request.headers);
  if (!perMinute.allow(address) || !perHour.allow(address)) return words(429, 'Too many bakes asked for. Wait a minute.', { 'Retry-After': '60' });
  const { kind, key } = await context.params;
  const answer = await bakeCache().get(kind, key);
  if (answer.status === 'bad') return words(400, 'No such bake.');
  if (answer.status === 'busy') return words(503, 'Busy baking. Try again in a few seconds.', { 'Retry-After': '5' });
  return new Response(answer.body as BodyInit, {
    headers: {
      'Content-Type': 'application/octet-stream',
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
      'X-Bake-Sum': sumOf(answer.body),
      'X-Bake-From': answer.from,
    },
  });
}
