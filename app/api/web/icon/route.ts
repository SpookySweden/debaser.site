import { bodyText } from '../../../lib/screens/host-server';
import { realGate, seeingOwner } from '../../../lib/seeing/server/gate';
import { iconHelper } from '../../../lib/web/icons/helper';
import { clientAddress, makeRateLimiter } from '../../../lib/web/search/rate-limit';

/**
 * The logos SERVER keeps for SEARCH's rows (lib/web/icons/helper.ts):
 *
 *   POST /api/web/icon { hosts: [host name, ...] }   (up to 40)
 *     -> { icons: { [host]: this site's own address of the copy } }
 *
 * Only host names travel, never an address. Anybody gets the platforms' logos; web sites' only the owner's account (the session
 * token says which), for hosts a search here just sent (lib/web/icons/helper.ts says why). A host with nothing yet is simply
 * not in the answer, and is looked for next. Limited per address.
 */

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const HOSTS_MOST = 40;
const HEADERS = { 'Cache-Control': 'no-store' };
const perAddress = makeRateLimiter(60, 60_000);

/** Whether the session token is the owner's account; no token, or one that is nobody's, is not. */
async function isOwner(request: Request): Promise<boolean> {
  const token = /^Bearer ([\w.-]{20,4000})$/.exec(request.headers.get('authorization') ?? '')?.[1];
  if (token === undefined) return false;
  const gate = realGate();
  const person = (await gate.accountOf(token).catch(() => null))?.toLowerCase() ?? null;
  return person !== null && person === seeingOwner(gate.env);
}

export async function POST(request: Request): Promise<Response> {
  if (!perAddress.allow(clientAddress(request.headers))) return Response.json({ error: 'Too many requests. Wait a minute and try again.' }, { status: 429, headers: HEADERS });
  const owner = await isOwner(request);
  let hosts: unknown = null;
  try {
    hosts = (JSON.parse((await bodyText(request, 16 * 1024)) ?? 'null') as { hosts?: unknown } | null)?.hosts;
  } catch {
    // Not JSON: nothing is asked for, below.
  }
  if (!Array.isArray(hosts)) return Response.json({ error: 'Not understood.' }, { status: 400, headers: HEADERS });
  const asked = hosts.filter((host): host is string => typeof host === 'string' && host.length <= 253).slice(0, HOSTS_MOST);
  const held = await iconHelper().asked(asked, owner);
  return Response.json({ icons: Object.fromEntries(Object.entries(held).map(([host, key]) => [host, `/api/web/icon/${key}`])) }, { headers: HEADERS });
}
