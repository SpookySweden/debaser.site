import { mkdir, readdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { picturesDir } from './pictures/store';
import { safeFetchStream, type FetchLike } from './safe-fetch';
import { BOOK_SORTS, coverAddress, coverNumber, type ShelfAnswer } from './shelf';
import { readShelf, type ShelfAsk } from './shelf-read';

/**
 * The last good answer of every shelf the phone's MEDIA shows before a search, and small copies of its books' covers, in a folder
 * beside the picture helper's (no table). Whoever asks gets what is kept at once; once it is most of a day old a fresh one is fetched
 * behind it, and takes its place only when it holds something. So nobody waits the fifteen seconds Open Library can take, and a shelf
 * still stands while the library is down. A search and a day's newspapers are not kept: they are asked as before.
 *
 * Everything behind the scenes goes one at a time with a pause between, and only for books that lie on a kept shelf: nobody can name
 * a cover to be fetched. With the drive missing the shelves are kept in memory, and the covers come from Open Library as before.
 * SERVER ONLY.
 */

const HOUR = 3_600_000;
const FRESH_FOR = 20 * HOUR;
/** A library that did not answer is asked again after this long, a cover that could not be had after that. */
const AGAIN_MS = HOUR / 6;
const COVER_AGAIN_MS = 6 * HOUR;
const BETWEEN_COVERS_MS = 250;
const BETWEEN_SHELVES_MS = 4_000;
/** About 15 KB each. */
const COVERS_MOST = 5_000;
const COVER_BYTES = 4 * 1024 * 1024;
/** As wide as the widest place one stands in, on a sharp screen; narrower than the least it is no cover. */
const COVER_WIDE = 300;
const COVER_LEAST = 60;
const COVER_HOST = 'covers.openlibrary.org';
/** Open Library sends a cover on to the Archive's own file servers. */
const COVER_SERVERS = /^(?:archive\.org|(?:ia|dn)\d{1,8}\.(?:[a-z]{2}\.)?archive\.org)$/;

type Held = { at: number; answer: ShelfAnswer };
export type KeepDeps = {
  dir: string;
  /** For what is kept: always a fresh answer. */
  fetch: FetchLike;
  /** For what is not (the day-long answer cache). */
  cached: FetchLike;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
};

const keeps = (ask: ShelfAsk): boolean => ask.words === '' && ask.of !== 'day' && ask.of !== 'papers';
const nameOf = (ask: ShelfAsk): string => `${ask.of}-${ask.of === 'magazines' ? ask.decade : ask.sort}-${ask.page}`;

/** The small copy of a cover, or null when it is no picture, or a dot (what Open Library sends for a cover it lost). */
async function smallCover(body: Uint8Array): Promise<Buffer | null> {
  try {
    const { width = 0, format } = await sharp(body, { failOn: 'error' }).metadata();
    if (format === 'svg' || width < COVER_LEAST) return null;
    return await sharp(body, { failOn: 'error' }).rotate().resize({ width: COVER_WIDE, withoutEnlargement: true }).webp({ quality: 76 }).toBuffer();
  } catch {
    return null;
  }
}

export function createShelfKeep(deps: KeepDeps) {
  const now = deps.now ?? Date.now;
  const sleep = deps.sleep ?? ((ms: number) => new Promise<void>((done) => setTimeout(done, ms).unref()));
  const at = (...parts: string[]) => path.join(/* turbopackIgnore: true */ deps.dir, ...parts);
  const shelves = new Map<string, Held>();
  const asking = new Map<string, Promise<ShelfAnswer>>();
  const failedAt = new Map<string, number>();
  const covers = new Set<number>();
  const noCover = new Map<number, number>();
  let line: number[] = [];
  let fetching: Promise<void> | null = null;
  let warming: Promise<void> | null = null;
  let warmedAt = 0;

  /** The folder and the covers in it. False when there is no folder to be had: then no cover is fetched. */
  let opened: Promise<boolean> | null = null;
  const open = (): Promise<boolean> =>
    (opened ??= (async () => {
      await mkdir(at('covers'), { recursive: true });
      for (const name of await readdir(at('covers'))) if (/^[1-9]\d{0,9}\.webp$/.test(name)) covers.add(Number(name.slice(0, -5)));
      return true;
    })().catch(() => false));

  async function heldOf(name: string): Promise<Held | null> {
    const known = shelves.get(name);
    if (known !== undefined) return known;
    const read = await readFile(at(`${name}.json`), 'utf8')
      .then((text) => JSON.parse(text) as Held)
      .catch(() => null);
    if (read === null || typeof read.at !== 'number' || !Array.isArray(read.answer?.items) || read.answer.items.length === 0) return null;
    // (A fresh one may have come while the file was read.)
    if (!shelves.has(name)) shelves.set(name, read);
    return shelves.get(name) ?? read;
  }

  /** Asks the source, once however many wait for it, and keeps what came when there is something in it. */
  function fresh(ask: ShelfAsk): Promise<ShelfAnswer> {
    const name = nameOf(ask);
    const going = asking.get(name);
    if (going !== undefined) return going;
    const asked = readShelf(ask, { fetch: deps.fetch, now: () => new Date(now()) })
      .then(async (answer) => {
        if (answer.items.length === 0) {
          failedAt.set(name, now());
          return answer;
        }
        failedAt.delete(name);
        const held: Held = { at: now(), answer };
        shelves.set(name, held);
        if (await open()) {
          // (Written beside it and put in place, so that a power cut leaves the old one whole.)
          await writeFile(at(`${name}.json.new`), JSON.stringify(held))
            .then(() => rename(at(`${name}.json.new`), at(`${name}.json`)))
            .catch(() => undefined);
        }
        return answer;
      })
      .finally(() => asking.delete(name));
    asking.set(name, asked);
    return asked;
  }

  const old = (name: string, held: Held | null): boolean => (held === null || now() - held.at > FRESH_FOR) && now() - (failedAt.get(name) ?? 0) > AGAIN_MS;

  async function fetchCover(number: number): Promise<void> {
    const answer = await safeFetchStream(`https://${COVER_HOST}/b/id/${number}-L.jpg`, { allowedHosts: [COVER_HOST], redirectHosts: COVER_SERVERS, fetchImpl: deps.fetch, maxBytes: COVER_BYTES, timeoutMs: 20_000, accept: 'image/jpeg,image/*;q=0.8' });
    const copy = await smallCover(new Uint8Array(await new Response(answer.body).arrayBuffer()));
    if (copy === null) throw new Error('NO COVER');
    await writeFile(at('covers', `${number}.webp.new`), copy);
    await rename(at('covers', `${number}.webp.new`), at('covers', `${number}.webp`));
    covers.add(number);
  }

  const wanting = (number: number): boolean => !covers.has(number) && now() - (noCover.get(number) ?? 0) > COVER_AGAIN_MS;

  /** The covers of a shelf somebody looks at, before those of the shelves fetched ahead. */
  async function wantCovers(answer: ShelfAnswer, first: boolean): Promise<void> {
    if (!(await open())) return;
    const wanted = answer.items.map((item) => coverNumber(item.thumbnailUrl)).filter((each): each is number => each !== null && wanting(each));
    if (wanted.length === 0) return;
    line = [...new Set(first ? [...wanted, ...line] : [...line, ...wanted])];
    fetching ??= (async () => {
      let missed = 0;
      while (line.length > 0 && covers.size < COVERS_MOST && missed < 5) {
        const number = line.shift() as number;
        // (Wanted once more while it was fetched.)
        if (!wanting(number)) continue;
        await fetchCover(number).then(
          () => (missed = 0),
          () => {
            missed += 1;
            noCover.set(number, now());
          },
        );
        await sleep(BETWEEN_COVERS_MS);
      }
      // (Five in a row that would not come: the place is down, and is left alone until somebody looks again.)
      line = [];
    })().finally(() => {
      fetching = null;
    });
  }

  /** When somebody looks at books, the other sorts are made ready one after another, so that the first to touch one waits for none. */
  function warm(ask: ShelfAsk): void {
    if (warming !== null || now() - warmedAt < AGAIN_MS) return;
    warmedAt = now();
    warming = (async () => {
      for (const { id } of BOOK_SORTS) {
        const other: ShelfAsk = { ...ask, sort: id, page: 1 };
        const name = nameOf(other);
        const held = await heldOf(name);
        if (old(name, held)) {
          await wantCovers(await fresh(other), false);
          await sleep(BETWEEN_SHELVES_MS);
        } else if (held !== null) await wantCovers(held.answer, false);
      }
    })()
      .catch(() => undefined)
      .finally(() => {
        warming = null;
      });
  }

  /** With our own copy of each cover there is one of. */
  const withCovers = (answer: ShelfAnswer): ShelfAnswer => ({
    ...answer,
    items: answer.items.map((item) => {
      const number = coverNumber(item.thumbnailUrl);
      return number !== null && covers.has(number) ? { ...item, thumbnailUrl: coverAddress(number) } : item;
    }),
  });

  return {
    /** One page of one shelf. Never throws, as `readShelf` does not. */
    async answer(ask: ShelfAsk): Promise<ShelfAnswer> {
      if (!keeps(ask)) return readShelf(ask, { fetch: deps.cached });
      await open();
      const name = nameOf(ask);
      const held = await heldOf(name);
      if (held !== null && old(name, held)) void fresh(ask).then((answer) => (ask.of === 'books' ? wantCovers(answer, true) : undefined), () => undefined);
      const answer = held?.answer ?? (await fresh(ask));
      if (ask.of === 'books') {
        void wantCovers(answer, true);
        warm(ask);
      }
      return withCovers(answer);
    },
    /** Our copy of a cover, or null. */
    async cover(number: number): Promise<Buffer | null> {
      await open();
      return covers.has(number) ? readFile(at('covers', `${number}.webp`)).catch(() => null) : null;
    },
    /** For a check: until nothing goes on behind the scenes. */
    async idle(): Promise<void> {
      do {
        await Promise.allSettled([...asking.values(), fetching, warming]);
        // (What one of them sets going next begins a moment later.)
        await new Promise<void>((done) => setImmediate(done));
      } while (asking.size > 0 || fetching !== null || warming !== null);
    },
  };
}

export type ShelfKeep = ReturnType<typeof createShelfKeep>;

/** Held on the process, so the two routes share one. */
const holder = globalThis as typeof globalThis & { debaserShelves?: ShelfKeep };
export const shelfKeep = (cached: FetchLike): ShelfKeep => (holder.debaserShelves ??= createShelfKeep({ dir: `${picturesDir()}-shelves`, cached, fetch: (input, init) => fetch(input, { ...init, cache: 'no-store' }) }));
