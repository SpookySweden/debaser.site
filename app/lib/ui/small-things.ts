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

/** How the small things stand, as words: the same before and after an ESC means that nobody did anything with it. */
export function smallThingsNow(): string {
  const at = document.activeElement;
  const words = at instanceof HTMLInputElement || at instanceof HTMLTextAreaElement ? at.value : '';
  return [pressed, ...MODES.map((mode) => document.documentElement.hasAttribute(mode)), openNow().length, at?.tagName, at?.id, words].join('|');
}
