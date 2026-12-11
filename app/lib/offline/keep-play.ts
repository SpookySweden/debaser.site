/**
 * PLAYS EVERYWHERE (SPEC-listen-offline.md push 2, card R1205-23): the players ask the keep first. A kept copy plays from
 * the browser (a blob address), with or without a connection; online, that also saves SERVER and the platform a fetch.
 *
 * The players ask while they load a track, so the answer has to be there at once: for the shown account, every kept file
 * gets its blob address as soon as the keep is read (a file from the browser's folder is read from disk as it plays, so
 * the addresses cost no memory to speak of); an address is let go when its thing goes or another account shows.
 */
import { closeFloating, floatingState, setFloatingSwap, type FloatingAsk } from '../ui/floating-player';
import { youtubeId } from '../watch/links';
import { parseWebAudioSrc } from '../web/web-audio';
import { keptFor, type KeepForm, type KeptThing, type PlayAsk } from './keep-index';
import { keepStatus, keptCopy, notePlayed, subscribeKeep } from './keep-fetch';

type Ready = { account: string; file: string; address: string };
const ready = new Map<string, Ready>();
const reading = new Set<string>();
let started = false;
/** Addresses let go this page: a player still holding one is stopped (another account must never hear this one's keep). */
const gone = new Set<string>();
const goneListeners = new Set<() => void>();

function letGo(key: string): void {
  const one = ready.get(key);
  if (one !== undefined) {
    URL.revokeObjectURL(one.address);
    gone.add(one.address);
  }
  ready.delete(key);
}

/** True for a kept copy's address that has been let go (its thing went, or the account signed out or changed). */
export function wasLetGo(address: string | null | undefined): boolean {
  return address !== null && address !== undefined && gone.has(address);
}

/** Told after addresses are let go, so a player holding one stops (the music bar). */
export function onKeepLetGo(listener: () => void): () => void {
  goneListeners.add(listener);
  return () => goneListeners.delete(listener);
}

/** Stops what plays a let-go address: the floating player here, the bar through `onKeepLetGo`. */
function stopLetGo(): void {
  const entry = floatingState().entry;
  if (entry !== null && entry.player.kind === 'file' && gone.has(entry.player.src)) closeFloating();
  for (const listener of goneListeners) listener();
}

/** Which copy plays: the browser's file, or the one in the person's folder when it is only there. */
const copyName = (one: KeptThing): string => (one.pcOnly === true ? `pc/${one.pc}` : one.file);

/** An address held for a copy that still reads (one from the folder does after it is copied into the browser too). */
const sameCopy = (file: string, one: KeptThing): boolean => file === copyName(one) || (one.pc !== undefined && file === `pc/${one.pc}`);

/** Keeps the table in step with the keep shown now. */
function follow(): void {
  const status = keepStatus();
  const account = status.account;
  const pcReady = status.pc.state === 'on';
  const wanted = new Map(status.kept.filter((one) => one.pcOnly !== true || pcReady).map((one) => [one.key, one]));
  const before = gone.size;
  for (const [key, one] of [...ready.entries()]) {
    const now = wanted.get(key);
    if (one.account !== account || now === undefined || !sameCopy(one.file, now)) letGo(key);
  }
  if (gone.size !== before) stopLetGo();
  if (account === null) return;
  for (const [key, thing] of wanted) {
    if (ready.has(key) || reading.has(key)) continue;
    reading.add(key);
    const file = copyName(thing);
    void keptCopy(account, thing)
      .then((blob) => {
        // Still this account's, still this file: the keep may have moved on while it was read.
        const still = keepStatus();
        if (blob === null || still.account !== account || !still.kept.some((one) => one.key === key && copyName(one) === file)) return;
        letGo(key);
        ready.set(key, { account, file, address: URL.createObjectURL(blob) });
      })
      .catch(() => undefined)
      .finally(() => reading.delete(key));
  }
}

/** Starts keeping the table (once a page): the music bar calls it, with the signed-in account shown by `showKeepOf`. */
export function startKeepPlay(): void {
  if (started || typeof window === 'undefined') return;
  started = true;
  subscribeKeep(follow);
  follow();
  setFloatingSwap(withKeptVideo);
}


/**
 * A video about to play in the floating player, as its kept VIDEO when there is one: a MEDIA row by its thing
 * (`web:<platform>:<id>`), a YouTube video by its id from the room's link or the frame's address. The kept file plays in
 * the site's own `<video>`, so no platform is asked, with or without a connection.
 */
export function withKeptVideo(next: FloatingAsk): FloatingAsk {
  const kept = keptVideoOf(next);
  if (kept === null) return next;
  playedFromKeep(kept.key);
  return { ...next, player: { kind: 'file', src: kept.address }, shape: 'video' };
}

/** The kept VIDEO for a floating entry, or null (a picture, a file already, or nothing kept). */
export function keptVideoOf(next: Pick<FloatingAsk, 'id' | 'player' | 'room'>): { address: string; key: string } | null {
  if (next.player.kind !== 'frame') return null;
  const link = next.room?.link?.url ?? null;
  const things = [next.id.startsWith('web:') ? next.id.slice(4) : null, youtubeThingOf(link), youtubeThingOf(next.player.src)];
  for (const thingId of things) {
    if (thingId === null || thingId === '') continue;
    const kept = keptAddress({ thingId, url: link }, 'video');
    if (kept !== null) return kept;
  }
  return null;
}

/** The kept copy to play instead (its blob address and its key), or null: not kept, or its file not read yet. */
export function keptAddress(ask: PlayAsk, want: KeepForm): { address: string; key: string } | null {
  const status = keepStatus();
  if (status.account === null) return null;
  const one = keptFor(status.kept, ask, want, status.pc.state === 'on');
  if (one === undefined) return null;
  const got = ready.get(one.key);
  return got !== undefined && sameCopy(got.file, one) && got.account === status.account ? { address: got.address, key: one.key } : null;
}

/** True when this is kept for the shown account (the KEPT mark; the file need not be read yet). */
export function isKeptNow(ask: PlayAsk, want: KeepForm): boolean {
  const status = keepStatus();
  return status.account !== null && keptFor(status.kept, ask, want, status.pc.state === 'on') !== undefined;
}

/** A play from the keep: marked played (once a minute at most for one thing, so a replayed song writes once). */
const lastNoted = new Map<string, number>();
export function playedFromKeep(key: string): void {
  const account = keepStatus().account;
  const now = Date.now();
  if (account === null || now - (lastNoted.get(key) ?? 0) < 60_000) return;
  lastNoted.set(key, now);
  void notePlayed(account, key).catch(() => undefined);
}

/** A YouTube address's thing id (`youtube:<id>`, as every keep of it is named), or null. */
export function youtubeThingOf(address: string | null | undefined): string | null {
  if (address === null || address === undefined || address === '') return null;
  try {
    const id = youtubeId(new URL(address));
    return id === null ? null : `youtube:${id}`;
  } catch {
    return null;
  }
}

/**
 * The thing a play address stands for, as the keep names it: a YouTube video (`youtube:<id>`), or a MEDIA row's first file
 * played through the site's WEB audio route (`<platform>:<id>`, as KEEP on its row names it). Null for anything else,
 * which is then found by its address.
 */
export function thingOfAddress(address: string | null | undefined): string | null {
  const youtube = youtubeThingOf(address);
  if (youtube !== null) return youtube;
  const web = address === null || address === undefined ? null : parseWebAudioSrc(address);
  return web !== null && web.index === 0 ? `${web.platform}:${web.externalId}` : null;
}

/** Whether the browser says there is a connection (true where it can't say). */
export function onlineNow(): boolean {
  return typeof navigator === 'undefined' || navigator.onLine !== false;
}
export function subscribeOnline(listener: () => void): () => void {
  if (typeof window === 'undefined') return () => undefined;
  window.addEventListener('online', listener);
  window.addEventListener('offline', listener);
  return () => {
    window.removeEventListener('online', listener);
    window.removeEventListener('offline', listener);
  };
}
