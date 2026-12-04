import { AUTH_BACKEND } from '../auth/auth-repository';
import { getSupabaseBrowserClient } from '../supabase/client';
import { lineFor, settleLine, type DownloadAgain, type DownloadLine, type PressResult } from './download-log';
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

async function ask(again: DownloadAgain, userId: string): Promise<PressResult> {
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
    handOver(answer.ticket, name);
    return { state: 'sent', name };
  } catch {
    return { state: 'refused', words: COULD_NOT };
  }
}

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Asks how far a job is until it ends: the browser handed the file, or the words why not. */
async function follow(job: string, userId: string, onStep: JobProgress): Promise<PressOutcome> {
  const until = Date.now() + WATCH_AT_MOST_MS;
  let misses = 0;
  while (Date.now() < until) {
    try {
      const response = await fetch(`/api/web/download/jobs?job=${encodeURIComponent(job)}`, { headers: await signIn(userId), cache: 'no-store' });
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
        handOver(answer.ticket, name);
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

/**
 * Watches a working line's job to its end and settles the line (kept in this browser). A second caller for the same job
 * joins the first; `onStep` hears each step either way.
 */
export function watchJob(line: Pick<DownloadLine, 'id' | 'job'>, userId: string, onStep?: JobProgress): Promise<PressOutcome> {
  const job = line.job ?? '';
  if (onStep) {
    const set = listeners.get(job) ?? new Set<JobProgress>();
    set.add(onStep);
    listeners.set(job, set);
  }
  const running = watching.get(job);
  if (running) return running;
  const done = (async () => {
    const outcome = await follow(job, userId, (words, percent) => {
      for (const listener of listeners.get(job) ?? []) listener(words, percent);
      void updateLine(line.id, (now) => ({ ...now, words, percent }), false);
    });
    watching.delete(job);
    listeners.delete(job);
    await updateLine(line.id, (now) => settleLine(now, outcome), true).catch(() => undefined);
    return outcome;
  })();
  watching.set(job, done);
  return done;
}

/** Asks for the file and logs the press; `replaces` is the DOWNLOADS line a FETCH AGAIN came from. */
export async function pressDownload(again: DownloadAgain, userId: string, replaces?: string, onStep?: JobProgress): Promise<PressOutcome> {
  const result = await ask(again, userId);
  const line = lineFor(again, result);
  // The list never stands between the reader and the file: a list that can't be written leaves the download as it is.
  await logDownload(line, replaces).catch(() => undefined);
  if (result.state !== 'working') return result;
  onStep?.(result.words, result.percent);
  return watchJob(line, userId, onStep);
}
