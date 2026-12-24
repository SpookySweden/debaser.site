/**
 * The only way WEB reaches another site. Server-side only: no browser file may import this
 * (`scripts/check-web-types.cjs` holds that line).
 *
 * The rules (SPEC-web.md):
 * - https only, and only to the hosts the calling adapter allow-lists;
 * - a URL is built from validated identifiers (`buildUrl`), never taken from remote data;
 * - 10s timeout, a size cap enforced while the body streams, no retries;
 * - redirects are followed by hand, and only to allow-listed https hosts;
 * - a POST (`postJson`, for a JSON API that only takes POST, like YouTube's InnerTube) sends a JSON body
 *   built by the caller and follows no redirect at all.
 */

import { ipv4Number, isPublicAddress, judgeAddress } from './public-address';
import { isAllowedUrl } from './urls';

export { buildUrl, isAllowedUrl, isSafeIdentifier } from './urls';

export const FETCH_TIMEOUT_MS = 10_000;
export const MAX_RESPONSE_BYTES = 2 * 1024 * 1024;
const MAX_REDIRECTS = 3;

export class SafeFetchError extends Error {
  /** The HTTP status, when the platform answered with an error (a search tells "daily limit" from "not found"). */
  readonly status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = 'SafeFetchError';
    if (status !== undefined) this.status = status;
  }
}

/** The `fetch` shape the adapters take, so checks can hand them a fake one and run offline. */
export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

/**
 * Who is asking. Platforms ask for a descriptive agent; the contact is optional and comes from the
 * server-only `WEB_FETCH_CONTACT` (never a NEXT_PUBLIC value, never hard-coded).
 */
export function userAgent(): string {
  const contact = (process.env.WEB_FETCH_CONTACT ?? '').replace(/[^\x20-\x7e]/g, '').trim();
  return contact ? `DebaserSiteWEB/1.0 (+https://debaser.site; ${contact})` : 'DebaserSiteWEB/1.0 (+https://debaser.site)';
}

async function readCapped(response: Response, maxBytes: number): Promise<string> {
  const declared = Number(response.headers.get('content-length'));
  if (Number.isFinite(declared) && declared > maxBytes) {
    throw new SafeFetchError('response too large');
  }
  if (!response.body) return '';

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    let next: ReadableStreamReadResult<Uint8Array>;
    try {
      next = await reader.read();
    } catch (error) {
      // A timeout mid-body, or a dropped connection: one error type for every failure here.
      throw new SafeFetchError(`body read failed: ${(error as Error).name}`);
    }
    const { done, value } = next;
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel().catch(() => undefined);
      throw new SafeFetchError('response too large');
    }
    chunks.push(value);
  }

  const joined = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    joined.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(joined);
}

export type SafeFetchOptions = {
  allowedHosts: readonly string[];
  fetchImpl?: FetchLike;
  timeoutMs?: number;
  maxBytes?: number;
  accept?: string;
  /** Send this as a JSON POST body instead of a GET. */
  postJson?: unknown;
  /** Send these fields as a form POST body instead (Twitch's token endpoint, twitch.ts); never with `postJson`. */
  postForm?: Readonly<Record<string, string>>;
  /**
   * More request headers, for an API that is told who is asking by header (Twitch's `Client-Id` and its bearer pass).
   * They never replace the user agent, the accepted type, the range or the body's type.
   */
  headers?: Readonly<Record<string, string>>;
  /** Sent instead of `userAgent()`: the sweep names the project and never a person, as Archive's and Wikimedia's guidance ask. */
  userAgent?: string;
  /** Hosts a redirect may also lead to (https, the same checks), for a platform that hands downloads to numbered file servers. */
  redirectHosts?: RegExp;
  /** A byte range to ask for (`bytes=0-524287`), for a file read a slice at a time (the reader's PDFs). */
  range?: string;
  /** Cancels the request from outside as well as on the timeout: an IPFS gateway that doesn't start answering (ipfs-pass.ts). */
  signal?: AbortSignal;
};

/** A redirect's address on one of `redirectHosts`, with every other check `isAllowedUrl` makes. */
function redirectAllowed(value: string, redirectHosts: RegExp | undefined): boolean {
  if (redirectHosts === undefined) return false;
  try {
    const host = new URL(value).hostname.toLowerCase();
    return redirectHosts.test(host) && isAllowedUrl(value, [host]);
  } catch {
    return false;
  }
}

/** GET (or `postJson`: POST) an allow-listed https URL and return its body as text. Throws `SafeFetchError` on any breach. */
export async function safeFetchText(url: string, options: SafeFetchOptions): Promise<string> {
  const response = await safeFetchResponse(url, options);
  return readCapped(response, options.maxBytes ?? MAX_RESPONSE_BYTES);
}

/**
 * GET an allow-listed https URL and hand its body on as a stream, without holding it: for a file passed straight through to
 * the browser (the reader's EPUB, SPEC-reader.md). The size cap is enforced as the bytes go by (a declared length over it is
 * refused before any are read; a body that runs past it is cut off with an error). The timeout covers the whole body.
 */
export async function safeFetchStream(
  url: string,
  options: SafeFetchOptions,
): Promise<{ body: ReadableStream<Uint8Array>; length: number | null; type: string | null; status: number; contentRange: string | null }> {
  const maxBytes = options.maxBytes ?? MAX_RESPONSE_BYTES;
  const response = await safeFetchResponse(url, options);
  const declared = Number(response.headers.get('content-length'));
  const length = response.headers.has('content-length') && Number.isFinite(declared) ? declared : null;
  if (length !== null && length > maxBytes) {
    await response.body?.cancel().catch(() => undefined);
    throw new SafeFetchError('response too large');
  }
  if (!response.body) throw new SafeFetchError('no body');
  let total = 0;
  const capped = new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      total += chunk.byteLength;
      if (total > maxBytes) controller.error(new SafeFetchError('response too large'));
      else controller.enqueue(chunk);
    },
  });
  return { body: response.body.pipeThrough(capped), length, type: response.headers.get('content-type'), status: response.status, contentRange: response.headers.get('content-range') };
}

/** The hops (each held to the allow-list), down to the answering response, which is returned unread. */
async function safeFetchResponse(url: string, options: SafeFetchOptions): Promise<Response> {
  const { allowedHosts, fetchImpl = fetch, timeoutMs = FETCH_TIMEOUT_MS } = options;
  const signal = options.signal ? AbortSignal.any([AbortSignal.timeout(timeoutMs), options.signal]) : AbortSignal.timeout(timeoutMs);
  let current = url;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    const redirected = hop > 0 && redirectAllowed(current, options.redirectHosts);
    if (!redirected && !isAllowedUrl(current, allowedHosts)) throw new SafeFetchError('host not allowed');

    let response: Response;
    try {
      const headers: Record<string, string> = { ...(options.headers ?? {}), 'User-Agent': options.userAgent ?? userAgent(), Accept: options.accept ?? 'application/json' };
      if (options.range !== undefined && /^bytes=\d{1,12}-\d{0,12}$/.test(options.range)) headers.Range = options.range;
      response = await fetchImpl(
        current,
        options.postJson !== undefined
          ? { method: 'POST', redirect: 'manual', signal, credentials: 'omit', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify(options.postJson) }
          : options.postForm !== undefined
            ? { method: 'POST', redirect: 'manual', signal, credentials: 'omit', headers: { ...headers, 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(options.postForm).toString() }
            : { method: 'GET', redirect: 'manual', signal, credentials: 'omit', headers },
      );
    } catch (error) {
      const err = error as Error & { cause?: { code?: string; message?: string; name?: string } };
      const causeNote = err?.cause ? ` (cause: ${err.cause.code ?? err.cause.name ?? ''} ${err.cause.message ?? ''})`.trim() : '';
      throw new SafeFetchError(signal.aborted ? 'timed out' : `request failed: ${err.name}${causeNote}`);
    }

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location');
      await response.body?.cancel().catch(() => undefined);
      if (options.postJson !== undefined || options.postForm !== undefined) throw new SafeFetchError('redirect after a post');
      if (!location) throw new SafeFetchError('redirect without a location');
      // Resolved against the current URL, then held to the same allow-list on the next pass.
      try {
        current = new URL(location, current).toString();
      } catch {
        throw new SafeFetchError('redirect to a malformed location');
      }
      continue;
    }

    if (!response.ok) {
      await response.body?.cancel().catch(() => undefined);
      throw new SafeFetchError(`HTTP ${response.status}`, response.status);
    }

    return response;
  }

  throw new SafeFetchError('too many redirects');
}

/**
 * HEAD an allow-listed https URL and say how it answered, following no redirect: for a check whose answer IS the redirect
 * (shorts-check.ts: YouTube's `/shorts/<id>` answers 200 for a Short and sends a normal video on to `/watch`). No body is
 * read. The location is handed back as written; the caller only reads it, never follows it.
 */
export async function safeFetchHead(
  url: string,
  options: Pick<SafeFetchOptions, 'allowedHosts' | 'fetchImpl' | 'timeoutMs' | 'userAgent'> & {
    /** A fixed, public cookie the caller names (YouTube's "reject all" consent answer, `SOCS=CAI`); never a person's. */
    cookie?: string;
  },
): Promise<{ status: number; location: string | null }> {
  const { allowedHosts, fetchImpl = fetch, timeoutMs = FETCH_TIMEOUT_MS } = options;
  if (!isAllowedUrl(url, allowedHosts)) throw new SafeFetchError('host not allowed');
  const signal = AbortSignal.timeout(timeoutMs);
  const headers: Record<string, string> = { 'User-Agent': options.userAgent ?? userAgent(), Accept: 'text/html' };
  if (options.cookie !== undefined && /^[A-Za-z0-9_]+=[A-Za-z0-9_+.-]+$/.test(options.cookie)) headers.Cookie = options.cookie;
  let response: Response;
  try {
    response = await fetchImpl(url, { method: 'HEAD', redirect: 'manual', signal, credentials: 'omit', headers });
  } catch (error) {
    throw new SafeFetchError(signal.aborted ? 'timed out' : `request failed: ${(error as Error).name}`);
  }
  await response.body?.cancel().catch(() => undefined);
  return { status: response.status, location: response.headers.get('location') };
}

/** `safeFetchText`, parsed as JSON. */
export async function safeFetchJson(url: string, options: SafeFetchOptions): Promise<unknown> {
  const text = await safeFetchText(url, options);
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new SafeFetchError('response was not JSON');
  }
}

/* --- any site (SPEC-seeing-machine.md) ----------------------------------------------------------------------------- */

/** What the any-site fetch is handed: the resolver, the way out, and this house's own address. */
export type AnySiteWay = {
  /** Every IPv4 address a name has, from a resolver that knows malware and phishing (it answers 0.0.0.0 for those). */
  resolve(name: string, signal: AbortSignal): Promise<string[]>;
  /** Asks `url` of that address and no other: the address judged is the address used. */
  connect(url: URL, address: string, init: { headers: Record<string, string>; signal: AbortSignal }): Promise<Response>;
  /** This house's public address, or null when it can't be told, and then nothing is fetched. */
  homeAddress(): Promise<string | null>;
};

export type AnySiteOptions = {
  way: AnySiteWay;
  accept: string;
  maxBytes: number;
  timeoutMs: number;
  maxRedirects: number;
  /** Which kinds of answer are read at all; any other is refused before its body is. */
  types: RegExp;
  signal?: AbortSignal;
  /** The first `maxBytes` are all that is wanted: a longer answer is cut there, not refused (a page read for its head alone). */
  enough?: boolean;
  /** Asked of every address it goes to, redirects too: a reason to refuse it, or null. */
  refuses?: (url: URL) => string | null;
};

export type AnySiteAnswer = { url: string; status: number; type: string; charset: string | null; body: Uint8Array; filename: boolean };

/** Words a reader is shown: the any-site fetch's refusals say why. */
export class AnySiteRefusal extends SafeFetchError {
  constructor(reason: string, status?: number) {
    super(reason, status);
    this.name = 'AnySiteRefusal';
  }
}

/** Says what it is, and nothing of the reader, the site or Luke. It does not pretend to be somebody's browser (getting past bot checks is out of scope). */
const ANY_SITE_AGENT = 'Mozilla/5.0 (compatible; SeeingMachine/1.0)';

async function readBytes(response: Response, maxBytes: number, enough = false): Promise<Uint8Array> {
  const declared = Number(response.headers.get('content-length'));
  if (!enough && Number.isFinite(declared) && declared > maxBytes) {
    await response.body?.cancel().catch(() => undefined);
    throw new AnySiteRefusal('TOO LARGE');
  }
  if (!response.body) return new Uint8Array(0);
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    let next: ReadableStreamReadResult<Uint8Array>;
    try {
      next = await reader.read();
    } catch {
      throw new AnySiteRefusal('THE SOURCE STOPPED PART WAY');
    }
    if (next.done) break;
    // Counted as they come out of any compression, so a small bomb of a file is cut off at the same size as a big one.
    total += next.value.byteLength;
    if (total > maxBytes) {
      await reader.cancel().catch(() => undefined);
      if (!enough) throw new AnySiteRefusal('TOO LARGE');
      chunks.push(next.value.subarray(0, next.value.byteLength - (total - maxBytes)));
      total = maxBytes;
      break;
    }
    chunks.push(next.value);
  }
  const joined = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    joined.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return joined;
}

/**
 * GET any public site, because a reader asked to see it. Every hop, the first and each redirect, is judged by name, looked up by the
 * resolver that knows malware, has every one of its addresses judged, and is then asked of one of those addresses and no other, so a name
 * cannot change its mind between the check and the use. No cookies, no Authorization, no Referer.
 */
export async function safeFetchAnySite(address: string, options: AnySiteOptions): Promise<AnySiteAnswer> {
  const { way } = options;
  const limit = AbortSignal.timeout(options.timeoutMs);
  const signal = options.signal ? AbortSignal.any([limit, options.signal]) : limit;
  const home = await way.homeAddress();
  if (home === null) throw new AnySiteRefusal("THE MACHINE CAN'T TELL WHERE IT IS");
  let current = address;

  for (let hop = 0; hop <= options.maxRedirects; hop += 1) {
    const verdict = judgeAddress(current, [home]);
    // (Compared, not negated: some checks compile this file without strictNullChecks.)
    if (verdict.ok === false) throw new AnySiteRefusal(verdict.reason);
    const barred = options.refuses?.(verdict.url) ?? null;
    if (barred !== null) throw new AnySiteRefusal(barred);

    let response: Response;
    try {
      const addresses = ipv4Number(verdict.host) === null ? await way.resolve(verdict.host, signal) : [verdict.host];
      if (addresses.length === 0) throw new AnySiteRefusal('NO SUCH SITE');
      if (addresses.includes('0.0.0.0')) throw new AnySiteRefusal('KNOWN FOR MALWARE OR PHISHING');
      if (!addresses.every((each) => isPublicAddress(each, [home]))) throw new AnySiteRefusal('NOT A PUBLIC ADDRESS');
      response = await way.connect(verdict.url, addresses[0], {
        headers: { 'User-Agent': ANY_SITE_AGENT, Accept: options.accept, 'Accept-Language': 'en-GB,en;q=0.8' },
        signal,
      });
    } catch (error) {
      if (error instanceof AnySiteRefusal) throw error;
      throw new AnySiteRefusal(limit.aborted ? 'THE SOURCE TOOK TOO LONG' : 'THE SOURCE DID NOT ANSWER');
    }

    if (response.status >= 300 && response.status < 400 && response.headers.has('location')) {
      const location = response.headers.get('location') ?? '';
      await response.body?.cancel().catch(() => undefined);
      try {
        current = new URL(location, verdict.url).toString();
      } catch {
        throw new AnySiteRefusal('IT LEADS NOWHERE');
      }
      continue;
    }

    const said = response.headers.get('content-type') ?? '';
    const type = said.split(';')[0].trim().toLowerCase();
    if (!options.types.test(type)) {
      await response.body?.cancel().catch(() => undefined);
      throw new AnySiteRefusal(type === '' ? "IT DOESN'T SAY WHAT IT IS" : `NOT SHOWN HERE: ${type.slice(0, 60).toUpperCase()}`, response.status);
    }
    const body = await readBytes(response, options.maxBytes, options.enough);
    const charset = /charset\s*=\s*"?([\w.:-]{1,40})/i.exec(said)?.[1] ?? null;
    return { url: verdict.url.toString(), status: response.status, type, charset, body, filename: /attachment/i.test(response.headers.get('content-disposition') ?? '') };
  }
  throw new AnySiteRefusal('IT LEADS ROUND AND ROUND');
}
