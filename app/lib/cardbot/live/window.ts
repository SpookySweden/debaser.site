/**
 * CARDBOT as its own window beside the game (SPEC-cardbot.md, "Opening CARDBOT as a window", D1). Inside the installed
 * app, the CARDBOT key on the top bar or the dock opens /cardbot in a window of its own, about 480 x 900, named `cardbot`
 * so a second press brings the same window forward instead of opening another (and doesn't reload it: the reader goes
 * on). In a browser tab the key stays a plain link. `installed-fullscreen.ts` leaves that window a window.
 *
 * "Inside the installed app": the app's own window (`display-mode: standalone`), or one that has since gone fullscreen
 * (it then no longer matches standalone, but the installed-fullscreen code marked its run when it opened).
 */
import { CARDBOT_WINDOW_NAME, SIZED_KEY } from '../../ui/installed-fullscreen';

export const CARDBOT_PATH = '/cardbot';
export const CARDBOT_FEATURES = 'popup,width=480,height=900';

export type OpenerFacts = { standalone: boolean; markedInstalled: boolean; windowName: string };

/** Whether the key opens CARDBOT's own window (true) or is followed as a plain link (false). */
export function opensOwnWindow(facts: OpenerFacts): boolean {
  if (facts.windowName === CARDBOT_WINDOW_NAME) return false;
  return facts.standalone || facts.markedInstalled;
}

/** The window this page opened. */
let opened: Window | null = null;

function markedInstalled(): boolean {
  try {
    return window.sessionStorage.getItem(SIZED_KEY) === '1';
  } catch {
    return false;
  }
}

/**
 * Opens CARDBOT's window if this press should (and says so), or returns false so the key is followed as a link. A window
 * the browser refused (a popup blocker) is a link too.
 */
export function openCardBotWindow(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  const facts: OpenerFacts = {
    standalone: window.matchMedia('(display-mode: standalone)').matches,
    markedInstalled: markedInstalled(),
    windowName: window.name,
  };
  if (!opensOwnWindow(facts)) return false;
  // The window this page opened, still open: brought forward, not loaded again. (After this page reloads it is found by
  // its name instead, and loads /cardbot once more: the reader picks up from the log's start, nothing lost.)
  if (opened !== null && !opened.closed) {
    opened.focus();
    return true;
  }
  opened = window.open(CARDBOT_PATH, CARDBOT_WINDOW_NAME, CARDBOT_FEATURES);
  if (opened === null) return false;
  opened.focus();
  return true;
}

