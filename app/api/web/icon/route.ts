import { bodyText } from '../../../lib/screens/host-server';
import { iconHelper } from '../../../lib/web/icons/helper';
import { clientAddress, makeRateLimiter } from '../../../lib/web/search/rate-limit';

/**
 * The logos SERVER keeps for SEARCH's rows (lib/web/icons/helper.ts):
 *
 *   POST /api/web/icon { hosts: [host name, ...], passes: { [host]: pass }, refs: [channel code, ...] }   (up to 40 of each)
 *     -> { icons: { [host or code]: this site's own address of the copy } }
 *
 * Only host names travel, never an address. Every reader gets logos: the platforms' for anybody, a web site's with the pass a
 * search here gave for it (lib/web/icons/helper.ts). A host with nothing yet is simply not in the answer, and is looked for
 * next. Limited per address, and so is how many never-visited sites one visitor can set off in a day.
 */

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const HOSTS_MOST = 40;
const HEADERS = { 'Cache-Control': 'no-store' };
const perAddress = makeRateLimiter(60, 60_000);
/** Sites visited for the first time on one visitor's account, a day: a share of the helper's own day. */
const newPerAddress = makeRateLimiter(100, 24 * 3_600_000);
/** Channel pictures a visitor sets off for the first time, a day: their own share, so sites' logos keep theirs. */
const picturesPerAddress = makeRateLimiter(200, 24 * 3_600_000);

export async function POST(request: Request): Promise<Response> {
  if (!perAddress.allow(clientAddress(request.headers))) return Response.json({ error: 'Too many requests. Wait a minute and try again.' }, { status: 429, headers: HEADERS });
  let hosts: unknown = null;
  let passes: unknown = null;
  let refs: unknown = null;
  try {
    const body = JSON.parse((await bodyText(request, 16 * 1024)) ?? 'null') as { hosts?: unknown; passes?: unknown; refs?: unknown } | null;
    hosts = body?.hosts;
    passes = body?.passes;
    refs = body?.refs;
  } catch {
    // Not JSON: nothing is asked for, below.
  }
  if (!Array.isArray(hosts)) return Response.json({ error: 'Not understood.' }, { status: 400, headers: HEADERS });
  const asked = hosts.filter((host): host is string => typeof host === 'string' && host.length <= 253).slice(0, HOSTS_MOST);
  const given = Object.fromEntries(Object.entries(typeof passes === 'object' && passes !== null ? passes : {}).filter((each): each is [string, string] => typeof each[1] === 'string').slice(0, HOSTS_MOST));
  const visitor = clientAddress(request.headers);
  const codes = (Array.isArray(refs) ? refs : []).filter((ref): ref is string => typeof ref === 'string' && ref.length === 32).slice(0, HOSTS_MOST);
  const held = await iconHelper().asked(asked, given, () => newPerAddress.allow(visitor), codes, () => picturesPerAddress.allow(visitor));
  return Response.json({ icons: Object.fromEntries(Object.entries(held).map(([host, key]) => [host, `/api/web/icon/${key}`])) }, { headers: HEADERS });
}
