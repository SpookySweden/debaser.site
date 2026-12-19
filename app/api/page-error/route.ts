import { readLine } from '../../lib/ops/page-error-line';
import { makeRateLimiter } from '../../lib/web/search/rate-limit';

/**
 * WRITTEN DOWN FOR REPAIR: what broke on somebody's page, as one line in this server's own log (on SERVER, `site.log`), so it
 * can be found and mended (app/lib/ops/page-errors.ts sends it, page-error-line.ts says what it holds):
 *
 *   POST /api/page-error  (one JSON line)  ->  204 whatever was sent, so it can never disturb the page that asks;
 *                                              403 for anybody but a page of this site, and nothing is read
 *
 * Nothing is stored anywhere else. What is too long, not a line, or past the minute's share is let go without a word.
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MOST_BYTES = 8 * 1024;
/** For everybody together: one fault on every open page at once must not fill the log. */
const share = makeRateLimiter(60, 60_000);

/** Browsers say where a request comes from; one too old for that still names its site. Neither said: not a page. */
function fromThisSite(request: Request): boolean {
  const site = request.headers.get('sec-fetch-site');
  if (site !== null) return site === 'same-origin';
  try {
    return new URL(request.headers.get('origin') ?? '').host === request.headers.get('host');
  } catch {
    return false;
  }
}

/** The body, or null past the limit: read a piece at a time, so a huge one is never held. */
async function shortBody(request: Request): Promise<string | null> {
  if (Number(request.headers.get('content-length')) > MOST_BYTES) return null;
  const reader = request.body?.getReader();
  if (reader === undefined) return null;
  const pieces: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return Buffer.concat(pieces).toString('utf8');
    size += value.byteLength;
    if (size > MOST_BYTES) {
      await reader.cancel().catch(() => undefined);
      return null;
    }
    pieces.push(value);
  }
}

export async function POST(request: Request): Promise<Response> {
  if (!fromThisSite(request)) return new Response('not from this site', { status: 403 });
  // A body that breaks off half way is nothing to write down.
  const body = await shortBody(request).catch(() => null);
  const line = body === null ? null : readLine(body);
  if (line !== null && share.allow('everybody')) {
    // `site`: the commit this server runs. A page open since before the last update is older than it by its `after`.
    console.error(`[page-error] ${JSON.stringify({ at: new Date().toISOString(), site: (process.env.DEBASER_BUILD_COMMIT ?? '').slice(0, 8), ...line })}`);
  }
  return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
}
