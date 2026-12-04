import type { FetchLike } from '../web/safe-fetch';
import { downloadMember, type MemberVerifier } from '../web/download-member';
import { clientAddress, makeRateLimiter } from '../web/search/rate-limit';
import { PASTE_INSTEAD, pageLinkOf, type PageLink } from './import-parse';
import { SIGN_IN_TO_IMPORT, TOO_MANY } from './match-route';
import { readPage, type PageRead } from './read-pages';

/**
 * `POST /api/playlists/read` (SPEC-downloads-playlists.md, build 6; Luke's answer 5: "Both", the link first):
 *   { link: "https://open.spotify.com/playlist/..." | "https://music.apple.com/..." | "spotify:playlist:..." }
 *   -> { name, songs, dropped, cut, platform, partial?, total?, thin? } | { error }
 * Signed-in members only. The link is checked again here (`pageLinkOf`): only its parts are used, the page's address is
 * built from them. A list read is kept 10 minutes in memory (a second look at the same list asks nobody); nothing is
 * written anywhere. Every refusal ends with the way that always works: `PASTE_INSTEAD`.
 */

export const NOT_A_LINK = `THAT IS NOT A SPOTIFY OR APPLE MUSIC PLAYLIST OR ALBUM LINK. ${PASTE_INSTEAD}`;
export const PAGE_UNREAD = `THAT PAGE COULD NOT BE READ (IT MAY BE PRIVATE, GONE, OR THE PLATFORM CHANGED IT). ${PASTE_INSTEAD}`;
export const PAGE_UNREACHED = `SPOTIFY OR APPLE MUSIC DID NOT ANSWER. TRY AGAIN IN A MOMENT, OR ${PASTE_INSTEAD}`;

// A list is one page read: 10 a minute per account, 30 for the whole server (gentle on SERVER's home connection).
const perAccount = makeRateLimiter(10, 60_000);
const perServer = makeRateLimiter(30, 60_000);

const KEEP_MS = 10 * 60_000;
const KEEP_MAX = 60;
type Kept = Map<string, { at: number; read: PageRead }>;
const shared = ((globalThis as { __debaserPlaylistRead?: { kept?: Kept } }).__debaserPlaylistRead ??= {});

export type ReadDeps = {
  verifier?: MemberVerifier;
  env?: Record<string, string | undefined>;
  fetchImpl?: FetchLike;
  kept?: Kept;
  limits?: { account: ReturnType<typeof makeRateLimiter>; server: ReturnType<typeof makeRateLimiter> };
  now?: () => number;
};

function answer(body: Record<string, unknown>, status: number): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
}

const keyOf = (link: PageLink): string => (link.platform === 'apple' ? `apple|${link.storefront}|${link.what}|${link.id}` : `spotify|${link.what}|${link.id}`);

export async function readPlaylistPage(request: Request, deps: ReadDeps = {}): Promise<Response> {
  const userId = await downloadMember(request.headers, { verifier: deps.verifier, env: deps.env });
  if (userId === null) return answer({ error: SIGN_IN_TO_IMPORT }, 401);
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const link = typeof body?.link === 'string' && body.link.length <= 400 ? pageLinkOf(body.link.trim()) : null;
  if (link === null) return answer({ error: NOT_A_LINK }, 400);

  const now = (deps.now ?? Date.now)();
  const kept = deps.kept ?? (shared.kept ??= new Map());
  const key = keyOf(link);
  const hit = kept.get(key);
  if (hit && now - hit.at < KEEP_MS) return answer(out(hit.read), 200);

  const limits = deps.limits ?? { account: perAccount, server: perServer };
  if (!limits.account.allow(`${userId}|${clientAddress(request.headers)}`) || !limits.server.allow('all')) return answer({ error: TOO_MANY }, 429);

  let read: PageRead | null;
  try {
    read = await readPage(link, deps.fetchImpl);
  } catch (error) {
    const status = (error as { status?: number }).status;
    // The platform answered "not found" (or "not yours"): the list is private or gone, not a fault of the connection.
    return status === 404 || status === 403 || status === 400 ? answer({ error: PAGE_UNREAD }, 404) : answer({ error: PAGE_UNREACHED }, 502);
  }
  if (read === null) return answer({ error: PAGE_UNREAD }, 422);
  // A THIN read came from Apple's fallback block: not kept, so the next ask tries the full page again.
  if (read.thin) return answer(out(read), 200);
  kept.delete(key);
  kept.set(key, { at: now, read });
  while (kept.size > KEEP_MAX) kept.delete(kept.keys().next().value as string);
  return answer(out(read), 200);
}

function out(page: PageRead): Record<string, unknown> {
  return {
    ...page.read,
    platform: page.platform,
    ...(page.partial ? { partial: true } : {}),
    ...(page.total !== undefined ? { total: page.total } : {}),
    ...(page.thin ? { thin: true } : {}),
  };
}
