/**
 * Keeps the reader's place in a window that changes size (the fill key and back; Luke, 2026-12-25: putting a window away or
 * making it big must never cost him his place). A grid with more columns moves every card up or down, so the scroll offset
 * alone says nothing: what is kept is the thing at the head of each scrolled list - the card or row the reader was looking
 * at - and how far below the list's head it stood.
 */

/** How many frames it is put back for: the list measures its new width and draws its new columns a frame or two later. */
const FRAMES = 4;

/** What a list is made of. A whole card or row is held, never a line of one sticking down from the row above. */
const ITEMS = 'li, article, tr';

/** The first of these, reading down the list, that starts inside its view and moves with it. */
function firstIn(area: Element, elements: Iterable<Element>): Element | null {
  const top = area.getBoundingClientRect().top;
  for (const element of elements) {
    const box = element.getBoundingClientRect();
    if (box.height === 0 || box.width === 0 || box.top < top - 2) continue;
    // A head that stays put as the list scrolls says nothing about where the reader is.
    const { position } = window.getComputedStyle(element);
    if (position !== 'static' && position !== 'relative') continue;
    return element;
  }
  return null;
}

/** The card or row at the head of the list; in a list not made of them, whatever starts first. */
function headOf(area: Element): Element | null {
  return firstIn(area, area.querySelectorAll(ITEMS)) ?? firstIn(area, area.querySelectorAll('*'));
}

/** Notes the head of every scrolled list inside `root`; the answer puts them back, now and over the next few frames. */
export function holdPlace(root: Element): () => void {
  const held: { area: Element; head: Element; at: number }[] = [];
  for (const area of [root, ...root.querySelectorAll('*')]) {
    if (area.scrollTop <= 0) continue;
    const head = headOf(area);
    if (head !== null) held.push({ area, head, at: head.getBoundingClientRect().top - area.getBoundingClientRect().top });
  }

  return () => {
    let left = FRAMES;
    const put = () => {
      for (const { area, head, at } of held) {
        if (!head.isConnected) continue;
        const off = head.getBoundingClientRect().top - area.getBoundingClientRect().top - at;
        if (Math.abs(off) >= 1) area.scrollTop += off;
      }
      left -= 1;
      if (left > 0) window.requestAnimationFrame(put);
    };
    if (held.length > 0) window.requestAnimationFrame(put);
  };
}
