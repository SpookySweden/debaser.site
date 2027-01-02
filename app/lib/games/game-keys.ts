/**
 * A game's hands on the page (`./background-game.ts` has the rules): the keyboard, the full screen, and the focus. Started once, by
 * `../../components/games/GameBackground.tsx`, as the page wakes: so it hears ESC and TAB before any window that opens later. With no
 * game running every listener here does nothing.
 *
 * ESC IN FULL SCREEN belongs to the browser, which leaves it. Chrome and Edge give it to a page that asks (`navigator.keyboard.lock`):
 * then only HOLDING ESC leaves, and F11 still does, which the page never hears in a tab (measured in Edge 159, in a tab and in a
 * window of its own: `Temp/games/esc-proof.cjs`). Where there is no such lock (Firefox, Safari), or it is refused, ESC leaves the full
 * screen unheard, so leaving it unasked opens the settings: one press, both things. F11 leaves it unheard as well, but its key is heard
 * coming up: then they shut again.
 */
import { fullscreenBox, screenIsTheBrowsers, siteIsFullscreen, toggleSiteFullscreen } from '../ui/whole-site-fullscreen';
import { shutOpenList, smallThingOpen, smallThingsNow, watchHeldPointer, writingIn } from '../ui/small-things';
import {
  closeGameSettings,
  gameNow,
  gameRunning,
  gameSettingsOpen,
  keyMeans,
  liftSite,
  openGameSettings,
  showSite,
  siteLifted,
  subscribeToGame,
} from './background-game';

type KeyboardLock = { lock?: (keys?: string[]) => Promise<void>; unlock?: () => void };
const keyboard = (): KeyboardLock | undefined => (navigator as Navigator & { keyboard?: KeyboardLock }).keyboard;
const canKeepEscape = (): boolean => typeof keyboard()?.lock === 'function';

/** ESC has been given to this page (it is asked for whenever the site goes full screen with a game in it), or it has been refused. */
let kept = false;
let refused = false;
const whose = new Set<() => void>();
function escapeIs(next: 'ours' | 'refused' | 'given back'): void {
  kept = next === 'ours';
  refused = next === 'refused' || (next === 'given back' && refused);
  for (const listener of whose) listener();
}
/** Whether ESC leaves the full screen here as well as opening the settings: a browser without the lock, or one that refused it. The settings say so. */
export const escapeLeaves = (): boolean => refused || !canKeepEscape();
export function subscribeToEscape(listener: () => void): () => void {
  whose.add(listener);
  return () => {
    whose.delete(listener);
  };
}
/** The game asked the lock, so it is the game that gives it back. */
let asked = false;
/** Counts the asking: an older one is refused when a newer one comes, and that says nothing. */
let asking = 0;

function keepEscape(): void {
  // (REMOTE asks for the keyboard itself while its picture is full screen, and for more of it: that is left alone.)
  if (!gameRunning() || !siteIsFullscreen() || !canKeepEscape()) return;
  asked = true;
  asking += 1;
  const mine = asking;
  keyboard()
    ?.lock?.(['Escape'])
    .then(() => escapeIs('ours'))
    .catch(() => {
      if (mine === asking) escapeIs('refused');
    });
}

function giveEscapeBack(): void {
  if (!asked) return;
  asked = false;
  asking += 1;
  escapeIs('given back');
  keyboard()?.unlock?.();
}

/** The full screen is being left by a key of ours, not by the browser. */
let leavingOurselves = false;
export function toggleGameScreen(): void {
  leavingOurselves = siteIsFullscreen();
  toggleSiteFullscreen();
}

/** An F11 that left the full screen is heard coming up within this, ms. */
const LEFT_BY_F11_MS = 1500;

/** How long after an ESC that something small should have taken it is asked whether it did, ms. */
const DID_IT_MS = 120;

/** What a press from the page or handed up by a framed game does. True: it was the game's. */
export function gameKey(event: { key: string; repeat: boolean; held: boolean; target: EventTarget | null }): boolean | 'pass' {
  const means = keyMeans({
    key: event.key,
    repeat: event.repeat,
    held: event.held,
    writing: writingIn(event.target),
    small: smallThingOpen(event.target),
    picture: fullscreenBox() !== null,
    settings: gameSettingsOpen(),
  });
  // (Full by the browser's own F11: that press is the browser's, and the page must not take it.)
  if (means === null || (event.key === 'F11' && screenIsTheBrowsers())) return false;
  if (means === 'pass') return 'pass';
  if (means === 'site') liftSite(!gameNow().away);
  if (means === 'settings') openGameSettings();
  if (means === 'shut settings') closeGameSettings();
  if (means === 'screen') toggleGameScreen();
  // (The lock holds for a film too, so its ESC comes here instead of leaving it.)
  if (means === 'leave picture') void document.exitFullscreen().catch(() => undefined);
  return true;
}

/** What had the keyboard when the site was lifted away: it has it again when the site is back. */
let had: HTMLElement | null = null;
/** The framed game's own window, which has the keyboard while the site is away. */
let framed: Window | null = null;
export function setFramed(next: Window | null): void {
  framed = next;
  handKeyboard();
}

/** The keyboard goes to ONE of the two: the game while the site is away and its settings are shut, else the site. */
function handKeyboard(): void {
  const active = document.activeElement;
  if (siteLifted()) {
    // (Something unseen must not go on hearing what is typed: the browser drops it from the focus only later.)
    if (active instanceof HTMLElement && active !== document.body && !(active instanceof HTMLIFrameElement && active.contentWindow === framed) && getComputedStyle(active).visibility === 'hidden') active.blur();
    if (framed !== null && !gameSettingsOpen()) framed.focus();
    return;
  }
  if (framed !== null && active instanceof HTMLIFrameElement && active.contentWindow === framed) {
    active.blur();
    window.focus();
  }
}

/** When something in the dock or the player bar was last pressed. */
let footAt = -Infinity;
/** How long after such a press a window it opens counts as opened by it, ms. */
const OPENED_BY_FOOT_MS = 2500;
/** How long a small thing takes to be there after the press that opens it, ms. */
const OPENS_MS = 180;
/** A window of the site's has opened (or a page was gone to). Asked for from the bar while the site is away, the site comes back with it: it would have opened unseen. */
export function siteOpened(): void {
  if (siteLifted() && performance.now() - footAt < OPENED_BY_FOOT_MS) showSite();
}

/** What the universe hears on the bare page (CanvasBackdrop, CyclicalReadout, ShowView, SystemList), with nothing held. */
const SKY_KEYS: ReadonlySet<string> = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', '+', '=', '-', 'w', 'v', 'i', 's', 'l']);
/** What would scroll a page, though it is out of sight. */
const SCROLLS: ReadonlySet<string> = new Set([' ', 'PageUp', 'PageDown', 'Home', 'End']);
/** Where the keys belong to what is in sight: the game's own windows, the bar, the universe's own cards. */
const IN_SIGHT = '[data-game-keep], [data-sandbox-keep], [data-dock], [data-bars-foot], [data-foot-strip]';

/**
 * Any other key while the site is away is the game's or nobody's: the site, unseen, must not open, fold or play anything by it. (What is
 * left to the universe a few pages use too: those ask `../ui/site-lifted.ts`.)
 */
function keepFromSite(event: KeyboardEvent): void {
  if (event.target instanceof Element && event.target.closest(IN_SIGHT) !== null) return;
  if (framed !== null) {
    // (The game is a page of its own and hears its keys there: it gets the keyboard back with this press.)
    if (!gameSettingsOpen()) framed.focus();
    event.stopImmediatePropagation();
    return;
  }
  const root = document.documentElement;
  if (root.hasAttribute('data-sandbox') || root.hasAttribute('data-omega-show')) return;
  const held = event.ctrlKey || event.metaKey || event.altKey;
  // (CTRL + Z takes back the last change to a body, while its card is open.)
  if (held ? event.key.toLowerCase() === 'z' && document.querySelector('[data-omega-inspect]') !== null : SKY_KEYS.has(event.key.length === 1 ? event.key.toLowerCase() : event.key)) return;
  if (!held && SCROLLS.has(event.key)) event.preventDefault();
  event.stopImmediatePropagation();
}

/** Starts listening. Returns the way to stop. */
export function startGameKeys(): () => void {
  const stopPointer = watchHeldPointer();

  const key = (event: KeyboardEvent) => {
    if (!gameRunning() || event.isComposing) return;
    const took = gameKey({ key: event.key, repeat: event.repeat, held: event.shiftKey || event.ctrlKey || event.altKey || event.metaKey, target: event.target });
    if (took === false) {
      if (siteLifted() && fullscreenBox() === null) keepFromSite(event);
      return;
    }
    if (took === 'pass') {
      if (event.repeat) return;
      // Something small is open and has this ESC. Should it turn out to do nothing with it, it is the settings' after all.
      const was = smallThingsNow();
      const settings = gameSettingsOpen();
      window.setTimeout(() => {
        if (!gameRunning() || event.defaultPrevented || smallThingsNow() !== was || gameSettingsOpen() !== settings || shutOpenList()) return;
        if (settings) closeGameSettings();
        else openGameSettings();
      }, DID_IT_MS);
      return;
    }
    event.preventDefault();
    event.stopImmediatePropagation();
  };

  /** When the settings were opened by the full screen being left unheard. */
  let openedAt = -Infinity;
  const keyUp = (event: KeyboardEvent) => {
    if (event.key === 'F11' && performance.now() - openedAt < LEFT_BY_F11_MS) closeGameSettings();
  };

  let wasFull = siteIsFullscreen();
  const screen = () => {
    const full = siteIsFullscreen();
    const left = wasFull && document.fullscreenElement === null;
    wasFull = full;
    if (!gameRunning()) return;
    // Left by an ESC that no page hears: it opens the settings as well. (With the lock ESC has opened them already.)
    if (left && !kept && siteLifted() && !gameSettingsOpen() && !leavingOurselves) {
      openedAt = performance.now();
      openGameSettings();
    }
    leavingOurselves = false;
    // (After whoever gives the keyboard back as their own picture goes.)
    window.setTimeout(keepEscape, 0);
  };

  let ran = gameRunning();
  let away = siteLifted();
  let settings = gameSettingsOpen();
  const changed = () => {
    const running = gameRunning();
    if (running !== ran) {
      ran = running;
      if (running) keepEscape();
      else giveEscapeBack();
    }
    const lifted = siteLifted();
    if (lifted !== away) {
      if (lifted) had = document.activeElement instanceof HTMLElement && document.activeElement !== document.body && !(document.activeElement instanceof HTMLIFrameElement) ? document.activeElement : null;
      away = lifted;
      handKeyboard();
      if (!lifted) {
        if (had?.isConnected === true && document.activeElement !== had) had.focus({ preventScroll: true });
        had = null;
      }
    }
    if (gameSettingsOpen() !== settings) {
      settings = gameSettingsOpen();
      handKeyboard();
    }
  };
  const foot = (event: Event) => {
    if (!siteLifted() || !(event.target instanceof Element) || event.target.closest('[data-dock], [data-bars-foot], [data-foot-strip]') === null) return;
    footAt = performance.now();
    // A key of the bar's that stands for a window open already (QUEUE) would shut it unseen: the site comes back with it instead.
    // (The dock's buttons see to that themselves, and a key that opens a small list of the bar's own stays as it is.)
    if (event.target.closest('[aria-expanded="true"]:not([aria-haspopup])') !== null && event.target.closest('[data-dock]') === null) {
      event.preventDefault();
      event.stopPropagation();
      showSite();
      return;
    }
    // A list or a box it opens on the page itself would stand there unseen: the site comes back with that too.
    const there = new Set<Element>(document.body.children);
    window.setTimeout(() => {
      if (siteLifted() && [...document.body.children].some((each) => !there.has(each) && each.getClientRects().length > 0 && getComputedStyle(each).visibility === 'hidden')) showSite();
    }, OPENS_MS);
  };

  window.addEventListener('keydown', key, { capture: true });
  window.addEventListener('keyup', keyUp, { capture: true });
  document.addEventListener('fullscreenchange', screen);
  document.addEventListener('click', foot, { capture: true });
  const stopGame = subscribeToGame(changed);
  return () => {
    stopPointer();
    stopGame();
    giveEscapeBack();
    window.removeEventListener('keydown', key, { capture: true });
    window.removeEventListener('keyup', keyUp, { capture: true });
    document.removeEventListener('fullscreenchange', screen);
    document.removeEventListener('click', foot, { capture: true });
  };
}
