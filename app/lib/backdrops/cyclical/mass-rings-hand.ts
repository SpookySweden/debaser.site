import { DRAWN, MASS } from './drawing-in';
<<<<<<< HEAD
import { gatherBand, layFalls, planBand, rowsOf, type BandPlan } from './mass-band';
import { greatDisc, layLineOf, nowOf, onesOf, type MassView } from './mass-holes';
import { CLIP, DOTS, HEATED, LATER, ONE_HOLE } from './one-hole';
import { fallingAt, ringOf } from './one-hole-map';
import { advance, makeCycle, stateAt, type Cycle, type CycleOptions, type HolePlaces, type RailState } from './rails';
=======
import { greatDisc, layLineOf, nowOf, onesOf, type MassView } from './mass-holes';
import { CLIP, DOTS, HEATED, LATER, ONE_HOLE } from './one-hole';
import { ringOf } from './one-hole-map';
import { makeCycle, type Cycle, type CycleOptions, type HolePlaces } from './rails';
>>>>>>> origin/main

/**
 * What the second helper thread of the ending does (`mass-rings.worker.ts`), and what is said to it and back: ONE BLACK HOLE's rings on one picture of THE DRAWING OUT, worked out by the same law and the same lines as the picture has. The
 * map's cycle it makes itself, from the numbers the map's own was made from (`makeCycle`: the same on every machine), so nothing large is handed over; `mark` says whether it came out the same. By itself: a file the worker loads must
 * never lead to one that starts a worker.
 */
export type RingsAsked = {
  readonly id: number;
  /** The cycle: which, how it is made, by which laws, and what it must come to (`markOf`). */
  readonly u: number; readonly n: number; readonly made: CycleOptions; readonly laws: { readonly mass: typeof MASS; readonly drawn: typeof DRAWN }; readonly mark: number;
  /** The picture: its moment, its window, how the map lies in it; what a hole's disc goes by (`greatDisc`); how big a galaxy is drawn. */
  readonly f: number; readonly w: number; readonly h: number; readonly view: MassView; readonly zoom: number; readonly minutes: number; readonly ground: number; readonly cells: number; readonly apart: number; readonly size: number;
  /** The run of heat as this view has it (`HEATED`). */
  readonly heats: Uint32Array;
  /** Galaxies that are one with another now. */
  readonly one: Int32Array;
};
/** Each ring's dots, one ring after another as they were laid into `DOTS`: `of` has three numbers a ring: which body, from which dot, how many. `of` null: it could not. The galaxies' own colours are the picture's: `code`, `heat` and `share` say what an ink that is left open is made of (`LATER`). */
<<<<<<< HEAD
export type RingsMade = { readonly id: number; /** The band before the edge at that moment (`mass-band.ts`). */ readonly band: BandPlan | null; readonly of: Int32Array | null; readonly x: Float64Array; readonly y: Float64Array; readonly z: Float32Array; readonly light: Float32Array; readonly ink: Uint32Array; readonly code: Uint32Array; readonly heat: Uint8Array; readonly share: Float64Array };
=======
export type RingsMade = { readonly id: number; readonly of: Int32Array | null; readonly x: Float64Array; readonly y: Float64Array; readonly z: Float32Array; readonly light: Float32Array; readonly ink: Uint32Array; readonly code: Uint32Array; readonly heat: Uint8Array; readonly share: Float64Array };
>>>>>>> origin/main

const MARKS = new WeakMap<Cycle, number>();
/** A cycle in one number: two that were not made alike do not come to the same. */
export function markOf(cycle: Cycle & HolePlaces): number {
  let mark = MARKS.get(cycle);
  if (mark !== undefined) return mark;
  const bits = (list: Float32Array): Uint32Array => new Uint32Array(list.buffer, list.byteOffset, list.length);
  mark = 0x811c9dc5;
  for (const list of [bits(Float32Array.from(cycle.swallow)), bits(Float32Array.from(cycle.hx)), bits(Float32Array.from(cycle.hy)), Uint32Array.from(cycle.owner), Uint32Array.from(cycle.by)]) for (let i = 0; i < list.length; i += 1) mark = Math.imul(mark ^ list[i], 0x01000193);
  MARKS.set(cycle, (mark >>>= 0));
  return mark;
}

export function ringsHand(): (asked: RingsAsked) => RingsMade {
  let key = '';
  let cycle: (Cycle & HolePlaces) | null = null;
<<<<<<< HEAD
  let rails: RailState | null = null;
  return (asked) => {
    const { id, u, n, made, laws, mark, f, w, h, view } = asked;
    const none = (): RingsMade => ({ id, band: null, of: null, x: new Float64Array(0), y: new Float64Array(0), z: new Float32Array(0), light: new Float32Array(0), ink: new Uint32Array(0), code: new Uint32Array(0), heat: new Uint8Array(0), share: new Float64Array(0) });
=======
  return (asked) => {
    const { id, u, n, made, laws, mark, f, w, h, view } = asked;
    const none = (): RingsMade => ({ id, of: null, x: new Float64Array(0), y: new Float64Array(0), z: new Float32Array(0), light: new Float32Array(0), ink: new Uint32Array(0), code: new Uint32Array(0), heat: new Uint8Array(0), share: new Float64Array(0) });
>>>>>>> origin/main
    const by = JSON.stringify([u, n, made, laws]);
    if (by !== key || cycle === null) {
      Object.assign(MASS, laws.mass);
      Object.assign(DRAWN, laws.drawn);
      ONE_HOLE.on = true;
      cycle = makeCycle(u, n, made);
<<<<<<< HEAD
      rails = null;
=======
>>>>>>> origin/main
      key = by;
    }
    if (markOf(cycle) !== mark) return none();
    const now = nowOf(cycle, f, w, view);
    const one = new Set(asked.one);
    const ones = onesOf(cycle, now, w, h, {
      w, h, f, minutes: asked.minutes, ground: asked.ground, s: now.s, flat: null, cell: (x, y) => ({ x, y }), disc: (mass, grown) => greatDisc(f, mass, grown, asked.cells, h, asked.apart), grown: null,
      ink: () => 0, size: () => asked.size, one: (i) => one.has(i), ws: 0, hs: 0,
    }, asked.zoom);
    layLineOf(now, h, ones.darks, ones.marks);
    // (All of them in one long list: `ringOf` lays on from where the last one ended.)
    DOTS.n = 0;
    Object.assign(CLIP, { w, h });
    HEATED.now = asked.heats;
    Object.assign(LATER, { on: true, code: [], heat: [], share: [] });
    const of: number[] = [];
    for (const shown of ones.shown) {
      const from = DOTS.n;
      for (const ring of shown.rings) ringOf(cycle, ones.ask, ring);
      of.push(shown.id, from, DOTS.n - from);
    }
    CLIP.w = 0;
    LATER.on = false;
    const all = DOTS.n;
<<<<<<< HEAD
    const rings = { id, of: Int32Array.from(of), x: DOTS.x.slice(0, all), y: DOTS.y.slice(0, all), z: DOTS.z.slice(0, all), light: DOTS.light.slice(0, all), ink: DOTS.ink.slice(0, all), code: Uint32Array.from(LATER.code), heat: Uint8Array.from(LATER.heat), share: Float64Array.from(LATER.share) };
    // (Before the edge draws near there is none.)
    if (!(now.wide > 0)) return { ...rings, band: null };
    // The band: where every galaxy is at that moment, by the map's own law. (Its goo isn't needed: as little of that as can be asked for.)
    rails = rails === null ? stateAt(cycle, f) : advance(cycle, rails, f, { part: 0, parts: 64 });
    layFalls(now.t);
    gatherBand(cycle, rails, now, w, h, rowsOf(now, h), { one: (i) => one.has(i), off: () => null, own: false }, fallingAt(cycle, f), true, null);
    const band = planBand(cycle, rails.friction, now, w, h, asked.zoom);
    return { ...rings, band };
=======
    return { id, of: Int32Array.from(of), x: DOTS.x.slice(0, all), y: DOTS.y.slice(0, all), z: DOTS.z.slice(0, all), light: DOTS.light.slice(0, all), ink: DOTS.ink.slice(0, all), code: Uint32Array.from(LATER.code), heat: Uint8Array.from(LATER.heat), share: Float64Array.from(LATER.share) };
>>>>>>> origin/main
  };
}
