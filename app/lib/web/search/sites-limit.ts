/**
 * How much of the web one person may search through this site, so nobody can use the server as their own search engine, and how much
 * everybody together may, so the free sources are not leaned on. The minute's counts are in memory. The day's (UTC) are also in one small
 * file, so a rebuild (every few hours) doesn't start them again. SERVER ONLY.
 *
 * The file holds counts and the day's date, nothing else: how many searches there were, and a row of `PLACES` numbers. A visitor's
 * address (`clientAddress`) only says which place in that row is counted, a new one each day, and a million addresses share each place: the
 * address itself is never written, and can't be told from the file. Two people who share a place share its limit. No word is ever here.
 */
import { createHash } from 'node:crypto';
import { access, mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { makeRateLimiter } from './rate-limit';

export const SITES_LIMITS = { minuteEach: 10, dayEach: 150, minuteAll: 60, dayAll: 2_000 } as const;
/** With SearXNG the searches leave from Luke's home address to DuckDuckGo and Bing: fewer for everybody together. */
export const sitesLimits = (env: Record<string, string | undefined> = process.env): { minuteEach: number; dayEach: number; minuteAll: number; dayAll: number } => ({ ...SITES_LIMITS, dayAll: env.SEARXNG_URL ? 600 : SITES_LIMITS.dayAll });
const MINUTE_MS = 60_000;
export const PLACES = 4_096;

/** SERVER's folder, unless `MEDIA_WEB_COUNTS_DIR` names another; a dev server keeps its own, away from the live one. */
export function countsDir(env: Record<string, string | undefined> = process.env): string {
  return env.MEDIA_WEB_COUNTS_DIR || (env.NODE_ENV === 'production' ? 'I:\\DEBASER\\media-web-counts' : path.join(/* turbopackIgnore: true */ tmpdir(), 'debaser-media-web-counts'));
}

type Day = { day: string; all: number; each: number[] };
const isCount = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) >= 0;

/** The counts as last written, or null: no file yet, or not one of ours (cut short by a power cut). Throws when it can't be read just now, or the drive is away. */
async function readDay(file: string): Promise<Day | null> {
  let text: string;
  try {
    text = await readFile(/* turbopackIgnore: true */ file, 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    await access(/* turbopackIgnore: true */ path.parse(path.resolve(/* turbopackIgnore: true */ file)).root);
    return null;
  }
  try {
    const { day, all, each } = JSON.parse(text) as Record<string, unknown>;
    return typeof day === 'string' && isCount(all) && Array.isArray(each) && each.length === PLACES && each.every(isCount) ? { day, all, each } : null;
  } catch {
    return null;
  }
}

/** Which place in the day's row an address is counted in. */
const placeOf = (day: string, address: string): number => createHash('sha256').update(`${day} ${address}`).digest().readUInt16BE(0) % PLACES;

/** Counts one search; which limit it is over, or null when it may go. A person's own limits are asked first, so one over theirs uses up nobody else's. */
export function makeSitesLimit(
  limits: { minuteEach: number; dayEach: number; minuteAll: number; dayAll: number } = sitesLimits(),
  dir: string = countsDir(),
): (address: string, now?: number) => Promise<'minute' | 'day' | null> {
  const minuteEach = makeRateLimiter(limits.minuteEach, MINUTE_MS);
  const minuteAll = makeRateLimiter(limits.minuteAll, MINUTE_MS);
  const file = path.join(/* turbopackIgnore: true */ dir, 'today.json');
  let today: Day | null = null;
  /** The file read once, its counts added to any made before it could be; until then nothing is written over it, and each search tries again. */
  let reading: Promise<void> | undefined;
  let fileRead = false;
  const read = () =>
    readDay(file).then(
      (kept) => {
        fileRead = true;
        if (kept !== null && today?.day === kept.day) today = { day: kept.day, all: kept.all + today.all, each: kept.each.map((count, place) => count + (today?.each[place] ?? 0)) };
        else today ??= kept;
      },
      () => {
        reading = undefined;
      },
    );
  /** One write at a time, each a new file put in place, so a power cut leaves the old one whole. */
  let writing: Promise<unknown> = Promise.resolve();
  const keep = (text: string) => {
    writing = writing
      .then(async () => {
        await mkdir(/* turbopackIgnore: true */ dir, { recursive: true });
        await writeFile(/* turbopackIgnore: true */ `${file}.new`, text);
        await rename(/* turbopackIgnore: true */ `${file}.new`, /* turbopackIgnore: true */ file);
      })
      // The drive is away: the counts go on in memory, and the next search writes them all again.
      .catch(() => undefined);
  };
  return async (address, now = Date.now()) => {
    await (reading ??= read());
    // Nothing waits from here to the end, so two searches at once are both counted.
    const day = new Date(now).toISOString().slice(0, 10);
    if (today?.day !== day) today = { day, all: 0, each: new Array<number>(PLACES).fill(0) };
    const place = placeOf(day, address);
    if (!minuteEach.allow(address, now)) return 'minute';
    if (today.each[place] >= limits.dayEach) return 'day';
    if (!minuteAll.allow('all', now)) return 'minute';
    if (today.all >= limits.dayAll) return 'day';
    today.each[place] += 1;
    today.all += 1;
    if (fileRead) keep(JSON.stringify(today));
    return null;
  };
}
