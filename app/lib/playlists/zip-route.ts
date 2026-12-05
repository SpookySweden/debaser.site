import { downloadMember } from '../web/download-member';
import { toolsRefusal } from '../web/download-plan';
import { currentJobs, jobsFor, SIGN_IN_REFUSAL, type DownloadDeps } from '../web/download-route';
import { toolPaths, toolsReady } from '../web/download-tools';
import { clientAddress, makeRateLimiter } from '../web/search/rate-limit';
import { parseZipAsk } from './zip-job';

/**
 * `POST /api/playlists/zip` and `DELETE /api/playlists/zip?job=…` (SPEC-downloads-playlists.md decision 7, build 7), here
 * so a check can hand in a stand-in sign-in and job desk. Server-only.
 *
 * POST: a signed-in member's press (decision 1) with the part's songs (`zip-job.ts` `parseZipAsk` checks every one)
 * starts a zip on the site's one job desk and answers its number at once (202). It counts in that desk's limits: two jobs
 * at a time per account, three on the server, one zip per account, the folder's 20 GB. How far it is, and the finished
 * zip, come through the same job route and ticket as a YouTube download (`/api/web/download/jobs`), so DOWNLOADS shows
 * it as `ZIPPING SONG 12 OF 40`.
 * DELETE: the page's STOP, or its last word as it closes (`keepalive`): stops that account's job at once.
 */

const NEVER_KEPT = { 'Cache-Control': 'private, no-store', 'CDN-Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
const presses = makeRateLimiter(10, 60_000);
export const NOT_A_ZIP = "THAT ISN'T A PLAYLIST THE SERVER CAN ZIP.";

function said(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...NEVER_KEPT } });
}

export async function startZip(request: Request, deps: DownloadDeps = {}): Promise<Response> {
  const userId = await downloadMember(request.headers, { verifier: deps.verifier, env: deps.env });
  if (userId === null) return said({ error: SIGN_IN_REFUSAL }, 401);
  if (!presses.allow(`${userId}|${clientAddress(request.headers)}`)) return said({ error: 'TOO MANY PRESSES: WAIT A MINUTE.' }, 429);
  // Too big is refused on its stated length, before it is read.
  if (Number(request.headers.get('content-length') ?? 0) > 200_000) return said({ error: NOT_A_ZIP }, 413);
  const text = await request.text().catch(() => '');
  if (text.length > 200_000) return said({ error: NOT_A_ZIP }, 413);
  let body: unknown = null;
  try {
    body = JSON.parse(text);
  } catch {
    body = null;
  }
  const ask = parseZipAsk(body);
  if (ask === null) return said({ error: NOT_A_ZIP }, 400);
  const tools = toolPaths(deps.env);
  // Only a YouTube song needs the download tools: site and MEDIA songs are plain fetches.
  const needsTools = ask.songs.some((song) => song.source.kind === 'youtube');
  if (needsTools && !(deps.toolsReady ?? toolsReady)(tools)) return said({ error: toolsRefusal('YOUTUBE') }, 503);
  const started = jobsFor(deps, tools).start(userId, { zip: ask, title: ask.name });
  if ('refused' in started) return said({ error: started.refused }, 429);
  return said({ job: started.id }, 202);
}

export async function stopZip(request: Request, deps: DownloadDeps = {}): Promise<Response> {
  const userId = await downloadMember(request.headers, { verifier: deps.verifier, env: deps.env });
  if (userId === null) return said({ error: SIGN_IN_REFUSAL }, 401);
  const id = new URL(request.url).searchParams.get('job') ?? '';
  const stopped = currentJobs(deps)?.stop(userId, id) ?? false;
  return said({ stopped }, stopped ? 200 : 404);
}
