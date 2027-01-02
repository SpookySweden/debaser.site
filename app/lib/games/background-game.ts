/**
 * A GAME BEHIND THE SITE: one game is the site's background, and the rest of the site lies over it like a sheet that one key lifts
 * and lays down (`?games=1`, `./games-on.ts`, until it is on for everybody).
 *
 * - TAB lifts the site away and lays it down again. Nothing is moved, closed or stopped by that: the stylesheet only puts it out of
 *   sight (`data-game-away` on `<html>`, globals.css), so windows, scrolled places and a playing film are where they were.
 * - ESC opens the game's settings and shuts them. What is small and open (a list, a box, a card) shuts first; one press does one
 *   thing, and it never shuts a window while a game runs.
 * - The dock and the player bar hide while the site is away and rise at the bottom edge (`../ui/foot-hide.ts`); the game's own tile
 *   and its close key stand in the dock.
 * - The background the reader chose is never written over: the game is laid over it (`playBackdrop`, `../ui/backdrop-slot.ts`).
 *   CYCLICAL OMEGA chosen by somebody who has it as background already changes nothing behind the site, so nothing starts again.
 *
 * Nothing here is kept: a reload is the ordinary page. Plain state and rules; the keys, the screen and the frame are
 * `../../components/games/GameBackground.tsx`.
 */
import { backdropWindowState, closeBackdropWindow, openBackdropWindow, subscribeToBackdropWindow } from '../backdrops/store';
import { playBackdrop } from '../ui/backdrop-slot';
import { setFootHiddenByGame, setFootUp } from '../ui/foot-hide';
import { installedGoesFullscreen } from '../ui/installed-fullscreen';
import { enterSiteFullscreen, leaveSiteFullscreen, screenIsFull } from '../ui/whole-site-fullscreen';

export type PlayId = 'cyclical' | 'rounds';

export type Play = {
  id: PlayId;
  title: string;
  /** One line under its name in the list. */
  line: string;
  /** A line that must stand with it wherever it is offered. */
  credit?: string;
  /** What its key explains. */
  what: string;
};

export const PLAYS: readonly Play[] = [
  {
    id: 'cyclical',
    title: 'CYCLICAL OMEGA',
    line: 'ONE UNIVERSE ON THE REAL CLOCK, THE SAME FOR EVERYBODY.',
    what: 'Puts the universe behind the site and the site out of the way, full screen.',
  },
  {
    id: 'rounds',
    title: 'ROUNDS',
    line: 'A DUEL. WHO LOSES A ROUND TAKES A CARD.',
    credit: 'A GAME BY LANDFALL, REBUILT HERE WITH THEIR PERMISSION.',
    what: 'Puts ROUNDS behind the site and the site out of the way, full screen.',
  },
];

export const playTitle = (id: PlayId): string => PLAYS.find((play) => play.id === id)?.title ?? '';

/** The one line of keys: on entering for a few seconds, and for good in the settings and in the GAMES list. */
export const GAME_KEYS = ['ESC SETTINGS', 'TAB THE SITE', 'F11 FULL SCREEN'] as const;

/** One of a framed game's own settings, as it names them itself: the site draws it and hands back what was set. `locked`: not now. `restarts`: the game begins anew with it. */
export type FrameSetting = { id: string; label: string; locked: boolean; restarts: boolean } & (
  | { kind: 'press' }
  | { kind: 'switch'; on: boolean }
  | { kind: 'range'; value: number; from: number; to: number; step: number }
  | { kind: 'choice'; value: string; options: readonly (readonly [string, string])[] }
  | { kind: 'text'; value: string; most: number }
);

export type GameNow = {
  /** The game behind the site, or null. */
  id: PlayId | null;
  /** The rest of the site is lifted away. */
  away: boolean;
  /** A framed game's settings window is open. (CYCLICAL OMEGA's is the background's own: `gameSettingsOpen`.) */
  settings: boolean;
  /** Counts the games begun: the line of keys shows anew with each. */
  entered: number;
  /** Which frame of a framed game stands on the page (its number in `entered`): a moment longer than the game, so that it can say goodbye. */
  frame: number | null;
  /** A framed game: it has drawn its first picture, somebody far away plays in it, and the settings it offers. */
  ready: boolean;
  online: boolean;
  offers: readonly FrameSetting[];
  /** CLOSE GAME was pressed while somebody far away plays: it asks once. */
  asks: boolean;
  /** Why the last one could not start, in words, until it has been read. */
  trouble: string | null;
};

const NONE: GameNow = { id: null, away: false, settings: false, entered: 0, frame: null, ready: false, online: false, offers: [], asks: false, trouble: null };

let now: GameNow = NONE;
const listeners = new Set<() => void>();

/** How it was before the game: whether the screen was full, and whether the background's settings window was open. */
let before = { full: false, window: false };

const mark = (name: string, value: string | null): void => {
  if (typeof document === 'undefined') return;
  if (value === null) document.documentElement.removeAttribute(name);
  else document.documentElement.setAttribute(name, value);
};

function set(next: Partial<GameNow>): void {
  now = { ...now, ...next };
  mark('data-game', now.id);
  mark('data-game-away', now.id !== null && now.away ? 'on' : null);
  // (A mark of its own, so that the background's settings window stays in sight as the game's.)
  setFootHiddenByGame(now.id !== null && now.away);
  for (const listener of listeners) listener();
}

export const gameNow = (): GameNow => now;
export const gameOnServer = (): GameNow => NONE;
export const gameRunning = (): boolean => now.id !== null;
export const siteLifted = (): boolean => now.id !== null && now.away;

export function subscribeToGame(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Whether the running game's settings are open. CYCLICAL OMEGA's are the background's own window, which has keys of its own too. */
export const gameSettingsOpen = (): boolean => (now.id === 'cyclical' ? backdropWindowState().open : now.id !== null && now.settings);

/** Hears the settings opening and shutting, whichever of the two windows holds them. */
export function subscribeToGameSettings(listener: () => void): () => void {
  const stop = [subscribeToGame(listener), subscribeToBackdropWindow(listener)];
  return () => stop.forEach((each) => each());
}

export function openGameSettings(): void {
  if (now.id === 'cyclical') openBackdropWindow();
  else if (now.id !== null) set({ settings: true });
}

export function closeGameSettings(): void {
  if (now.id === 'cyclical') closeBackdropWindow();
  if (now.settings || now.asks) set({ settings: false, asks: false });
}

/**
 * Begins a game, from a press (the browser lets a page go full screen from nothing else). Pressed for the one that runs, it goes back
 * into it. One game after another: how it was before the first is what the last one gives back.
 */
export function playGame(id: PlayId): void {
  if (now.id === id) {
    resumeGame();
    return;
  }
  // (Somebody far away plays in the one that runs: it is left only after asking, as by CLOSE GAME.)
  if (now.online) {
    askToCloseGame();
    return;
  }
  if (now.id === null) before = { full: screenIsFull() || installedGoesFullscreen(), window: backdropWindowState().open };
  const leaving = now.id === 'rounds' ? now.frame : null;
  if (leaving !== null) goodbye?.();
  closeBackdropWindow();
  setFootUp(false);
  // ROUNDS lies in a frame over the background, which stands still meanwhile (`backgroundCovered`, ../backdrops/runtime.ts).
  playBackdrop(id === 'cyclical' ? 'cyclical' : null);
  set({ ...NONE, id, away: true, entered: now.entered + 1, frame: id === 'rounds' ? now.entered + 1 : leaving });
  if (leaving !== null) takeFrameAway(leaving);
  enterSiteFullscreen();
}

/** Back into the game: its settings shut, the site away. */
export function resumeGame(): void {
  closeGameSettings();
  liftSite(true);
}

/** Lifts the rest of the site away, or lays it down again. */
export function liftSite(away: boolean): void {
  if (now.id === null || now.away === away) return;
  if (away) setFootUp(false);
  set({ away });
}

/** The site is wanted again (SHOW THE SITE, or something of it was opened from the bar). */
export function showSite(): void {
  closeGameSettings();
  liftSite(false);
}

/** How long a frame stays, unseen, after its game: a word sent to it arrives only while it is there. */
const GOODBYE_MS = 400;
/** What tells the frame that it goes (`../../components/games/GameFrame.tsx`). */
let goodbye: (() => void) | null = null;
export function onGoodbye(next: (() => void) | null): void {
  goodbye = next;
}
function takeFrameAway(frame: number): void {
  window.setTimeout(() => {
    if (now.frame === frame && now.id !== 'rounds') set({ frame: null });
  }, GOODBYE_MS);
}

/** Ends the game: the background, the settings window and the screen are as they were before it. */
export function closeGame(trouble: string | null = null): void {
  if (now.id === null) return;
  const was = now.id;
  const frame = now.frame;
  goodbye?.();
  set({ ...NONE, entered: now.entered, frame, trouble });
  if (frame !== null) takeFrameAway(frame);
  setFootUp(false);
  playBackdrop(null);
  if (was === 'cyclical') {
    if (before.window) openBackdropWindow();
    else closeBackdropWindow();
  } else if (before.window) openBackdropWindow();
  if (!before.full) leaveSiteFullscreen();
}

/** CLOSE GAME pressed. While somebody far away plays in it, the first press only asks, where the answer is. */
export function askToCloseGame(): void {
  if (!now.online || now.asks) {
    closeGame();
    return;
  }
  set({ asks: true });
  openGameSettings();
}

/** What a framed game says of itself. */
export function frameSays(more: Partial<Pick<GameNow, 'ready' | 'online' | 'offers'>>): void {
  if (now.id !== 'rounds') return;
  set(more.online === false ? { ...more, asks: false } : more);
}

/** The words of trouble have been read. */
export function forgetTrouble(): void {
  if (now.trouble !== null) set({ trouble: null });
}

/* ------------------------------------------------------------------ which press does what */

export type KeyFacts = {
  /** KeyboardEvent.key. */
  key: string;
  /** Held down: the same press again. */
  repeat: boolean;
  /** SHIFT, CTRL, ALT or the Windows key with it. */
  held: boolean;
  /** The keyboard is in a box one writes in. */
  writing: boolean;
  /** Something small is open that ESC shuts (`smallThingOpen`, ../ui/small-things.ts). */
  small: boolean;
  /** A picture of the site's (a film, a room) is full screen by itself, over everything. */
  picture: boolean;
  /** The game's settings are open. */
  settings: boolean;
};

/**
 * What a press means while a game runs. `null`: not the game's, it goes its ordinary way. `hold`: the game's, and nothing happens (a
 * key held down is one press). `pass`: whatever small thing is open has it; the settings open only if that turns out to have done nothing.
 */
export type KeyMeans = null | 'hold' | 'pass' | 'site' | 'settings' | 'shut settings' | 'screen' | 'leave picture';

export function keyMeans(facts: KeyFacts): KeyMeans {
  // (SHIFT + ESC and the like are the browser's and the system's.)
  if (facts.key === 'Escape' && facts.held) return null;
  if (facts.key === 'Escape') {
    if (facts.picture) return facts.repeat ? 'hold' : 'leave picture';
    if (facts.small) return 'pass';
    if (facts.repeat) return 'hold';
    return facts.settings ? 'shut settings' : 'settings';
  }
  if (facts.held) return null;
  if (facts.key === 'F11') return facts.picture ? null : facts.repeat ? 'hold' : 'screen';
  if (facts.key !== 'Tab' || facts.picture || facts.writing) return null;
  return facts.repeat ? 'hold' : 'site';
}
