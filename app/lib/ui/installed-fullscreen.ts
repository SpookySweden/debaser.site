/**
 * The installed app opens fullscreen (R1202-10; Luke, 2026-12-02: "another request, borderless fullscreen function for the
 * desktop app", then "Installed app opens fullscreen").
 *
 * Desktop Chrome and Edge open an installed site in a window with a title bar whatever the manifest asks: Chromium maps
 * `display: 'fullscreen'` (and `display_override`) to standalone on the desktop (scout: I:\DEBASER\sessions\scouts\R1202-10.md),
 * so the manifest stays standalone and the phone's installed copy is untouched. A page may go fullscreen only from a press, so
 * an installed DESKTOP window grows to fill the screen when it opens, and its first click or key (not Esc, not F11, not a
 * fullscreen key of its own) puts the whole site fullscreen, the same as the top bar's [ FULLSCREEN ]. The press still does what
 * it was aimed at. Leaving (Esc, F11, [ LEAVE FULLSCREEN ]) keeps it a window until the app is closed and opened again.
 */
import { siteCanFullscreen, siteIsFullscreen, toggleSiteFullscreen } from './whole-site-fullscreen';

/** Set for one app window's run (sessionStorage): once left, the window stays a window, through reloads too. */
export const LEFT_KEY = 'debaser.installed-fullscreen.left.v1';
/** The window has been grown to the screen once this run: a reload doesn't move it again. */
export const SIZED_KEY = 'debaser.installed-fullscreen.sized.v1';

export type WindowFacts = {
  /** `(display-mode: standalone)`: an installed app's own window, not a tab. */
  standalone: boolean;
  /** `(pointer: fine) and (hover: hover)`: a mouse, a desktop. */
  desktopPointer: boolean;
  /** The page's path: the phone's own pages live under /m. */
  path: string;
  /** `window.name`: CARDBOT's own window is named `cardbot` (SPEC-cardbot.md, D1). */
  windowName?: string;
};

/** The name CARDBOT's window is opened with (`app/lib/cardbot/live/window.ts`). */
export const CARDBOT_WINDOW_NAME = 'cardbot';

/**
 * An installed app's window on a desktop, not the phone pages, and not CARDBOT's own window (SPEC-cardbot.md, D1: it sits
 * beside the game at its own size, wherever it is sent from there, and opened straight at /cardbot by the app icon's
 * CARDBOT shortcut).
 */
export function installedDesktopWindow(facts: WindowFacts): boolean {
  const phonePage = facts.path === '/m' || facts.path.startsWith('/m/');
  const cardbotWindow = facts.path === '/cardbot' || facts.path.startsWith('/cardbot/') || facts.windowName === CARDBOT_WINDOW_NAME;
  return facts.standalone && facts.desktopPointer && !phonePage && !cardbotWindow;
}

export type Press = {
  /** A click (mouse) or a key. */
  kind: 'pointer' | 'key';
  /** KeyboardEvent.key for a key. */
  key?: string;
  /** The press landed on a key that makes something fullscreen or leaves it (the site's, a room's, a picture's). */
  onFullscreenKey: boolean;
};

/**
 * Whether this press may put the site fullscreen. Esc and F11 are the ways OUT, never in; a press on a fullscreen key of its
 * own does its own thing (going fullscreen here first would have the site's key toggle it straight back off).
 */
export function pressGoesFullscreen(press: Press): boolean {
  if (press.onFullscreenKey) return false;
  if (press.kind === 'key') return press.key !== 'Escape' && press.key !== 'Esc' && press.key !== 'F11';
  return true;
}

/** Keys that fullscreen or unfullscreen something themselves. */
const FULLSCREEN_KEYS = '[data-site-fullscreen-key], [data-room-exit-full], button[aria-label="Fullscreen"], button[aria-label="Leave fullscreen"]';

function onFullscreenKey(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest(FULLSCREEN_KEYS) !== null;
}

function readSession(key: string): boolean {
  try {
    return window.sessionStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}

function writeSession(key: string): void {
  try {
    window.sessionStorage.setItem(key, '1');
  } catch {
    /* storage refused: the rule then holds for this page only */
  }
}

/**
 * Arms the installed window, once per page. Returns the clean-up. Does nothing in a tab, on a phone, on /m, where the browser has
 * no fullscreen, or once the reader has left fullscreen this run.
 */
export function armInstalledFullscreen(): () => void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return () => undefined;
  const facts: WindowFacts = {
    standalone: window.matchMedia('(display-mode: standalone)').matches,
    desktopPointer: window.matchMedia('(pointer: fine) and (hover: hover)').matches,
    path: window.location.pathname,
    windowName: window.name,
  };
  if (!installedDesktopWindow(facts) || !siteCanFullscreen() || readSession(LEFT_KEY)) return () => undefined;

  // Before the first press: the whole screen, with only the title bar (an app window may size itself; a tab may not).
  if (!readSession(SIZED_KEY)) {
    writeSession(SIZED_KEY);
    try {
      // The free corner of the screen the window is on: past a taskbar on the left or top, and on a second screen (Chromium's
      // availLeft / availTop, as app/lib/screens/session.ts reads them).
      const screen = window.screen as Screen & { availLeft?: number; availTop?: number };
      window.moveTo(screen.availLeft ?? 0, screen.availTop ?? 0);
      window.resizeTo(screen.availWidth, screen.availHeight);
    } catch {
      /* refused: the window stays the size Windows gave it */
    }
  }

  armed = true;
  watchLeaving();
  if (siteIsFullscreen()) entered = true;
  if (entered) return () => undefined;
  // Listened for AFTER the press has reached what it was aimed at (bubbling, on the window): the click lands where it was
  // pointed before the page grows. The press down already let the page go fullscreen, and the browser keeps that for a few
  // seconds, long enough for its click.
  const go = (press: Press) => {
    if (entered || readSession(LEFT_KEY) || !pressGoesFullscreen(press)) return;
    if (document.fullscreenElement !== null) return;
    toggleSiteFullscreen();
  };
  const onPointer = (event: MouseEvent) => go({ kind: 'pointer', onFullscreenKey: onFullscreenKey(event.target) });
  const onKey = (event: KeyboardEvent) => go({ kind: 'key', key: event.key, onFullscreenKey: onFullscreenKey(event.target) });
  const onChange = () => {
    if (entered) cleanup();
  };
  const cleanup = () => {
    window.removeEventListener('click', onPointer);
    window.removeEventListener('keydown', onKey);
    document.removeEventListener('fullscreenchange', onChange);
  };
  window.addEventListener('click', onPointer);
  window.addEventListener('keydown', onKey);
  document.addEventListener('fullscreenchange', onChange);
  return cleanup;
}

/** Whether this window is one that goes fullscreen with its first press, and has not been left: a game closed in it stays fullscreen. */
export function installedGoesFullscreen(): boolean {
  return armed && !entered && !readSession(LEFT_KEY);
}

/** This page is an installed window's, and was armed. */
let armed = false;
/** The site has been fullscreen in this page load (shared by every mount of the key). */
let entered = false;
let watching = false;

/**
 * In once, then watched: leaving the fullscreen altogether (nothing fullscreen at all) is a choice kept for the run. One watcher
 * per page load, never removed: the key is drawn by each page's SiteWindow, so an Esc on a page without it still counts. A
 * picture going fullscreen on top of the site and coming back to it is not leaving; a picture fullscreen on its own is not
 * entering.
 */
function watchLeaving(): void {
  if (watching) return;
  watching = true;
  document.addEventListener('fullscreenchange', () => {
    if (siteIsFullscreen()) {
      entered = true;
      return;
    }
    if (document.fullscreenElement === null && entered) writeSession(LEFT_KEY);
  });
}
