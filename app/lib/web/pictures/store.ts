import { createHash } from 'node:crypto';
import { appendFile, mkdir, readdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

/**
 * Where the pictures SERVER finds are kept: a folder of small WebP files named after what is in them (so one picture used by ten
 * stories is one file), and a list of notes, one line each, saying which item has which picture or when to look again. No table: the
 * notes are only ever what could be found again (THUMBNAILS plan 5.5). SERVER ONLY.
 */

/** `icon`: a site's logo (lib/web/icons/), kept the same way in its own folder. */
export type Method = 'share-page' | 'freesound' | 'peertube' | 'tvmaze' | 'tmdb' | 'book' | 'icon';
export type Note = {
  id: string;
  method: Method;
  at: number;
  /** The copy's name, when one was found. */
  key?: string;
  /** How many looks so far found none, and when to look again (null: never). */
  tries?: number;
  next?: number | null;
};

const DAY = 24 * 3_600_000;
/** Reading leaves the feed within a month; a long read that is still there is simply found again. */
const KEPT_FOR = 45 * DAY;
/** About 15 KB each, so at most some 300 MB. */
const NOTES_MOST = 20_000;
export const KEY = /^[0-9a-f]{32}$/;

/** SERVER's folder, unless `MEDIA_PICTURES_DIR` names another; a dev server keeps its own, away from the live one. */
export function picturesDir(env: Record<string, string | undefined> = process.env): string {
  return env.MEDIA_PICTURES_DIR || (env.NODE_ENV === 'production' ? 'I:\\DEBASER\\media-pictures' : path.join(/* turbopackIgnore: true */ tmpdir(), 'debaser-media-pictures'));
}

export type PictureStore = {
  notes: Map<string, Note>;
  /** How many different items a copy belongs to. */
  uses(key: string): number;
  write(note: Note): Promise<void>;
  put(copy: Uint8Array): Promise<string>;
  get(key: string): Promise<Buffer | null>;
  /** How many asks a method has made in the last day, kept across a restart (`asks.ndjson`): the day's caps hold through every rebuild. */
  asksToday(method: Method, at: number): number;
  /** Counts one ask at once and writes it down. */
  spend(method: Method, at: number): Promise<void>;
  /** The sites that said no, and until when (`rests.ndjson`): a day's rest holds through a rebuild. */
  rests: Map<string, number>;
  rest(host: string, until: number): Promise<void>;
  /** Methods switched off by name, one a line, in `off.txt` in the folder: no rebuild needed. */
  off(): Promise<Set<string>>;
};

/**
 * Opens the folder, making it if it isn't there. Throws when it can't (the drive is missing): then nothing is looked for. `salt`:
 * mixed into each copy's name, so a name can't be worked out from the picture (the icons' store). `keptFor`: how long a note
 * stands, and `notesMost` how many (the icons' both for good, so a site is asked once).
 */
export async function openStore(dir: string, now: () => number = Date.now, salt = '', keptFor: number = KEPT_FOR, notesMost: number = NOTES_MOST): Promise<PictureStore> {
  const at = (...parts: string[]) => path.join(/* turbopackIgnore: true */ dir, ...parts);
  const list = at('notes.ndjson');
  await mkdir(at('files'), { recursive: true });
  const read = new Map<string, Note>();
  let lines = 0;
  for (const line of (await readFile(list, 'utf8').catch(() => '')).split('\n')) {
    if (line === '') continue;
    lines += 1;
    try {
      const note = JSON.parse(line) as Note;
      if (typeof note.id === 'string' && typeof note.at === 'number' && (note.key === undefined || KEY.test(note.key))) read.set(note.id, note);
    } catch {
      // A line cut short by a power cut: that item is looked for again.
    }
  }
  const notes = new Map([...read.values()].filter((note) => now() - note.at < keptFor).sort((a, b) => a.at - b.at).slice(-Math.min(notesMost, read.size)).map((note) => [note.id, note]));
  const counts = new Map<string, number>();
  for (const { key } of notes.values()) if (key !== undefined) counts.set(key, (counts.get(key) ?? 0) + 1);

  // The list is written again, shorter, once most of its lines are old news; copies no note names go with it, never one made today.
  if (lines > 500 && lines > notes.size * 2) {
    await writeFile(`${list}.new`, [...notes.values()].map((note) => `${JSON.stringify(note)}\n`).join(''));
    await rename(`${list}.new`, list);
    for (const name of await readdir(at('files'))) {
      if (counts.has(name.replace(/\.webp$/, ''))) continue;
      const age = now() - (await stat(at('files', name)).catch(() => ({ mtimeMs: now() }))).mtimeMs;
      if (age > DAY) await rm(at('files', name), { force: true });
    }
  }

  // The day's asks, one line each: "<method> <time>". Older ones are dropped on opening.
  const asksFile = at('asks.ndjson');
  const asks = new Map<string, number[]>();
  let askLines = 0;
  for (const line of (await readFile(asksFile, 'utf8').catch(() => '')).split('\n')) {
    const [method, time] = line.split(' ');
    const when = Number(time);
    if (!method || !Number.isFinite(when)) continue;
    askLines += 1;
    if (now() - when < DAY) asks.set(method, [...(asks.get(method) ?? []), when]);
  }
  const askKept = [...asks.values()].reduce((sum, list) => sum + list.length, 0);
  // Written anew and put in place, as the notes are, so a power cut leaves the old file whole.
  const anew = async (file: string, text: string): Promise<void> => {
    await writeFile(`${file}.new`, text);
    await rename(`${file}.new`, file);
  };
  if (askLines > askKept) await anew(asksFile, [...asks].flatMap(([method, list]) => list.map((when) => `${method} ${when}\n`)).join('')).catch(() => undefined);

  const restsFile = at('rests.ndjson');
  const rests = new Map<string, number>();
  let restLines = 0;
  for (const line of (await readFile(restsFile, 'utf8').catch(() => '')).split('\n')) {
    const [host, time] = line.split(' ');
    const until = Number(time);
    if (!host || !Number.isFinite(until)) continue;
    restLines += 1;
    if (until > now()) rests.set(host, Math.max(until, rests.get(host) ?? 0));
  }
  if (restLines > rests.size) await anew(restsFile, [...rests].map(([host, until]) => `${host} ${until}\n`).join('')).catch(() => undefined);

  return {
    notes,
    rests,
    rest(host, until) {
      rests.set(host, until);
      return appendFile(restsFile, `${host} ${until}\n`);
    },
    asksToday: (method, when) => (asks.get(method) ?? []).filter((each) => when - each < DAY).length,
    spend(method, when) {
      asks.set(method, [...(asks.get(method) ?? []).filter((each) => when - each < DAY), when]);
      return appendFile(asksFile, `${method} ${when}\n`);
    },
    uses: (key) => counts.get(key) ?? 0,
    async write(note) {
      const before = notes.get(note.id)?.key;
      if (before !== undefined) counts.set(before, (counts.get(before) ?? 1) - 1);
      if (note.key !== undefined) counts.set(note.key, (counts.get(note.key) ?? 0) + 1);
      notes.set(note.id, note);
      await appendFile(list, `${JSON.stringify(note)}\n`);
    },
    async put(copy) {
      const key = createHash('sha256').update(salt).update(copy).digest('hex').slice(0, 32);
      await writeFile(at('files', `${key}.webp`), copy);
      return key;
    },
    get: (key) => (KEY.test(key) ? readFile(at('files', `${key}.webp`)).catch(() => null) : Promise.resolve(null)),
    off: async () => new Set((await readFile(at('off.txt'), 'utf8').catch(() => '')).split(/\s+/).filter((word) => word !== '')),
  };
}
