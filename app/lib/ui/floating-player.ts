import type { TimeSource } from '../web/embed-time';
import { fullscreenBox } from './whole-site-fullscreen';
import type { WatchLink } from '../watch/types';
import { createWindowSlot } from './window-slot';

/**
 * The one video playing on the site, outside React (SPEC-floating-player.md).
 *
 * A cross-origin iframe restarts if it moves in the page, so a video is never drawn in its row. It lives in one layer
 * in `layout.tsx` (`FloatingPlayer.tsx`) that outlives every page. A row keeps a reserved box (`PlayerBox.tsx`), and the
 * layer sits exactly over the box while it is on screen, or floats in a corner when the box goes away, scrolls out of
 * view or the reader presses `[ PIP ]`. Only the layer's position changes; the iframe stays the same element with the
 * same address, which is what "never reloaded" means. A second PLAY replaces the video.
 *
 * Module state rather than a context, for the reason `window-slot.ts` gives: a row asks one question of it, and playing
 * a video must not re-render the page. Nothing here is sent anywhere or kept past the visit.
 */

/** A platform's own player, in a frame. `timeFrom`: the player that tells us where it is (`app/lib/web/embed-time.ts`). */
export type FramePlayer = {
  kind: 'frame';
  src: string;
  frameTitle: string;
  referrerPolicy: 'no-referrer' | 'strict-origin';
  /** Undefined only for a media server marked `unsandboxed` (media-servers.ts) and VidSrc (embed-sources.ts). */
  sandbox: string | undefined;
  allow: string;
  allowFullScreen: boolean;
  timeFrom: TimeSource | null;
};

/** Whether the site's own fullscreen can work in this browser (./site-fullscreen.ts, a file of its own for the room's players). */
export { siteFullscreenWorks } from './site-fullscreen';

/**
 * A frame's permissions with fullscreen taken out (Luke, 2026-11-16: "Switch it off"). Another site's own fullscreen key shows
 * the bare player, black bars and all; without the permission its key is gone or dead, and `[ FULL ]` and a double press are
 * the way: the site's box, the video its own shape, the chosen background round it (SPEC-rooms-your-room.md, part 3).
 */
export function withoutFullscreen(allow: string): string {
  return allow
    .split(';')
    .map((part) => part.trim())
    .filter((part) => part.length > 0 && part.split(/\s+/)[0].toLowerCase() !== 'fullscreen')
    .join('; ');
}

/**
 * A player's address asking it not to draw its fullscreen key, where the player has a word for that: YouTube (`fs=0`) and
 * Vimeo (`fullscreen=0`). Without it the key is still drawn and does nothing, since the frame has no permission
 * (`withoutFullscreen`). Any other player's address is left as it is.
 */
export function withoutFullscreenKey(src: string, site: FramePlayer['timeFrom']): string {
  if (site !== 'youtube' && site !== 'vimeo') return src;
  try {
    const url = new URL(src);
    url.searchParams.set(site === 'youtube' ? 'fs' : 'fullscreen', '0');
    return url.toString();
  } catch {
    return src;
  }
}

/** One of the site's own files, in a plain `<video>`: what was uploaded is what plays. */
export type FilePlayer = { kind: 'file'; src: string };

/**
 * A still picture from a queue (SPEC-rooms-queues.md, section 6): it holds the screen until NEXT. It has no clock and
 * never ends by itself. Whether it is drawn or only named is decided where it is drawn, from its address (pictures.ts).
 */
export type PicturePlayer = { kind: 'picture'; src: string };

/** What a room would queue to play this video: a checked link, or one of the site's own files. */
/** `webRef`: the MEDIA or KINO result it came from, kept on the queue item so its DISCUSS page finds the room chat said over it. */
export type RoomSource = { link: WatchLink; mediaItemId?: undefined; webRef?: string } | { mediaItemId: string; link?: undefined; webRef?: undefined };

export type FloatingEntry = {
  /** Which row it belongs to: the same id finds its box again when the row comes back. */
  id: string;
  /** Bumped by every PLAY, so the same row played again gets a new element and anything else keeps the old one. */
  play: number;
  player: FramePlayer | FilePlayer | PicturePlayer;
  title: string;
  /** An audio player's frame is one strip high (`h-[44px]`), so its float is too. A picture takes a video's room. */
  shape: 'video' | 'audio' | 'picture';
  /** The address it was started on: the float's `[ BACK ]` goes there. */
  home: string;
  /** How it can play in a room; left out for a video that can't, which then has no key for it. */
  room?: RoomSource;
  /** Put on the PERSONAL bar (step 5 of SPEC-player-bars.md): its small picture stands in the bar and the PERSONAL SCREEN window shows it larger. */
  bar?: 'personal';
  /** What the row had picked (a media server, a season), for drawing itself again when it comes back. */
  details?: unknown;
};

export type FloatingState = {
  entry: FloatingEntry | null;
  /** The reader pressed `[ PIP ]`: it floats even with its box in view. */
  asked: boolean;
  /** Where the layer is now, worked out each frame (`shouldFloat`). */
  floating: boolean;
};

const EMPTY: FloatingState = { entry: null, asked: false, floating: false };
const slot = createWindowSlot<FloatingState>(EMPTY);

export const floatingState = slot.state;
export const subscribeToFloating = slot.subscribe;

let plays = 0;
/** Each row's box. A row that is not on the page has none, and its video floats. */
const boxes = new Map<string, HTMLElement>();
/**
 * Boxes a newer one has taken over from, newest last: your room's window puts its screen over the video's own row
 * (SPEC-rooms-queues.md, phase 2), and when that window shuts the row's box has the video again.
 */
const covered = new Map<string, HTMLElement[]>();
/** Show the box when it next arrives: just pressed PLAY, or `[ BACK ]` from another page. */
let revealWanted = false;
/** The video was in its box when its row left the page, so it goes back there in view. */
let leftInBox = false;
/** That box, back on the page: put ahead of a saved scroll position, because MEDIA's rows can come back in another order. */
let kept: HTMLElement | null = null;
let keptUntil = 0;
/** MEDIA's rows go on arriving and changing order for a few seconds after the page comes back. */
const KEEP_IN_VIEW_MS = 6000;
/** How far each video got this visit, for a row that plays it again. Memory only: never stored, never sent. */
const places = new Map<string, number>();

export type FloatingAsk = Omit<FloatingEntry, 'play' | 'home'>;
/**
 * What a new video may be swapped for before it plays: the keep's kept copy (SPEC-listen-offline.md push 2,
 * `app/lib/offline/keep-play.ts` sets it). A hook rather than an import, so this module stays free of the keep's storage.
 */
let swapBeforePlay: ((next: FloatingAsk) => FloatingAsk) | null = null;
export function setFloatingSwap(swap: ((next: FloatingAsk) => FloatingAsk) | null): void {
  swapBeforePlay = swap;
}

/** Starts a video, replacing whatever was playing. Asked for by the reader's own press of PLAY, always. */
export function playFloating(asked: FloatingAsk): void {
  const next = swapBeforePlay === null ? asked : swapBeforePlay(asked);
  plays += 1;
  leftInBox = false;
  kept = null;
  const home = typeof window === 'undefined' ? '/' : `${window.location.pathname}${window.location.search}`;
  slot.set({ entry: { ...next, play: plays, home }, asked: false, floating: false });
  const box = boxes.get(next.id);
  if (box === undefined) revealWanted = true;
  else box.scrollIntoView({ block: 'nearest' });
}

/** How many videos have been started: an answer that arrives later than a newer PLAY can tell, and drop itself. */
export function playCount(): number {
  return plays;
}

/** The layer's one player, for the keys that put it in fullscreen. */
let playerElement: HTMLElement | null = null;

export function notePlayerElement(element: HTMLElement | null): void {
  playerElement = element;
}

/**
 * Fullscreen, or back. The player goes into the browser's top layer where it stands, so it is not moved and never reloads,
 * and a float comes back exactly as it was.
 */
export function togglePlayerFullscreen(): void {
  if (fullscreenBox() !== null) {
    void document.exitFullscreen().catch(() => undefined);
    return;
  }
  void playerElement?.requestFullscreen().catch(() => undefined);
}

/** Stops the video. Its place stays for the visit; `places` was kept up as it played. */
/** What the ROOM's windows take as their screen: a video on the PERSONAL bar (step 5) is the person's own, never the room's. */
export function roomScreenOf(entry: FloatingEntry | null): FloatingEntry | null {
  return entry !== null && entry.bar === 'personal' ? null : entry;
}

export function closeFloating(): void {
  revealWanted = false;
  leftInBox = false;
  kept = null;
  if (slot.state().entry !== null) slot.set(EMPTY);
}

/** Closes it only if this row's: a row switching server stops its own video, never another row's. */
export function closeFloatingIfMine(id: string): void {
  if (slot.state().entry?.id === id) closeFloating();
}

/** `[ PIP ]`: float, or back into the box. */
export function setFloatAsked(asked: boolean): void {
  const state = slot.state();
  if (state.entry !== null && state.asked !== asked) slot.set({ ...state, asked });
}

/** Written by the layer when its position changes, so the row's box can show the way back. */
export function noteFloating(floating: boolean): void {
  const state = slot.state();
  if (state.floating !== floating) slot.set({ ...state, floating });
}

/** The float's `[ BACK ]` from another page: once the row is back, show it. */
export function wantBoxShown(): void {
  revealWanted = true;
  setFloatAsked(false);
}

/**
 * A row's reserved box, while it is on the page. Arriving back on the page ends a `[ PIP ]`: "coming back to the page
 * puts it back in its box" (the spec). Returns the way to take it away.
 */
export function registerBox(id: string, element: HTMLElement): () => void {
  const arrived = Date.now();
  const before = boxes.get(id);
  if (before !== undefined && before !== element) covered.set(id, [...(covered.get(id) ?? []), before]);
  boxes.set(id, element);
  if (slot.state().entry?.id === id) {
    setFloatAsked(false);
    if (leftInBox) {
      kept = element;
      keptUntil = Date.now() + KEEP_IN_VIEW_MS;
    }
    if (revealWanted || leftInBox) element.scrollIntoView({ block: 'nearest' });
    revealWanted = false;
    leftInBox = false;
  }
  return () => {
    const under = covered.get(id) ?? [];
    if (boxes.get(id) !== element) {
      // A box that was covered has gone while covered: it is no longer anything to come back to.
      if (under.includes(element)) covered.set(id, under.filter((held) => held !== element));
      return;
    }
    // The box underneath, if it is still on the page, has the video again; nothing floats and nothing reloads.
    const back = [...under].reverse().find((held) => held.isConnected);
    covered.delete(id);
    if (back !== undefined) {
      boxes.set(id, back);
      if (kept === element) kept = null;
      return;
    }
    boxes.delete(id);
    const wasKept = kept === element;
    if (wasKept) kept = null;
    const state = slot.state();
    // Longer than a blink, or kept already: React's development mode mounts every box twice, and that is not the reader leaving.
    if (state.entry?.id === id && (wasKept || (!state.floating && Date.now() - arrived > 500))) leftInBox = true;
  };
}

export function boxOf(id: string): HTMLElement | undefined {
  return boxes.get(id);
}

/** The box a video came back to, for as long as the layer keeps it in view while the page settles. */
export function keptBox(): HTMLElement | null {
  return Date.now() < keptUntil ? kept : null;
}

/** The reader has done something: from here the box goes wherever the page takes it. */
export function letKeptBoxGo(): void {
  kept = null;
}

/** Where this row's video had got to, or null. Only players that report their time ever have one. */
export function placeOf(id: string): number | null {
  return places.get(id) ?? null;
}

/** Kept up as a video plays; null when it finished, so playing it again starts it again. */
export function notePlace(id: string, seconds: number | null): void {
  if (seconds === null) {
    places.delete(id);
    // Said once per PLAY (a player may say it has ended several times), and only for the video that is on: your room
    // starts whatever is next (own-room.ts).
    const on = slot.state().entry;
    if (on !== null && on.id === id && on.play !== endedPlay) {
      endedPlay = on.play;
      for (const listener of endListeners) listener(id);
    }
  } else if (Number.isFinite(seconds) && seconds >= 0) places.set(id, seconds);
}

const endListeners = new Set<(id: string) => void>();
/** The PLAY whose end was last said. */
let endedPlay = 0;

/** Hears the video on now reach its end, where its player tells us (our own files, YouTube, Vimeo). */
export function onFloatingEnded(listener: (id: string) => void): () => void {
  endListeners.add(listener);
  return () => {
    endListeners.delete(listener);
  };
}

/**
 * What the bar may ask of the video: only some players take orders (`takesOrders`). The keys under your room's screen
 * (`OwnRoomWindow.tsx`, SPEC-rooms-your-room.md part 1) also move it (`seek`, in seconds) and set its sound.
 */
export type FloatingOrder = 'pause' | 'play' | { seek: number } | { volume: number; muted: boolean } | { rate: number };

const orderListeners = new Set<(order: FloatingOrder) => void>();

/** The layer hears these and passes them to its player (`FloatingPlayer.tsx`). */
export function onFloatingOrder(listener: (order: FloatingOrder) => void): () => void {
  orderListeners.add(listener);
  return () => {
    orderListeners.delete(listener);
  };
}

export function orderFloating(order: FloatingOrder): void {
  for (const listener of orderListeners) listener(order);
}

/** Whether this video's player can be paused and started from outside: our own files, and the two that answer messages. */
export function takesOrders(entry: Pick<FloatingEntry, 'player'>): boolean {
  if (entry.player.kind === 'picture') return false;
  return entry.player.kind === 'file' || entry.player.timeFrom === 'youtube' || entry.player.timeFrom === 'vimeo';
}

/** The speeds the PERSONAL SCREEN's key goes round (SPEC-player-bars.md, step 5: "speed (where the player takes it)"). */
export const SPEEDS = [1, 1.25, 1.5, 2, 0.5, 0.75] as const;

/** Whether this video's speed can be set from outside: the site's own files (a plain `<video>`). */
export function takesSpeed(entry: Pick<FloatingEntry, 'player'>): boolean {
  return entry.player.kind === 'file';
}

/**
 * Where the video on now is, as its own player says: our own files exactly, YouTube and Vimeo by the messages their
 * frames send (`app/lib/web/embed-time.ts`). The keys under your room's screen read it, so PLAY and the seek line show
 * what the player is doing and not what was last asked of it. `play` is the PLAY it is about.
 *
 * A store of its own, plain: it ticks a few times a second, so it is kept out of `FloatingState` (which every row
 * reads) and out of the window slots (whose writes the top bar's undo arrows hear).
 */
export type FloatingClock = {
  play: number;
  seconds: number;
  /** NaN until the player has said how long it is. */
  duration: number;
  paused: boolean;
  /** Its sound, 0 to 1, and whether it is muted: null where the player never says (Vimeo), so the key shows what was last asked. */
  volume: number | null;
  muted: boolean | null;
  /** How fast it plays (1 is normal): null where the player never says. */
  rate: number | null;
};

let clock: FloatingClock | null = null;
const clockListeners = new Set<() => void>();

/** The clock of the video on now, or null: nothing is on, or its player has said nothing (most outside players never do). */
export function floatingClock(): FloatingClock | null {
  return clock !== null && slot.state().entry?.play === clock.play ? clock : null;
}

export function subscribeToFloatingClock(listener: () => void): () => void {
  clockListeners.add(listener);
  return () => {
    clockListeners.delete(listener);
  };
}

/** How little a clock may move and still be the same news: listeners hear four a second at most. */
const CLOCK_STEP_SECONDS = 0.25;

/** Told by the layer as its player speaks (`FloatingPlayer.tsx`). A word about a PLAY that is no longer on is dropped. */
export function noteClock(play: number, said: { seconds?: number; duration?: number; paused?: boolean; volume?: number; muted?: boolean; rate?: number }): void {
  if (slot.state().entry?.play !== play) return;
  const was = clock !== null && clock.play === play ? clock : null;
  const next: FloatingClock = {
    play,
    seconds: said.seconds !== undefined && Number.isFinite(said.seconds) ? Math.max(0, said.seconds) : (was?.seconds ?? 0),
    duration: said.duration !== undefined && Number.isFinite(said.duration) && said.duration > 0 ? said.duration : (was?.duration ?? Number.NaN),
    paused: said.paused ?? was?.paused ?? false,
    volume: said.volume !== undefined && Number.isFinite(said.volume) ? Math.min(1, Math.max(0, said.volume)) : (was?.volume ?? null),
    muted: said.muted ?? was?.muted ?? null,
    rate: said.rate !== undefined && Number.isFinite(said.rate) && said.rate > 0 ? said.rate : (was?.rate ?? null),
  };
  const same =
    was !== null &&
    was.paused === next.paused &&
    was.volume === next.volume &&
    was.muted === next.muted &&
    was.rate === next.rate &&
    Object.is(was.duration, next.duration) &&
    Math.abs(was.seconds - next.seconds) < CLOCK_STEP_SECONDS;
  if (same) return;
  clock = next;
  for (const listener of clockListeners) listener();
}
