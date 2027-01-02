/**
 * What is small and open on the page, and so has ESC before anything larger: a list, a menu, a dialogue, a card, a mode of the sky
 * with an ESC of its own, something being dragged. Asked while a game runs (`../games/background-game.ts`), where ESC is otherwise the
 * game's; the docked windows ask the same of themselves (`../../components/DockWindow.tsx`).
 */

/** Open wherever the keyboard is: each shuts on ESC by itself. */
const OPEN = [
  '[role="dialog"][aria-modal="true"]',
  '[data-tour-card]',
  '[data-escape-first]',
  '[data-seeing-lens-list]',
  '[data-seeing-keyrow][data-open]',
  '[data-omega-inspect]',
  '[role="menu"]',
  '[aria-haspopup="menu"][aria-expanded="true"]',
  '[aria-haspopup="listbox"][aria-expanded="true"]',
  '[aria-haspopup="true"][aria-expanded="true"]',
  '[role="combobox"][aria-expanded="true"]',
].join(', ');

/** Modes of the sky that ESC leaves: SANDBOX (THE BLOCK wears its mark too) and SHOW VIEW. */
const MODES = ['data-sandbox', 'data-omega-show'];

const inSight = (each: Element): boolean => each.getClientRects().length > 0 && getComputedStyle(each).visibility !== 'hidden';

/** Whether the keyboard is in something one writes in, where TAB and the letters have their ordinary work. */
export function writingIn(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable || target instanceof HTMLTextAreaElement) return true;
  return target instanceof HTMLInputElement && /^(text|search|email|url|tel|password|number|date|time|datetime-local|month|week)$/.test(target.type);
}

/** Whether what has the keyboard would do something with an ESC itself: a box with words in it, or one that says so. */
function ownUse(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.closest('[data-keeps-escape]') !== null || target instanceof HTMLSelectElement) return true;
  return writingIn(target) && (!(target instanceof HTMLInputElement) || target.value !== '');
}

let pressed = false;
/** Watches whether a button of the mouse is down: what is being dragged is put back by ESC. Returns the way to stop. */
export function watchHeldPointer(): () => void {
  const down = () => {
    pressed = true;
  };
  const up = () => {
    pressed = false;
  };
  window.addEventListener('pointerdown', down, { capture: true, passive: true });
  for (const kind of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(kind, up, { capture: true, passive: true });
  return () => {
    pressed = false;
    window.removeEventListener('pointerdown', down, { capture: true });
    for (const kind of ['pointerup', 'pointercancel', 'blur']) window.removeEventListener(kind, up, { capture: true });
  };
}

const openNow = (): Element[] => [...document.querySelectorAll(OPEN)].filter(inSight);

export function smallThingOpen(target: EventTarget | null): boolean {
  return pressed || MODES.some((mode) => document.documentElement.hasAttribute(mode)) || ownUse(target) || openNow().length > 0;
}

/** A key pressed for its list without the list shutting: it is not pressed for it again. */
let stuck: Element | null = null;
const SHUT_BY_MS = 250;
/**
 * Shuts the list or menu that is open by its own key, for one that hears ESC only while the keyboard is in it (a song's options on the
 * player bar). False: there is none, or its key did not shut it.
 */
export function shutOpenList(): boolean {
  const keys = [...document.querySelectorAll<HTMLElement>('[aria-expanded="true"]:is([aria-haspopup="menu"], [aria-haspopup="listbox"], [aria-haspopup="true"])')].filter(inSight);
  if (keys.length === 0) return false;
  const key = keys[keys.length - 1];
  if (key === stuck) return false;
  key.click();
  window.setTimeout(() => {
    stuck = key.getAttribute('aria-expanded') === 'true' ? key : null;
  }, SHUT_BY_MS);
  return true;
}

/** How the small things stand, as words: the same before and after an ESC means that nobody did anything with it. */
export function smallThingsNow(): string {
  const at = document.activeElement;
  const words = at instanceof HTMLInputElement || at instanceof HTMLTextAreaElement ? at.value : '';
  return [pressed, ...MODES.map((mode) => document.documentElement.hasAttribute(mode)), openNow().length, at?.tagName, at?.id, words].join('|');
}
