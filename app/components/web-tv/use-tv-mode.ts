'use client';

import { siteIsLifted } from '../../lib/ui/site-lifted';
import { useEffect, type RefObject } from 'react';
import { fullscreenBox } from '../../lib/ui/whole-site-fullscreen';
import { linesByTop, scrollToShow, TV_ARROWS, tvMove, tvReturn, type TvPlace, type TvRow, type TvSpot } from './tv-moves';
import { holdTvBack, noteBackKey, noteTvAddress, setTvMode, tvModeNow } from './tv-mode-store';

/**
 * TV MODE at work on MEDIA (tv-moves.ts has the rules). It stands in front of the shelves' own roving arrows
 * (media-card/use-grid-arrows.ts), which still keep each row one Tab stop and note which card is current: here the arrows also reach what
 * a remote could not (the big pick, SEE ALL, the keys above the feed, every key behind a card's dots), the focus comes back when what
 * held it goes, and the page scrolls so the card is whole on screen. Everything is undone when the mode goes off.
 *
 * Never its business: a text box, an open menu or list, another window, a key pressed with Ctrl or Alt, and the arrows and OK while
 * a picture is fullscreen over the page (BACK leaves that fullscreen). The whole site fullscreen changes nothing.
 */
const CARD_LISTS = '.media-grid:not([data-media-loading-cards])';
const PICK = '[data-shelf-billboard]';
const SHELF = '[data-shelf]';
const PRESSABLE = 'a[href], button';
const FIELDS = 'input, textarea, select, [contenteditable=""], [contenteditable="true"], [role="menu"], [role="listbox"]';
const DETAILS = '[data-popout-window="DETAILS"]';
/** Remotes whose BACK is a key of its own: LG's 461, Samsung's 10009, and the name some Android boxes send. */
const isBackKey = (event: KeyboardEvent) => event.keyCode === 461 || event.keyCode === 10009 || event.key === 'GoBack';
/** How still the page has to be before a scroll nobody made is answered: one correction, not a tug at every frame. */
const STILL_MS = 120;
/** What says a hand is on a mouse or the screen, and not on the remote. */
const BY_HAND = ['pointerdown', 'wheel', 'touchstart'] as const;
/** The room kept round a card: its ring, and across a row a little of the next card, so there is always more to see. */
const RING = 14;
const PEEK = 48;

/** One stop: what takes the focus, and the card it is (null for a key). */
type Stop = { node: HTMLElement; card: HTMLElement | null };
type Line = { row: string | null; stops: Stop[]; cards: number };

/** Where the focus last was on MEDIA, kept while the page is away (a book, a room) so coming back finds it. */
let place: TvPlace | null = null;
/** The same for a key above or under the cards: by its words, null while the focus is on a card. */
let placeKey: string | null = null;
const wordsOn = (node: HTMLElement) => node.getAttribute('aria-label') ?? node.textContent ?? '';

const showing = (node: Element) => node.getClientRects().length > 0;
const pressable = (node: HTMLElement) => showing(node) && !(node as HTMLButtonElement).disabled;
const isField = (node: Element | null) => node !== null && node.closest(FIELDS) !== null;
/** A window over everything takes its own keys (the loading screen is one in every page, hidden once entered). */
const modalUp = () => [...document.querySelectorAll('[role="dialog"][aria-modal="true"], [data-tour-card]')].some((each) => showing(each) && getComputedStyle(each).visibility !== 'hidden');
const cardsIn = (list: Element) => [...list.children].map((row) => (row.querySelector(':scope > ul > .media-card') ?? row) as HTMLElement).filter(showing);
const cardId = (card: HTMLElement) => card.getAttribute('aria-labelledby') ?? card.querySelector('[data-card-title]')?.id ?? null;

/** A card's keys: what its dots hold once open; for a card with no dots (a page from BROWSER, a film's row), the ones it shows. */
function keysOf(card: HTMLElement): HTMLElement[] {
  const more = card.querySelector('[data-row-more]');
  if (more === null && card.querySelector('[data-card-dots]') !== null) return [];
  return [...(more ?? card).querySelectorAll<HTMLElement>(PRESSABLE)].filter((key) => pressable(key) && !key.hasAttribute('data-thumb-play'));
}

/** The key a card or its window is opened for: PLAY (or READ), else the first. */
const mainKey = (keys: HTMLElement[]) => keys.find((one) => /▶ PLAY|\[ READ/.test(one.textContent ?? '')) ?? keys[0];

/** An arrow among a few keys: the next along its line, or the nearest in the line above or below. */
function amongKeys(keys: HTMLElement[], from: Element | null, arrow: string): HTMLElement | undefined {
  const boxes = keys.map((key) => key.getBoundingClientRect());
  const lines = linesByTop(boxes);
  const now = keys.indexOf(from as HTMLElement);
  if (now < 0) return mainKey(keys);
  const line = lines.findIndex((one) => one.includes(now));
  const middle = (spot: TvSpot) => boxes[lines[spot.line][spot.at]].left + boxes[lines[spot.line][spot.at]].width / 2;
  const to = tvMove(lines.map((one) => ({ cards: one.length, tail: 0 })), { line, at: lines[line].indexOf(now) }, arrow, middle);
  return keys[lines[to.line][to.at]];
}

export function useTvModeOn(key: RefObject<HTMLElement | null>, on: boolean): void {
  useEffect(() => {
    const found = key.current?.closest<HTMLElement>('section[data-media-density]') ?? null;
    if (found === null || !on) return;
    const section: HTMLElement = found;
    const pane = section.closest<HTMLElement>('[data-scroll-pane]') ?? (document.scrollingElement as HTMLElement);
    /** The last press was a pointer's: nothing is moved or scrolled under it until a key is pressed. */
    let pointer = false;
    /** The focus has to come back as soon as there is a card for it (rows still being read). */
    let owed = false;
    /** What this gave a tabindex to (the big pick is no list's card). */
    const lent = new Set<HTMLElement>();
    let last: HTMLElement | null = null;
    let frame = 0;
    let opening = 0;
    let moved = false;

    const layoutNow = () => (section.querySelector('[data-shelves]') !== null ? 'shelves' : section.querySelector(CARD_LISTS) !== null ? 'grid' : 'keys');

    /** The page as lines of stops, read as it stands. */
    const readLines = (): Line[] => {
      const lines: Line[] = [];
      let loose: HTMLElement[] = [];
      const byTop = (nodes: HTMLElement[], row: string | null, cards: boolean) => {
        for (const line of linesByTop(nodes.map((node) => node.getBoundingClientRect()))) lines.push({ row, cards: cards ? line.length : 0, stops: line.map((at) => ({ node: nodes[at], card: cards ? nodes[at] : null })) });
      };
      const settle = () => {
        byTop(loose, null, false);
        loose = [];
      };
      const withTail = (row: string | null, cards: HTMLElement[], tail: HTMLElement | null) => {
        settle();
        const after = tail !== null && pressable(tail) ? [{ node: tail, card: null }] : [];
        lines.push({ row, cards: cards.length, stops: [...cards.map((card) => ({ node: card, card })), ...after] });
      };
      let inside: Element | null = null;
      for (const node of section.querySelectorAll<HTMLElement>(`${PICK}, ${SHELF}, ${CARD_LISTS}, ${PRESSABLE}`)) {
        if (inside?.contains(node)) continue;
        if (node.matches(PICK)) {
          withTail('pick', [...node.querySelectorAll<HTMLElement>(':scope > ul > li')].filter(showing), node.querySelector('[data-next-pick]'));
          inside = node;
        } else if (node.matches(SHELF)) {
          const strip = node.querySelector('[data-shelf-row]');
          withTail(node.getAttribute('data-shelf'), strip === null ? [] : cardsIn(strip), node.querySelector('[data-shelf-see-all]'));
          inside = node;
        } else if (node.matches(CARD_LISTS)) {
          settle();
          byTop(cardsIn(node), null, true);
          inside = node;
        } else if (pressable(node) && node.tabIndex >= 0 && !isField(node)) loose.push(node);
      }
      settle();
      return lines;
    };

    const spotOf = (lines: Line[], node: Element | null): TvSpot | null => {
      if (node === null) return null;
      for (let line = 0; line < lines.length; line += 1) {
        const at = lines[line].stops.findIndex((stop) => stop.node === node || (stop.card !== null && (stop.card.closest(`${CARD_LISTS} > li`) ?? stop.card).contains(node)));
        if (at >= 0) return { line, at };
      }
      return null;
    };

    const rowsOf = (lines: Line[]): TvRow[] => lines.map((line, at) => ({ line: at, row: line.row, cards: line.stops.slice(0, line.cards).map((stop) => (stop.card === null ? null : cardId(stop.card))), tail: line.stops.length - line.cards }));

    /** The card (with its row's title over it, where both fit) or the key, whole on screen: clear of the hints along the foot and of its own ring. */
    const show = (node: HTMLElement) => {
      const strip = node.closest<HTMLElement>('[data-shelf-row]');
      const card = node.closest<HTMLElement>(`${CARD_LISTS} > li, ${PICK} > ul > li`);
      if (strip !== null && card !== null) {
        const [box, view] = [card.getBoundingClientRect(), strip.getBoundingClientRect()];
        const room = box.width + PEEK * 2 <= view.width ? PEEK : RING;
        const across = scrollToShow(box.left - room, box.right + room, view.left, view.right);
        if (across !== 0) strip.scrollLeft += across;
      }
      const more = node.closest<HTMLElement>('[data-row-more]');
      if (more !== null && more.scrollHeight > more.clientHeight + 1) {
        const [box, view] = [node.getBoundingClientRect(), more.getBoundingClientRect()];
        more.scrollTop += scrollToShow(box.top - RING, box.bottom + RING, view.top, view.bottom);
      }
      const view = pane === document.scrollingElement ? { top: 0, bottom: window.innerHeight } : pane.getBoundingClientRect();
      const foot = section.querySelector('[data-tv-hints]')?.getBoundingClientRect().height ?? 0;
      const [from, to] = [Math.max(0, view.top), Math.min(window.innerHeight, view.bottom) - foot];
      const whole = (part: Element, top: number) => {
        const down = scrollToShow(top - RING, part.getBoundingClientRect().bottom + RING, from, to);
        if (Math.abs(down) >= 1) pane.scrollTop += down;
      };
      const part = card ?? node;
      const over = card?.closest(`${SHELF}, ${PICK}`)?.getBoundingClientRect().top ?? part.getBoundingClientRect().top;
      const fits = part.getBoundingClientRect().bottom - over + RING * 2 <= to - from;
      whole(part, fits ? over : part.getBoundingClientRect().top);
      if (part.getBoundingClientRect().height + RING * 2 > to - from) whole(node, node.getBoundingClientRect().top);
    };

    /** The focus goes to a stop: never by the browser's own scrolling, which stops at the first edge that shows. */
    const go = (node: HTMLElement) => {
      if (!node.matches(`${PRESSABLE}, [tabindex]`)) {
        node.setAttribute('tabindex', '-1');
        lent.add(node);
      }
      node.focus({ preventScroll: true });
    };

    /** The focus back where it was, or the nearest thing to it. False while there is no card yet. */
    const comeBack = (): boolean => {
      const lines = readLines();
      const same = placeKey === null ? undefined : lines.filter((line) => line.cards === 0).flatMap((line) => line.stops).find((stop) => wordsOn(stop.node) === placeKey);
      if (same !== undefined) {
        go(same.node);
        return true;
      }
      const to = tvReturn(rowsOf(lines), layoutNow(), place);
      owed = to === null;
      if (to === null) return false;
      go(lines[to.line].stops[to.at].node);
      return true;
    };

    /** Something on the page changed: a focus that went with it comes back, and the card it is on stays whole on screen. */
    const look = () => {
      frame = 0;
      noteTvAddress();
      const now = document.activeElement;
      if (now !== null && now !== document.body) {
        if (section.contains(now) && !pointer) show(now as HTMLElement);
        return;
      }
      if (modalUp()) return;
      if (owed || (!pointer && last !== null && (!last.isConnected || pressable(last)))) comeBack();
    };
    const later = () => {
      if (frame === 0) frame = requestAnimationFrame(look);
    };

    const onFocus = (event: FocusEvent) => {
      const node = event.target as HTMLElement;
      owed = false;
      last = node;
      const lines = readLines();
      const spot = spotOf(lines, node);
      const card = spot === null ? null : lines[spot.line].stops[spot.at].card;
      if (spot !== null && lines[spot.line].cards > 0) {
        const withCards = lines.filter((line) => line.cards > 0);
        place = { layout: layoutNow(), row: lines[spot.line].row, card: card === null ? null : cardId(card), nth: withCards.indexOf(lines[spot.line]), at: spot.at };
      }
      placeKey = spot !== null && lines[spot.line].cards === 0 ? wordsOn(node) : null;
      section.toggleAttribute('data-tv-in-keys', card !== null && keysOf(card).includes(node));
      if (!pointer) show(node);
    };

    /** OK on a card: its keys open, and the focus goes to PLAY (or READ), else to the first of them. */
    const openCard = (card: HTMLElement) => {
      const dots = card.querySelector<HTMLElement>('[data-card-dots]');
      if (dots !== null && dots.getAttribute('data-more-keys') !== 'open') dots.click();
      cancelAnimationFrame(opening);
      let tries = 0;
      const enter = () => {
        const first = mainKey(keysOf(card));
        tries += 1;
        if (first !== undefined) go(first);
        else if (tries < 20) opening = requestAnimationFrame(enter);
      };
      enter();
    };
    const closeCard = (card: HTMLElement) => {
      const dots = card.querySelector<HTMLElement>('[data-card-dots]');
      // The card first: shut, the panel goes, and the key in it would take the focus with it.
      go(card);
      if (dots?.getAttribute('data-more-keys') === 'open') dots.click();
    };

    const take = (event: KeyboardEvent) => {
      event.preventDefault();
      event.stopPropagation();
    };

    /** A picture is fullscreen over MEDIA: BACK leaves it, and nothing behind it moves (the row's own arrows are kept off too). */
    const covered = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        take(event);
        back();
      } else if (section.contains(event.target as Node) && !fullscreenBox()?.contains(event.target as Node)) event.stopPropagation();
    };

    /** One key, wherever on MEDIA (or on nothing at all) it was pressed. */
    const press = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || siteIsLifted()) return;
      const target = event.target as HTMLElement;
      if (isBackKey(event)) {
        take(event);
        noteBackKey();
        back();
        return;
      }
      const arrow = TV_ARROWS.has(event.key);
      if (!arrow && event.key !== 'Enter' && event.key !== 'Escape') return;
      if (fullscreenBox() !== null) return covered(event);
      if (isField(target) || modalUp()) return;
      noteTvAddress();
      const lines = readLines();
      const spot = section.contains(target) ? spotOf(lines, target) : null;
      const card = spot === null ? null : lines[spot.line].stops[spot.at].card;
      const keys = card === null ? [] : keysOf(card);
      const inKeys = card !== null && target !== card && (keys.includes(target) || event.key === 'Escape');
      if (event.key === 'Escape') {
        take(event);
        if (inKeys) closeCard(card);
        else setTvMode(false);
        return;
      }
      if (event.key === 'Enter') {
        // A held OK opens a card once; it never goes on to press the key the focus lands on.
        if (event.repeat) take(event);
        else if (target === card && card !== null) {
          take(event);
          openCard(card);
        } else if (spot === null && !section.contains(target)) {
          take(event);
          comeBack();
        }
        return;
      }
      take(event);
      // Held down, an arrow moves once a frame at the most: presses never queue up behind the page.
      if (event.repeat && moved) return;
      moved = true;
      requestAnimationFrame(() => {
        moved = false;
      });
      if (inKeys) {
        const next = amongKeys(keys, target, event.key);
        if (next !== undefined) go(next);
        return;
      }
      if (spot === null) {
        if (!comeBack() && lines.length > 0) go(lines[0].stops[0].node);
        return;
      }
      const middle = ({ line, at }: TvSpot) => {
        const box = lines[line].stops[at].node.getBoundingClientRect();
        return box.left + box.width / 2;
      };
      const to = tvMove(lines.map((line) => ({ cards: line.cards, tail: line.stops.length - line.cards })), spot, event.key, middle);
      go(lines[to.line].stops[to.at].node);
    };

    /** A remote's BACK, whichever way it came: what Esc does where the focus is; out of a text box, back to the cards. */
    const back = () => {
      if (fullscreenBox() !== null) {
        void document.exitFullscreen().then(comeBack, () => {});
        return;
      }
      const now = document.activeElement;
      if (isField(now) && section.contains(now)) {
        comeBack();
        return;
      }
      (now ?? document.body).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    };

    const onSection = (event: KeyboardEvent) => press(event);
    /** Pressed on nothing (the focus went with something that closed), or in a card's own DETAILS window. */
    const onPage = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (target === document.body || target === document.documentElement) {
        if (showing(section)) press(event);
        return;
      }
      if (isBackKey(event) && !event.defaultPrevented && !section.contains(target)) {
        take(event);
        noteBackKey();
        back();
        return;
      }
      const details = target.closest(DETAILS);
      if (details === null || fullscreenBox() !== null || event.defaultPrevented || !TV_ARROWS.has(event.key) || isField(target)) return;
      const next = amongKeys([...details.querySelectorAll<HTMLElement>(PRESSABLE)].filter(pressable), target, event.key);
      if (next === undefined) return;
      event.preventDefault();
      next.focus();
    };
    let telling = false;
    const onPointer = () => {
      if (!telling) pointer = true;
    };
    const onAnyKey = () => {
      pointer = false;
    };

    document.documentElement.setAttribute('data-tv-mode', '');
    const watch = new MutationObserver(later);
    watch.observe(section, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled', 'hidden'] });
    // A window that closes takes the focus with it: it stood straight in the body.
    const windows = new MutationObserver(later);
    windows.observe(document.body, { childList: true });
    const size = new ResizeObserver(later);
    size.observe(pane);
    // Only the reader scrolls away from the card: anything else that moves the page (coming back to it, the site puts its old place
    // back) is answered by showing the card again.
    let still = 0;
    const onStill = () => {
      const now = document.activeElement;
      if (pointer || !(now instanceof HTMLElement) || !section.contains(now)) return;
      const was = pane.scrollTop;
      show(now);
      if (Math.abs(pane.scrollTop - was) < 1) return;
      // Whatever still holds the old place (SiteHistoryKeeper.tsx, for up to ten seconds) lets go when the reader acts, and the reader
      // is on this card: it is told so, in the one way it listens for that says nothing else to anyone.
      telling = true;
      document.dispatchEvent(new Event('touchstart'));
      telling = false;
    };
    const onScroll = () => {
      window.clearTimeout(still);
      still = window.setTimeout(onStill, STILL_MS);
    };
    pane.addEventListener('scroll', onScroll, { passive: true });
    for (const kind of BY_HAND) document.addEventListener(kind, onPointer, { capture: true, passive: true });
    document.addEventListener('keydown', onAnyKey, true);
    section.addEventListener('keydown', onSection, true);
    section.addEventListener('focusin', onFocus);
    document.addEventListener('keydown', onPage);
    const release = holdTvBack(back);

    // Switched on, or back on the page with it on: straight to a card, unless something else already has the keyboard.
    const start = document.activeElement;
    if (start === null || start === document.body || section.contains(start)) {
      owed = true;
      comeBack();
    }

    return () => {
      watch.disconnect();
      windows.disconnect();
      size.disconnect();
      cancelAnimationFrame(frame);
      cancelAnimationFrame(opening);
      window.clearTimeout(still);
      pane.removeEventListener('scroll', onScroll);
      for (const kind of BY_HAND) document.removeEventListener(kind, onPointer, { capture: true });
      document.removeEventListener('keydown', onAnyKey, true);
      section.removeEventListener('keydown', onSection, true);
      section.removeEventListener('focusin', onFocus);
      document.removeEventListener('keydown', onPage);
      release();
      const left = document.activeElement as HTMLElement | null;
      document.documentElement.removeAttribute('data-tv-mode');
      section.removeAttribute('data-tv-in-keys');
      // The big pick is no stop outside the mode: its dots take the focus it held.
      if (left !== null && lent.has(left)) left.querySelector<HTMLElement>('[data-card-dots], a[href], button')?.focus({ preventScroll: true });
      for (const node of lent) node.removeAttribute('tabindex');
      if (tvModeNow()) return;
      place = null;
      placeKey = null;
      // The cards are their usual size again: the one that has the focus stays in view.
      if (left !== null && section.contains(left)) document.activeElement?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
    };
  }, [key, on]);
}
