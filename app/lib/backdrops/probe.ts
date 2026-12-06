/**
 * The hover label's words (CYCLICAL OMEGA, SPEC-starfield-3 push 1): what the background says is under the pointer once it has
 * rested half a second (`Engine.probe`), and where the pointer is, in page pixels. Cleared the moment the pointer moves. The
 * background's hookup (`../../components/backdrops/CanvasBackdrop.tsx`) writes it; the label (`CyclicalLabel.tsx`) reads it.
 */
export type Probe = { text: string; x: number; y: number };

/** How long the pointer rests before the background is asked. */
export const PROBE_REST_MS = 500;

/**
 * The pointer's rest, as the hookup follows it each step: `see(at, time)` with the real pointer (null while it is away or
 * held down) says what to do now: `clear` the label (it moved, or went), `ask` the background once (it has rested
 * `PROBE_REST_MS` in one place), or nothing. `asking` numbers the questions, so an answer for a place left behind is dropped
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
  let asked = false;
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
        asked = false;
        return moved ? 'clear' : null;
      }
      if (asked || time - at.from < PROBE_REST_MS) return null;
      asked = true;
      asking += 1;
      return 'ask';
    },
    fresh: (id) => id === asking,
    later() {
      asked = false;
    },
    get asking() {
      return asking;
    },
    get at() {
      return at === null ? null : { x: at.x, y: at.y };
    },
  };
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
