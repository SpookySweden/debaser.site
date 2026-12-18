import { AUTH_BACKEND } from '../auth/auth-repository';
import { getSupabaseBrowserClient } from '../supabase/client';
import { playlistFile, plainList, zipAsk } from '../playlists/export';
import { safeFileName } from '../web/download-plan';
import { exportJobId, isExportJob, lineFor, settleLine, type DownloadAgain, type DownloadLine, type PlaylistAgain, type PressResult } from './download-log';
import { logDownload, updateLine } from './download-log-store';

/**
 * One press of DOWNLOAD, from the MEDIA key or the DOWNLOADS window's FETCH AGAIN (SPEC-downloads-playlists.md parts 2
 * and 4): asks the server for the file with the reader's session, hands the browser the answer so its own download
 * starts, and puts a line in the DOWNLOADS list either way (a refusal from the server too, so FETCH AGAIN can try it
 * again; a press the plan refuses before asking, `IT'S LIVE`, never reaches here). The page can't see the browser's own
 * progress, so a straight download's line only ever says it was sent.
 *
 * A download the server makes first (YouTube, Vimeo, Twitch: push 3) answers a job number: the line shows the job's own
 * words and bar, asked once a second, until READY hands the browser the file, or FAILED says why. A job still going when
 * the page closes is picked up again when the DOWNLOADS window next shows its line (`watchJob`); the server keeps a
 * finished file 30 minutes.
 */

export type PressOutcome = { state: 'sent'; name: string } | { state: 'refused'; words: string };
export type JobProgress = (words: string, percent: number | null) => void;

const COULD_NOT = "IT COULDN'T BE DOWNLOADED JUST NOW.";
/** How often a job is asked how far it is, and how long it is watched at most (the server stops a job at 30 minutes). */
const ASK_EVERY_MS = 1000;
const WATCH_AT_MOST_MS = 35 * 60_000;
/** Questions in a row that may go unanswered (a dropped connection) before the line says so. */
const MISSES_ALLOWED = 10;

/** The headers that prove who is asking to a members-only route (also the IMPORT window's match route). */
export async function memberHeaders(userId: string): Promise<Record<string, string>> {
  return signIn(userId);
}

async function signIn(userId: string): Promise<Record<string, string>> {
  if (AUTH_BACKEND !== 'supabase') return { 'x-debaser-mock-user': userId };
  const client = getSupabaseBrowserClient();
  const { data } = client ? await client.auth.getSession() : { data: { session: null } };
  const token = data.session?.access_token ?? null;
  return token === null ? {} : { Authorization: `Bearer ${token}` };
}

/** Same site, sent as an attachment: the browser saves it and the page stays where it is. */
function handOver(ticket: string, name: string): void {
  const link = document.createElement('a');
  link.href = `/api/web/download?ticket=${encodeURIComponent(ticket)}`;
  link.download = name;
  link.rel = 'noopener';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  link.remove();
}

/** DOWNLOAD MY THINGS's file: its own address, with the claim cookie the ticket came with. */
function handOverExport(ticket: string, name: string): void {
  const link = document.createElement('a');
  link.href = `/api/account/export?ticket=${encodeURIComponent(ticket)}`;
  link.download = name;
  link.rel = 'noopener';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  link.remove();
}

export const ZIP_NOTHING = 'NONE OF THESE SONGS CAN BE FETCHED BY THE SERVER: THE PLAYLIST FILE NAMES THEM ALL.';

/** A file made in this page, saved by the browser as any download is. */
function saveText(text: string, name: string, type: string): void {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.rel = 'noopener';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Long enough for the browser to have taken it.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** A playlist's DOWNLOAD (build 7): its file made here at once, or its zip started on the server. */
async function askPlaylist(playlist: PlaylistAgain, title: string, userId: string): Promise<PressResult> {
  const origin = window.location.origin;
  if (playlist.form === 'm3u8' || playlist.form === 'txt') {
    const name = safeFileName(playlist.name, playlist.form);
    if (playlist.form === 'm3u8') saveText(playlistFile(playlist.name, playlist.songs, origin), name, 'audio/x-mpegurl;charset=utf-8');
    else saveText(plainList(playlist.name, playlist.songs, origin), name, 'text/plain;charset=utf-8');
    return { state: 'sent', name };
  }
  const part = playlist.part ?? { from: 1, to: playlist.songs.length };
  const asked = zipAsk(playlist.songs, part);
  if (asked.songs.length === 0) return { state: 'refused', words: ZIP_NOTHING };
  try {
    const response = await fetch('/api/playlists/zip', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(await signIn(userId)) },
      body: JSON.stringify({ name: title, total: playlist.songs.length, songs: asked.songs, missing: asked.missing }),
    });
    const answer = (await response.json().catch(() => null)) as { job?: unknown; error?: unknown } | null;
    if (response.ok && typeof answer?.job === 'string') return { state: 'working', job: answer.job, words: 'STARTING', percent: null };
    return { state: 'refused', words: typeof answer?.error === 'string' ? answer.error : COULD_NOT };
  } catch {
    return { state: 'refused', words: COULD_NOT };
  }
}

async function ask(again: DownloadAgain, userId: string, deliver: (ticket: string, name: string) => void = handOver): Promise<PressResult> {
  if (again.playlist) return askPlaylist(again.playlist, again.title, userId);
  try {
    const response = await fetch('/api/web/download', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(await signIn(userId)) },
      body: JSON.stringify({
        platform: again.platform,
        externalId: again.externalId,
        kind: again.kind,
        title: again.title,
        choice: again.choice,
        ...(again.live ? { live: true } : {}),
      }),
    });
    const answer = (await response.json().catch(() => null)) as { ticket?: unknown; name?: unknown; error?: unknown; job?: unknown } | null;
    if (response.ok && typeof answer?.job === 'string') return { state: 'working', job: answer.job, words: 'STARTING', percent: null };
    if (!response.ok || typeof answer?.ticket !== 'string') {
      return { state: 'refused', words: typeof answer?.error === 'string' ? answer.error : COULD_NOT };
    }
    const name = typeof answer.name === 'string' ? answer.name : '';
    deliver(answer.ticket, name);
    return { state: 'sent', name };
  } catch {
    return { state: 'refused', words: COULD_NOT };
  }
}

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Asks how far a job is until it ends: the browser handed the file, or the words why not. */
async function follow(job: string, userId: string, onStep: JobProgress, deliverTo?: (ticket: string, name: string) => void): Promise<PressOutcome> {
  // An export job (`export:<id>`) is the export desk's, asked at its own route without the mark.
  const mine = isExportJob(job);
  const asked = mine ? `/api/account/export?job=${encodeURIComponent(exportJobId(job))}` : `/api/web/download/jobs?job=${encodeURIComponent(job)}`;
  const deliver = deliverTo ?? (mine ? handOverExport : handOver);
  const until = Date.now() + WATCH_AT_MOST_MS;
  let misses = 0;
  while (Date.now() < until) {
    try {
      const response = await fetch(asked, { headers: await signIn(userId), cache: 'no-store' });
      const answer = (await response.json().catch(() => null)) as { state?: unknown; words?: unknown; percent?: unknown; ticket?: unknown; name?: unknown; error?: unknown } | null;
      // A server hiccup (5xx, e.g. while the site restarts) is a miss, asked again; a plain no (signed out, lost) ends it.
      if (response.status >= 500) throw new Error(`server ${response.status}`);
      if (!response.ok && response.status !== 429) return { state: 'refused', words: typeof answer?.error === 'string' ? answer.error : COULD_NOT };
      misses = 0;
      if (answer?.state === 'failed') return { state: 'refused', words: typeof answer.words === 'string' ? answer.words : COULD_NOT };
      // Already fetched by another tab or window of this browser: it went there.
      if (answer?.state === 'handed') return { state: 'sent', name: typeof answer.name === 'string' ? answer.name : '' };
      if (answer?.state === 'ready' && typeof answer.ticket === 'string') {
        const name = typeof answer.name === 'string' ? answer.name : '';
        deliver(answer.ticket, name);
        return { state: 'sent', name };
      }
      if (answer?.state === 'working' && typeof answer.words === 'string') onStep(answer.words, typeof answer.percent === 'number' ? answer.percent : null);
    } catch {
      misses += 1;
      if (misses > MISSES_ALLOWED) return { state: 'refused', words: COULD_NOT };
    }
    await pause(ASK_EVERY_MS);
  }
  return { state: 'refused', words: COULD_NOT };
}

/** Each job watched once in this page, however many keys and windows show it. */
const watching = new Map<string, Promise<PressOutcome>>();
const listeners = new Map<string, Set<JobProgress>>();
/** Each zip's STOP-on-closing, hooked once, unhooked when its watch ends. */
const leaving = new Map<string, () => void>();

/**
 * A zip's last word as its page closes: stop (the server stops one no page asks about anyway, after 90 seconds). Sent
 * with `keepalive`, so it outlives the page; the sign-in is read when the watch starts, as a closing page can't wait.
 */
function stopWhenLeaving(job: string, userId: string): () => void {
  let headers: Record<string, string> | null = null;
  void signIn(userId).then((read) => {
    headers = read;
  });
  // A page kept by the browser to come back to (the back/forward cache: `persisted`) is not leaving yet; if it never
  // comes back, the server stops the zip nobody asks about after 90 seconds.
  const leave = (event: PageTransitionEvent) => {
    if (headers === null || event.persisted) return;
    void fetch(isExportJob(job) ? `/api/account/export?job=${encodeURIComponent(exportJobId(job))}` : `/api/playlists/zip?job=${encodeURIComponent(job)}`, { method: 'DELETE', headers, keepalive: true }).catch(() => undefined);
  };
  window.addEventListener('pagehide', leave);
  return () => window.removeEventListener('pagehide', leave);
}

/**
 * Watches a working line's job to its end and settles the line (kept in this browser). A second caller for the same job
 * joins the first; `onStep` hears each step either way. `stopOnLeave`: a playlist zip, stopped when this page closes.
 */
export function watchJob(line: Pick<DownloadLine, 'id' | 'job'> & { stopOnLeave?: boolean }, userId: string, onStep?: JobProgress): Promise<PressOutcome> {
  const job = line.job ?? '';
  if (onStep) {
    const set = listeners.get(job) ?? new Set<JobProgress>();
    set.add(onStep);
    listeners.set(job, set);
  }
  // Hooked by whichever caller knows it is a zip, joining or first: the badge's watch (which knows nothing of zips) starts
  // as soon as the line is written, before the press's own call gets here.
  if (line.stopOnLeave && !leaving.has(job)) leaving.set(job, stopWhenLeaving(job, userId));
  const running = watching.get(job);
  if (running) return running;
  const done = (async () => {
    const outcome = await follow(job, userId, (words, percent) => {
      for (const listener of listeners.get(job) ?? []) listener(words, percent);
      void updateLine(line.id, (now) => ({ ...now, words, percent }), false);
    });
    leaving.get(job)?.();
    leaving.delete(job);
    watching.delete(job);
    listeners.delete(job);
    await updateLine(line.id, (now) => settleLine(now, outcome), true).catch(() => undefined);
    return outcome;
  })();
  watching.set(job, done);
  return done;
}

export type TicketOutcome = { state: 'ticket'; ticket: string; name: string } | { state: 'refused'; words: string };

export const HANDED_ELSEWHERE = 'IT WAS FETCHED IN ANOTHER TAB: KEEP IT AGAIN HERE.';

/**
 * KEEP OFFLINE (SPEC-listen-offline.md push 1): the same ask and the same job as DOWNLOAD, but the ticket comes back to
 * the page instead of the browser saving the file, so the keep can stream it (same site, the claim cookie goes with it)
 * into its own store. Not put in the DOWNLOADS list: the keep shows in its own part of that window.
 */
export async function askForTicket(again: DownloadAgain, userId: string, onStep: JobProgress = () => undefined): Promise<TicketOutcome> {
  if (again.playlist) return { state: 'refused', words: COULD_NOT };
  const got: { ticket?: string; name?: string } = {};
  const take = (ticket: string, name: string) => {
    got.ticket = ticket;
    got.name = name;
  };
  const result = await ask(again, userId, take);
  const outcome: PressOutcome = result.state === 'working' ? await follow(result.job, userId, onStep, take) : result;
  if (got.ticket !== undefined) return { state: 'ticket', ticket: got.ticket, name: got.name ?? '' };
  return { state: 'refused', words: outcome.state === 'refused' ? outcome.words : HANDED_ELSEWHERE };
}

/** Asks for the file and logs the press; `replaces` is the DOWNLOADS line a FETCH AGAIN came from. */
export async function pressDownload(again: DownloadAgain, userId: string, replaces?: string, onStep?: JobProgress): Promise<PressOutcome> {
  const result = await ask(again, userId);
  const line = lineFor(again, result);
  // The list never stands between the reader and the file: a list that can't be written leaves the download as it is.
  await logDownload(line, replaces).catch(() => undefined);
  if (result.state !== 'working') return result;
  onStep?.(result.words, result.percent);
  return watchJob({ ...line, stopOnLeave: again.playlist?.form === 'zip' }, userId, onStep);
}
