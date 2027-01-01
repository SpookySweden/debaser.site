import { readFile } from 'node:fs/promises';
import { clothFile } from '../../../../../lib/backdrops/cyclical/cloth-shelf';
import { clientAddress, makeRateLimiter } from '../../../../../lib/web/search/rate-limit';

/**
 * THE APPROACH's woven cloth, in small pieces (app/lib/backdrops/cyclical/cloth-file.ts):
 *
 *   GET /api/omega/cloth/<cloth>-<version>/<file>
 *     -> 200 with the file, kept by the browser for a year (the version is in the address); 404 for anything else;
 *        429 past 3,000 a minute or 15,000 a day from one address (the whole cloth is some 4,700 files, and a large window on a quick line
 *        asked for 2,700 within a minute; a day's are about three whole cloths).
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const perMinute = makeRateLimiter(3000, 60_000);
const perDay = makeRateLimiter(15_000, 24 * 3600 * 1000);

const words = (status: number, text: string) => new Response(text, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });

export async function GET(request: Request, context: { params: Promise<{ cloth: string; name: string }> }): Promise<Response> {
  const site = request.headers.get('sec-fetch-site');
  if (site !== null && site !== 'same-origin') return words(403, 'not from this site');
  const address = clientAddress(request.headers);
  if (!perMinute.allow(address) || !perDay.allow(address)) return words(429, 'Too many pieces asked for. Wait a minute.');
  const { cloth, name } = await context.params;
  const file = clothFile(cloth, name);
  if (file === null) return words(404, 'No such piece.');
  try {
    const body = await readFile(/* turbopackIgnore: true */ file);
    return new Response(new Uint8Array(body), { headers: { 'Content-Type': name.endsWith('.json') ? 'application/json' : 'application/octet-stream', 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' } });
  } catch {
    return words(404, 'No such piece.');
  }
}
