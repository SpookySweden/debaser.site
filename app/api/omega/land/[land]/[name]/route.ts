import { readFile } from 'node:fs/promises';
import { landFile } from '../../../../../lib/backdrops/land-shelf';
import { clientAddress, makeRateLimiter } from '../../../../../lib/web/search/rate-limit';

/**
 * A prepared land for the page to fly over (app/lib/backdrops/fly-the-land-file.ts), ten files of some 50 MB in all:
 *
 *   GET /api/omega/land/<land>-<version>/<file>?v=<its sum>
 *     -> 200 with the file, kept by the browser for a year (version and sum are in the address); 404 for anything else;
 *        429 past 60 a minute or 400 a day from one address (six whole lands a minute, forty a day).
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const perMinute = makeRateLimiter(60, 60_000);
const perDay = makeRateLimiter(400, 24 * 3600 * 1000);

const words = (status: number, text: string) => new Response(text, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });

export async function GET(request: Request, context: { params: Promise<{ land: string; name: string }> }): Promise<Response> {
  const site = request.headers.get('sec-fetch-site');
  if (site !== null && site !== 'same-origin') return words(403, 'not from this site');
  const address = clientAddress(request.headers);
  if (!perMinute.allow(address) || !perDay.allow(address)) return words(429, 'Too many lands asked for. Wait a minute.');
  const { land, name } = await context.params;
  const file = landFile(land, name);
  if (file === null) return words(404, 'No such land.');
  try {
    const body = await readFile(/* turbopackIgnore: true */ file);
    return new Response(new Uint8Array(body), { headers: { 'Content-Type': 'application/octet-stream', 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' } });
  } catch {
    return words(404, 'No such land.');
  }
}
