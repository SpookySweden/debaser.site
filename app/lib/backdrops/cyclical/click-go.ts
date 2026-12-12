/**
 * MAP INTUITIVE N2, CLICK A GALAXY TO GO TO IT (Luke, 2026-12-12: "Build all five"; idea 2 as described: "A quick click
 * glides the map until the galaxy is in the middle and its shape can be seen. A second click, or the wheel, goes in. Press
 * and hold still burns it or drops a hole."). What a press on a galaxy of the web means, kept here; `sim.ts` and `dive.ts`
 * only hook it up.
 *
 * - A press on a galaxy waits `GO.quick` ms before it acts as POINTER's press (FRICTION burns, BLACK HOLE drops one): let go
 *   sooner, within `GO.still` cells, and it was a click. A drag is a drag, as before.
 * - A click glides the map until that galaxy is in the middle, at least `GO.zoom` close (its shape shows); a click on it
 *   again (or where the first was) goes in, as the + key does from there. The wheel rolled where the click was goes in too.
 * - Any roll or key of the user's (`zoomAbout`) takes over from the glide.
 *
 * Pure: the clock's time comes in from the caller.
 */

export const GO = {
  /** How long (ms) a press may last and still be a click. */
  quick: 250,
  /** How far (cells) the pointer may move from the click and still mean that click's galaxy (the drag's own `GRIP.click`). */
  still: 2,
  /** The least zoom a glide ends at: a galaxy's shape shows from about 16 (the halo's widest). */
  zoom: 18,
  /** On (checks turn it off to compare with the old press). */
  on: true,
};

/** A press on a galaxy, not yet a click or a hold. */
type Pending = { at: number; x: number; y: number; dot: number; acted: boolean };
type Go = {
  pending: Pending | null;
  /** The galaxy a click sent the map to (-1: none), and where that click was. */
  to: number;
  px: number;
  py: number;
  /** Gliding to it now; going in to it now (a second click). */
  gliding: boolean;
  inward: boolean;
};

const GOES = new WeakMap<object, Go>();

/** The click state of a cosmos (its `root`). */
export function goOf(root: object): Go {
  let go = GOES.get(root);
  if (go === undefined) {
    go = { pending: null, to: -1, px: 0, py: 0, gliding: false, inward: false };
    GOES.set(root, go);
  }
  return go;
}

/**
 * The galaxy a press at (x, y) is on: the one pointed at (`dot`), else the galaxy the last click sent the map to when this
 * press is where that click was (it has glided away from under the pointer). -1: none, the press acts at once.
 */
export function pressedDot(root: object, x: number, y: number, dot: number): number {
  if (!GO.on) return -1;
  if (dot >= 0) return dot;
  const go = goOf(root);
  return go.to >= 0 && Math.hypot(x - go.px, y - go.py) <= GO.still ? go.to : -1;
}

/** A press on galaxy `dot` begins: nothing happens yet. */
export function goPress(root: object, now: number, x: number, y: number, dot: number): void {
  goOf(root).pending = { at: now, x, y, dot, acted: false };
}

/**
 * Each step while pressed: 'wait' while it may still be a click (no burning, no hole yet), 'due' once, the step it became a
 * hold (POINTER's press happens then), else null (as before: no press on a galaxy, or held past the wait).
 */
export function goHeld(root: object, now: number, far: number): 'wait' | 'due' | null {
  const p = goOf(root).pending;
  if (p === null || p.acted) return null;
  if (far > GO.still) {
    p.acted = true;
    return null;
  }
  if (now - p.at < GO.quick) return 'wait';
  p.acted = true;
  return 'due';
}

/**
 * The press let go, `far` cells from where it began: a click sends the map to its galaxy ('glide'), or, on the galaxy the
 * last click sent it to, in ('in'); else null.
 */
export function goRelease(root: object, now: number, far: number): 'glide' | 'in' | null {
  const go = goOf(root);
  const p = go.pending;
  go.pending = null;
  if (p === null || p.acted || far > GO.still || now - p.at >= GO.quick) return null;
  if (p.dot === go.to) {
    go.inward = true;
    go.gliding = false;
    return 'in';
  }
  go.to = p.dot;
  go.px = p.x;
  go.py = p.y;
  go.gliding = true;
  go.inward = false;
  return 'glide';
}

/** A roll or key of the user's takes over: no glide, no going in (the click's galaxy is still meant where it was). */
export function stopGo(root: object): void {
  const go = goOf(root);
  go.gliding = false;
  go.inward = false;
}

/** All of it forgotten (a dive, a move of the web by hand, home). */
export function forgetGo(root: object): void {
  const go = goOf(root);
  go.pending = null;
  go.to = -1;
  go.gliding = false;
  go.inward = false;
}

/** In to the clicked galaxy (a roll where the click was). */
export function goIn(root: object): void {
  const go = goOf(root);
  if (go.to < 0) return;
  go.inward = true;
  go.gliding = false;
}

/** Whether the map is on its way in to a clicked galaxy (`dive.ts` dives once it is drawn as far in as it goes). */
export const goingIn = (root: object): boolean => goOf(root).inward;

/** The galaxy the map is gliding or going to (-1: none). */
export const goingTo = (root: object): number => {
  const go = goOf(root);
  return go.gliding || go.inward ? go.to : -1;
};

/** The galaxy the last click chose, until the map is moved by hand, dived or sent home (-1: none): it keeps the bracket, so a second click or a roll is seen to mean it. */
export const clickedTo = (root: object): number => goOf(root).to;

/** Whether a roll at the pointer means the clicked galaxy (the pointer still where the click was). */
export function wheelMeansGo(root: object, pointer: { x: number; y: number } | null): boolean {
  if (!GO.on || pointer === null) return false;
  const go = goOf(root);
  return go.to >= 0 && Math.hypot(pointer.x - go.px, pointer.y - go.py) <= GO.still;
}
