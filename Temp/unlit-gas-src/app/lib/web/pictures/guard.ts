import { createClient } from '@supabase/supabase-js';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { decodePoolFile, POOL_BUCKET } from '../pool-files';
import { poolStore, type PoolFileStore } from '../pool-store';
import { picturesDir } from './store';

/**
 * WHICH IDS THE PICTURE HELPER MAY LOOK FOR (Luke, 2026-12-22: "Only ids we sent", then "Also trust the catalogue"). The page names an
 * item by its id and nothing else, and an id nobody here ever handed out gets no ask of anyone and no share of a day's allowance:
 *
 *   - the ring: the last few thousand ids this server itself sent in a search, kept in memory and written beside the pictures
 *     (`ring.ndjson`), because the site restarts about every half hour;
 *   - the catalogue: the PeerTube, TVmaze and Wikidata items, and Openverse's sounds, in the pool's own compressed files, which the server
 *     reads itself in the background (two files at a time, once, then only the files that are new, every half hour);
 *   - the saved stream's ids, all of them (paged), and the never-saved results TAG STATION shows (`web_seen_items`, the newest).
 *   What the browser reads of its own (the signed-in reader's watch later, history, queue, kept and playlist lists) the server cannot see: such an
 *   item is looked for only if one of the sets above holds it, and otherwise keeps the picture it was stored with.
 *
 * What the catalogue gave is kept on disk beside the pictures (`catalogue.ndjson`: the files read and the ids in them, written anew and put in
 * place), because the site is rebuilt about every half hour: a start allows the catalogue at once and reads only the files it has not seen.
 * While the catalogue is still being read for the first time, or cannot be (no access to its files), its ids get nothing: the guard closes, never opens.
 * Pure but for the reader it is handed. SERVER ONLY.
 */

/** The platforms whose pictures the helper finds by id, and so the only catalogue ids worth keeping. */
const KEPT = new Set(['peertube', 'tvmaze', 'wikidata']);
/** A pooled item whose id the helper looks for: those platforms, and Openverse's sounds (their wave), not its images. */
const kept = (row: { platform: string; kind: string }): boolean => KEPT.has(row.platform) || (row.platform === 'openverse' && row.kind === 'audio');
/** The ids the helper can be asked about: a search sends many others (YouTube's, Archive's) that it never looks for. */
const ASKABLE = /^(?:peertube|tvmaze|wikidata|books|openverse):[A-Za-z0-9_.-]{1,80}$/;

const RING_MOST = 5000;
const REFRESH_MS = 30 * 60_000;
/** After a failed read, the next try waits this long. */
const RETRY_MS = 5 * 60_000;
const FILES_AT_ONCE = 2;
/** What has been read is written down after this many files, so a rebuild in the middle of the first long read keeps its progress. */
const KEEP_EVERY = 20;
/** How many pages of never-saved results to take: the newest two thousand with words, more than TAG STATION shows of them. */
const SEEN_PAGES = 2;
const PAGE = 1000;
const PAGES_MOST = 20;
const SAVED_PAGES_MOST = 50;

export type CatalogueReader = {
  /** The names of the pool's files. */
  shards(): Promise<string[]>;
  /** One file's bytes, or null when it is gone. */
  file(path: string): Promise<Uint8Array | null>;
  /** The saved stream's ids. */
  saved(): Promise<string[]>;
};

export type GuardDeps = {
  reader: CatalogueReader | null;
  /** The folder the catalogue's ids are kept in (the pictures' own). Not given: kept in memory only. */
  dir?: string;
  now?: () => number;
  warn?: (message: string) => void;
};

const KEPT_FILE = 'catalogue.ndjson';
const RING_FILE = 'ring.ndjson';
/** The ring is written this long after the last change, not at every search. */
const RING_WRITE_MS = 5_000;

export function createGuard(deps: GuardDeps) {
  const now = deps.now ?? Date.now;
  const warn = deps.warn ?? ((message: string) => console.warn(`[pictures] ${message}`));
  const ring = new Map<string, true>();
  const catalogue = new Set<string>();
  const read = new Set<string>();
  let saved = new Set<string>();
  let loading: Promise<void> | null = null;
  let loadedAt = 0;
  let failedAt = 0;
  let warned = false;

  /** What an earlier start read: its files and their ids. A missing or half-written file is simply less to start from. */
  const restored: Promise<void> =
    deps.dir === undefined
      ? Promise.resolve()
      : readFile(path.join(/* turbopackIgnore: true */ deps.dir, KEPT_FILE), 'utf8').then(
          (text) => {
            for (const line of text.split('\n')) {
              if (line.startsWith('s ')) read.add(line.slice(2));
              else if (line.startsWith('i ')) catalogue.add(line.slice(2));
            }
          },
          () => undefined,
        );

  /** The ids a search sent before the last start, the newest last. Whatever is not an id the helper looks for is let in by nothing. */
  const ringRestored: Promise<void> =
    deps.dir === undefined
      ? Promise.resolve()
      : readFile(path.join(/* turbopackIgnore: true */ deps.dir, RING_FILE), 'utf8').then(
          (text) => {
            const sentSince = [...ring.keys()];
            ring.clear();
            for (const line of text.split('\n')) {
              const id = line.startsWith('r ') ? line.slice(2) : '';
              if (ASKABLE.test(id)) {
                ring.delete(id);
                ring.set(id, true);
              }
            }
            // What was sent since this start is newer than all of that.
            for (const id of sentSince) {
              ring.delete(id);
              ring.set(id, true);
            }
            while (ring.size > RING_MOST) ring.delete(ring.keys().next().value as string);
          },
          () => undefined,
        );

  let ringDirty = false;
  let ringWriting: Promise<void> | null = null;
  let ringTimer: ReturnType<typeof setTimeout> | null = null;

  /** The ring, written anew and put in place. One write at a time. */
  async function writeRing(): Promise<void> {
    if (deps.dir === undefined) return;
    while (ringWriting !== null) await ringWriting;
    if (!ringDirty) return;
    ringDirty = false;
    const dir = deps.dir;
    ringWriting = (async () => {
      const file = path.join(/* turbopackIgnore: true */ dir, RING_FILE);
      await mkdir(dir, { recursive: true });
      await writeFile(`${file}.new`, [...ring.keys()].map((id) => `r ${id}\n`).join(''));
      await rename(`${file}.new`, file);
    })()
      .catch(() => undefined)
      .finally(() => {
        ringWriting = null;
      });
    await ringWriting;
  }

  /** The files read and the ids in them, written anew and put in place, as the notes are. */
  async function keep(): Promise<void> {
    if (deps.dir === undefined) return;
    const file = path.join(/* turbopackIgnore: true */ deps.dir, KEPT_FILE);
    await mkdir(deps.dir, { recursive: true });
    // The ids first: a file cut short can then only make a file be read again, never mark one read with its ids missing.
    await writeFile(`${file}.new`, [...catalogue].map((each) => `i ${each}\n`).join('') + [...read].map((each) => `s ${each}\n`).join(''));
    await rename(`${file}.new`, file);
  }

  async function load(reader: CatalogueReader): Promise<void> {
    await restored;
    const trouble: string[] = [];
    // The saved stream and the never-saved results first: a few thousand ids, and never held up by a bad file.
    try {
      saved = new Set(await reader.saved());
    } catch {
      trouble.push('the saved rows');
    }
    let names: string[] = [];
    try {
      names = await reader.shards();
    } catch {
      trouble.push('the list of files');
    }
    const todo = names.filter((path) => !read.has(path));
    let sinceKept = 0;
    let lost = 0;
    for (let at = 0; at < todo.length; at += FILES_AT_ONCE) {
      await Promise.all(
        todo.slice(at, at + FILES_AT_ONCE).map(async (path) => {
          try {
            const file = await reader.file(path);
            // A file that is gone stays gone; one that failed is not marked, and is tried again at the next read.
            if (file !== null) for (const row of decodePoolFile(file)) if (kept(row)) catalogue.add(`${row.platform}:${row.externalId}`);
            read.add(path);
            sinceKept += 1;
          } catch {
            lost += 1;
          }
        }),
      );
      if (sinceKept >= KEEP_EVERY) {
        sinceKept = 0;
        await keep().catch(() => undefined);
      }
      // Let the server's other work through between files.
      await new Promise<void>((done) => setImmediate(done));
    }
    if (sinceKept > 0) await keep().catch(() => undefined);
    if (lost > 0) trouble.push(`${lost} of its files`);
    if (trouble.length > 0) throw new Error(trouble.join(', '));
    loadedAt = now();
    warned = false;
  }

  /** Starts reading or refreshing the catalogue in the background when it is time. Returns at once. */
  function kick(): void {
    const reader = deps.reader;
    if (reader === null || loading !== null) return;
    if (loadedAt !== 0 && now() - loadedAt < REFRESH_MS) return;
    if (failedAt !== 0 && now() - failedAt < RETRY_MS) return;
    loading = load(reader)
      .catch((error: unknown) => {
        failedAt = now();
        // Said once, so a server that cannot read the pool shows it in its log: its catalogue ids then get no picture.
        if (!warned) warn(`the catalogue cannot be read, so its ids get no picture until it can (${error instanceof Error ? error.message : 'unknown'})`);
        warned = true;
      })
      .finally(() => {
        loading = null;
      });
  }

  return {
    /** These ids were just sent to somebody: the page may ask for pictures for them. */
    sent(ids: Iterable<string>): void {
      let any = false;
      for (const id of ids) {
        if (!ASKABLE.test(id)) continue;
        ring.delete(id);
        ring.set(id, true);
        if (ring.size > RING_MOST) ring.delete(ring.keys().next().value as string);
        any = true;
      }
      if (!any || deps.dir === undefined) return;
      ringDirty = true;
      // Written a few seconds after the last search, never in the way of one.
      if (ringTimer === null) {
        ringTimer = setTimeout(() => {
          ringTimer = null;
          void ringRestored.then(writeRing);
        }, RING_WRITE_MS);
        ringTimer.unref();
      }
    },
    /** For a check, and for a stop: write the ring now. */
    async flush(): Promise<void> {
      await ringRestored;
      await writeRing();
    },
    allows(id: string): boolean {
      if (ring.has(id)) return true;
      kick();
      return catalogue.has(id) || saved.has(id);
    },
    /** For a check: until what is being read is read. */
    async idle(): Promise<void> {
      kick();
      while (loading !== null) await loading;
    },
  };
}

export type PictureGuard = ReturnType<typeof createGuard>;

/** Reads the pool as the browser's own session does, but as the server: the same storage and table, or the private bucket where it is set up. Null when the server has no address for it. */
export function supabaseReader(env: Record<string, string | undefined> = process.env, fetchImpl?: typeof fetch): CatalogueReader | null {
  const url = env.NEXT_PUBLIC_SUPABASE_URL;
  const key = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false }, ...(fetchImpl === undefined ? {} : { global: { fetch: fetchImpl } }) });
  const refuseWrite = async () => {
    throw new Error('POOL_READ_ONLY');
  };
  const files: PoolFileStore = poolStore(
    {
      put: refuseWrite,
      remove: refuseWrite,
      get: async (path) => {
        const answer = await client.storage.from(POOL_BUCKET).download(path);
        if (answer.error) {
          if ((answer.error as { statusCode?: string }).statusCode === '404') return null;
          throw new Error('POOL_FILE');
        }
        return new Uint8Array(await answer.data.arrayBuffer());
      },
    },
    env,
  );
  return {
    async shards() {
      const paths: string[] = [];
      for (let page = 0; page < PAGES_MOST; page += 1) {
        const { data, error } = await client.from('web_pool_shards').select('path').order('id').range(page * PAGE, (page + 1) * PAGE - 1);
        if (error) throw new Error('POOL_FILES');
        paths.push(...(data ?? []).map((row) => String((row as { path: unknown }).path)));
        if ((data ?? []).length < PAGE) break;
      }
      return paths;
    },
    file: (path) => files.get(path),
    async saved() {
      const ids: string[] = [];
      // Every saved row, by id so the pages do not overlap: the stream reads all of them.
      for (let page = 0; page < SAVED_PAGES_MOST; page += 1) {
        const { data, error } = await client.from('web_items').select('id').order('id').range(page * PAGE, (page + 1) * PAGE - 1);
        if (error) throw new Error('SAVED_ROWS');
        ids.push(...(data ?? []).map((row) => String((row as { id: unknown }).id)));
        if ((data ?? []).length < PAGE) break;
      }
      // What TAG STATION shows of the results nobody saved: the newest with words, in its own order, page by page (the host answers a thousand rows at most).
      for (let page = 0; page < SEEN_PAGES; page += 1) {
        const seen = await client
          .from('web_seen_items')
          .select('id')
          .neq('words', '{}')
          .order('published_at', { ascending: false, nullsFirst: false })
          .order('id', { ascending: false })
          .range(page * PAGE, (page + 1) * PAGE - 1);
        if (seen.error) throw new Error('SEEN_ROWS');
        ids.push(...(seen.data ?? []).map((row) => String((row as { id: unknown }).id)));
        if ((seen.data ?? []).length < PAGE) break;
      }
      return ids;
    },
  };
}

/** Held on the process, so the search route that sends ids and the picture route that is asked for them share one. */
const holder = globalThis as typeof globalThis & { debaserPictureGuard?: PictureGuard };
export const pictureGuard = (): PictureGuard => (holder.debaserPictureGuard ??= createGuard({ reader: supabaseReader(), dir: picturesDir() }));
