import { createReadStream, rm } from 'node:fs';
import { join } from 'node:path';
import { downloadPlan, isFilePlatform, isToolPlatform, safeFileName, toolsRefusal, TOOL_PLATFORMS } from './download-plan';
import { downloadMember, type MemberVerifier } from './download-member';
import { downloadFetch, locateDownload, openDownload, publicOnly, type AddressLookup, type OpenedDownload } from './download-files';
import { isZipRequest, makeJobDesk, type JobDesk, type TakenJob } from './download-jobs';
import { runZip } from '../playlists/zip-job';
import { makeTicketDesk, TICKET_MS } from './download-tickets';
import { toolPaths, toolsReady, type ToolPaths } from './download-tools';
import { jobSource, runYtdlp, ytdlpArgs } from './download-ytdlp';
import { SafeFetchError, type FetchLike } from './safe-fetch';
import { clientAddress, makeRateLimiter } from './search/rate-limit';
import type { WebItemKind } from './types';

/**
 * `POST /api/web/download` and `GET /api/web/download?ticket=…` (SPEC-downloads-playlists.md part 2, push 2), here so a check
 * can hand in a stand-in sign-in and a stand-in web. Server-only. The press:
 * 1. a signed-in member only (decision 1): no session, a bad one or a guest's answers 401 `SIGN IN TO DOWNLOAD.` before
 *    anything is read or fetched;
 * 2. what the item may come down as (`download-plan.ts`), from its platform, kind and choice, never an address;
 * 3. two at a time per account and six on the whole server, a place held from the press;
 * 4. the platform's file found and opened (`download-files.ts`) from an address worked out here from the item's id, every
 *    hop held to that platform's hosts and refused on a private, loopback or LAN address; or one plain line why not;
 * 5. a ticket for the browser to fetch it with, once, within two minutes, with the claim cookie only that browser holds.
 * Nothing about the account goes to the platform: no cookie, no sign-in, the site's own User-Agent.
 * Every answer is `private, no-store`; nothing is written anywhere.
 *
 * YouTube, Vimeo and Twitch (push 3) are made on the server first: the press checks the id, finds the tools (or answers
 * `toolsRefusal`), starts a job (`download-jobs.ts`, yt-dlp run as `download-ytdlp.ts` says) and answers its number;
 * `GET /api/web/download/jobs?job=…`, with the session, answers how far it is, and once it is READY the same ticket and
 * claim as above, so the browser fetches the finished file once and it is deleted after (the only file ever kept, at most
 * 30 minutes, in the tools' tmp folder).
 */
export type DownloadDeps = {
  verifier?: MemberVerifier;
  fetch?: FetchLike;
  lookup?: AddressLookup;
  env?: Record<string, string | undefined>;
  /** For a check: a job desk with a stand-in yt-dlp, and whether the tools are there. */
  jobs?: JobDesk;
  toolsReady?: (paths: ToolPaths) => boolean;
};

const NEVER_KEPT = {
  'Cache-Control': 'private, no-store',
  'CDN-Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
};

export const SIGN_IN_REFUSAL = 'SIGN IN TO DOWNLOAD.';
export const FETCH_REFUSAL = "THE PLATFORM DIDN'T HAND IT OVER JUST NOW: TRY AGAIN LATER.";
export const EXPIRED_REFUSAL = 'THAT DOWNLOAD HAS EXPIRED: PRESS DOWNLOAD AGAIN.';
export const NOT_DOWNLOADABLE = "THAT ISN'T SOMETHING THAT CAN BE DOWNLOADED.";
export const JOB_LOST = 'LOST WHEN THE SERVER RESTARTED: FETCH AGAIN';
export const JOB_WAITING = 'READY: WAITING FOR ONE OF YOUR DOWNLOADS TO FINISH';

const KINDS: readonly WebItemKind[] = ['audio', 'video', 'image', 'text', 'other'];
const presses = makeRateLimiter(30, 60_000);
// Asked once a second while a job is watched.
const polls = makeRateLimiter(180, 60_000);
/**
 * The ticket desk and the site's job desk live on one global: the press and the job route are separate route files, and
 * each may be given its own copy of this module, which must still see the same tickets and jobs.
 */
type Shared = { desk: ReturnType<typeof makeTicketDesk<OpenedDownload>>; jobs: JobDesk | null };
const shared: Shared = ((globalThis as { __debaserDownloads?: Shared }).__debaserDownloads ??= {
  desk: makeTicketDesk<OpenedDownload>((opened) => void opened.body.cancel().catch(() => undefined)),
  jobs: null,
});
const desk = shared.desk;

function said(error: string, status: number): Response {
  return new Response(JSON.stringify({ error }), { status, headers: { 'Content-Type': 'application/json', ...NEVER_KEPT } });
}
function answered(body: unknown, status: number, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...extra, ...NEVER_KEPT } });
}

/**
 * The site's own job desk, made at the first job after the site starts (which empties the folder of anything old). A
 * playlist zip (build 7) runs on the same desk, so it counts in the same limits.
 */
export function jobsFor(deps: DownloadDeps, tools: ToolPaths): JobDesk {
  if (deps.jobs) return deps.jobs;
  shared.jobs ??= makeJobDesk({
    dir: tools.tmp,
    // This process's running count, read by the rebuild before it stops the site (R1205-07, G:\DEBASER-HOST\wait-downloads.cjs).
    statusFile: join(/* turbopackIgnore: true */ tools.running, `${process.pid}.json`),
    run: ({ request, outBase }, report, signal) =>
      isZipRequest(request)
        ? runZip({ ask: request.zip, outBase }, report, signal, { tools, env: deps.env, fetch: deps.fetch, lookup: deps.lookup })
        : runYtdlp(tools.ytdlp, ytdlpArgs(request.source, request.choice, outBase, tools.ffmpeg), report, { signal }),
  });
  return shared.jobs;
}

/** The site's job desk if a job has made it (the zip's STOP asks it). */
export function currentJobs(deps: DownloadDeps = {}): JobDesk | null {
  return deps.jobs ?? shared.jobs;
}

export async function pressDownload(request: Request, deps: DownloadDeps = {}): Promise<Response> {
  const userId = await downloadMember(request.headers, { verifier: deps.verifier, env: deps.env });
  if (userId === null) return said(SIGN_IN_REFUSAL, 401);
  if (!presses.allow(`${userId}|${clientAddress(request.headers)}`)) return said('TOO MANY PRESSES: WAIT A MINUTE.', 429);

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const platform = body?.platform;
  const externalId = typeof body?.externalId === 'string' ? body.externalId : '';
  const kind = KINDS.find((each) => each === body?.kind);
  const title = typeof body?.title === 'string' ? body.title.slice(0, 300) : '';
  if (typeof platform !== 'string' || kind === undefined || externalId === '' || externalId.length > 300) return said(NOT_DOWNLOADABLE, 400);

  const plan = downloadPlan({ platform, kind, ...(body?.live === true ? { live: true as const } : {}) });
  if (plan.kind === 'none') return said(NOT_DOWNLOADABLE, 400);
  if (plan.kind === 'refused') return said(plan.why, 422);
  const choice = plan.choices.find((each) => each === body?.choice);
  if (choice === undefined) return said(NOT_DOWNLOADABLE, 400);

  if (plan.kind === 'job') {
    if (!isToolPlatform(platform)) return said(NOT_DOWNLOADABLE, 400);
    const tools = toolPaths(deps.env);
    if (!(deps.toolsReady ?? toolsReady)(tools)) return said(toolsRefusal(TOOL_PLATFORMS[platform]), 503);
    const source = jobSource(platform, externalId);
    if (source === null) return said(NOT_DOWNLOADABLE, 400);
    const started = jobsFor(deps, tools).start(userId, { platform, source, choice, title: title || externalId });
    if ('refused' in started) return said(started.refused, 429);
    return answered({ job: started.id }, 202);
  }

  if (!isFilePlatform(platform)) return said(NOT_DOWNLOADABLE, 400);
  const busy = desk.reserve(userId);
  if (busy !== null) return said(busy, 429);

  let issued = false;
  try {
    // Every hop of every fetch, the platform's API and its file alike, refused on a private, loopback or LAN address.
    const fetchImpl = publicOnly(deps.fetch ?? downloadFetch, deps.lookup);
    const located = await locateDownload(platform, externalId, choice, { fetch: fetchImpl });
    if ('refused' in located) return said(located.refused, 422);
    const opened = await openDownload(located.source, { fetch: fetchImpl });
    if ('refused' in opened) return said(opened.refused, 422);
    const name = safeFileName(title || externalId, opened.extension);
    const { ticket, claim } = desk.issue(userId, name, opened);
    issued = true;
    return new Response(JSON.stringify({ ticket, name }), {
      status: 200,
      headers: { 'Content-Type': 'application/json', 'Set-Cookie': claimCookie(ticket, claim, TICKET_MS / 1000), ...NEVER_KEPT },
    });
  } catch (failure) {
    if (failure instanceof SafeFetchError) return said(FETCH_REFUSAL, 502);
    throw failure;
  } finally {
    if (!issued) desk.release(userId);
  }
}

/**
 * The claim, in a cookie only the download address is sent (`Path`), that no script can read (`HttpOnly`), never sent from
 * another site (`SameSite=Strict`), and gone with the ticket. Named by the ticket's start, so two downloads don't share one.
 */
function claimName(ticket: string): string {
  return `debaser-dl-${ticket.slice(0, 12)}`;
}
function claimCookie(ticket: string, claim: string, seconds: number): string {
  return `${claimName(ticket)}=${claim}; Path=/api/web/download; Max-Age=${seconds}; HttpOnly; Secure; SameSite=Strict`;
}
function cookieValue(header: string | null, name: string): string {
  for (const part of (header ?? '').split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return rest.join('=');
  }
  return '';
}

/** A name in a header: plain letters as `filename`, and the whole name as `filename*`. */
export function attachmentHeader(name: string): string {
  const plain = name.replace(/[^A-Za-z0-9 ,.()&!_-]/g, '_');
  return `attachment; filename="${plain}"; filename*=UTF-8''${encodeURIComponent(name)}`;
}

export function fetchTicket(request: Request): Response {
  const token = new URL(request.url).searchParams.get('ticket') ?? '';
  const held = desk.redeem(token, cookieValue(request.headers.get('cookie'), claimName(token)));
  if (held === null) return new Response(EXPIRED_REFUSAL, { status: 410, headers: { 'Content-Type': 'text/plain; charset=utf-8', ...NEVER_KEPT } });
  const { value: opened, name, finish } = held;
  // The count ends however the transfer does: finished, failed part way, or stopped by the browser.
  const reader = opened.body.getReader();
  const counted = new ReadableStream<Uint8Array>({
    async pull(controller) {
      try {
        const next = await reader.read();
        if (next.done) {
          finish();
          controller.close();
        } else controller.enqueue(next.value);
      } catch (failure) {
        finish();
        controller.error(failure);
      }
    },
    cancel(reason) {
      finish();
      return reader.cancel(reason).catch(() => undefined);
    },
  });
  request.signal?.addEventListener('abort', finish);
  return new Response(counted, {
    status: 200,
    headers: {
      'Content-Type': opened.type,
      'Content-Disposition': attachmentHeader(name),
      ...(opened.length !== null ? { 'Content-Length': String(opened.length) } : {}),
      // The claim has done its work.
      'Set-Cookie': claimCookie(token, '', 0),
      ...NEVER_KEPT,
    },
  });
}

const JOB_TYPES: Readonly<Record<string, string>> = { mp4: 'video/mp4', webm: 'video/webm', mkv: 'video/x-matroska', m4a: 'audio/mp4', mp3: 'audio/mpeg', opus: 'audio/ogg', ogg: 'audio/ogg', zip: 'application/zip' };

/**
 * A finished job's file as a download that deletes the file once its transfer ends, fails or is stopped. If its ticket
 * dies before a byte was asked for, the file is not deleted but handed to `unused` (the job desk takes it back).
 */
export function openJobFile(taken: TakenJob, unused: () => void = () => undefined): OpenedDownload {
  const handle = createReadStream(taken.file);
  const chunks = handle[Symbol.asyncIterator]();
  let gone = false;
  let started = false;
  const remove = () => {
    if (gone) return;
    gone = true;
    handle.destroy();
    rm(taken.file, { force: true }, () => undefined);
  };
  const body = new ReadableStream<Uint8Array>({
    async pull(controller) {
      started = true;
      try {
        const next = await chunks.next();
        if (next.done) {
          remove();
          controller.close();
        } else controller.enqueue(new Uint8Array(next.value as Buffer));
      } catch (failure) {
        remove();
        controller.error(failure);
      }
    },
    cancel() {
      if (started || gone) return remove();
      gone = true;
      handle.destroy();
      unused();
    },
  }, { highWaterMark: 0 });
  return { body, length: taken.size, extension: taken.extension, type: JOB_TYPES[taken.extension] ?? 'application/octet-stream' };
}

/**
 * `GET /api/web/download/jobs?job=…`: how far a job is, for the account that started it only (anyone else, or a job the
 * server no longer has, hears it was lost). READY answers the ticket and claim the browser fetches the file with, once.
 */
export async function jobStatus(request: Request, deps: DownloadDeps = {}): Promise<Response> {
  const userId = await downloadMember(request.headers, { verifier: deps.verifier, env: deps.env });
  if (userId === null) return said(SIGN_IN_REFUSAL, 401);
  if (!polls.allow(`${userId}|${clientAddress(request.headers)}`)) return said('TOO MANY QUESTIONS: WAIT A MINUTE.', 429);
  const id = new URL(request.url).searchParams.get('job') ?? '';
  const jobs = deps.jobs ?? shared.jobs;
  const view = jobs?.view(userId, id) ?? null;
  if (jobs === null || jobs === undefined || view === null) return said(JOB_LOST, 404);
  // Another tab (or a second ask) after the file went: it went to this browser, never "lost".
  if (view.state === 'handed') return answered({ state: 'handed', name: safeFileName(view.title, view.extension) }, 200);
  if (view.state !== 'ready') return answered(view, 200);

  // Ready: handed over through the same ticket desk as a straight download, so it counts in the account's two.
  const busy = desk.reserve(userId);
  if (busy !== null) return answered({ state: 'working', percent: 100, words: JOB_WAITING }, 200);
  const taken = jobs.take(userId, id);
  if (taken === null) {
    desk.release(userId);
    return said(JOB_LOST, 404);
  }
  const name = safeFileName(taken.request.title, taken.extension);
  const { ticket, claim } = desk.issue(userId, name, openJobFile(taken, () => jobs.giveBack(userId, id, taken)));
  return answered({ state: 'ready', ticket, name }, 200, { 'Set-Cookie': claimCookie(ticket, claim, TICKET_MS / 1000) });
}

/** For the check: what the desk holds. */
export function deskCounts() {
  return desk.counts();
}
