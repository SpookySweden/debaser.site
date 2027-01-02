import { readFile } from 'node:fs/promises';
import { tableFile } from '../../../../../lib/backdrops/cyclical/table-shelf';
import { clientAddress, makeRateLimiter } from '../../../../../lib/web/search/rate-limit';

/**
 * THE TRUE MAP's tables (app/lib/backdrops/cyclical/true-map.ts), one for a universe:
 *
 *   GET /api/omega/table/<version>/<universe>
 *     -> 200 with the file (gzip, some 0.45 MB, as it lies there), kept by the browser for good: the same address is always the same table;
 *        404 where there is none (not kept: it may come yet); 429 past 60 a minute or 2,000 a day from one address (a page asks for two as it opens, then one a universe).
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const perMinute = makeRateLimiter(60, 60_000);
const perDay = makeRateLimiter(2000, 24 * 3600 * 1000);

const words = (status: number, text: string) => new Response(text, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });

export async function GET(request: Request, context: { params: Promise<{ version: string; name: string }> }): Promise<Response> {
  const site = request.headers.get('sec-fetch-site');
  if (site !== null && site !== 'same-origin') return words(403, 'not from this site');
  const address = clientAddress(request.headers);
  if (!perMinute.allow(address) || !perDay.allow(address)) return words(429, 'Too many tables asked for. Wait a minute.');
  const { version, name } = await context.params;
  const file = tableFile(version, name, Date.now());
  if (file === null) return words(404, 'No such table.');
  try {
    const body = await readFile(/* turbopackIgnore: true */ file);
    return new Response(new Uint8Array(body), { headers: { 'Content-Type': 'application/octet-stream', 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' } });
  } catch {
    return words(404, 'No such table.');
  }
}
