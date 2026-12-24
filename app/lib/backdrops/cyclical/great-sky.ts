import { mix, type Palette, dye } from '../engine';
import { SEEING } from '../seeing/layers';
import { ease, STILL_FROM } from './cycle';
import { WIDTH } from './cosmology';
import { drawnIn, edgeDateAt, GREAT, slidAt, slideOf } from './drawing-in';
import { LAG, LAST_SWALLOW, webPlaceAt, type Cycle, type HolePlaces } from './rails';

/**
 * THE DARK FROM ONE SIDE, from inside a galaxy (docs/lanes/great-horizon-film/BRIEF.md, B; its switch: `drawing-in.ts` `GREAT`): what the far galaxies of a sky
 * do as the edge comes. They creep towards the way it comes from; straight along it is a patch with none, which widens until the edge has passed the galaxy you
 * are in and no more; those just outside it are redder and bent into short arcs along its rim; after that all the rest thin out evenly. The galaxy itself
 * stays (`fate.ts` `fateAt`). Pure: a direction in, a direction out. Off, nothing here is asked.
 */
export const GREAT_SKY = {
  /** Half of the patch at its widest, and the rim outside it, in degrees; over how many of them a galaxy goes at the patch's very edge. */
  half: 42, rim: 6, goes: 1.5,
  /** How far one straight to the side has crept by the end, in degrees. */
  creep: 20,
  /** The long middle: those within `warm` degrees of the way are one step warmer from this share of the cycle to the turn. */
  warm: 60, warmFrom: 0.25,
  /** How many of the ramp's steps redder the rim is; what one step is of the way to red, for an ink that has no ramp. */
  redder: 3, step: 0.08,
};
type Vec = { readonly x: number; readonly y: number; readonly z: number };
/** Where a far galaxy stands now: its direction, how much of it shows (0 to 1), how many steps redder it is, and on the rim the way along it (one long). */
export type Moved = { x: number; y: number; z: number; shown: number; red: number; rim: Vec | null };
export type GreatSky = { half: number; move: (g: Vec, luck: number) => Moved | null; ink: (ink: number, red: number) => number };

/** When the edge is at a galaxy's end place, whichever way that galaxy itself is taken. */
export function edgeAtDot(cycle: Cycle & HolePlaces, dot: number): number {
  const end = webPlaceAt(cycle, cycle.matter.qx[dot], cycle.matter.qy[dot], STILL_FROM - LAG);
  return edgeDateAt(drawnIn(cycle).coast, end.x, end.y);
}
/** Half of the patch at `f`, in degrees, for a galaxy the edge is at on `date`. */
export const patchAt = (f: number, date: number): number => (f <= WIDTH.turn ? 0 : GREAT_SKY.half * ease(Math.min(1, (f - WIDTH.turn) / (date - WIDTH.turn))));

const DEGREE = Math.PI / 180;
/** The sky's rule at `f`, seen from a galaxy the edge is at on `date`, `way` the direction it comes from; null: every far galaxy is where it always was. */
export function greatSky(cycle: Cycle, way: Vec | null, date: number, f: number, palette: Palette): GreatSky | null {
  if (!GREAT.on || way === null || !(f >= GREAT_SKY.warmFrom) || f >= STILL_FROM) return null;
  const turned = slideOf(cycle, f) !== null;
  if (!turned && f > WIDTH.turn) return null;
  const half = patchAt(f, date);
  const creep = turned ? GREAT_SKY.creep * slidAt(f) ** GREAT.driftPower : 0;
  const left = f <= date ? 1 : Math.max(0, (LAST_SWALLOW - f) / Math.max(1e-6, LAST_SWALLOW - date));
  const red = dye(palette, 'deep-red');
  return {
    half,
    // (NATURAL is light as the eye has it, and light reddens; GASES, HEAT and WEIGHT mean something else by their colours.)
    ink: (ink, steps) => (steps === 0 || (SEEING.layer !== 'off' && SEEING.layer !== 'natural') ? ink : mix(ink, red, steps * GREAT_SKY.step)),
    move: (g, luck) => {
      const c = Math.max(-1, Math.min(1, g.x * way.x + g.y * way.y + g.z * way.z));
      const a = Math.acos(c) / DEGREE;
      if (!turned) return { x: g.x, y: g.y, z: g.z, shown: 1, red: a < GREAT_SKY.warm ? 1 : 0, rim: null };
      // (Thinned evenly, each in its own turn and each going softly.)
      const stays = Math.min(1, Math.max(0, (left * 1.1 - luck) * 10));
      const s = Math.sin(a * DEGREE);
      const to = Math.max(0, a - creep * s);
      const shown = stays * Math.min(1, Math.max(0, (to - half) / GREAT_SKY.goes));
      if (shown <= 0) return null;
      if (s < 1e-6) return { x: g.x, y: g.y, z: g.z, shown, red: 0, rim: null };
      // Square to the way, towards this one: it is turned in the plane of the two.
      const [ox, oy, oz] = [(g.x - way.x * c) / s, (g.y - way.y * c) / s, (g.z - way.z * c) / s];
      const [tc, ts] = [Math.cos(to * DEGREE), Math.sin(to * DEGREE)];
      const near = to < half + GREAT_SKY.rim;
      return {
        x: way.x * tc + ox * ts, y: way.y * tc + oy * ts, z: way.z * tc + oz * ts, shown,
        red: near ? GREAT_SKY.redder : 0,
        rim: near ? { x: way.y * oz - way.z * oy, y: way.z * ox - way.x * oz, z: way.x * oy - way.y * ox } : null,
      };
    },
  };
}
