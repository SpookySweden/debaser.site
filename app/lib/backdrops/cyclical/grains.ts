import { seeded } from '../starfieldplus/universe';
import { RADIUS, type Kind } from './layout';

/**
 * OMEGA-STRUCTURE GALAXY-VIEW V1 GRAINS (the design: `GALAXY-VIEW.md`): the stars a galaxy shows from OUTSIDE. A galaxy's picture
 * from far off is its 96 to 320 systems, one cell each: no brightness makes that draw arms. The grains are the galaxy's other
 * suns: thousands of faint single cells, seeded, never visitable, drawn only from outside, in the galaxy's own units (the same
 * frame as `layout.ts`'s systems: the heart at the origin). PORTABLE: pure, seeded, no clock, no browser, no `Math.random`.
 *
 * Any first part of the list is an even sample of the whole (the far view thins to the first few as the oval shrinks): the
 * grain's kind of place (bulge, arm, between) and its light are dealt by a low-discrepancy sequence, not at random, so a tenth
 * of the grains holds the whole's shares to a point or two.
 */

/** How many grains a kind has (HOME is a spiral's). */
export const GRAIN_COUNT: Record<Kind, number> = { dwarf: 3000, spiral: 9000, giant: 12000 };
/** How much of its ink a grain shows: 60% the first, 30% the second, 10% the third. */
export const GRAIN_LIGHT: readonly number[] = [0.28, 0.5, 0.85];
/** Nothing nearer the heart than this many of its radii (the dark round a heart stays dark). */
export const HEART_CLEAR = 3;

/** The grains thin out to nothing over this last part of the way out; a dwarf's edge comes and goes by `RAGGED` of its size as you go round it. */
export const THIN = 0.3;
const RAGGED = 0.45;

/** A galaxy's grains, as parallel arrays (15 bytes a grain). `x`, `y`, `z`: the galaxy's units, the heart at the origin. */
export type Grains = {
  readonly n: number;
  readonly x: Float32Array;
  readonly y: Float32Array;
  readonly z: Float32Array;
  /** The sun's heat, 0 (red) to 255 (blue-white): `sunColour`'s own scale (heat 0 to 1). */
  readonly heat: Uint8Array;
  /** 0 to 255: the grain's distance from the middle over the galaxy's radius (the wave reads it). */
  readonly rank: Uint8Array;
  /** An index into `GRAIN_LIGHT`: how much of its ink the grain shows. */
  readonly light: Uint8Array;
};

const PHI = 0.6180339887498949;
const PLASTIC = 0.7548776662466927;
const TAN = Math.tan((18 * Math.PI) / 180);
const frac = (v: number): number => v - Math.floor(v);

/** The wave: how far out it has come (0 to 1) when the wheel is `p` of the way out: 0 below 0.2, 1 from 0.55. */
export function waveOut(p: number): number {
  return Math.max(0, Math.min(1, (p - 0.2) / 0.35));
}

/** How much of a grain is shown (0 to 1) when the wave is at `out`: it shows once `out` passes 0.85 x its rank, fading in over 0.15. */
export function waveShows(out: number, rank: number): number {
  return Math.max(0, Math.min(1, (out - 0.85 * rank) / 0.15));
}

/**
 * Galaxy `seed`'s grains. `radius`: the shape's radius as built (`layout.ts`'s `radius`, grown a little where the count did not
 * fit); `heartR` the heart's radius (0: none, a dwarf's).
 */
export function makeGrains(kind: Kind, seed: number, radius: number, heartR: number): Grains {
  const n = GRAIN_COUNT[kind];
  const random = seeded((seed ^ 0x6b43a9b5) >>> 0);
  const normal = (): number => {
    const u = Math.max(1e-9, random());
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(random() * Math.PI * 2);
  };
  const ball = (): [number, number, number] => {
    const z = random() * 2 - 1;
    const turn = random() * Math.PI * 2;
    const r = Math.sqrt(1 - z * z);
    return [r * Math.cos(turn), z, r * Math.sin(turn)];
  };
  /** Whether a grain this share of the way out (0 to 1) is kept: all of them, until the last `THIN` (an arm's a little longer, or it would look cut short). */
  const kept = (out: number, arm = false): boolean => {
    const t = (1 - out) / THIN;
    return t >= 1 || (t > 0 && random() < (arm ? t : t * Math.sqrt(t)));
  };
  const g = radius / RADIUS[kind];
  const clear = HEART_CLEAR * heartR;
  // A dwarf's clumps are `layout.ts`'s own: its first draws, from the layout's seed.
  const clumps = ((): Array<[number, number]> => {
    if (kind !== 'dwarf') return [];
    const lay = seeded((seed ^ 0x51ed270b) >>> 0);
    if (lay() < 0.4) return [[0, 0]];
    const turn = lay() * Math.PI * 2;
    return [
      [Math.cos(turn) * 340, Math.sin(turn) * 340],
      [-Math.cos(turn) * 340, -Math.sin(turn) * 340],
    ];
  })();
  // Where a dwarf's lump ends, by the way out from its middle: in and out in a few seeded waves.
  const waves = kind !== 'dwarf' ? [] : clumps.map(() => [2, 3, 5].map((times) => ({ times, at: random() * Math.PI * 2 })));
  const edge = (clump: number, turn: number): number => 1 + (RAGGED * waves[clump].reduce((t, { times, at }) => t + Math.sin(turn * times + at), 0)) / 3;
  const out: Grains = {
    n,
    x: new Float32Array(n),
    y: new Float32Array(n),
    z: new Float32Array(n),
    heat: new Uint8Array(n),
    rank: new Uint8Array(n),
    light: new Uint8Array(n),
  };
  const put = (i: number, x: number, y: number, z: number, heat: number): boolean => {
    const d = Math.hypot(x, y, z);
    if (d < clear || d > radius) return false;
    out.x[i] = x;
    out.y[i] = y;
    out.z[i] = z;
    out.heat[i] = Math.round(Math.max(0, Math.min(1, heat)) * 255);
    out.rank[i] = Math.round(Math.min(1, d / radius) * 255);
    return true;
  };
  for (let i = 0; i < n; i += 1) {
    const u = frac(i * PHI + 0.31);
    const lit = frac(i * PLASTIC + 0.5);
    out.light[i] = lit < 0.6 ? 0 : lit < 0.9 ? 1 : 2;
    for (let tries = 0; tries < 50; tries += 1) {
      const t = random();
      const h = random();
      if (kind === 'giant') {
        const [dx, dy, dz] = ball();
        const way = t ** 0.55;
        const r = RADIUS.giant * g * way;
        if (kept(way) && put(i, dx * r, dy * r * 0.6, dz * r, 0.05 + 0.4 * h)) break;
      } else if (kind === 'dwarf') {
        const lump = Math.floor(t * clumps.length) % clumps.length;
        const c = clumps[lump];
        const [dx, dy, dz] = ball();
        const way = Math.sqrt(h) * 1.3;
        const r = (clumps.length === 1 ? 880 : 640) * g * way;
        if (kept(way / edge(lump, Math.atan2(dz, dx))) && put(i, c[0] * g + dx * r, dy * r * 0.7, c[1] * g + dz * r, 0.5 + 0.5 * random())) break;
      } else if (u < 0.25) {
        // The bulge: round, squashed, red to gold.
        const [dx, dy, dz] = ball();
        const r = 800 * g * t ** 0.45;
        if (put(i, dx * r, dy * r * 0.55, dz * r, 0.05 + 0.35 * h)) break;
      } else {
        // The arms (60%) on `layout.ts`'s own winding, 0.10 of a turn off the line; the rest (15%) anywhere in the disc, evenly.
        const arm = random() < 0.5 ? 0 : 1;
        const between = u >= 0.85;
        const way = between ? Math.sqrt(t) : (500 + (RADIUS.spiral - 500) * t ** 1.15) / RADIUS.spiral;
        const r = RADIUS.spiral * g * way;
        const turn = between ? random() * Math.PI * 2 : arm * Math.PI + Math.log(r / (400 * g)) / TAN + normal() * 0.1;
        const y = Math.max(-220, Math.min(220, normal() * 110)) * g;
        const heat = between ? 0.3 + 0.3 * h : 0.55 + 0.45 * h;
        if (kept(way, !between) && put(i, r * Math.cos(turn), y, r * Math.sin(turn), heat)) break;
      }
    }
  }
  return out;
}
