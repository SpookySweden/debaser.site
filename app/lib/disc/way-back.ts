/**
 * The way back from a place to the whole record (docs/disc.md, "Inside a place"). Inside a place nothing of the record is on the
 * screen; its head is the rim seen from inside, and pulling it down brings the record with it. The page itself is taken the
 * same way, but only when it stands still at its top: a page that is being read or flicked is never the record's.
 */
export type PullFrom = 'deck' | 'head' | 'page';

/** How long a page must have lain still at its top before a finger on it may bring the record. */
export const REST_MS = 320;

/** In `o` a second: about 2000 pixels. */
const FLICK = 5.5;

/** Down, and clearly so. */
export function isPullBack(dx: number, dy: number): boolean {
  return dy > 0 && dy > Math.abs(dx) * 1.2;
}

/** Let go at `o` (1 open, 0 the whole record) with `speed` in `o` a second: whether the record comes. A page asks for more than the head. */
export function bringsRecord(from: PullFrom, o: number, speed: number): boolean {
  // A page thrown as one throws a page to get up it is not pulled.
  if (from === 'page' && speed < -FLICK) return false;
  if (from === 'page') return (o < 0.72 && speed < 0.5) || (o < 0.86 && speed < -1.2);
  return (o < 0.8 && speed < 0.9) || speed < -0.9;
}

/** Nothing between the finger and the page wants this movement for itself: a slider, a field one types in, a list of its own, a sheet, a thing one drags. */
function isThePages(target: Element, page: Element): boolean {
  for (let each: Element | null = target; each !== null && each !== page; each = each.parentElement) {
    if (each === document.activeElement && each.matches('input, textarea')) return false;
    if (each.matches('textarea, input[type="range"], [role="slider"], [role="dialog"], [contenteditable="true"]')) return false;
    const read = window.getComputedStyle(each);
    if (read.touchAction === 'none' || read.touchAction === 'pan-x' || read.position === 'fixed') return false;
    if (/auto|scroll/.test(read.overflowY) && each.scrollHeight > each.clientHeight + 1) return false;
  }
  return true;
}

/** What a touch on an open place may take hold of, or null: it is the page's own. */
export function pullFrom(target: Element, pointerType: string): 'head' | 'page' | null {
  if (target.closest('[data-disc-pull], .disc-name') !== null) return 'head';
  const page = target.closest('.disc-page[data-disc-top]');
  return pointerType !== 'mouse' && page !== null && isThePages(target, page) ? 'page' : null;
}

/**
 * Marks the open page while it has lain still at its top (`data-disc-top`). The style sheet then leaves a finger moving down to us
 * (`touch-action`), so the browser need not wait for this code before it scrolls anything. Returns how to ask again, and to stop.
 */
export function watchTop(root: HTMLElement): { look: () => void; stop: () => void } {
  let timer = 0;
  let marked: Element | null = null;
  const unmark = () => {
    marked?.removeAttribute('data-disc-top');
    marked = null;
  };
  const look = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      const page = root.querySelector('.disc-page[data-up]');
      if (marked !== page) unmark();
      if (page === null || page.scrollTop > 0) return;
      page.setAttribute('data-disc-top', '');
      marked = page;
    }, REST_MS);
  };
  let held = false;
  const scrolled = (event: Event) => {
    if (!(event.target instanceof Element) || !event.target.matches('.disc-page[data-up]')) return;
    if (event.target.scrollTop > 0) unmark();
    if (!held) look();
  };
  const down = () => {
    held = true;
    window.clearTimeout(timer);
  };
  const up = () => {
    held = false;
    look();
  };
  root.addEventListener('scroll', scrolled, { capture: true, passive: true });
  root.addEventListener('pointerdown', down, { capture: true });
  // (A finger that scrolls is lost to pointer events as it starts; its touch ends when it is lifted.)
  const lifts = ['pointerup', 'touchend', 'touchcancel'] as const;
  for (const each of lifts) root.addEventListener(each, up, { capture: true, passive: true });
  return {
    look,
    stop: () => {
      window.clearTimeout(timer);
      unmark();
      root.removeEventListener('scroll', scrolled, { capture: true });
      root.removeEventListener('pointerdown', down, { capture: true });
      for (const each of lifts) root.removeEventListener(each, up, { capture: true });
    },
  };
}

/** Safari knows no `touch-action: pan-down`: there the finger's first moves are asked for, and kept while `ours` says so. */
export function keepFromBrowser(root: HTMLElement, ours: (x: number, y: number) => boolean): () => void {
  if (window.CSS?.supports?.('touch-action', 'pan-down') === true) return () => {};
  const moved = (event: TouchEvent) => {
    if (event.touches.length === 1 && event.cancelable && ours(event.touches[0].clientX, event.touches[0].clientY)) event.preventDefault();
  };
  root.addEventListener('touchmove', moved, { passive: false });
  return () => root.removeEventListener('touchmove', moved);
}
