/**
 * THE DISC's shape (docs/disc.md): where the record lies on the screen, near and far. Pure, so a check can hold it.
 *
 * There is one record and two distances. On the deck (`o` = 0) it lies in the lower part of the screen, wider than the
 * screen, its label whole. Open (`o` = 1) the same record is so near that its rim has run off the screen at the top and its
 * label under the foot: only the page that lies on its grooves is left in sight. In between, the centre and the size both move in proportion to
 * `o`, which is a plain enlargement about one still point, so any point of the record can be held under a finger.
 *
 * Angles are in radians, clockwise on the screen, 0 to the right. Lengths are CSS pixels.
 */
export type DiscLayout = {
  w: number;
  h: number;
  /** Held sideways: the record lies at the right and the chosen name stands at its left. */
  sideways: boolean;
  /** The deck's record: centre, radius, label radius. */
  cx: number;
  cy: number;
  R: number;
  hub: number;
  /** Which way the chosen notch points from the centre on the deck: up, or left when sideways. */
  up: number;
  /** Open: the centre (far under the foot), how many times nearer, and the label's radius there. */
  ox: number;
  oy: number;
  near: number;
  dial: number;
  /** The phone's own bars. */
  safeTop: number;
  safeBottom: number;
  /** The open page's title line, under the phone's top bar. */
  head: number;
  /** The room the chosen name may take. */
  nameWidth: number;
  nameHeight: number;
};

export const MODULE_STEP = Math.PI / 4;
/** One notch of the small dial: at the page's far end this is about the width of the screen. */
export const PART_STEP = (24 * Math.PI) / 180;

/** Open, the label's edge lies this far under the foot of the screen. */
const LABEL_BELOW = 8;

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

export function discLayout(w: number, h: number, safeTop = 0, safeBottom = 0): DiscLayout {
  const sideways = w > h && h < 560;
  const R = sideways ? clamp(h * 0.62, 120, 320) : Math.min(w * 0.645, h * 0.4);
  const hub = R * 0.27;
  const cx = sideways ? w - R * 0.72 : w / 2;
  const cy = sideways ? h / 2 : h - safeBottom - Math.max(hub + 44, h * 0.22);
  const dial = clamp(w * 0.78, 250, 420);
  const ox = w / 2;
  const oy = h + LABEL_BELOW + dial;
  // Never so far that a corner of the screen shows the rim.
  const corner = Math.hypot(w / 2, oy);
  const near = Math.max(dial / hub, (corner * 1.02) / R);
  return {
    w,
    h,
    sideways,
    cx,
    cy,
    R,
    hub: dial / near,
    up: sideways ? -Math.PI : -Math.PI / 2,
    ox,
    oy,
    near,
    dial,
    safeTop,
    safeBottom,
    head: 60,
    nameWidth: sideways ? cx - R - 36 : w - 32,
    nameHeight: sideways ? h * 0.3 : clamp(h * 0.13, 56, 128),
  };
}

/** The record at `o`: its centre and how many times nearer than the deck. */
export function discAt(layout: DiscLayout, o: number): { x: number; y: number; z: number } {
  return {
    x: layout.cx + (layout.ox - layout.cx) * o,
    y: layout.cy + (layout.oy - layout.cy) * o,
    z: 1 + (layout.near - 1) * o,
  };
}

/**
 * How many pixels up or down a finger that took hold at height `y` moves for the whole way from deck to page, so the spot
 * it holds stays under it. Close to the still point the record hardly moves however near it comes: there the finger gets a
 * fair pull instead, upwards opening.
 */
export function zoomTravel(layout: DiscLayout, o: number, y: number): number {
  const travel = gluedTravel(layout, o, y);
  const least = layout.h * 0.4;
  if (Math.abs(travel) >= least) return travel;
  return travel > least * 0.5 ? least : -least;
}

function gluedTravel(layout: DiscLayout, o: number, y: number): number {
  const at = discAt(layout, o);
  return layout.oy - layout.cy + ((layout.near - 1) * (y - at.y)) / at.z;
}

/** The same for a hand on an open place: down always brings the record, the place's head staying under the finger that holds it. */
export function pullTravel(layout: DiscLayout, o: number, y: number): number {
  const travel = gluedTravel(layout, o, y);
  return travel < layout.h * -0.25 ? travel : layout.h * -0.4;
}

/** The turn from `from` to `to` by the short way round. */
export function shortTurn(from: number, to: number): number {
  const full = Math.PI * 2;
  return ((((to - from) % full) + full * 1.5) % full) - Math.PI;
}
