import type { ClipRect, FloatRect, FloatScreen, FloatSize } from '../ui/float-geometry';

/** Where the keys and the page of notes may stand so that the player and its own keys stay free. Pure sums. */

/** Kept from the screen's edge, and from a floating player's grips. */
const GAP = 8;
const PAGE_WIDTH = 480;
/** Below these a place is too small to write in: the height is what an open phone keyboard leaves. */
const LEAST: FloatSize = { w: 320, h: 150 };
const PAGE_HEIGHT = 620;

const clamp = (value: number, least: number, most: number) => Math.max(least, Math.min(value, most));

/**
 * The keys: under what the player stands in, else above it, else beside it, else in the corner. `inPage`: the player is in a row
 * of the page, whose own keys may stand above it, and room is made for ours at its foot.
 */
export function placeKeys(around: ClipRect, keys: FloatSize, screen: FloatScreen, floor: number, inPage: boolean): { x: number; y: number } {
  const gap = inPage ? 0 : GAP;
  const lowest = screen.h - floor;
  const x = clamp(around.left, 0, Math.max(0, screen.w - keys.w));
  // (Where it is tight the gap goes before the place does.)
  if (around.bottom + keys.h <= lowest) return { x, y: Math.min(around.bottom + gap, lowest - keys.h) };
  if (!inPage) {
    if (around.top - keys.h >= 0) return { x, y: Math.max(0, around.top - gap - keys.h) };
    const y = clamp(around.top, 0, lowest - keys.h);
    if (around.right + gap + keys.w <= screen.w) return { x: around.right + gap, y };
    if (around.left - gap - keys.w >= 0) return { x: around.left - gap - keys.w, y };
  }
  return { x: GAP, y: lowest - keys.h - GAP };
}

/**
 * The page of notes: the largest free place beside, under or above the player; the right-hand side when there is none. `top`: beside
 * it no higher than this, where the keys of the window it stands in are.
 */
export function placePage(taken: ClipRect | null, screen: FloatScreen, floor: number, top = GAP): FloatRect {
  const lowest = screen.h - floor - GAP;
  const wide = Math.min(PAGE_WIDTH, screen.w - 2 * GAP);
  const side: FloatRect = { x: screen.w - GAP - wide, y: top, w: wide, h: lowest - top };
  if (taken === null) return side;
  const onRight = Math.min(PAGE_WIDTH, screen.w - GAP - (taken.right + GAP));
  const onLeft = Math.min(PAGE_WIDTH, taken.left - 2 * GAP);
  const under = Math.min(PAGE_HEIGHT, lowest - (taken.bottom + GAP));
  const over = Math.min(PAGE_HEIGHT, taken.top - 2 * GAP);
  const x = clamp(taken.left, GAP, screen.w - GAP - wide);
  const free: FloatRect[] = [
    { x: taken.right + GAP, y: top, w: onRight, h: side.h },
    { x: taken.left - GAP - onLeft, y: top, w: onLeft, h: side.h },
    { x, y: taken.bottom + GAP, w: wide, h: under },
    { x, y: taken.top - GAP - over, w: wide, h: over },
  ].filter((each) => each.w >= Math.min(LEAST.w, wide) && each.h >= LEAST.h);
  return free.reduce<FloatRect | null>((best, each) => (best === null || each.w * each.h > best.w * best.h ? each : best), null) ?? side;
}
