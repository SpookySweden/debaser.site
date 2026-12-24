/**
 * LIVING SKY part 8 wired, THE HEART DRAWS IT IN, in a lit galaxy: what `heartgas.ts` moves, held for the heart of the galaxy
 * you are in (it starts already streaming: `heartseed.ts`) and put down as cells. Round the heart there is no still cloud: the
 * near wisps within three gulfs of it are not drawn (`hush`, read by `drawWisps`, which lets them fade as they come to that
 * reach, so none vanishes), and up to 24 of them stream round it in the hot disc's own plane and way, falling in.
 *
 * Pure of the engine: the caller says where a place is seen (`see`: the camera and the hole's bending) and puts each cell down.
 */
import { HEARTGAS, stepHeartGas, type HeartGas, type HeartGasInput } from './heartgas';
import { seedHeart } from './heartseed';
import { gulfOf } from './unlitgas';
import type { Wisps } from './wisps';

export const HEARTVEIL = {
  /** A still wisp fades from whole at this many reaches from the heart to nothing at the reach. */
  hushFrom: 1.15,
  /** A streamer's light: a wisp's own, on top of this (as `drawWisps` has it). */
  floor: 0.45,
  /** Under this light its ink is still coming up from the empty sky's colour (`drawWisps`' FIRST_LIGHT). */
  first: 0.05,
  /** How much fainter the last cell of a run is than its head. */
  tail: 0.55,
} as const;

/** Where the still wisps go quiet (`drawWisps`' `hush`): nothing at `to` from (x, y, z), whole from `from`. */
export type Hush = { x: number; y: number; z: number; to: number; from: number };

export type Veils = {
  wisps: Wisps | null;
  gas: HeartGas | null;
  at: number;
  gasAt: number;
  hush: Hush;
  /** The last picture's: streamers put down, cells put (read by the check). */
  seen: { streams: number; cells: number };
};

export const newVeils = (): Veils => ({ wisps: null, gas: null, at: 0, gasAt: 0, hush: { x: 0, y: 0, z: 0, to: 0, from: 0 }, seen: { streams: 0, cells: 0 } });

export type VeilStep = {
  /** The galaxy's heart: its place and radius (the hole's own, not the drawn disc's). */
  heart: { x: number; y: number; z: number; r: number };
  /** The near wisps of this galaxy, just stepped. */
  wisps: Wisps;
  /** The galaxy's own seed: the same galaxy starts the same way. */
  seed: number;
  /** The hot disc's plane (`grand.ts` GRAND_PLANE), which way its matter goes round: about this, by the right hand. */
  normal: readonly [number, number, number];
  clock: number;
  /** The gas's own time (`gasTime`), if not `clock`. */
  gas?: number;
  still: boolean;
  /** `CARE`'s share. */
  share: number;
};

/** One picture's step: the veils of this heart, seeded already streaming when the galaxy (its wisps) or its heart is new. */
export function stepVeils(v: Veils, input: VeilStep): HeartGas {
  const { heart, wisps, clock, still } = input;
  const gulf = gulfOf(heart.r);
  const reach = HEARTGAS.reach * gulf;
  const fresh = v.gas === null || v.wisps !== wisps || v.hush.x !== heart.x || v.hush.y !== heart.y || v.hush.z !== heart.z;
  const dt = still || fresh ? 0 : Math.max(0, Math.min(0.25, clock - v.at));
  const frame: HeartGasInput = { heart, gulf, normal: input.normal, way: 1, dt, share: input.share, list: wisps.list, ...(input.gas === undefined ? {} : { gas: dt === 0 ? 0 : Math.max(-0.25, Math.min(0.25, input.gas - v.gasAt)) }) };
  v.gas = fresh ? seedHeart(input.seed, frame) : stepHeartGas(v.gas as HeartGas, frame);
  v.wisps = wisps;
  v.at = clock;
  v.gasAt = input.gas ?? clock;
  v.hush.x = heart.x;
  v.hush.y = heart.y;
  v.hush.z = heart.z;
  v.hush.to = reach;
  v.hush.from = reach * HEARTVEIL.hushFrom;
  // (Held still nothing comes in over time: a streamer has its wisp's own light at once.)
  if (still) {
    const g = v.gas;
    for (let k = 0; k < HEARTGAS.most; k += 1) if (g.id[k] >= 0 && g.id[k] < wisps.list.length) g.light[k] = wisps.list[g.id[k]].light;
  }
  return v.gas;
}

/** `a` to `b` by `k` (packed pixels, as the engine's). */
const blend = (a: number, b: number, k: number): number => {
  const t = k < 0 ? 0 : k > 1 ? 1 : k;
  const r = (a & 255) + ((b & 255) - (a & 255)) * t;
  const g = ((a >>> 8) & 255) + (((b >>> 8) & 255) - ((a >>> 8) & 255)) * t;
  const bl = ((a >>> 16) & 255) + (((b >>> 16) & 255) - ((a >>> 16) & 255)) * t;
  return (0xff000000 | (Math.round(bl) << 16) | (Math.round(g) << 8) | Math.round(r)) >>> 0;
};

export type VeilLook = {
  ground: number;
  white: number;
  /** Where a place is seen, in cells, into `out`; false: behind the eye. */
  see: (x: number, y: number, z: number, out: { sx: number; sy: number }) => boolean;
  put: (x: number, y: number, colour: number) => void;
};

const head = { sx: 0, sy: 0 };
const ahead = { sx: 0, sy: 0 };

/** The streamers: each a short run of cells behind it along its way, its wisp's ink turning white-hot toward the disc. */
export function drawVeils(v: Veils, look: VeilLook): void {
  const g = v.gas;
  let [streams, cells] = [0, 0];
  if (g !== null) {
    for (let k = 0; k < HEARTGAS.most; k += 1) {
      const light = g.light[k];
      if (!(light > 0.0005) || g.ink[k] === 0) continue;
      if (!look.see(g.x[k], g.y[k], g.z[k], head)) continue;
      if (!look.see(g.x[k] + g.tx[k] * 10, g.y[k] + g.ty[k] * 10, g.z[k] + g.tz[k] * 10, ahead)) continue;
      const ux = ahead.sx - head.sx;
      const uy = ahead.sy - head.sy;
      const l = Math.hypot(ux, uy) || 1;
      const n = Math.max(1, Math.round(g.run[k]));
      const ink = blend(g.ink[k] >>> 0, look.white, g.heat[k]);
      const up = Math.min(1, light / HEARTVEIL.first);
      const level = Math.min(1, (HEARTVEIL.floor + light + 0.4 * g.heat[k]) * up);
      streams += 1;
      for (let c = 0; c < n; c += 1) {
        look.put(Math.round(head.sx - 0.5 - (ux / l) * c), Math.round(head.sy - 0.5 - (uy / l) * c), blend(look.ground, ink, level * (1 - HEARTVEIL.tail * (c / Math.max(1, n - 1)))));
        cells += 1;
      }
    }
  }
  v.seen.streams = streams;
  v.seen.cells = cells;
}
