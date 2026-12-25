/*
 * T7 SPEED: a view at rest. The globe's costly samples (the rays, the land under each, its light, its clouds) are taken for
 * the view as it was at one moment, a share of the rows a frame over a few frames, in a set of their own, and the set is
 * drawn once it is whole (globe.ts). What moves in a view at rest is the sun, the clouds and (from out in space) the land
 * turning, all slower than a cell in that time, so the picture is the same and a frame costs far less. The first frame that
 * moves is sampled whole again. Only frames a moment apart count (the engine's own): anything else is drawn whole.
 */
import { SAME_FOR_ALL } from '../same-for-all';
import type { GlobeView, TerrainState } from './globe';

export type Rest = {
  /** Whose samples: the world as dressed (globe.ts Seen) and the canvas's size. */
  seen: object;
  width: number;
  height: number;
  /** The view the set being taken is of, and the view of the frame before this one. */
  view: GlobeView;
  last: GlobeView;
  /** Frames still so far; the share of the set taken this frame (-1 none yet), and how many shares it has. */
  still: number;
  phase: number;
  of: number;
  /** The frames left of a fast move (0 not one): the big screens' samples a little farther apart meanwhile (globe.ts). */
  fast: number;
  /** TURNS T5: the world's north axis on the screen (its frame's second row) last frame and in the set's view, or null. */
  axis: number[] | null;
  setAxis: number[] | null;
};

/**
 * TURNS T5 (EDIT, live): how far the world's own axis moved between two frames, in cells. Its own turning leaves the axis
 * be, so a still world at rest stays at rest; an AXIS dragged (or the facing turned) is a move, and the frame is drawn
 * whole, never a set taken at one lean and drawn at another.
 */
const axisOf = (v: GlobeView): number[] | null => (v.frame === undefined ? null : [v.frame[3], v.frame[4], v.frame[5]]);
const leaned = (a: number[] | null, b: number[] | null, r: number): number =>
  a === null || b === null ? (a === b ? 0 : Infinity) : Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) * r;

/** The most frames a set is taken over, and how far (in cells) the land may move under the view meanwhile. */
export const REST_FRAMES = 4;
const REST_CELLS = 1.2;
/** Moving: more than this many cells in a frame, or from the view the set is of. */
const STILL_FRAME = 0.12;
const STILL_SET = 0.5;
/** ...and through the terrain's camera, where a slow easing moves a cell only every few frames anyway. */
const SLOW_FRAME = 0.3;
const SLOW_SET = 2.2;
/** A fast move: more than this many cells a frame, and for so many frames after. */
const FAST = 0.3;
const FAST_FOR = 8;
/** Frames further apart than this (seconds of the clock) are not one picture going on. */
const REST_GAP = 0.1;

/** Whether a view's ground is drawn by two suns: a second one with next to no light yet is none. */
export const twoLit = (second: GlobeView['second']): boolean => second !== undefined && second.lit2 > 0.002;

/** How far apart two views put the same ground on the screen, in cells, about (the sun's and the land's own turning left out). */
export function apart(a: GlobeView, b: GlobeView): number {
  const p = a.camera;
  const q = b.camera;
  if ((p === undefined) !== (q === undefined) || (a.weather === null) !== (b.weather === null) || a.manmade !== b.manmade || a.fog !== b.fog || a.fovHalf !== b.fovHalf) return Infinity;
  const sun = Math.abs(a.lx - b.lx) + Math.abs(a.ly - b.ly) + Math.abs(a.lz - b.lz) + (p === undefined ? 0 : Math.abs(Math.sin((a.spin - b.spin) / 2)));
  const [s, t] = [a.second, b.second];
  const other = s === undefined || t === undefined ? (s === t ? 0 : Infinity) : Math.abs(s.x - t.x) + Math.abs(s.y - t.y) + Math.abs(s.z - t.z) + Math.abs(s.lit1 - t.lit1) + Math.abs(s.lit2 - t.lit2);
  // (Its light coming or going: samples taken by one sun have nothing of a second's in them.)
  if (sun > 0.06 || other > 0.06 || twoLit(s) !== twoLit(t)) return Infinity;
  const disc = Math.abs(a.cx - b.cx) + Math.abs(a.cy - b.cy) + Math.abs(a.r - b.r);
  if (p === undefined || q === undefined) return disc + (a.away === b.away ? 0 : Math.abs(1 / a.away - 1 / b.away) * a.r) + Math.abs(a.tilt - b.tilt) * a.r;
  const focal = a.r / Math.tan(a.fovHalf ?? 0.5);
  const high = Math.max(1e-5, (Math.hypot(p.px, p.py, p.pz) - 1) * 0.6);
  const gone = Math.hypot(p.px - q.px, p.py - q.py, p.pz - q.pz) / high;
  const turned = Math.hypot(p.fx - q.fx, p.fy - q.fy, p.fz - q.fz) + Math.hypot(p.rx - q.rx, p.ry - q.ry, p.rz - q.rz);
  return disc + (gone + turned) * focal;
}

// (Its turn too: that is read off the list of bodies drawn, where another body stands as soon as one more is in view.)
const held = (v: GlobeView): GlobeView => ({ ...v, ...(v.frame === undefined ? {} : { frame: Float64Array.from(v.frame) }), ...(v.camera === undefined ? {} : { camera: { ...v.camera } }), ...(v.weather === null ? {} : { weather: { ...v.weather } }) });

/**
 * SAME FOR ALL: how many frames a set begun now is taken longer, so that the next begins at the clock's own mark (every REST_FRAMES of its frames), as everybody's does:
 * begun wherever one came to rest, two people's clouds were up to three frames apart. `gap`: seconds since the frame before.
 */
function lateBy(clock: number, gap: number): number {
  if (!SAME_FOR_ALL.on) return 0;
  const frame = Math.max(1, Math.round(gap * 60));
  const over = Math.round(clock * 60) % (REST_FRAMES * frame);
  return over % frame !== 0 ? 0 : (REST_FRAMES - over / frame) % REST_FRAMES;
}

/** This frame at rest: the share of the set to take (`ts.rest`'s phase of its `of`, for its view), or null for a frame to draw whole. `mine`: the samples kept are this state's. */
export function restStep(ts: TerrainState, seen: object, v: GlobeView, width: number, height: number, mine: boolean): Rest | null {
  const r = ts.rest;
  const gap = r === undefined ? 0 : v.clock - r.last.clock;
  const same = r !== undefined && r.seen === seen && r.width === width && r.height === height && gap > 0 && gap <= REST_GAP;
  const axis = axisOf(v);
  const moved = same ? apart(r.last, v) + leaned(r.axis, axis, v.r) : Infinity;
  if (!same || moved > (v.camera === undefined ? STILL_FRAME : SLOW_FRAME) || apart(r.view, v) + leaned(r.setAxis, axis, v.r) > (v.camera === undefined ? STILL_SET : SLOW_SET)) {
    const view = held(v);
    ts.rest = { seen, width, height, view, last: view, still: 0, phase: -1, of: 1, fast: !same ? 0 : moved > FAST ? FAST_FOR : Math.max(0, r.fast - 1), axis, setAxis: axis };
    return null;
  }
  r.fast = 0;
  const turn = v.camera === undefined ? Math.abs(v.spin - r.last.spin) * v.r : 0;
  const late = lateBy(v.clock, gap);
  r.last = held(v);
  r.axis = axis;
  r.still += 1;
  // (Another's samples in hand: whole.)
  if (!mine || r.phase < 0 || r.phase + 1 >= r.of) {
    const of = v.camera !== undefined ? REST_FRAMES : Math.min(REST_FRAMES, Math.floor(REST_CELLS / Math.max(1e-6, turn)));
    if (r.still < 3 || of < 2 || !mine) {
      r.view = r.last;
      r.setAxis = axis;
      r.phase = -1;
      return null;
    }
    // (Where the disc lies to the cell stays as it was: the set drawn and the one taken are laid on the same cells.)
    r.view = { ...r.last, cx: r.view.cx, cy: r.view.cy, r: r.view.r };
    r.setAxis = axis;
    r.phase = 0;
    r.of = of === REST_FRAMES ? of + late : of;
  } else r.phase += 1;
  return r;
}
