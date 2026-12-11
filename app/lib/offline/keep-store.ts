/**
 * KEEP OFFLINE's store in the browser (SPEC-listen-offline.md push 1, card R1205-23): the kept files in the Origin
 * Private File System (OPFS: a folder only this site can see, `keep/<account>/`), the index (`keep-index.ts`) in
 * IndexedDB `debaser.keep.v1`, one entry list per account. The pattern is the animator's (`app/lib/animate/storage.ts`),
 * with one difference: a kept file is streamed straight from the answer into its file (`pipeTo(createWritable())`), so
 * a 1 GB video never sits whole in memory. Where a browser can't write a file that way (Safari before createWritable),
 * the file is kept as one blob in IndexedDB `debaser.keep.v1.files` instead.
 *
 * The SPEC's "written to OPFS by a worker": not needed for a stream (`pipeTo` already runs off the page's main work;
 * a worker would only add a copy of every chunk): the coordinator's OK, 2026-12-06, "No worker: fine".
 *
 * Kept apart from KEPT (`app/lib/kept/`, the screens' quick copies), which a sign-out forgets: a sign-out hides this
 * account's keep (nothing reads another account's index) but keeps the files; FREE SPACE deletes them.
 * Where IndexedDB or OPFS is refused (a private window), every read answers "nothing kept" and nothing throws.
 */
import { createStore, del, get, keys, set, type UseStore } from 'idb-keyval';
import { readKeepIndex, type KeptThing } from './keep-index';

const ROOT = 'keep';
let indexStore: UseStore | null | undefined;
let fileStore: UseStore | null | undefined;

function indexDb(): UseStore | null {
  if (indexStore === undefined) indexStore = typeof indexedDB === 'undefined' ? null : createStore('debaser.keep.v1', 'index');
  return indexStore;
}
function filesDb(): UseStore | null {
  if (fileStore === undefined) fileStore = typeof indexedDB === 'undefined' ? null : createStore('debaser.keep.v1.files', 'files');
  return fileStore;
}

/** An account id as a folder name: only letters, digits, `-` and `_` (a user id already is). */
export function accountFolder(accountId: string): string {
  return accountId.replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 120) || '_';
}

export async function readIndex(accountId: string): Promise<KeptThing[]> {
  const db = indexDb();
  if (db === null || accountId === '') return [];
  try {
    return readKeepIndex(await get(accountId, db), accountId);
  } catch {
    return [];
  }
}

export async function writeIndex(accountId: string, kept: readonly KeptThing[]): Promise<void> {
  const db = indexDb();
  if (db === null || accountId === '') return;
  await set(accountId, readKeepIndex(kept, accountId), db);
}

/** The kept playlists' names (by id), so KEPT OFFLINE can head each group even for a playlist of someone else's. */
export async function readListNames(accountId: string): Promise<Record<string, string>> {
  const db = indexDb();
  if (db === null || accountId === '') return {};
  try {
    const raw: unknown = await get(`${accountId}|lists`, db);
    if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return {};
    return Object.fromEntries(Object.entries(raw as Record<string, unknown>).filter((pair): pair is [string, string] => typeof pair[1] === 'string').map(([id, name]) => [id.slice(0, 300), name.slice(0, 200)]));
  } catch {
    return {};
  }
}

export async function writeListNames(accountId: string, names: Record<string, string>): Promise<void> {
  const db = indexDb();
  if (db === null || accountId === '') return;
  await set(`${accountId}|lists`, names, db);
}

/** The kept playlists' songs when each was last kept or followed (what a visit counts as added since), by list id. */
export async function readSeen(accountId: string): Promise<Record<string, string[]>> {
  const db = indexDb();
  if (db === null || accountId === '') return {};
  try {
    const raw: unknown = await get(`${accountId}|seen`, db);
    if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return {};
    const out: Record<string, string[]> = {};
    for (const [id, songs] of Object.entries(raw as Record<string, unknown>)) {
      if (Array.isArray(songs)) out[id.slice(0, 300)] = songs.filter((song): song is string => typeof song === 'string' && song.length <= 2000).slice(0, 5000);
    }
    return out;
  } catch {
    return {};
  }
}

export async function writeSeen(accountId: string, seen: Record<string, string[]>): Promise<void> {
  const db = indexDb();
  if (db === null || accountId === '') return;
  await set(`${accountId}|seen`, seen, db);
}

// KEEP ON THIS PC (push 3): the folder the person picked, by account, and what they let go since the folder was last written.

/** A picked folder, as the browser hands it over: kept in IndexedDB (the pattern of seeing/extension-store.ts). */
export type PickedFolder = FileSystemDirectoryHandle & {
  queryPermission?: (how: { mode: 'readwrite' }) => Promise<PermissionState>;
  requestPermission?: (how: { mode: 'readwrite' }) => Promise<PermissionState>;
};

export async function readPcFolder(accountId: string): Promise<PickedFolder | null> {
  const db = indexDb();
  if (db === null || accountId === '') return null;
  try {
    const raw: unknown = await get(`${accountId}|pc`, db);
    return raw !== null && typeof raw === 'object' && typeof (raw as PickedFolder).getFileHandle === 'function' ? (raw as PickedFolder) : null;
  } catch {
    return null;
  }
}

export async function writePcFolder(accountId: string, picked: PickedFolder | null): Promise<void> {
  const db = indexDb();
  if (db === null || accountId === '') return;
  if (picked === null) await del(`${accountId}|pc`, db);
  else await set(`${accountId}|pc`, picked, db);
}

/** The keys of what the person removed: never read back from their folder, whichever folder it is, until kept again. */
export async function readPcLetGo(accountId: string): Promise<string[]> {
  const db = indexDb();
  if (db === null || accountId === '') return [];
  try {
    const raw: unknown = await get(`${accountId}|pc-let-go`, db);
    return Array.isArray(raw) ? raw.filter((key): key is string => typeof key === 'string') : [];
  } catch {
    return [];
  }
}

export async function writePcLetGo(accountId: string, keysGone: readonly string[]): Promise<void> {
  const db = indexDb();
  if (db === null || accountId === '') return;
  await set(`${accountId}|pc-let-go`, [...new Set(keysGone)].slice(-5000), db);
}

type Writable ={ write: (chunk: unknown) => Promise<void>; close: () => Promise<void> } & WritableStream<Uint8Array>;
type FileHandle = FileSystemFileHandle & { createWritable?: () => Promise<Writable> };

async function folder(accountId: string, create: boolean): Promise<FileSystemDirectoryHandle | null> {
  try {
    if (typeof navigator === 'undefined' || typeof navigator.storage?.getDirectory !== 'function') return null;
    const root = await navigator.storage.getDirectory();
    const keep = await root.getDirectoryHandle(ROOT, { create });
    return await keep.getDirectoryHandle(accountFolder(accountId), { create });
  } catch {
    return null;
  }
}

export const TOO_BIG_FOR_ROOM = 'IT IS BIGGER THAN THE ROOM FOR KEPT THINGS (2 GB).';

/** Counts the bytes going through, and stops the stream once they pass `limit`. */
function counter(limit: number, onBytes: (bytes: number) => void): TransformStream<Uint8Array, Uint8Array> {
  let total = 0;
  return new TransformStream({
    transform(chunk, controller) {
      total += chunk.byteLength;
      if (total > limit) {
        controller.error(new Error(TOO_BIG_FOR_ROOM));
        return;
      }
      onBytes(total);
      controller.enqueue(chunk);
    },
  });
}

/**
 * Writes one answer's body into this account's folder as `file`, streamed; the bytes written. Over `limit` it stops and
 * leaves nothing behind (throws TOO_BIG_FOR_ROOM). Where OPFS can't stream (no createWritable), the body goes to
 * IndexedDB as one blob. Which of the two is decided before a byte is read, so a body is never read twice.
 */
export async function writeStream(accountId: string, file: string, body: ReadableStream<Uint8Array>, limit: number, onBytes: (bytes: number) => void = () => undefined): Promise<number> {
  let bytes = 0;
  const counted = body.pipeThrough(counter(limit, (now) => {
    bytes = now;
    onBytes(now);
  }));
  const dir = await folder(accountId, true);
  const handle = dir === null ? null : ((await dir.getFileHandle(file, { create: true }).catch(() => null)) as FileHandle | null);
  if (dir !== null && handle !== null && typeof handle.createWritable === 'function') {
    try {
      await counted.pipeTo(await handle.createWritable());
      return bytes;
    } catch (failure) {
      await dir.removeEntry(file).catch(() => undefined);
      throw failure;
    }
  }
  if (dir !== null && handle !== null) await dir.removeEntry(file).catch(() => undefined);
  const db = filesDb();
  if (db === null) throw new Error('NOTHING CAN BE KEPT IN THIS BROWSER WINDOW.');
  const blob = await new Response(counted).blob();
  await set(`${accountFolder(accountId)}/${file}`, blob, db);
  return blob.size;
}

/** A kept file as a Blob (push 2 plays it; the drive reads it back), or null. */
export async function readKeptFile(accountId: string, file: string): Promise<Blob | null> {
  const dir = await folder(accountId, false);
  if (dir !== null) {
    try {
      return await (await dir.getFileHandle(file)).getFile();
    } catch {
      // Not there: it may be in IndexedDB.
    }
  }
  const db = filesDb();
  if (db === null) return null;
  try {
    return ((await get(`${accountFolder(accountId)}/${file}`, db)) as Blob | undefined) ?? null;
  } catch {
    return null;
  }
}

export async function removeKeptFile(accountId: string, file: string): Promise<void> {
  const dir = await folder(accountId, false);
  if (dir !== null) await dir.removeEntry(file).catch(() => undefined);
  const db = filesDb();
  if (db !== null) await del(`${accountFolder(accountId)}/${file}`, db).catch(() => undefined);
}

/** Every file this account has kept, by name, from both places (what FREE SPACE must leave empty). */
export async function listKeptFiles(accountId: string): Promise<string[]> {
  const names: string[] = [];
  const dir = await folder(accountId, false);
  if (dir !== null) {
    try {
      for await (const name of (dir as unknown as { keys: () => AsyncIterable<string> }).keys()) names.push(name);
    } catch {
      // Nothing listed.
    }
  }
  const db = filesDb();
  if (db !== null) {
    const prefix = `${accountFolder(accountId)}/`;
    for (const key of await keys(db).catch(() => [] as IDBValidKey[])) if (typeof key === 'string' && key.startsWith(prefix)) names.push(key.slice(prefix.length));
  }
  return names;
}

/** FREE SPACE: this account's folder, its blobs and its index, all gone. */
export async function removeAllKept(accountId: string): Promise<void> {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.storage?.getDirectory === 'function') {
      const root = await navigator.storage.getDirectory();
      const keep = await root.getDirectoryHandle(ROOT);
      await keep.removeEntry(accountFolder(accountId), { recursive: true });
    }
  } catch {
    // No folder: nothing kept there.
  }
  const db = filesDb();
  if (db !== null) {
    const prefix = `${accountFolder(accountId)}/`;
    for (const key of await keys(db).catch(() => [] as IDBValidKey[])) if (typeof key === 'string' && key.startsWith(prefix)) await del(key, db).catch(() => undefined);
  }
  await writeIndex(accountId, []);
  await writeListNames(accountId, {});
  await writeSeen(accountId, {});
}

/**
 * Asks the browser to keep this site's space (it may clear it when the disk is full otherwise): true when it promised,
 * false when it refused, null when it can't be asked. Asking again after a yes changes nothing.
 */
export async function askToKeepSpace(): Promise<boolean | null> {
  try {
    if (typeof navigator === 'undefined' || typeof navigator.storage?.persist !== 'function') return null;
    if (await navigator.storage.persisted()) return true;
    return await navigator.storage.persist();
  } catch {
    return null;
  }
}

/** The browser's answer so far, without asking (the window shows it). */
export async function spaceKept(): Promise<boolean | null> {
  try {
    if (typeof navigator === 'undefined' || typeof navigator.storage?.persisted !== 'function') return null;
    return await navigator.storage.persisted();
  } catch {
    return null;
  }
}
