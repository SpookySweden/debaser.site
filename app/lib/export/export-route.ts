import { attachmentHeader, SIGN_IN_REFUSAL } from '../web/download-route';
import { authIsSupabase, downloadMember, type MemberVerifier } from '../web/download-member';
import { makeTicketDesk, TICKET_MS } from '../web/download-tickets';
import { clientAddress, makeRateLimiter } from '../web/search/rate-limit';
import { exportFolder } from './export-boot';
import { exportFileName, makeExportDesk, type ExportDesk, type ExportDownload } from './export-job';
import { exportStorage, gatherFor } from './repository';

/**
 * `/api/account/export` (SPEC-download-my-things.md push 2), here so a check can hand in a stand-in sign-in and desk.
 * Server-only.
 * - POST, with the session: starts the member's export (`export-job.ts`), answers its number (202), or why not.
 * - GET ?job=…, with the session: how far it is; once READY, a one-use ticket (two minutes) and a claim cookie only this
 *   address is sent (`Path=/api/account/export`, HttpOnly, Secure, SameSite=Strict).
 * - GET ?ticket=…, with the claim cookie (a browser link can't carry the session): the zip, once, named
 *   `debaser-export-<date>.zip`, never after the member's name.
 * - DELETE ?job=…: the page's STOP or its last word as it closes.
 * Who is asking comes from the session token only (`downloadMember`: guests and the mock header in production refused).
 * Every answer is `private, no-store`.
 */
export type ExportDeps = { verifier?: MemberVerifier; env?: Record<string, string | undefined>; desk?: ExportDesk };

const NEVER_KEPT = { 'Cache-Control': 'private, no-store', 'CDN-Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
export const EXPORT_EXPIRED = 'THAT FILE HAS GONE: PRESS DOWNLOAD MY THINGS AGAIN.';
export const EXPORT_LOST = 'LOST WHEN THE SERVER RESTARTED: PRESS AGAIN.';
const BROWSER_MAX = 200_000;

const presses = makeRateLimiter(10, 60_000);
const polls = makeRateLimiter(180, 60_000);

type Shared = { desk: ExportDesk | null; tickets: ReturnType<typeof makeTicketDesk<ExportDownload>> };
const shared: Shared = ((globalThis as { __debaserExport?: Shared }).__debaserExport ??= {
  desk: null,
  // A ticket that dies unfetched cancels its stream: the file goes, and no day is counted.
  tickets: makeTicketDesk<ExportDownload>((download) => void download.body.cancel().catch(() => undefined)),
});

function deskFor(deps: ExportDeps): ExportDesk {
  if (deps.desk) return deps.desk;
  if (shared.desk === null) {
    const { dir, tmp } = exportFolder(deps.env);
    shared.desk = makeExportDesk({ dir, alsoCount: [tmp], gather: gatherFor, storage: exportStorage() });
  }
  return shared.desk;
}

function said(body: unknown, status: number, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...extra, ...NEVER_KEPT } });
}

/** The member's own sign-in token, for the row reads (null on the mock, which has none). */
function memberToken(request: Request, env: Record<string, string | undefined>): string | null {
  if (!authIsSupabase(env)) return null;
  const header = request.headers.get('authorization') ?? '';
  const token = /^bearer\s+/i.test(header) ? header.replace(/^bearer\s+/i, '').trim() : '';
  return token === '' ? null : token;
}

function claimName(ticket: string): string {
  return `debaser-export-${ticket.slice(0, 12)}`;
}
function claimCookie(ticket: string, claim: string, seconds: number): string {
  return `${claimName(ticket)}=${claim}; Path=/api/account/export; Max-Age=${seconds}; HttpOnly; Secure; SameSite=Strict`;
}
function cookieValue(header: string | null, name: string): string {
  for (const part of (header ?? '').split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return rest.join('=');
  }
  return '';
}

/** The request's body as text, read a piece at a time and given up past `max` bytes (null): a body sent without its
 * length is never read whole into memory. A body that breaks counts as empty. */
async function cappedText(request: Request, max: number): Promise<string | null> {
  if (request.body === null) return '';
  const reader = request.body.getReader();
  const pieces: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const next = await reader.read();
      if (next.done) break;
      size += next.value.byteLength;
      if (size > max) {
        await reader.cancel().catch(() => undefined);
        return null;
      }
      pieces.push(next.value);
    }
  } catch {
    return '';
  }
  return Buffer.concat(pieces).toString('utf8');
}

export async function startExport(request: Request, deps: ExportDeps = {}): Promise<Response> {
  const env = deps.env ?? process.env;
  const userId = await downloadMember(request.headers, { verifier: deps.verifier, env });
  if (userId === null) return said({ error: SIGN_IN_REFUSAL }, 401);
  if (!presses.allow(`${userId}|${clientAddress(request.headers)}`)) return said({ error: 'TOO MANY PRESSES: WAIT A MINUTE.' }, 429);
  if (Number(request.headers.get('content-length') ?? 0) > BROWSER_MAX) return said({ error: 'TOO MUCH SENT.' }, 413);
  const text = await cappedText(request, BROWSER_MAX);
  if (text === null) return said({ error: 'TOO MUCH SENT.' }, 413);
  let browser: unknown;
  try {
    const body = text === '' ? null : (JSON.parse(text) as { browser?: unknown } | null);
    // The pressing browser's own reading pace and DOWNLOADS list (Luke: "Yes, from that browser"): data for the file only.
    if (body !== null && typeof body === 'object' && body.browser !== undefined && typeof body.browser === 'object') browser = body.browser;
  } catch {
    browser = undefined;
  }
  const started = deskFor(deps).start(userId, memberToken(request, env), browser);
  if ('refused' in started) return said({ error: started.refused }, 429);
  return said({ job: started.id }, 202);
}

export async function exportStatus(request: Request, deps: ExportDeps = {}): Promise<Response> {
  const env = deps.env ?? process.env;
  const userId = await downloadMember(request.headers, { verifier: deps.verifier, env });
  if (userId === null) return said({ error: SIGN_IN_REFUSAL }, 401);
  if (!polls.allow(`${userId}|${clientAddress(request.headers)}`)) return said({ error: 'TOO MANY QUESTIONS: WAIT A MINUTE.' }, 429);
  const id = new URL(request.url).searchParams.get('job') ?? '';
  const desk = deps.desk ?? shared.desk;
  const view = desk?.view(userId, id) ?? null;
  if (desk === null || desk === undefined || view === null) return said({ error: EXPORT_LOST }, 404);
  if (view.state !== 'ready') return said(view, 200);
  const busy = shared.tickets.reserve(userId);
  if (busy !== null) return said({ state: 'working', percent: 100, words: 'READY: WAITING FOR ONE OF YOUR DOWNLOADS TO FINISH' }, 200);
  const download = desk.open(userId, id);
  if (download === null) {
    shared.tickets.release(userId);
    return said({ error: EXPORT_LOST }, 404);
  }
  const name = exportFileName(Date.now());
  const { ticket, claim } = shared.tickets.issue(userId, name, download);
  return said({ state: 'ready', ticket, name }, 200, { 'Set-Cookie': claimCookie(ticket, claim, TICKET_MS / 1000) });
}

export function fetchExport(request: Request): Response {
  const ticket = new URL(request.url).searchParams.get('ticket') ?? '';
  const held = shared.tickets.redeem(ticket, cookieValue(request.headers.get('cookie'), claimName(ticket)));
  if (held === null) return new Response(EXPORT_EXPIRED, { status: 410, headers: { 'Content-Type': 'text/plain; charset=utf-8', ...NEVER_KEPT } });
  const { value: download, name, finish } = held;
  const reader = download.body.getReader();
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
  request.signal?.addEventListener('abort', () => {
    finish();
    void reader.cancel('the browser went').catch(() => undefined);
  });
  return new Response(counted, {
    status: 200,
    headers: {
      'Content-Type': 'application/zip',
      'Content-Disposition': attachmentHeader(name),
      'Content-Length': String(download.length),
      'Set-Cookie': claimCookie(ticket, '', 0),
      ...NEVER_KEPT,
    },
  });
}

export async function stopExport(request: Request, deps: ExportDeps = {}): Promise<Response> {
  const userId = await downloadMember(request.headers, { verifier: deps.verifier, env: deps.env });
  if (userId === null) return said({ error: SIGN_IN_REFUSAL }, 401);
  const id = new URL(request.url).searchParams.get('job') ?? '';
  const stopped = (deps.desk ?? shared.desk)?.stop(userId, id) ?? false;
  return said({ stopped }, stopped ? 200 : 404);
}

/** GET: a ticket fetches the file; otherwise how far a job is. */
export function getExport(request: Request, deps: ExportDeps = {}): Promise<Response> | Response {
  return new URL(request.url).searchParams.has('ticket') ? fetchExport(request) : exportStatus(request, deps);
}

/** For a check: the ticket desk. */
export function exportTicketCounts() {
  return shared.tickets.counts();
}
