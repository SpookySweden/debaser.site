'use client';

import { useEffect, type RefObject } from 'react';
import { moveByPlace } from '../../lib/web/grid-arrows';

const LISTS = '.media-grid:not([data-media-loading-cards])';
/** A SHELVES row (WebShelves.tsx). */
const SHELF = '[data-shelf-row]';
const KEYS = 'a[href], button, input, select, textarea, iframe, [tabindex]';
const MOVES = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End']);
/** The line a screen reader hears on a card (WebStream draws it). */
export const GRID_HINT_ID = 'media-grid-hint';

/**
 * GRID by keyboard (MEDIA redesign piece 1): each GRID list is ONE Tab stop, its current card. The arrows move between cards,
 * Enter goes into the card's keys (Tab and the arrows go between them) and Esc comes back to the card, so a hundred cards are
 * not a thousand stops.
 *
 * It works on the drawn page rather than through every key's props: the keys of a card come from a dozen components. Each key's
 * own tabindex is noted before it is taken out of the Tab order, and given back when its card is entered, when the view is no
 * longer GRID and when the page goes. A pointer is untouched: any key can still be pressed.
 */
export function useGridArrows(root: RefObject<HTMLElement | null>, on: boolean): void {
  useEffect(() => {
    const box = root.current;
    if (box === null || !on) return;
    /** Each key's own tabindex, null for none. */
    const own = new Map<HTMLElement, string | null>();
    const current = new WeakMap<Element, HTMLElement>();
    const cards = new Set<HTMLElement>();
    let entered: HTMLElement | null = null;

    const put = (node: HTMLElement, value: string | null) => {
      if (node.getAttribute('tabindex') === value) return;
      if (value === null) node.removeAttribute('tabindex');
      else node.setAttribute('tabindex', value);
    };
    /** The cards of a list: its rows, or the card inside a row that says who picked it. */
    const cardsOf = (list: Element) => [...list.children].map((row) => (row.querySelector(':scope > ul > .media-card') ?? row) as HTMLElement);
    const cardAt = (node: EventTarget | null): { list: Element; card: HTMLElement } | null => {
      const list = node instanceof Element ? node.closest(LISTS) : null;
      if (list === null || !box.contains(list)) return null;
      const card = cardsOf(list).find((one) => (one.closest(`${LISTS} > li`) ?? one).contains(node as Node));
      return card === undefined ? null : { list, card };
    };
    const rowOf = (card: HTMLElement) => card.closest<HTMLElement>(`${LISTS} > li`) ?? card;

    const sweep = () => {
      for (const node of own.keys()) if (!node.isConnected) own.delete(node);
      for (const node of cards) if (!node.isConnected) cards.delete(node);
      if (entered !== null && !entered.isConnected) entered = null;
      for (const list of box.querySelectorAll(LISTS)) {
        const all = cardsOf(list);
        const kept = current.get(list);
        const stop = kept !== undefined && all.includes(kept) ? kept : all[0];
        for (const card of all) {
          cards.add(card);
          put(card, card === stop ? '0' : '-1');
          if (!card.hasAttribute('aria-describedby')) card.setAttribute('aria-describedby', GRID_HINT_ID);
          for (const key of rowOf(card).querySelectorAll<HTMLElement>(KEYS)) {
            if (key === card) continue;
            if (!own.has(key)) {
              if (key.getAttribute('tabindex') === '-1') continue;
              own.set(key, key.getAttribute('tabindex'));
            }
            put(key, card === entered ? (own.get(key) ?? null) : '-1');
          }
        }
      }
    };

    let due = 0;
    const later = () => {
      if (due === 0)
        due = requestAnimationFrame(() => {
          due = 0;
          sweep();
        });
    };

    /** The card that has the focus is its list's Tab stop; focus on one of its keys opens the rest of them to Tab. */
    const onFocus = (event: FocusEvent) => {
      const found = cardAt(event.target);
      const inKeys = found !== null && event.target !== found.card && own.has(event.target as HTMLElement);
      const next = inKeys ? found.card : null;
      if (found !== null) current.set(found.list, found.card);
      if (found !== null || entered !== null) {
        entered = next;
        sweep();
      }
    };

    /** Focus gone from the page's lists: the card is one stop again. */
    const onBlur = (event: FocusEvent) => {
      if (entered === null || (event.relatedTarget instanceof Node && box.contains(event.relatedTarget))) return;
      entered = null;
      sweep();
    };

    /**
     * SHELVES (WebShelves.tsx): each row is one strip of cards, so UP and DOWN go to the row above or below, to its card standing
     * nearest under this one (the strips scroll on their own, so that is the card in the same place on the screen). The last row stays put.
     */
    const acrossShelves = (list: Element, card: HTMLElement, key: string): HTMLElement | undefined => {
      const strips = [...box.querySelectorAll(`${LISTS}${SHELF}`)];
      const next = strips[strips.indexOf(list) + (key === 'ArrowDown' ? 1 : -1)];
      if (next === undefined) return undefined;
      const here = card.getBoundingClientRect();
      const middle = here.left + here.width / 2;
      const away = (one: HTMLElement) => {
        const spot = one.getBoundingClientRect();
        return Math.abs(spot.left + spot.width / 2 - middle);
      };
      return cardsOf(next).reduce<HTMLElement | undefined>((best, one) => (best === undefined || away(one) < away(best) ? one : best), undefined);
    };

    const seen = (node: HTMLElement) => node.getClientRects().length > 0 && !(node as HTMLButtonElement).disabled;
    const keysIn = (place: Element | null) => (place === null ? [] : [...place.querySelectorAll<HTMLElement>(KEYS)].filter((key) => own.has(key) && seen(key)));

    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const found = cardAt(event.target);
      if (found === null) return;
      const target = event.target as HTMLElement;
      const { list, card } = found;
      if (!own.has(target)) {
        // A part the pointer alone uses (the picture's press) keeps its own keys.
        if (target !== card && target.matches(KEYS) && !target.matches('[data-card-title]')) return;
        // On the card itself (or its title, which takes the focus after LOAD MORE).
        if (MOVES.has(event.key)) {
          const all = cardsOf(list);
          const to = (event.key === 'ArrowUp' || event.key === 'ArrowDown') && list.matches(SHELF) ? acrossShelves(list, card, event.key) : all[moveByPlace(all.map((one) => one.getBoundingClientRect()), all.indexOf(card), event.key)];
          event.preventDefault();
          to?.focus();
        } else if (event.key === 'Enter') {
          const first = keysIn(card.querySelector('[data-row-keys]'))[0] ?? keysIn(rowOf(card))[0];
          if (first === undefined) return;
          event.preventDefault();
          first.focus();
        }
        return;
      }
      if (event.key === 'Escape' && target.matches(':focus-visible')) {
        // The folded keys shut first, as everywhere; the next Esc goes back to the card.
        const fold = card.querySelector<HTMLElement>('[data-more-keys="open"]');
        event.preventDefault();
        event.stopPropagation();
        if (fold !== null) fold.click();
        (fold ?? card).focus();
        return;
      }
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      const line = keysIn(target.closest('[data-row-keys]'));
      const next = line[line.indexOf(target) + (event.key === 'ArrowRight' ? 1 : -1)];
      if (line.length === 0) return;
      event.preventDefault();
      next?.focus();
    };

    sweep();
    const watch = new MutationObserver(later);
    watch.observe(box, { childList: true, subtree: true });
    box.addEventListener('focusin', onFocus);
    box.addEventListener('focusout', onBlur);
    box.addEventListener('keydown', onKey);
    return () => {
      watch.disconnect();
      cancelAnimationFrame(due);
      box.removeEventListener('focusin', onFocus);
      box.removeEventListener('focusout', onBlur);
      box.removeEventListener('keydown', onKey);
      for (const [key, value] of own) put(key, value);
      for (const card of cards) {
        put(card, null);
        if (card.getAttribute('aria-describedby') === GRID_HINT_ID) card.removeAttribute('aria-describedby');
      }
    };
  }, [root, on]);
}
