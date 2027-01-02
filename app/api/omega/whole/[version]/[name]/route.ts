import { readFile } from 'node:fs/promises';
import { wholeFile } from '../../../../../lib/backdrops/cyclical/whole-shelf';
import { clientAddress, makeRateLimiter } from '../../../../../lib/web/search/rate-limit';

/**
 * THE WHOLE's matter, one universe to a file (app/lib/backdrops/cyclical/whole-points.ts):
 *
 *   GET /api/omega/whole/<version>/<universe>.whole
 *     -> 200 with the file (some megabytes, packed), kept by the browser for a year (the version is in the address); 404 for anything else, and for a universe that has none;
 *        429 past 12 a minute or 200 a day from one address (a page asks for one, and a next one only once the universe is another).
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const perMinute = makeRateLimiter(12, 60_000);
const perDay = makeRateLimiter(200, 24 * 3600 * 1000);

const words = (status: number, text: string) => new Response(text, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });

export async function GET(request: Request, context: { params: Promise<{ version: string; name: string }> }): Promise<Response> {
  const site = request.headers.get('sec-fetch-site');
  if (site !== null && site !== 'same-origin') return words(403, 'not from this site');
  const { version, name } = await context.params;
  const file = wholeFile(version, name);
  if (file === null) return words(404, 'No such universe.');
  const address = clientAddress(request.headers);
  if (!perMinute.allow(address) || !perDay.allow(address)) return words(429, 'Too many universes asked for. Wait a minute.');
  try {
    const body = await readFile(/* turbopackIgnore: true */ file);
    return new Response(new Uint8Array(body), { headers: { 'Content-Type': 'application/octet-stream', 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' } });
  } catch {
    return words(404, 'No such universe.');
  }
}
