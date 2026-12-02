import { downloadPlan, isFilePlatform, safeFileName, type DownloadChoice } from './download-plan';
import { downloadMember, type MemberVerifier } from './download-member';
import { downloadFetch, locateDownload, openDownload, publicOnly, type AddressLookup, type OpenedDownload } from './download-files';
import { makeTicketDesk, TICKET_MS } from './download-tickets';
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
 */
export type DownloadDeps = { verifier?: MemberVerifier; fetch?: FetchLike; lookup?: AddressLookup; env?: Record<string, string | undefined> };

const NEVER_KEPT = {
  'Cache-Control': 'private, no-store',
  'CDN-Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
};

export const SIGN_IN_REFUSAL = 'SIGN IN TO DOWNLOAD.';
export const FETCH_REFUSAL = "THE PLATFORM DIDN'T HAND IT OVER JUST NOW: TRY AGAIN LATER.";
export const EXPIRED_REFUSAL = 'THAT DOWNLOAD HAS EXPIRED: PRESS DOWNLOAD AGAIN.';

const KINDS: readonly WebItemKind[] = ['audio', 'video', 'image', 'text', 'other'];
const presses = makeRateLimiter(30, 60_000);
const desk = makeTicketDesk<OpenedDownload>((opened) => void opened.body.cancel().catch(() => undefined));

function said(error: string, status: number): Response {
  return new Response(JSON.stringify({ error }), { status, headers: { 'Content-Type': 'application/json', ...NEVER_KEPT } });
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
  if (typeof platform !== 'string' || kind === undefined || externalId === '' || externalId.length > 300) return said('THAT ISN\'T SOMETHING THAT CAN BE DOWNLOADED.', 400);

  const plan = downloadPlan({ platform, kind, ...(body?.live === true ? { live: true as const } : {}) });
  if (plan.kind === 'none') return said('THAT ISN\'T SOMETHING THAT CAN BE DOWNLOADED.', 400);
  if (plan.kind === 'refused') return said(plan.why, 422);
  const choice = plan.choices.find((each) => each === body?.choice) as DownloadChoice | undefined;
  if (choice === undefined || !isFilePlatform(platform)) return said('THAT ISN\'T SOMETHING THAT CAN BE DOWNLOADED.', 400);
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

/** For the check: what the desk holds. */
export function deskCounts() {
  return desk.counts();
}
