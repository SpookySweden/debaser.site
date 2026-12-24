/**
 * The hover label's words (CYCLICAL OMEGA, SPEC-starfield-3 push 1): what the background says is under the pointer once it has
 * rested half a second (`Engine.probe`), and where the pointer is, in page pixels. Cleared the moment the pointer moves. The
 * background's hookup (`../../components/backdrops/CanvasBackdrop.tsx`) writes it; the label (`CyclicalLabel.tsx`) reads it.
 */
export type Probe = { text: string; x: number; y: number };

/** How long the pointer rests before the background is asked. */
export const PROBE_REST_MS = 500;

/** How often it is asked again while the pointer rests on: the clock runs, and so does what the label says (`NEXT IN 40 SEC`). */
export const PROBE_AGAIN_MS = 1000;

/**
 * The pointer's rest, as the hookup follows it each step: `see(at, time)` with the real pointer (null while it is away or
 * held down) says what to do now: `clear` the label (it moved, or went), `ask` the background (it has rested `PROBE_REST_MS` in
 * one place, and again every `PROBE_AGAIN_MS` while it rests on), or nothing. `asking` numbers the questions, so an answer for a place left behind is dropped
 * (`fresh(id)`). Plain numbers, no browser: the checks run the same code the page does.
 */
export type Rest = {
  see: (at: { x: number; y: number } | null, time: number) => 'clear' | 'ask' | null;
  fresh: (id: number) => boolean;
  /** The question could not go out yet (one is still out): ask again at the next step. */
  later: () => void;
  readonly asking: number;
  readonly at: { x: number; y: number } | null;
};

export function makeRest(): Rest {
  let at: { x: number; y: number; from: number } | null = null;
  let asking = 0;
  /** When it was last asked, or null: not yet, for this place. */
  let asked: number | null = null;
  return {
    see(next, time) {
      if (next === null) {
        if (at === null) return null;
        at = null;
        asking += 1;
        return 'clear';
      }
      if (at === null || at.x !== next.x || at.y !== next.y) {
        const moved = at !== null;
        at = { x: next.x, y: next.y, from: time };
        asking += 1;
        asked = null;
        return moved ? 'clear' : null;
      }
      if (asked === null ? time - at.from < PROBE_REST_MS : time - asked < PROBE_AGAIN_MS) return null;
      // (An answer still on its way for this same place stays a good one: only a move numbers the questions anew.)
      asked = time;
      return 'ask';
    },
    fresh: (id) => id === asking,
    later() {
      asked = null;
    },
    get asking() {
      return asking;
    },
    get at() {
      return at === null ? null : { x: at.x, y: at.y };
    },
  };
}

export type LabelBox = { x0: number; y0: number; x1: number; y1: number };

/** How far the label stands from the pointer, and the least it keeps from the screen's edges, in page pixels. */
export const LABEL_GAP = 16;
export const LABEL_EDGE = 4;

/**
 * Where the label's top-left corner goes: below and right of the pointer, slid in from the right edge, above the pointer
 * where there is no room below; whole on the screen (`floor`: the top of what is docked across the foot) and out from under
 * `boxes` (the corner label, SANDBOX's strip, the edit card). Plain numbers, as `makeRest`.
 */
export function labelSpot(at: { x: number; y: number }, size: { w: number; h: number }, screen: { w: number; floor: number }, boxes: readonly LabelBox[]): { x: number; y: number } {
  const keep = (x: number, y: number) => ({
    x: Math.max(LABEL_EDGE, Math.min(x, screen.w - LABEL_EDGE - size.w)),
    y: Math.max(LABEL_EDGE, Math.min(y, screen.floor - LABEL_EDGE - size.h)),
  });
  const below = at.y + LABEL_GAP;
  const above = at.y - LABEL_GAP - size.h;
  const right = at.x + LABEL_GAP;
  const left = at.x - LABEL_GAP - size.w;
  const first = below + size.h > screen.floor - LABEL_EDGE ? above : below;
  // Near the right edge it flips to the pointer's left, whole, in place of sliding in to touch the edge (a two-line hover is long).
  const overflows = right + size.w > screen.w - LABEL_EDGE;
  const tries = overflows ? [keep(left, first), keep(right, first), keep(left, above), keep(right, above)] : [keep(right, first), keep(left, first), keep(right, above), keep(left, above)];
  for (const box of boxes) tries.push(keep(right, box.y0 - LABEL_EDGE - size.h), keep(box.x1 + LABEL_EDGE, first), keep(box.x0 - LABEL_EDGE - size.w, first), keep(right, box.y1 + LABEL_EDGE));
  const covered = (p: { x: number; y: number }) => boxes.some((box) => p.x < box.x1 && p.x + size.w > box.x0 && p.y < box.y1 && p.y + size.h > box.y0);
  const over = (p: { x: number; y: number }) => at.x >= p.x && at.x <= p.x + size.w && at.y >= p.y && at.y <= p.y + size.h;
  return tries.find((p) => !covered(p) && !over(p)) ?? tries[0];
}

let current: Probe | null = null;
const listeners = new Set<() => void>();

export function probeNow(): Probe | null {
  return current;
}

export function setProbe(next: Probe | null): void {
  if (next === current || (next !== null && current !== null && next.text === current.text && next.x === current.x && next.y === current.y)) return;
  current = next;
  for (const listener of listeners) listener();
}

export function subscribeToProbe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
