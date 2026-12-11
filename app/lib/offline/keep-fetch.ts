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
 * and the DOWNLOADS window read with `useSyncExternalStore`. Every change re-reads the index first (another tab may
 * have written it) and writes it before any file is let go, so a failed write never leaves an entry without its file.
 */
import { USING_MOCK_AUTH } from '../auth/auth-repository';
import { askForTicket } from '../downloads/download-press';
import type { DownloadAgain } from '../downloads/download-log';
import type { Playlist } from '../audio/library';
import { FILE_ITEM } from '../watch/music-rooms';
import { songTitle, sourceOf } from '../playlists/export';
import type { WatchLink } from '../watch/types';
import { endsIt, pcExtension, syncFolder, writeBody, type FolderDone, type PcDir } from './keep-folder';
import { KEEP_ROOM_BYTES, browserBytes, followPlaylist, keepKey, madeRoomWords, makeRoom, markPlayed, outOfBrowser, type KeepForm, type KeptThing } from './keep-index';
import {
  TOO_BIG_FOR_ROOM,
  askToKeepSpace,
  listKeptFiles,
  readIndex,
  readKeptFile,
  readListNames,
  readPcFolder,
  readPcLetGo,
  readSeen,
  removeAllKept,
  removeKeptFile,
  spaceKept,
  writeIndex,
  writeListNames,
  writePcFolder,
  writePcLetGo,
  writeSeen,
  writeStream,
  type PickedFolder,
} from './keep-store';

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
  /** The kept playlists' songs when each was last kept or followed, by id. */
  seen: Record<string, string[]>;
  pc: PcStatus;
};

/**
 * KEEP ON THIS PC (push 3): the person's own folder. `unable`: this browser can't write into one; `none`: not picked;
 * `ask`: picked, and the browser asks the person again before the site may use it; `on`: in use; `lost`: moved or gone.
 */
export type PcStatus = { state: 'unable' | 'none' | 'ask' | 'on' | 'lost'; name: string; said: string };

/** A playlist a keep belongs to; `songs`: all its songs' ids (what it is seen as having), when only some are kept now. */
export type KeepList = { id: string; name: string; songs?: readonly string[] };

export const NOT_FETCHABLE = "THIS ONE CAN'T BE FETCHED BY THE SITE: IT'S A LINK TO ANOTHER SITE'S PAGE.";
export const COULD_NOT_KEEP = "IT COULDN'T BE FETCHED JUST NOW.";
/** keepOne's answer when FREE SPACE or another account stopped it: neither kept nor NOT KEPT. */
const DROPPED = '\u0000DROPPED';

/** The test switch (mock only, never on the real site): a smaller room, so a drive can fill it with a few small files. */
export const TEST_ROOM_KEY = 'debaser.keep.testRoom';
export function keepRoom(): number {
  if (!USING_MOCK_AUTH || typeof window === 'undefined') return KEEP_ROOM_BYTES;
  const asked = Number(window.localStorage.getItem(TEST_ROOM_KEY));
  return Number.isInteger(asked) && asked > 0 && asked < KEEP_ROOM_BYTES ? asked : KEEP_ROOM_BYTES;
}

const EMPTY: KeepStatus = { account: null, loaded: false, kept: [], working: null, notKept: [], madeRoom: '', persisted: null, listNames: {}, seen: {}, pc: { state: 'none', name: '', said: '' } };
let status: KeepStatus = EMPTY;
const listeners = new Set<() => void>();
/** Bumped by FREE SPACE and a change of account: a keep still waiting from before is dropped. */
let generation = 0;
let line: Promise<unknown> = Promise.resolve();
const followed = new Set<string>();
/** Stops the fetch running now (FREE SPACE, another account): its file is not kept. */
let stopNow: AbortController | null = null;

function update(next: Partial<KeepStatus>): void {
  status = { ...status, ...next };
  for (const listener of listeners) listener();
}

/** An update for this account only: after an await the page may show another account (or none) by now. */
function updateFor(account: string, next: Partial<KeepStatus>): boolean {
  if (status.account !== account) return false;
  update(next);
  return true;
}

/** The index, the names and the seen songs as stored now (another tab may have changed them); false: another account. */
async function reread(account: string): Promise<boolean> {
  const [kept, listNames, seen] = await Promise.all([readIndex(account), readListNames(account), readSeen(account)]);
  return updateFor(account, { kept, listNames, seen, loaded: true });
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
  stopNow?.abort();
  update({ ...EMPTY, account, loaded: account === null });
  if (account === null) return;
  void inTurn(async () => {
    const [persisted] = await Promise.all([spaceKept(), loadPc(account).then(() => reread(account))]);
    updateFor(account, { persisted });
    await syncPc(account);
  });
}

/**
 * What a playlist song or a bar song (a link the players play) is kept from: SONG ONLY unless VIDEO is asked. A
 * YouTube one is known by its video id wherever it is kept (`youtube:<id>`, as a MEDIA row's key), so one video kept
 * from a playlist and from MEDIA is one file.
 */
export function keepAskOfLink(thingId: string, title: string, link: WatchLink, form: KeepForm = 'audio', seconds: number | null = null): KeepAsk {
  const source = sourceOf(link);
  const choice = form === 'video' ? 'video' : 'audio';
  if (source.kind === 'youtube') {
    return { thingId: `youtube:${source.id}`, title, form, url: link.url, seconds, source: { kind: 'download', again: { platform: 'youtube', externalId: source.id, kind: 'video', title, choice } } };
  }
  if (source.kind === 'web') {
    const fallback: DownloadAgain | undefined = source.index === 0 ? { platform: source.platform, externalId: source.externalId, kind: 'audio', title, choice: 'audio' } : undefined;
    return { thingId, title, form: 'audio', url: link.url, seconds, source: { kind: 'address', url: link.url, fallback } };
  }
  if (source.kind === 'site') return { thingId, title, form: 'audio', url: link.url, seconds, source: { kind: 'address', url: source.url } };
  return { thingId, title, form, url: link.url, seconds, source: { kind: 'none', words: NOT_FETCHABLE } };
}

type TrackById = (id: string) => { src: string; title: string; credit?: string } | undefined;

/**
 * A playlist's songs as things to keep, in order: each by its item's id, SONG ONLY. A song only on the shelf (a list
 * made by hand) is found by `trackById`, as DOWNLOAD's playlist file finds it; a FILES item is left out.
 */
export function playlistKeepAsks(list: Pick<Playlist, 'items'>, trackById: TrackById): KeepAsk[] {
  return list.items.flatMap((item): KeepAsk[] => {
    if (item.link !== undefined) return [keepAskOfLink(item.trackId, songTitle(item, item.link), item.link)];
    if (item.trackId.startsWith(FILE_ITEM)) return [];
    const track = trackById(item.trackId);
    if (track === undefined) return [];
    const link: WatchLink = { url: track.src, kind: 'audio', title: track.credit ? `${track.credit} - ${track.title}` : track.title };
    return [keepAskOfLink(item.trackId, songTitle(item, link), link)];
  });
}

/** True when every song of the list is known (none waiting for the shelf to load): only then may a visit follow it. */
export function everySongFound(list: Pick<Playlist, 'items'>, trackById: TrackById): boolean {
  return list.items.every((item) => item.link !== undefined || item.trackId.startsWith(FILE_ITEM) || trackById(item.trackId) !== undefined);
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
type OnWords = (words: string, percent: number | null) => void;

async function fetchByTicket(again: DownloadAgain, account: string, onWords: OnWords, signal: AbortSignal): Promise<Fetched> {
  const ticket = await askForTicket(again, account, onWords);
  if (ticket.state === 'refused') return { words: ticket.words };
  if (signal.aborted) return { words: DROPPED };
  const response = await fetch(`/api/web/download?ticket=${encodeURIComponent(ticket.ticket)}`, { cache: 'no-store', signal }).catch(() => null);
  if (response === null) return { words: COULD_NOT_KEEP };
  if (!response.ok || response.body === null) return { words: await refusalWords(response) };
  return { response, name: ticket.name };
}

async function fetchOne(ask: KeepAsk, account: string, onWords: OnWords, signal: AbortSignal): Promise<Fetched> {
  const source = ask.source;
  if (source.kind === 'none') return { words: source.words };
  if (source.kind === 'download') return fetchByTicket(source.again, account, onWords, signal);
  const response = await fetch(source.url, { cache: 'no-store', signal }).catch(() => null);
  if (response !== null && response.ok && response.body !== null) return { response, name: '' };
  if (signal.aborted) return { words: DROPPED };
  if (source.fallback) return fetchByTicket(source.fallback, account, onWords, signal);
  return { words: response === null ? COULD_NOT_KEEP : await refusalWords(response) };
}

/** Keeps one thing (in its turn); adds `listId` to a thing already kept. Its NOT KEPT words, DROPPED, or null when kept. */
async function keepOne(ask: KeepAsk, account: string, listId: string | null, protect: Set<string>, waiting: number, letGoAll: KeptThing[], asOf: number): Promise<string | null> {
  const stopped = () => asOf !== generation || status.account !== account;
  if (!(await reread(account))) return DROPPED;
  const key = keepKey(account, ask.thingId, ask.form);
  const already = status.kept.find((one) => one.key === key);
  if (already) {
    protect.add(key);
    const addList = listId !== null && !already.lists.includes(listId);
    const addOwn = listId === null && !already.own;
    if (addList || addOwn) {
      const kept = status.kept.map((one) => (one.key === key ? { ...one, lists: addList && listId !== null ? [...one.lists, listId] : one.lists, own: one.own || addOwn } : one));
      await writeIndex(account, kept);
      updateFor(account, { kept });
    }
    return null;
  }
  updateFor(account, { working: { title: ask.title, words: 'STARTING', percent: null, waiting } });
  const control = new AbortController();
  stopNow = control;
  try {
    const fetched = await fetchOne(ask, account, (words, percent) => updateFor(account, { working: { title: ask.title, words, percent, waiting } }), control.signal);
    if ('words' in fetched) return stopped() ? DROPPED : fetched.words;
    const room = keepRoom();
    const length = Number(fetched.response.headers.get('Content-Length'));
    const tooBig = Number.isFinite(length) && length > room;
    const pcDir = pcFolder(account);
    if (tooBig && pcDir === null) {
      await fetched.response.body?.cancel().catch(() => undefined);
      return TOO_BIG_FOR_ROOM;
    }
    const file = keptFileName(fetched.name, fetched.response.headers.get('Content-Type'), ask.form);
    let bytes: number;
    let onPc: Pick<KeptThing, 'pc' | 'pcOnly'> = {};
    try {
      if (tooBig && pcDir !== null) {
        // Bigger than the browser's room: into the person's folder only (Luke's A1: there only their disk limits it).
        updateFor(account, { working: { title: ask.title, words: TO_FOLDER, percent: null, waiting } });
        const written = await writeBody(pcDir, ask.title, pcExtension(file, ask.form), fetched.response.body as ReadableStream<Uint8Array>, control.signal);
        bytes = written.bytes;
        onPc = { pc: written.pc, pcOnly: true };
      } else {
        bytes = await writeStream(account, file, fetched.response.body as ReadableStream<Uint8Array>, room, (now) => {
          if (Number.isFinite(length) && length > 0) updateFor(account, { working: { title: ask.title, words: 'KEEPING', percent: Math.min(100, Math.round((now / length) * 100)), waiting } });
        });
      }
    } catch (failure) {
      if (stopped()) return DROPPED;
      return failure instanceof Error && failure.message === TOO_BIG_FOR_ROOM ? TOO_BIG_FOR_ROOM : failure instanceof Error && /^[^a-z]+$/.test(failure.message) ? failure.message : COULD_NOT_KEEP;
    }
    // FREE SPACE, or another account, while it was fetched: nothing of it stays.
    if (stopped() || !(await reread(account))) {
      await removeKeptFile(account, file);
      return DROPPED;
    }
    const plan = makeRoom(status.kept, onPc.pcOnly ? 0 : bytes, protect, room);
    if (!plan.fits) {
      await removeKeptFile(account, file);
      return TOO_BIG_FOR_ROOM;
    }
    const at = new Date().toISOString();
    const thing: KeptThing = { key, accountId: account, thingId: ask.thingId, form: ask.form, title: ask.title.slice(0, 300), url: ask.url, bytes, keptAt: at, playedAt: at, lists: listId === null ? [] : [listId], own: listId === null, file, ...onPc };
    const out = outOfBrowser(status.kept, plan.letGo);
    const kept = [...out.kept, thing];
    // The index first: if it can't be written, the new file goes and the songs that would have made room stay.
    try {
      await writeIndex(account, kept);
    } catch (failure) {
      await removeKeptFile(account, file);
      throw failure;
    }
    for (const one of plan.letGo) await removeKeptFile(account, one.file);
    await keptAgain(account, key);
    protect.add(key);
    letGoAll.push(...out.gone);
    updateFor(account, { kept });
    return null;
  } finally {
    if (stopNow === control) stopNow = null;
  }
}

/**
 * Keeps these things for `account`, one at a time, after any keep already running. `list`: they are a playlist's
 * songs, kept as that playlist (KEPT OFFLINE groups them; the playlist is followed on later visits). Asks the browser
 * to keep the space first. Ends with what was kept and what was not, and why.
 */
export function keepThings(account: string, asks: readonly KeepAsk[], list: KeepList | null = null): Promise<{ kept: number; notKept: { title: string; words: string }[]; madeRoom: string }> {
  const asOf = generation;
  return inTurn(async () => {
    if (asOf !== generation || !(await reread(account))) return { kept: 0, notKept: [], madeRoom: '' };
    const persisted = await askToKeepSpace();
    updateFor(account, { persisted, notKept: [], madeRoom: '' });
    const listId = list === null ? null : list.id;
    if (list !== null) {
      const listNames = { ...status.listNames, [list.id]: list.name.slice(0, 200) };
      const seen = { ...status.seen, [list.id]: [...new Set(list.songs ?? asks.map((ask) => ask.thingId))] };
      await writeListNames(account, listNames);
      await writeSeen(account, seen);
      updateFor(account, { listNames, seen });
    }
    const protect = new Set<string>();
    const letGo: KeptThing[] = [];
    const notKept: { title: string; words: string }[] = [];
    let kept = 0;
    for (const [at, ask] of asks.entries()) {
      if (asOf !== generation || status.account !== account) break;
      const words = await keepOne(ask, account, listId, protect, asks.length - at - 1, letGo, asOf).catch(() => COULD_NOT_KEEP);
      if (words === DROPPED) break;
      if (words === null) {
        kept += 1;
        await syncPc(account);
      } else notKept.push({ title: ask.title, words });
      updateFor(account, { notKept: [...notKept], madeRoom: madeRoomWords(letGo) });
    }
    updateFor(account, { working: null });
    return { kept, notKept, madeRoom: madeRoomWords(letGo) };
  });
}

/** [ × ] on one kept thing: its file and its entry go (from every playlist that kept it). */
export function letGoKept(account: string, key: string): Promise<void> {
  return inTurn(async () => {
    if (!(await reread(account))) return;
    const one = status.kept.find((each) => each.key === key);
    if (one === undefined) return;
    const kept = status.kept.filter((each) => each.key !== key);
    await noteLetGo(account, [one]);
    await writeIndex(account, kept);
    await removeKeptFile(account, one.file);
    updateFor(account, { kept });
    await syncPc(account);
  });
}

/** A whole kept playlist let go: the songs only it kept go; a song another playlist or its own key keeps only loses it. */
export function letGoList(account: string, listId: string): Promise<void> {
  return inTurn(async () => {
    if (!(await reread(account))) return;
    const kept: KeptThing[] = [];
    const going: KeptThing[] = [];
    for (const one of status.kept) {
      if (!one.lists.includes(listId)) kept.push(one);
      else if (one.lists.length > 1 || one.own) kept.push({ ...one, lists: one.lists.filter((id) => id !== listId) });
      else going.push(one);
    }
    await noteLetGo(account, going);
    await writeIndex(account, kept);
    for (const one of going) await removeKeptFile(account, one.file);
    const listNames = { ...status.listNames };
    delete listNames[listId];
    const seen = { ...status.seen };
    delete seen[listId];
    await writeListNames(account, listNames);
    await writeSeen(account, seen);
    updateFor(account, { kept, listNames, seen });
    await syncPc(account);
  });
}

/** A play from the keep (push 2): that thing is marked played now, so what makes room goes by real plays. */
export function notePlayed(account: string, key: string): Promise<void> {
  return inTurn(async () => {
    if (!(await reread(account)) || !status.kept.some((one) => one.key === key)) return;
    const kept = markPlayed(status.kept, key, new Date().toISOString());
    await writeIndex(account, kept);
    updateFor(account, { kept });
  });
}

/**
 * FREE SPACE (after the window asked): every kept file of this account in the browser and its index, gone; the fetch now
 * stopped. What is in the person's own folder too stays kept, from there: their folder is never emptied.
 */
export function freeAllSpace(account: string): Promise<void> {
  generation += 1;
  stopNow?.abort();
  if (status.working !== null) updateFor(account, { working: { ...status.working, words: 'FREEING SPACE', percent: null } });
  return inTurn(async () => {
    const [before, names, songs] = await Promise.all([readIndex(account), readListNames(account), readSeen(account)]);
    const { kept } = outOfBrowser(before, before);
    const lists = new Set(kept.flatMap((one) => one.lists));
    const stay = <T>(from: Record<string, T>) => Object.fromEntries(Object.entries(from).filter(([id]) => lists.has(id)));
    const listNames = stay(names);
    const seen = stay(songs);
    await removeAllKept(account);
    if (kept.length > 0) {
      await writeIndex(account, kept);
      await writeListNames(account, listNames);
      await writeSeen(account, seen);
    }
    updateFor(account, { kept, notKept: [], madeRoom: '', working: null, listNames, seen });
  });
}

/**
 * A kept playlist on a visit (the SPEC: "A kept playlist follows its playlist"): songs taken out are let go at once (or
 * lose this playlist, if another keeps them); songs added since are kept, after `confirm` when the playlist is over 50
 * songs. A playlist not kept: nothing happens. `allFound` false (a song not found yet): nothing yet, and the next call
 * with the whole list still follows.
 */
export async function followKeptList(account: string, list: KeepList, asks: readonly KeepAsk[], confirm: (adding: number) => Promise<boolean>, allFound = true): Promise<void> {
  const listId = list.id;
  if (!allFound || status.account !== account || !status.loaded) return;
  // Once a page load: the same playlist shown in two places is followed once.
  const visit = `${account}|${listId}`;
  if (followed.has(visit)) return;
  followed.add(visit);
  const songs = [...new Set(asks.map((ask) => ask.thingId))];
  const plan = await inTurn(async () => {
    if (!(await reread(account)) || !status.kept.some((one) => one.lists.includes(listId))) return null;
    const plan = followPlaylist(status.kept, listId, songs, { seen: status.seen[listId] ?? null });
    if (plan.letGo.length > 0 || plan.loosen.length > 0) {
      const gone = new Set(plan.letGo.map((one) => one.key));
      const loosen = new Set(plan.loosen.map((one) => one.key));
      const kept = status.kept.filter((one) => !gone.has(one.key)).map((one) => (loosen.has(one.key) ? { ...one, lists: one.lists.filter((id) => id !== listId) } : one));
      await noteLetGo(account, plan.letGo);
      await writeIndex(account, kept);
      for (const one of plan.letGo) await removeKeptFile(account, one.file);
      updateFor(account, { kept });
      await syncPc(account);
    }
    if (plan.add.length === 0) {
      const seen = { ...status.seen, [listId]: songs };
      await writeSeen(account, seen);
      updateFor(account, { seen });
    }
    return plan;
  });
  if (plan === null || plan.add.length === 0) return;
  if (plan.ask && !(await confirm(plan.add.length))) return;
  const adding = new Set(plan.add);
  await keepThings(account, asks.filter((ask) => adding.has(ask.thingId)), { ...list, songs });
}

// KEEP ON THIS PC (push 3): the person's own folder beside the browser's keep (`keep-folder.ts` writes and reads it).

const TO_FOLDER = 'INTO YOUR FOLDER';
const NO_FOLDER: PcStatus = { state: 'none', name: '', said: '' };
/** The shown account's folder, as the browser handed it over. */
let picked: { account: string; folder: PickedFolder } | null = null;

export const pcCanBePicked = (): boolean => typeof window !== 'undefined' && 'showDirectoryPicker' in window;

/** The folder when the site may read and write it now, for this account; else null. */
function pcFolder(account: string): PcDir | null {
  return picked !== null && picked.account === account && status.account === account && status.pc.state === 'on' ? (picked.folder as unknown as PcDir) : null;
}

/** Whether the site may use the folder now. `press`: from a press, so the browser may ask the person. */
async function mayUse(folder: PickedFolder, press: boolean): Promise<boolean> {
  let permission = await folder.queryPermission?.({ mode: 'readwrite' }).catch(() => null);
  if (permission === undefined) return true;
  if (permission !== 'granted' && press) permission = await folder.requestPermission?.({ mode: 'readwrite' }).catch(() => null);
  return permission === 'granted';
}

async function loadPc(account: string): Promise<void> {
  if (!pcCanBePicked()) {
    updateFor(account, { pc: { ...NO_FOLDER, state: 'unable' } });
    return;
  }
  const folder = await readPcFolder(account);
  picked = folder === null ? null : { account, folder };
  const pc: PcStatus = folder === null ? NO_FOLDER : { state: (await mayUse(folder, false)) ? 'on' : 'ask', name: folder.name, said: '' };
  updateFor(account, { pc });
}

/**
 * What the person removed, noted before anything goes (their file stays in the folder, so this is what keeps it from being
 * read back). Noted whether or not the folder is in use now, and for good: until that thing is kept again.
 */
async function noteLetGo(account: string, going: readonly KeptThing[]): Promise<void> {
  if (going.length > 0) await writePcLetGo(account, [...(await readPcLetGo(account)), ...going.map((one) => one.key)]);
}

/** Kept again: it may be read back from the folder as before. */
async function keptAgain(account: string, key: string): Promise<void> {
  const keys = await readPcLetGo(account);
  if (keys.includes(key)) await writePcLetGo(account, keys.filter((one) => one !== key));
}

/** Brings the folder and the keep together (inside the keep's turn). Another tab already doing it: left to that tab. */
async function syncPc(account: string): Promise<void> {
  if (pcFolder(account) === null) return;
  const locks = typeof navigator === 'undefined' ? undefined : navigator.locks;
  if (locks === undefined) return syncPcNow(account);
  await locks.request('debaser.keep.folder', { ifAvailable: true }, async (lock) => {
    if (lock !== null) await syncPcNow(account);
  });
}

async function syncPcNow(account: string): Promise<void> {
  const dir = pcFolder(account);
  if (dir === null || !(await reread(account))) return;
  const asOf = generation;
  const stopped = () => asOf !== generation || status.account !== account;
  const say = (next: Partial<PcStatus>) => {
    if (status.account === account) update({ pc: { ...status.pc, ...next } });
  };
  // A file the browser has cleared while its index stayed: in the folder it is only there now, until copied back.
  const inBrowser = new Set(await listKeptFiles(account));
  const cleared = new Set(status.kept.filter((one) => one.pc !== undefined && one.pcOnly !== true && !inBrowser.has(one.file)).map((one) => one.key));
  const letGo = await readPcLetGo(account);
  const control = new AbortController();
  stopNow = control;
  let done: FolderDone;
  const outer = status.working;
  try {
    done = await syncFolder({
      accountId: account,
      dir,
      kept: status.kept.map((one) => (cleared.has(one.key) ? { ...one, pcOnly: true as const } : one)),
      listNames: status.listNames,
      seen: status.seen,
      letGo,
      copyOf: (one) => readKeptFile(account, one.file),
      signal: control.signal,
      onFile: (one, left) => updateFor(account, { working: { title: one.title, words: TO_FOLDER, percent: null, waiting: Math.max(left, outer?.waiting ?? 0) } }),
    });
  } catch (failure) {
    const name = failure instanceof Error || failure instanceof DOMException ? failure.name : '';
    if (name === 'NotFoundError') say({ state: 'lost', said: '' });
    else if (name === 'NotAllowedError' || name === 'SecurityError') say({ state: 'ask', said: '' });
    else if (!endsIt(failure)) say({ said: "THE FOLDER COULDN'T BE WRITTEN JUST NOW." });
    return;
  } finally {
    if (stopNow === control) stopNow = null;
    updateFor(account, { working: outer });
  }

  // The index, as it is now: each file's name in the folder, and what came back from it.
  const drop = new Set(done.drop);
  const patch = (now: readonly KeptThing[]): KeptThing[] => {
    const keys = new Set(now.map((one) => one.key));
    return [
      ...now
        .filter((one) => !(drop.has(one.key) && one.pcOnly === true))
        .map((one) => (done.pc[one.key] === undefined ? one : { ...one, pc: done.pc[one.key], ...(cleared.has(one.key) ? { pcOnly: true as const } : {}) })),
      ...done.add.filter((one) => !keys.has(one.key)),
    ];
  };
  const kept = patch(await readIndex(account));
  await writeIndex(account, kept);
  if (Object.keys(done.lists).length > 0) {
    await writeListNames(account, { ...Object.fromEntries(Object.entries(done.lists).map(([id, list]) => [id, list.name])), ...(await readListNames(account)) });
    await writeSeen(account, { ...Object.fromEntries(Object.entries(done.lists).map(([id, list]) => [id, list.songs])), ...(await readSeen(account)) });
  }
  if (!(await reread(account))) return;

  // Copied back into the browser, what was played last first, as far as its room goes.
  const back = new Set([...done.add.map((one) => one.key), ...cleared]);
  let copied = 0;
  for (const one of status.kept.filter((each) => back.has(each.key)).sort((a, b) => Date.parse(b.playedAt) - Date.parse(a.playedAt))) {
    if (stopped()) return;
    if (browserBytes(status.kept) + one.bytes > keepRoom()) continue;
    updateFor(account, { working: { title: one.title, words: 'READING IT BACK FROM YOUR FOLDER', percent: null, waiting: back.size - copied - 1 } });
    const blob = await pcCopy(dir, one);
    const bytes = blob === null ? null : await writeStream(account, one.file, blob.stream() as ReadableStream<Uint8Array>, keepRoom()).catch(() => null);
    if (bytes === null) continue;
    copied += 1;
    const next = (await readIndex(account)).map((each): KeptThing => (each.key === one.key ? { ...each, pcOnly: undefined, bytes } : each));
    await writeIndex(account, next);
    updateFor(account, { kept: next });
  }
  updateFor(account, { working: outer });
  const said = [
    done.add.length > 0 ? `${done.add.length} READ BACK FROM YOUR FOLDER.` : '',
    done.full ? "YOUR DISK IS FULL: NOT EVERYTHING COULD BE PUT IN YOUR FOLDER." : done.failed > 0 ? `${done.failed} COULDN'T BE PUT IN YOUR FOLDER.` : '',
  ].filter((words) => words !== '').join(' ');
  if (said !== '' || done.wrote > 0) say({ said });
}

async function pcCopy(dir: PcDir, one: KeptThing): Promise<Blob | null> {
  try {
    return one.pc === undefined ? null : await (await dir.getFileHandle(one.pc)).getFile();
  } catch {
    return null;
  }
}

/** A kept thing's file, from the browser, or from the person's folder when it is only there (the players' reading). */
export async function keptCopy(account: string, one: KeptThing): Promise<Blob | null> {
  const here = one.pcOnly === true ? null : await readKeptFile(account, one.file);
  if (here !== null) return here;
  const dir = pcFolder(account);
  return dir === null ? null : pcCopy(dir, one);
}

/** [ KEEP ON THIS PC ]: the browser's own picker (a press only); what is kept is written there, what is there read back. */
export async function pickPc(account: string): Promise<void> {
  const pick = (window as typeof window & { showDirectoryPicker?: (how: { id: string; mode: 'readwrite'; startIn: 'music' }) => Promise<PickedFolder> }).showDirectoryPicker;
  if (pick === undefined) return;
  let folder: PickedFolder;
  try {
    folder = await pick.call(window, { id: 'debaser-keep', mode: 'readwrite', startIn: 'music' });
  } catch {
    // Closed without picking, or a folder the browser keeps sites out of (it said so itself).
    return;
  }
  await inTurn(async () => {
    if (status.account !== account) return;
    await writePcFolder(account, folder);
    picked = { account, folder };
    updateFor(account, { pc: { state: 'on', name: folder.name, said: '' } });
    await syncPc(account);
  });
}

/** [ OPEN IT AGAIN ]: the browser asks the person once more (a press only), then the folder is in use. */
export async function openPc(account: string): Promise<void> {
  const held = picked;
  if (held === null || held.account !== account || !(await mayUse(held.folder, true))) return;
  await inTurn(async () => {
    if (status.account !== account) return;
    updateFor(account, { pc: { state: 'on', name: held.folder.name, said: '' } });
    await syncPc(account);
  });
}

/** [ STOP ]: the folder is forgotten; every file in it stays. What was only there leaves the list. */
export function stopPc(account: string): Promise<void> {
  return inTurn(async () => {
    const kept = (await readIndex(account)).filter((one) => one.pcOnly !== true).map((one): KeptThing => ({ ...one, pc: undefined }));
    await writePcFolder(account, null);
    await writeIndex(account, kept);
    if (picked?.account === account) picked = null;
    updateFor(account, { kept, pc: NO_FOLDER });
  });
}
