import { D } from './block-fields';
import { HALF_CUT } from './block-life';
import type { Slice } from './block-slice';
import { universeTime } from './cycle';
import { BY_EDGE } from './drawing-in';
import { CENTRES, minuteAt, ONE, wayTo, type Spot } from './one-dark';
import { carriedAt, H, LAG, movesAt, W } from './rails';
import { betweenOf } from './whole-grains';
import { ASKS, galaxiesIn, keyOf, massOf, mixed, shareOf } from './whole-laws';
import { foldsOf, lifeOf, ownWay } from './whole-lives';
import type { Matter } from './whole-matter';
import type { Eye } from './whole-view';

/**
 * THE WHOLE ROAD'S LAST STEP: A MAP OF ITS OWN ROUND THE PLACE ONE IS AT. The ordinary web goes in to a 48th of a map across, and from there into a galaxy; and it can be given any slice for a map (`block-cut.ts`). So at the road's near end a slice is made out of the
 * whole's own galaxies about what one looks at, in the plane the eye looks at it: across, down, and as deep as the map's own cut is. The web, its words, its clicks, a galaxy's night sky and the way into it read it as they read any other map: the neighbours are the true ones.
 * Every galaxy is known by its address, the piece of cloth it began in and which of that piece (`whole-lives.ts`), so it is the same one for everybody and from every side. (Not there yet: black holes off the map's own sheet, for nobody knows any; so nobody meets there.)
 */
/** The growth in a file against the map's own. */
const GROWS = 2;
/** Grains of dust to a piece of cloth: as thick as the map's own lies. */
const DUST = 12;
/** An address as one number: the piece, and which of it (a piece has fewer than sixteen). */
export const cellOf = (x: number, y: number, z: number, g: number): number => (((z * 128 + y) * 128 + x) << 4) | g;
export const addressOf = (cell: number): { x: number; y: number; z: number; g: number } => ({ x: (cell >> 4) & 127, y: (cell >> 11) & 127, z: (cell >> 18) & 127, g: cell & 15 });
/** The farthest matter goes from where it began, and a little (map widths). */
const GONE = 0.3;
const low = (v: number): number => (v << 16) >> 16;
const round = (d: number): number => d - ONE.box * Math.round(d / ONE.box);
/** `minuteAt`, asked many thousand times: between the steps of a table. */
const STEPS = 512;
let minutes: Float32Array | null = null;
function minuteOf(off: number): number {
  minutes ??= Float32Array.from({ length: STEPS + 2 }, (_, i) => minuteAt((i / STEPS) * Math.sqrt(3)));
  const v = (off / Math.sqrt(3)) * STEPS;
  const k = Math.min(STEPS, Math.floor(v));
  return minutes[k] + (minutes[k + 1] - minutes[k]) * (v - k);
}

/** What lies about `eye.at` at `f` of the hour, square to the eye: as a slice whose middle is the middle of a map. `most`: so many galaxies at most, the nearest to the middle; `burn`: how fast suns burn in this universe (`constantsOf`). */
export function sliceRound(matter: Matter, eye: Eye, f: number, most: number, burn: number): Slice {
  const { n, side, gap, step, grow, count, home, which, dots, pieces } = matter;
  const { at, cosTurn: ct, sinTurn: st, cosTip: cp, sinTip: sp } = eye;
  const now = GROWS * movesAt(n, f);
  const between = betweenOf(grow, now);
  // (How fast a thing goes is told by the growth the map's own rails run on.)
  const t = universeTime(f);
  const later = 0.004;
  const runs = (GROWS * (movesAt(n, t + later) - movesAt(n, t))) / Math.max(1e-9, carriedAt(n, Math.max(0, t + later - LAG)) - carriedAt(n, Math.max(0, t - LAG)));
  const { k, f: part } = between;
  const wide = 1 / Math.max(1e-9, grow[k + 1] - grow[k]);
  /** Dot `i` from `at`, in the eye's own ways (across, down, away), and how fast it goes. */
  const seen = new Float64Array(6);
  const see = (i: number): void => {
    const begun = home[i];
    const [a, b] = [(k * count + i) * 2, ((k + 1) * count + i) * 2];
    const of = (c: number, one: number, two: number): number => round((((begun >>> (c * 8)) & 255) + 0.25) * gap - 1 - at[c]) + (one + (two - one) * part) * step;
    const [x1, y1, z1] = [low(dots[a]), dots[a] >> 16, low(dots[a + 1])];
    const [x2, y2, z2] = [low(dots[b]), dots[b] >> 16, low(dots[b + 1])];
    const [x, y, z] = [of(0, x1, x2), of(1, y1, y2), of(2, z1, z2)];
    const goes = part > 0 && part < 1 ? step * wide * runs : 0;
    const [gx, gy, gz] = [(x2 - x1) * goes, (y2 - y1) * goes, (z2 - z1) * goes];
    const [Z, gZ] = [z * ct - x * st, gz * ct - gx * st];
    seen[0] = x * ct + z * st;
    seen[1] = y * cp - Z * sp;
    seen[2] = Z * cp + y * sp;
    seen[3] = gx * ct + gz * st;
    seen[4] = gy * cp - gZ * sp;
    seen[5] = gZ * cp + gy * sp;
  };
  const found: { x: number; v: number; w: number; goX: number; goV: number; cell: number; first: number; second: number; off: number }[] = [];
  const dust: number[] = [];
  const eight = new Float64Array(8 * 6);
  const first = new Float64Array(24);
  const q = new Float64Array(6);
  const corner = (x: number, y: number, z: number, c: number): number => which[(((z + (c >> 2)) % side) * side + ((y + ((c >> 1) & 1)) % side)) * side + ((x + (c & 1)) % side)];
  const mass = massOf(gap);
  const centre = CENTRES[n];
  for (const piece of pieces) {
    const [X, Y, Z] = [piece & 255, (piece >>> 8) & 255, (piece >>> 16) & 255];
    // (By where it began alone, first: nothing goes farther than `GONE` in an hour, and nine in ten are too far off for that.)
    const [bx, by0, bz] = [round((X + 0.75) * gap - 1 - at[0]), round((Y + 0.75) * gap - 1 - at[1]), round((Z + 0.75) * gap - 1 - at[2])];
    const bZ = bz * ct - bx * st;
    if (Math.abs(bZ * cp + by0 * sp) > HALF_CUT + GONE || Math.abs(bx * ct + bz * st) > W / 2 + GONE || Math.abs(by0 * cp - bZ * sp) > H / 2 + GONE) continue;
    see(corner(X, Y, Z, 0));
    // (A piece may be drawn out long; one that begins so far off has nothing here.)
    if (Math.abs(seen[2]) > HALF_CUT + 0.12 || Math.abs(seen[0]) > W / 2 + 0.12 || Math.abs(seen[1]) > H / 2 + 0.12) continue;
    let [near, far] = [Infinity, -Infinity];
    for (let c = 0; c < 8; c += 1) {
      const i = corner(X, Y, Z, c);
      see(i);
      eight.set(seen, c * 6);
      near = Math.min(near, seen[2]);
      far = Math.max(far, seen[2]);
      first[c * 3] = low(dots[i * 2]);
      first[c * 3 + 1] = dots[i * 2] >> 16;
      first[c * 3 + 2] = low(dots[i * 2 + 1]);
    }
    if (near > HALF_CUT || far < -HALF_CUT || far - near > 0.5) continue;
    const key = keyOf(X, Y, Z, n);
    const place = (from: number): boolean => {
      const [u, v, w] = [0, 1, 2].map((c) => shareOf(mixed(key, from + c)));
      q.fill(0);
      for (let c = 0; c < 8; c += 1) {
        const by = (c & 1 ? u : 1 - u) * (c & 2 ? v : 1 - v) * (c & 4 ? w : 1 - w);
        for (let j = 0; j < 6; j += 1) q[j] += eight[c * 6 + j] * by;
      }
      return Math.abs(q[2]) < HALF_CUT && Math.abs(q[0]) < W / 2 && Math.abs(q[1]) < H / 2;
    };
    const mine = galaxiesIn(key, 255, mass);
    let folds: { first: number; second: number } | null = null;
    for (let g = 0; g < mine; g += 1) {
      if (!place(ASKS.galaxies + g * ASKS.each)) continue;
      if (folds === null) {
        ownWay(first, X, Y, Z, side, 1 / step);
        folds = foldsOf(first, side, 1 / step, grow[0]);
      }
      found.push({ x: q[0], v: q[1], w: q[2], goX: q[3], goV: q[4], cell: cellOf(X, Y, Z, g), ...folds, off: q[0] * q[0] + q[1] * q[1] });
    }
    for (let s = 0; s < DUST; s += 1) if (place(0x20000 + s * 3)) dust.push(q[0], q[1], q[3], q[4], goneAt(q[0], q[1], q[2]));
  }
  /** When the one dark has what stands there (a share of the cycle). */
  function goneAt(x: number, v: number, w: number): number {
    if (centre === undefined) return 2;
    const Zb = w * cp - v * sp;
    const spot: Spot = [at[0] + x * ct - Zb * st, at[1] + v * cp + w * sp, at[2] + x * st + Zb * ct];
    return minuteOf(wayTo(centre, spot).off) / 60;
  }
  found.sort((a, b) => a.off - b.off || a.cell - b.cell);
  found.length = Math.min(found.length, most);
  const lives = found.map((each) => lifeOf({ n, ...addressOf(each.cell) }, each.first, each.second, burn));
  const many = found.length;
  const grains = dust.length / 5;
  const pick = (of: (each: (typeof found)[number]) => number): Float32Array => Float32Array.from(found, of);
  const grain = (c: number, by = 1, add = 0): Float32Array => Float32Array.from({ length: grains }, (_, i) => dust[i * 5 + c] * by + add);
  return {
    f,
    // (As far off the map's own sheet as the block goes: none of the map's own galaxies stand on it.)
    turn: { a: 0, y: H / 2, z: D / 2 },
    galaxies: {
      count: many, x: pick((each) => each.x + W / 2), v: pick((each) => each.v), w: pick((each) => each.w), goX: pick((each) => each.goX), goV: pick((each) => each.goV),
      cell: Int32Array.from(found, (each) => each.cell), kind: Uint8Array.from(lives, (life) => life.kind), ignite: Float32Array.from(lives, (life) => life.ignite), tau: Float32Array.from(lives, (life) => life.tau),
      swallow: pick((each) => goneAt(each.x, each.v, each.w)), owner: new Int16Array(many), by: new Uint8Array(many).fill(BY_EDGE),
    },
    dust: { count: grains, x: grain(0, 1, W / 2), v: grain(1), goX: grain(2), goV: grain(3), swallow: grain(4), owner: new Int16Array(grains), by: new Uint8Array(grains).fill(BY_EDGE) },
    holes: { count: 0, at: new Float32Array(0), from: Int32Array.of(0), takes: new Float32Array(0) },
  };
}
