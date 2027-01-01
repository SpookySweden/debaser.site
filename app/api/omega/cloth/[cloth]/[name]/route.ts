import { readFile } from 'node:fs/promises';
import { clothFile } from '../../../../../lib/backdrops/cyclical/cloth-shelf';
import { clientAddress, makeRateLimiter } from '../../../../../lib/web/search/rate-limit';

/**
 * THE APPROACH's woven cloth, in small pieces (app/lib/backdrops/cyclical/cloth-file.ts):
 *
 *   GET /api/omega/cloth/<cloth>-<version>/<file>
 *     -> 200 with the file, kept by the browser for a year (the version is in the address); 404 for anything else;
 *        429 past 6,000 a minute from one address (the whole cloth is some 4,700 files, and a large window on a quick line asks for most of them).
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const perMinute = makeRateLimiter(6000, 60_000);

const words = (status: number, text: string) => new Response(text, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });

export async function GET(request: Request, context: { params: Promise<{ cloth: string; name: string }> }): Promise<Response> {
  const site = request.headers.get('sec-fetch-site');
  if (site !== null && site !== 'same-origin') return words(403, 'not from this site');
  if (!perMinute.allow(clientAddress(request.headers))) return words(429, 'Too many pieces asked for. Wait a minute.');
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
