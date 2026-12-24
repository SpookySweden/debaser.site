import { existsSync } from 'node:fs';
import { iconHelper } from '../../../lib/web/icons/helper';
import { siteLogo } from '../../../lib/web/icons/hosts';
import { holdsAddress } from '../../../lib/web/link-shape';
import { searchText } from '../../../lib/web/search';
import { clientAddress } from '../../../lib/web/search/rate-limit';
import { findSites } from '../../../lib/web/search/sites';
import { makeSitesLimit } from '../../../lib/web/search/sites-limit';

/**
 * WEB, the key on MEDIA's search box (lib/web/search/sites.ts):
 *
 *   POST /api/web/sites  {"q": "<words>"}  ->  { source, sites: [{ address, site, title, says }] }  or  { problem }
 *
 * A POST, so the words are never part of an address: addresses are what proxies and access logs write down. Nothing here logs
 * them either. Only a page of this site may ask (its own browser says so; the JSON type makes any other site's page ask leave first,
 * and none is given), and each visitor only so often. A source that is slow, busy or down is a plain 200 with its problem: the page
 * has words for each, and MEDIA's own search never waits on this one.
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 20;

const BODY_MOST = 2_000;
/** While Luke plays (this file is there) SearXNG rests: the small-web searches answer instead. */
const matchOn = (): boolean => existsSync(/* turbopackIgnore: true */ process.env.MATCH_ON_FILE || 'I:\\DEBASER\\sessions\\MATCH-ON');
const overLimit = makeSitesLimit();

const json = (body: Record<string, unknown>, status = 200): Response => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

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
  if (Number(request.headers.get('content-length')) > BODY_MOST) return null;
  const reader = request.body?.getReader();
  if (reader === undefined) return null;
  const pieces: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return Buffer.concat(pieces).toString('utf8');
    size += value.byteLength;
    if (size > BODY_MOST) {
      await reader.cancel().catch(() => undefined);
      return null;
    }
    pieces.push(value);
  }
}

export async function POST(request: Request): Promise<Response> {
  if (!fromThisSite(request)) return json({ problem: 'refused' }, 403);
  if (!(request.headers.get('content-type') ?? '').toLowerCase().startsWith('application/json')) return json({ problem: 'refused' }, 415);
  let q: unknown;
  try {
    q = (JSON.parse((await shortBody(request)) ?? 'null') as { q?: unknown } | null)?.q;
  } catch {
    q = undefined;
  }
  // A pasted address is not words: it may be private, and is never handed to a search.
  const words = typeof q !== 'string' || holdsAddress(q) ? null : searchText(q);
  if (words === null) return json({ problem: 'refused' }, 400);
  const over = await overLimit(clientAddress(request.headers));
  if (over !== null) return json({ problem: over }, 429);
  // `no-store`: Next keeps no copy of an address with somebody's words in it.
  const found = await findSites(words, { fetch: (input, init) => fetch(input, { ...init, cache: 'no-store' }), signal: request.signal, searxng: matchOn() ? undefined : process.env.SEARXNG_URL });
  if (!('sites' in found)) return json(found);
  // Each site goes out with the pass that lets its logo be asked for (lib/web/icons/helper.ts).
  const passes = await iconHelper().passes(found.sites.flatMap((site) => siteLogo(site.address)?.host ?? []));
  return json({ ...found, sites: found.sites.map((site) => ({ ...site, pass: passes[siteLogo(site.address)?.host ?? ''] })) });
}
