import { keptAccountOf } from '../kept/kept';
import { PACE_KEY_PREFIX, paceFrom } from '../books/reading-places';
import { EXPORT_AGAIN, EXPORT_JOB_MARK, lineFor, type DownloadLine, type PressResult } from '../downloads/download-log';
import { downloadLogState, loadDownloadLog, logDownload } from '../downloads/download-log-store';
import { memberHeaders, watchJob, type JobProgress, type PressOutcome } from '../downloads/download-press';
import { BROWSER_ONLY } from './contents';

/**
 * DOWNLOAD MY THINGS, the key's side in the browser (SPEC-download-my-things.md push 4): starts the export job on SERVER,
 * sending only what the server cannot know (BROWSER_ONLY: this browser's reading pace and its DOWNLOADS list), follows the
 * job as a playlist zip is followed (`watchJob`, which knows an `export:<id>` job), hands the browser the zip, and keeps one
 * line in the DOWNLOADS list so the window and the side panel's badge show it. Runs in the browser: it imports nothing of
 * the server's (export-job, export-route, zip-stream, repository).
 */

/** The server cuts a body at 200,000 bytes (export-route.ts BROWSER_MAX); this stays under it with room for the wrapper. */
export const BROWSER_SEND_MAX = 190_000;
const COULD_NOT = "IT COULDN'T BE STARTED JUST NOW.";

export type BrowserCopy = Record<string, Array<Record<string, unknown>>>;

const bytes = (value: unknown): number => new TextEncoder().encode(JSON.stringify(value)).length;

/** A guest (a stream room's guest account: signed in, no email) has no things to download. */
export function canKeepMyThings(user: { email: string } | null): boolean {
  return user !== null && user.email !== '';
}

/**
 * What this browser sends: exactly BROWSER_ONLY's two things, under its own keys, in the rows open-me.ts reads. The
 * DOWNLOADS lines go without their `again` (a playlist zip's line carries its whole song list); when the whole would pass
 * `max` bytes the oldest lines are left out until it fits (the list is newest first).
 */
export function browserCopy(storage: Pick<Storage, 'length' | 'key' | 'getItem'>, lines: readonly DownloadLine[], max: number = BROWSER_SEND_MAX): { browser: BrowserCopy } {
  const [paceKey, downloadsKey] = [BROWSER_ONLY[0].key, BROWSER_ONLY[1].key];
  const pace: Array<Record<string, unknown>> = [];
  for (let index = 0; index < storage.length; index += 1) {
    const key = storage.key(index);
    if (key === null || !key.startsWith(PACE_KEY_PREFIX)) continue;
    const { units, minutes } = paceFrom(storage.getItem(key));
    pace.push({ book: key.slice(PACE_KEY_PREFIX.length), units, minutes: Math.round(minutes * 10) / 10 });
  }
  const rows = lines.map((line) => ({ title: line.title, from: line.from, as: line.as, at: line.at, state: line.state, ...(line.words === undefined ? {} : { words: line.words }) }));
  const copy: BrowserCopy = { [paceKey]: pace, [downloadsKey]: rows };
  // The oldest DOWNLOADS lines go first, then (only if still over) the pace rows: never the whole press refused.
  while (bytes({ browser: copy }) > max && copy[downloadsKey].length > 0) copy[downloadsKey] = copy[downloadsKey].slice(0, -1);
  while (bytes({ browser: copy }) > max && copy[paceKey].length > 0) copy[paceKey] = copy[paceKey].slice(0, -1);
  return { browser: copy };
}

/** The server's answer to the press: a marked job number, or the words why not. */
export async function startAsk(userId: string, body: string, ask: typeof fetch = fetch): Promise<PressResult> {
  try {
    const response = await ask('/api/account/export', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(await memberHeaders(userId)) },
      body,
    });
    const answer = (await response.json().catch(() => null)) as { job?: unknown; error?: unknown } | null;
    if (response.ok && typeof answer?.job === 'string') return { state: 'working', job: `${EXPORT_JOB_MARK}${answer.job}`, words: 'STARTING', percent: null };
    return { state: 'refused', words: typeof answer?.error === 'string' ? answer.error : COULD_NOT };
  } catch {
    return { state: 'refused', words: COULD_NOT };
  }
}

/** One press of DOWNLOAD MY THINGS; `replaces` is the DOWNLOADS line a FETCH AGAIN came from. */
export async function pressMyThings(userId: string, replaces?: string, onStep?: JobProgress): Promise<PressOutcome> {
  await loadDownloadLog(keptAccountOf(userId)).catch(() => undefined);
  const snapshot = downloadLogState();
  const lines = snapshot.account === keptAccountOf(userId) ? snapshot.lines.filter((line) => line.id !== replaces) : [];
  const result = await startAsk(userId, JSON.stringify(browserCopy(window.localStorage, lines)));
  const line = lineFor(EXPORT_AGAIN, result);
  await logDownload(line, replaces).catch(() => undefined);
  if (result.state !== 'working') return result;
  onStep?.(result.words, result.percent);
  // stopOnLeave: the page closing stops the job (the export desk stops one no page asks about, too).
  return watchJob({ ...line, stopOnLeave: true }, userId, onStep);
}
