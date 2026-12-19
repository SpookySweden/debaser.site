/**
 * Writes down that a piece of the page broke (2026-12-19): one short line to the site's own log, so a fault somebody meets can be
 * found and mended. What a line holds, and what is taken out of it, is `./page-error-line.ts`. The browser side: called by the
 * boundary round each piece (`Contained.tsx`), the two plates that stand in for a stopped page (`PageStopped.tsx`), the sky's
 * thread (`CanvasBackdrop.tsx`), and for what no boundary can catch (`PageErrorEars.tsx`).
 */
import { backdropState } from '../ui/backdrop-slot';
import { browserName, cleanWords, MOST, pagePath, type PageErrorLine } from './page-error-line';

const ROUTE = '/api/page-error';
/** Lines a page load may send, and how many of them may come from what no boundary caught. */
const MOST_LINES = 8;
const MOST_HEARD = 5;

let lines = 0;
let signedIn: boolean | null = null;
const told = new Set<string>();

/** Whether somebody is signed in, never who. Null while the page does not know yet. */
export function noteSignedIn(yes: boolean | null): void {
  signedIn = yes;
}

/** What was thrown, in words. Anything can be thrown: an error, a failed answer, plain text. */
export function wordsOf(thrown: unknown): { message: string; stack: string } {
  if (typeof thrown === 'object' && thrown !== null) {
    const { name, message, stack } = thrown as { name?: unknown; message?: unknown; stack?: unknown };
    if (typeof message === 'string') return { message: typeof name === 'string' && name !== '' ? `${name}: ${message}` : message, stack: typeof stack === 'string' ? stack : '' };
  }
  return { message: String(thrown), stack: '' };
}

/**
 * Writes one fault down: `piece` is where, in plain words, `drawing` React's own list of what it was drawing. True when a line
 * was sent: not past the page's share, and never twice for the same words in the same place. It can never be a fault itself.
 */
export function notePageError(piece: string, thrown: unknown, drawing = ''): boolean {
  try {
    const { message, stack } = wordsOf(thrown);
    const line: PageErrorLine = {
      piece,
      message: cleanWords(message, MOST.message) || 'no words',
      stack: cleanWords(stack, MOST.stack),
      where: cleanWords(drawing, MOST.where),
      path: pagePath(window.location.pathname),
      after: Math.round(performance.now() / 100) / 10,
      signedIn,
      sky: backdropState().id,
      browser: browserName(navigator.userAgent),
      window: `${window.innerWidth}x${window.innerHeight}`,
    };
    const key = `${piece} ${line.message}`;
    if (lines >= MOST_LINES || told.has(key)) return false;
    told.add(key);
    lines += 1;
    const body = JSON.stringify(line);
    // A beacon outlives the page that sends it; false when the browser has no room for it.
    if (typeof navigator.sendBeacon === 'function' && navigator.sendBeacon(ROUTE, body)) return true;
    void fetch(ROUTE, { method: 'POST', body, keepalive: true }).catch(() => undefined);
    return true;
  } catch {
    return false;
  }
}

/** Listens for what no boundary catches: a fault in a timer or a key press, a promise nobody waited for. Returns how to stop. */
export function listenForPageErrors(): () => void {
  let heard = 0;
  const hear = (piece: string, thrown: unknown) => {
    if (heard < MOST_HEARD && notePageError(piece, thrown)) heard += 1;
  };
  const failed = (event: ErrorEvent) => {
    // Chrome's way of saying a size was read a frame late: healthy pages do it.
    if (/^ResizeObserver loop/.test(event.message)) return;
    hear('a script', event.error ?? event.message);
  };
  const refused = (event: PromiseRejectionEvent) => hear('a promise', event.reason);
  window.addEventListener('error', failed);
  window.addEventListener('unhandledrejection', refused);
  return () => {
    window.removeEventListener('error', failed);
    window.removeEventListener('unhandledrejection', refused);
  };
}

/** Whether a piece of the site was not there to load: the site was updated since this page was opened, or the line dropped. */
export function missingPiece(thrown: unknown): boolean {
  return /ChunkLoadError|Failed to load chunk|Loading (?:CSS )?chunk|Failed to fetch dynamically imported module|error loading dynamically imported module/i.test(wordsOf(thrown).message);
}

const RELOADED_KEY = 'debaser.page.reloaded-at.v1';
const NOT_AGAIN_MS = 5 * 60_000;

/**
 * Loads the page again for a missing piece, which the updated site's own page will have. Once: never again within five minutes, so
 * a piece that stays missing can't send the page round and round. With nowhere to keep that, it is left to the reader's press.
 */
export function reloadOnce(): boolean {
  try {
    const last = Number(window.sessionStorage.getItem(RELOADED_KEY));
    if (last > 0 && Date.now() - last < NOT_AGAIN_MS) return false;
    window.sessionStorage.setItem(RELOADED_KEY, String(Date.now()));
  } catch {
    return false;
  }
  window.location.reload();
  return true;
}
