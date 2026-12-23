'use client';

import { useEffect, type RefObject } from 'react';

/**
 * ONE TAB STOP PER BAR (Luke, 2026-12-23: "One Tab stop per bar"; the keyboard audit of 12-19: Tab from the bars reached the top bar
 * only after every bar key). TAB comes to a player bar once, on the key the keyboard last stood on there (PLAY the first time), and
 * the next TAB leaves it. Inside, the ARROWS walk its keys, round and round: LEFT or UP back, RIGHT or DOWN on. ENTER and SPACE act,
 * as on any key.
 *
 * A slider keeps LEFT and RIGHT (and HOME, END, PAGE UP, PAGE DOWN) for its own value; UP and DOWN walk on from it, so UP and DOWN
 * alone go the whole way round a bar.
 *
 * A FLOATING bar's name and its two edges stay Tab stops of their own: there the arrows move and resize the bar, as they did.
 *
 * THE DOCK is one stop the same way (Luke, 2026-12-23: "Dock as one stop too"): OS the first time, then the key last stood on.
 *
 * The arrows are taken only where the keyboard came. A key pressed with the mouse keeps the focus, and its arrows stay the page's,
 * as before (a book's pages turn on them wherever the focus is).
 *
 * It works on the page as drawn, not on the components: whatever key stands in a bar (the room draws its keys into its bar from
 * outside) is one of the bar's keys, and the mouse is untouched (only `tabindex` changes).
 */

export type RovingBar = 'personal' | 'room';
type Roving = RovingBar | 'dock';

const LABELS: Record<Roving, string> = { personal: 'Personal player bar', room: 'Room bar', dock: 'Dock buttons' };

const FOCUSABLE = 'button, a[href], input, select, textarea, summary, [tabindex]';
/** Holds the `tabindex` a key had before this gave it one (empty: none), so it can be given back. */
const MARK = 'data-bar-roving';

/** The key the keyboard last stood on in each, by what it is: a bar redrawn in another shape (floated, halved) finds it again. */
const last: Partial<Record<Roving, string>> = {};
/** The key the mouse pressed, while it has the focus. Kept here, so it outlasts a bar being redrawn (floated, docked). */
let pointed: HTMLElement | null = null;

function signature(key: HTMLElement): string {
  const named = key.closest('[data-bar-key]')?.getAttribute('data-bar-key');
  if (named !== undefined && named !== null) return `${named} ${key.tagName}`;
  // A dock key by which it is, not by what it says: OS says PUT AWAY or BRING BACK.
  const docked = key.getAttribute('data-dock-key');
  if (docked !== null) return `dock ${docked}`;
  const part = ['data-bar-grip', 'data-bar-float-key', 'data-bar-swap-key', 'data-bar-hide', 'data-bar-options', 'data-stream-bar-options', 'data-bar-more'].find((name) => key.hasAttribute(name));
  return part ?? key.getAttribute('aria-label') ?? (key.textContent ?? '').trim();
}

function installRoving(root: HTMLElement, name: Roving, floating: boolean): () => void {
  let current: HTMLElement | null = null;

  /** A floating bar's handles keep their own arrows, so each is a stop of its own. */
  const handle = (key: Element) => key.matches('[data-bar-resize]') || (floating && key.matches('[data-bar-grip]'));
  const keys = (): HTMLElement[] =>
    [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
      (key) => !handle(key) && !key.matches(':disabled') && (key.getAttribute('tabindex') !== '-1' || key.hasAttribute(MARK)) && key.getClientRects().length > 0,
    );
  const give = (key: HTMLElement, value: '0' | '-1') => {
    if (!key.hasAttribute(MARK)) key.setAttribute(MARK, key.getAttribute('tabindex') ?? '');
    if (key.getAttribute('tabindex') !== value) key.setAttribute('tabindex', value);
  };

  const sync = () => {
    const all = keys();
    const focused = document.activeElement;
    if (focused instanceof HTMLElement && all.includes(focused)) current = focused;
    else {
      // The keyboard is elsewhere: the stop is the key it last stood on here, else a bar's PLAY or the dock's first key. Asked afresh
      // every time, because keys come after the bar does (the room draws its own in, the reader's own set of dock keys loads) and
      // PLAY is greyed while a song loads; a key greyed for a while gets it back.
      current =
        all.find((key) => signature(key) === last[name]) ??
        all.find((key) => key.closest('[data-bar-key="play"]') !== null) ??
        (name !== 'dock' && current !== null && all.includes(current) ? current : (all[0] ?? null));
    }
    for (const key of all) give(key, key === current ? '0' : '-1');
  };

  const onFocus = (event: FocusEvent) => {
    const key = event.target as HTMLElement;
    if (!keys().includes(key)) return;
    current = key;
    last[name] = signature(key);
    sync();
  };

  const onPointerDown = (event: PointerEvent) => {
    pointed = event.target instanceof Element ? event.target.closest<HTMLElement>(FOCUSABLE) : null;
  };
  // Asked a moment later: a key taken off the page while the bar is redrawn says it lost the focus too, and its twin is the same click.
  const onBlur = (event: FocusEvent) => {
    const key = event.target as HTMLElement;
    queueMicrotask(() => {
      if (pointed === key && key.isConnected) pointed = null;
    });
  };
  const clicked = (key: HTMLElement) => pointed !== null && (key === pointed || (!pointed.isConnected && signature(key) === signature(pointed)));

  // On the bar itself, so it is heard before React's own handlers and the page's: an arrow that walks goes no further.
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.defaultPrevented || event.shiftKey || event.ctrlKey || event.altKey || event.metaKey) return;
    const across = event.key === 'ArrowLeft' || event.key === 'ArrowRight';
    const upDown = event.key === 'ArrowUp' || event.key === 'ArrowDown';
    if (!across && !upDown) return;
    const all = keys();
    const at = all.indexOf(event.target as HTMLElement);
    if (at === -1 || clicked(all[at])) return;
    if (across && all[at].matches('input, select, textarea')) return;
    event.preventDefault();
    event.stopPropagation();
    const step = event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 1;
    all[(at + step + all.length) % all.length].focus();
  };

  const role = root.getAttribute('role');
  root.setAttribute('role', 'toolbar');
  root.setAttribute('aria-label', LABELS[name]);
  sync();
  // Keys come and go, and are greyed out, as what plays changes.
  const watch = new MutationObserver(sync);
  watch.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled', 'tabindex'] });
  root.addEventListener('focusin', onFocus);
  root.addEventListener('focusout', onBlur);
  root.addEventListener('pointerdown', onPointerDown);
  root.addEventListener('keydown', onKeyDown);
  window.addEventListener('resize', sync);

  return () => {
    watch.disconnect();
    root.removeEventListener('focusin', onFocus);
    root.removeEventListener('focusout', onBlur);
    root.removeEventListener('pointerdown', onPointerDown);
    root.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('resize', sync);
    if (role === null) root.removeAttribute('role');
    root.removeAttribute('aria-label');
    for (const key of root.querySelectorAll<HTMLElement>(`[${MARK}]`)) {
      const was = key.getAttribute(MARK);
      if (was === null || was === '') key.removeAttribute('tabindex');
      else key.setAttribute('tabindex', was);
      key.removeAttribute(MARK);
    }
  };
}

/** Makes what stands in `bar` one Tab stop; `on` false: the foot around it does it already, or there is no bar here. */
export function useBarRoving(bar: RefObject<HTMLElement | null>, name: RovingBar, floating = false, on = true): void {
  useEffect(() => {
    const element = bar.current;
    if (!on || element === null) return;
    return installRoving(element, name, floating);
  }, [bar, name, floating, on]);
}

/** Makes the dock's row one Tab stop. */
export function useDockRoving(dock: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const element = dock.current;
    if (element === null) return;
    return installRoving(element, 'dock', false);
  }, [dock]);
}
