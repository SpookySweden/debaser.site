/**
 * KEEP OFFLINE's fetching (SPEC-listen-offline.md push 1, card R1205-23): one thing at a time, only through the paths
 * the site already has, into the browser's keep (`keep-store.ts`), with the 2 GB room kept (`keep-index.ts`).
 *
 * - A MEDIA row, a YouTube song: DOWNLOAD's own ask and job (`askForTicket` in download-press.ts), the same limits (2 a
 *   member, 6 on the server); the one-use ticket is then fetched by this page (same site, its claim cookie goes along)
 *   and streamed into the keep. YouTube is fetched like any source (Luke, 2026-12-06).
 * - A WEB song in a playlist (an Archive track, a podcast episode): its play address (`/api/web/audio/...`), the same
 *   file the music bar plays, read by the page; a host that won't let a page read it falls back to DOWNLOAD's ask
 *   when that item has one file. A song of the site's own: its own address.
 * - A failure says NOT KEPT with the reason (yt-dlp's words, the route's refusal), as the zip's MISSING.txt does.
 *
 * The state (what is kept, what is being fetched, the last NOT KEPT and MADE ROOM words) is one small store the keys
 * and the DOWNLOADS window read with `useSyncExternalStore`.
 */
import { USING_MOCK_AUTH } from '../auth/auth-repository';
import { askForTicket } from '../downloads/download-press';
import type { DownloadAgain } from '../downloads/download-log';
import type { Playlist } from '../audio/library';
import { FILE_ITEM } from '../watch/music-rooms';
import { songTitle, sourceOf } from '../playlists/export';
import type { WatchLink } from '../watch/types';
import { KEEP_ROOM_BYTES, followPlaylist, keepKey, madeRoomWords, makeRoom, type KeepForm, type KeptThing } from './keep-index';
import { TOO_BIG_FOR_ROOM, askToKeepSpace, readIndex, readListNames, removeAllKept, removeKeptFile, spaceKept, writeIndex, writeListNames, writeStream } from './keep-store';

export type KeepSource =
  | { kind: 'download'; again: DownloadAgain }
  | { kind: 'address'; url: string; fallback?: DownloadAgain }
  | { kind: 'none'; words: string };

/** One thing to keep: its id, its title, the form, the address it plays from online, and where its file comes from. */
export type KeepAsk = { thingId: string; title: string; form: KeepForm; url: string; seconds?: number | null; source: KeepSource };

export type KeepStatus = {
  account: string | null;
  loaded: boolean;
  kept: KeptThing[];
  /** What is being fetched now: its title, the job's words, how far (null before it is known), how many wait after it. */
  working: { title: string; words: string; percent: number | null; waiting: number } | null;
  notKept: { title: string; words: string }[];
  madeRoom: string;
  /** The browser's answer to keeping the space (null: not known). */
  persisted: boolean | null;
  /** The kept playlists' names, by id. */
  listNames: Record<string, string>;
};

/** A playlist a keep belongs to. */
export type KeepList = { id: string; name: string };

export const NOT_FETCHABLE = "THIS ONE CAN'T BE FETCHED BY THE SITE: IT'S A LINK TO ANOTHER SITE'S PAGE.";
export const COULD_NOT_KEEP = "IT COULDN'T BE FETCHED JUST NOW.";

/** The test switch (mock only, never on the real site): a smaller room, so a drive can fill it with a few small files. */
export const TEST_ROOM_KEY = 'debaser.keep.testRoom';
export function keepRoom(): number {
  if (!USING_MOCK_AUTH || typeof window === 'undefined') return KEEP_ROOM_BYTES;
  const asked = Number(window.localStorage.getItem(TEST_ROOM_KEY));
  return Number.isInteger(asked) && asked > 0 && asked < KEEP_ROOM_BYTES ? asked : KEEP_ROOM_BYTES;
}

const EMPTY: KeepStatus = { account: null, loaded: false, kept: [], working: null, notKept: [], madeRoom: '', persisted: null, listNames: {} };
let status: KeepStatus = EMPTY;
const listeners = new Set<() => void>();
/** Bumped by FREE SPACE and a change of account: a keep still waiting from before is dropped. */
let generation = 0;
let line: Promise<unknown> = Promise.resolve();
const followed = new Set<string>();

function update(next: Partial<KeepStatus>): void {
  status = { ...status, ...next };
  for (const listener of listeners) listener();
}

export function subscribeKeep(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
export function keepStatus(): KeepStatus {
  return status;
}
export function emptyKeepStatus(): KeepStatus {
  return EMPTY;
}

/** Runs one change of the keep after the one before, so two never write the index at once. */
function inTurn<T>(work: () => Promise<T>): Promise<T> {
  const run = line.then(work, work);
  line = run.catch(() => undefined);
  return run;
}

/**
 * Shows this account's keep (null: signed out, nothing shown, nothing deleted). Called by every key and the window
 * with the signed-in account; the same account again changes nothing.
 */
export function showKeepOf(account: string | null): void {
  if (account === status.account && (status.loaded || account === null)) return;
  generation += 1;
  update({ ...EMPTY, account, loaded: account === null });
  if (account === null) return;
  void inTurn(async () => {
    const [kept, persisted, listNames] = await Promise.all([readIndex(account), spaceKept(), readListNames(account)]);
    if (status.account === account) update({ kept, loaded: true, persisted, listNames });
  });
}

/** What a playlist song or a bar song (a link the players play) is kept from: SONG ONLY unless VIDEO is asked. */
export function keepAskOfLink(thingId: string, title: string, link: WatchLink, form: KeepForm = 'audio', seconds: number | null = null): KeepAsk {
  const source = sourceOf(link);
  const choice = form === 'video' ? 'video' : 'audio';
  if (source.kind === 'youtube') {
    return { thingId, title, form, url: link.url, seconds, source: { kind: 'download', again: { platform: 'youtube', externalId: source.id, kind: 'video', title, choice } } };
  }
  if (source.kind === 'web') {
    const fallback: DownloadAgain | undefined = source.index === 0 ? { platform: source.platform, externalId: source.externalId, kind: 'audio', title, choice: 'audio' } : undefined;
    return { thingId, title, form: 'audio', url: link.url, seconds, source: { kind: 'address', url: link.url, fallback } };
  }
  if (source.kind === 'site') return { thingId, title, form: 'audio', url: link.url, seconds, source: { kind: 'address', url: source.url } };
  return { thingId, title, form, url: link.url, seconds, source: { kind: 'none', words: NOT_FETCHABLE } };
}

/**
 * A playlist's songs as things to keep, in order: each by its item's id, SONG ONLY. A song only on the shelf (a list
 * made by hand) is found by `trackById`, as DOWNLOAD's playlist file finds it; a FILES item is left out.
 */
export function playlistKeepAsks(list: Pick<Playlist, 'items'>, trackById: (id: string) => { src: string; title: string; credit?: string } | undefined): KeepAsk[] {
  return list.items.flatMap((item): KeepAsk[] => {
    if (item.link !== undefined) return [keepAskOfLink(item.trackId, songTitle(item, item.link), item.link)];
    if (item.trackId.startsWith(FILE_ITEM)) return [];
    const track = trackById(item.trackId);
    if (track === undefined) return [];
    const link: WatchLink = { url: track.src, kind: 'audio', title: track.credit ? `${track.credit} - ${track.title}` : track.title };
    return [keepAskOfLink(item.trackId, songTitle(item, link), link)];
  });
}

const EXTENSIONS: Record<string, string> = { 'audio/mpeg': 'mp3', 'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'audio/ogg': 'ogg', 'audio/opus': 'opus', 'audio/webm': 'webm', 'audio/flac': 'flac', 'audio/wav': 'wav', 'video/mp4': 'mp4', 'video/webm': 'webm' };

/** A file name for the keep: a fresh id and the file's own kind (from the name the server gave, else its type). */
export function keptFileName(name: string, type: string | null, form: KeepForm): string {
  const fromName = /\.([A-Za-z0-9]{1,5})$/.exec(name)?.[1]?.toLowerCase();
  const extension = fromName ?? EXTENSIONS[(type ?? '').split(';')[0].trim().toLowerCase()] ?? (form === 'video' ? 'mp4' : 'm4a');
  const id = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;
  return `${id}.${extension}`;
}

async function refusalWords(response: Response): Promise<string> {
  const text = (await response.text().catch(() => '')).trim();
  try {
    const parsed = JSON.parse(text) as { error?: unknown };
    if (typeof parsed.error === 'string') return parsed.error;
  } catch {
    // Plain words.
  }
  return text !== '' && text.length <= 200 && text === text.toUpperCase() ? text : COULD_NOT_KEEP;
}

type Fetched = { response: Response; name: string } | { words: string };

async function fetchByTicket(again: DownloadAgain, account: string, onWords: (words: string, percent: number | null) => void): Promise<Fetched> {
  const ticket = await askForTicket(again, account, onWords);
  if (ticket.state === 'refused') return { words: ticket.words };
  const response = await fetch(`/api/web/download?ticket=${encodeURIComponent(ticket.ticket)}`, { cache: 'no-store' }).catch(() => null);
  if (response === null) return { words: COULD_NOT_KEEP };
  if (!response.ok || response.body === null) return { words: await refusalWords(response) };
  return { response, name: ticket.name };
}

async function fetchOne(ask: KeepAsk, account: string, onWords: (words: string, percent: number | null) => void): Promise<Fetched> {
  const source = ask.source;
  if (source.kind === 'none') return { words: source.words };
  if (source.kind === 'download') return fetchByTicket(source.again, account, onWords);
  const response = await fetch(source.url, { cache: 'no-store' }).catch(() => null);
  if (response !== null && response.ok && response.body !== null) return { response, name: '' };
  if (source.fallback) return fetchByTicket(source.fallback, account, onWords);
  return { words: response === null ? COULD_NOT_KEEP : await refusalWords(response) };
}

/** Keeps one thing (in its turn); adds `listId` to a thing already kept. Its NOT KEPT words, or null when kept. */
async function keepOne(ask: KeepAsk, account: string, listId: string | null, protect: Set<string>, waiting: number, letGoAll: KeptThing[], asOf: number): Promise<string | null> {
  const key = keepKey(account, ask.thingId, ask.form);
  const already = status.kept.find((one) => one.key === key);
  if (already) {
    protect.add(key);
    if (listId !== null && !already.lists.includes(listId)) {
      const kept = status.kept.map((one) => (one.key === key ? { ...one, lists: [...one.lists, listId] } : one));
      await writeIndex(account, kept);
      update({ kept });
    }
    return null;
  }
  update({ working: { title: ask.title, words: 'STARTING', percent: null, waiting } });
  const fetched = await fetchOne(ask, account, (words, percent) => update({ working: { title: ask.title, words, percent, waiting } }));
  if ('words' in fetched) return fetched.words;
  const room = keepRoom();
  const length = Number(fetched.response.headers.get('Content-Length'));
  if (Number.isFinite(length) && length > room) {
    await fetched.response.body?.cancel().catch(() => undefined);
    return TOO_BIG_FOR_ROOM;
  }
  const file = keptFileName(fetched.name, fetched.response.headers.get('Content-Type'), ask.form);
  let bytes: number;
  try {
    bytes = await writeStream(account, file, fetched.response.body as ReadableStream<Uint8Array>, room, (now) => {
      if (Number.isFinite(length) && length > 0) update({ working: { title: ask.title, words: 'KEEPING', percent: Math.min(100, Math.round((now / length) * 100)), waiting } });
    });
  } catch (failure) {
    return failure instanceof Error && failure.message === TOO_BIG_FOR_ROOM ? TOO_BIG_FOR_ROOM : failure instanceof Error && /^[^a-z]+$/.test(failure.message) ? failure.message : COULD_NOT_KEEP;
  }
  // FREE SPACE, or another account, while it was fetched: nothing of it stays.
  if (asOf !== generation || status.account !== account) {
    await removeKeptFile(account, file);
    return null;
  }
  const plan = makeRoom(status.kept, bytes, protect, room);
  if (!plan.fits) {
    await removeKeptFile(account, file);
    return TOO_BIG_FOR_ROOM;
  }
  for (const one of plan.letGo) await removeKeptFile(account, one.file);
  const at = new Date().toISOString();
  const thing: KeptThing = { key, accountId: account, thingId: ask.thingId, form: ask.form, title: ask.title.slice(0, 300), url: ask.url, bytes, keptAt: at, playedAt: at, lists: listId === null ? [] : [listId], file };
  const gone = new Set(plan.letGo.map((one) => one.key));
  const kept = [...status.kept.filter((one) => !gone.has(one.key)), thing];
  await writeIndex(account, kept);
  protect.add(key);
  letGoAll.push(...plan.letGo);
  update({ kept });
  return null;
}

/**
 * Keeps these things for `account`, one at a time, after any keep already running. `listId`: they are a playlist's
 * songs, kept as that playlist (KEPT OFFLINE groups them; the playlist is followed on later visits). Asks the browser
 * to keep the space first. Ends with what was kept and what was not, and why.
 */
export function keepThings(account: string, asks: readonly KeepAsk[], list: KeepList | null = null): Promise<{ kept: number; notKept: { title: string; words: string }[]; madeRoom: string }> {
  const asOf = generation;
  return inTurn(async () => {
    if (asOf !== generation || status.account !== account) return { kept: 0, notKept: [], madeRoom: '' };
    const persisted = await askToKeepSpace();
    update({ persisted, notKept: [], madeRoom: '' });
    const listId = list === null ? null : list.id;
    if (list !== null && status.listNames[list.id] !== list.name) {
      const listNames = { ...status.listNames, [list.id]: list.name.slice(0, 200) };
      await writeListNames(account, listNames);
      update({ listNames });
    }
    const protect = new Set<string>();
    const letGo: KeptThing[] = [];
    const notKept: { title: string; words: string }[] = [];
    let kept = 0;
    for (const [at, ask] of asks.entries()) {
      if (asOf !== generation || status.account !== account) break;
      const words = await keepOne(ask, account, listId, protect, asks.length - at - 1, letGo, asOf).catch(() => COULD_NOT_KEEP);
      if (words === null) kept += 1;
      else notKept.push({ title: ask.title, words });
      update({ notKept: [...notKept], madeRoom: madeRoomWords(letGo) });
    }
    update({ working: null });
    return { kept, notKept, madeRoom: madeRoomWords(letGo) };
  });
}

/** [ × ] on one kept thing: its file and its entry go (from every playlist that kept it). */
export function letGoKept(account: string, key: string): Promise<void> {
  return inTurn(async () => {
    const one = status.kept.find((each) => each.key === key);
    if (one === undefined || status.account !== account) return;
    await removeKeptFile(account, one.file);
    const kept = status.kept.filter((each) => each.key !== key);
    await writeIndex(account, kept);
    update({ kept });
  });
}

/** A whole kept playlist let go: the songs only it kept go; a song another playlist keeps only loses this one. */
export function letGoList(account: string, listId: string): Promise<void> {
  return inTurn(async () => {
    if (status.account !== account) return;
    const kept: KeptThing[] = [];
    for (const one of status.kept) {
      if (!one.lists.includes(listId)) kept.push(one);
      else if (one.lists.length > 1) kept.push({ ...one, lists: one.lists.filter((id) => id !== listId) });
      else await removeKeptFile(account, one.file);
    }
    await writeIndex(account, kept);
    const listNames = { ...status.listNames };
    delete listNames[listId];
    await writeListNames(account, listNames);
    update({ kept, listNames });
  });
}

/** FREE SPACE (after the window asked): every kept file of this account and its index, gone; waiting keeps dropped. */
export function freeAllSpace(account: string): Promise<void> {
  generation += 1;
  return inTurn(async () => {
    await removeAllKept(account);
    if (status.account === account) update({ kept: [], notKept: [], madeRoom: '', working: null, listNames: {} });
  });
}

/**
 * A kept playlist on a visit (the SPEC: "A kept playlist follows its playlist"): songs taken out are let go at once (or
 * lose this playlist, if another keeps them); songs added since are kept, after `confirm` when the playlist is over 50
 * songs. A playlist not kept: nothing happens.
 */
export async function followKeptList(account: string, list: KeepList, asks: readonly KeepAsk[], confirm: (adding: number) => Promise<boolean>): Promise<void> {
  const listId = list.id;
  if (status.account !== account || !status.loaded) return;
  // Once a page load: the same playlist shown in two places is followed once.
  const visit = `${account}|${listId}`;
  if (followed.has(visit)) return;
  followed.add(visit);
  const plan = followPlaylist(status.kept, listId, asks.map((ask) => ask.thingId));
  if (plan.letGo.length > 0 || plan.loosen.length > 0) {
    await inTurn(async () => {
      const gone = new Set(plan.letGo.map((one) => one.key));
      const loosen = new Set(plan.loosen.map((one) => one.key));
      for (const one of plan.letGo) await removeKeptFile(account, one.file);
      const kept = status.kept.filter((one) => !gone.has(one.key)).map((one) => (loosen.has(one.key) ? { ...one, lists: one.lists.filter((id) => id !== listId) } : one));
      await writeIndex(account, kept);
      update({ kept });
    });
  }
  if (plan.add.length === 0) return;
  if (plan.ask && !(await confirm(plan.add.length))) return;
  const adding = new Set(plan.add);
  await keepThings(account, asks.filter((ask) => adding.has(ask.thingId)), list);
}
