import { betweenOf, type GrainAsk } from './whole-grains';
import { LAW } from './whole-laws';
import type { Matter } from './whole-matter';
import { BODY, MOMENTS } from './whole-points';

/**
 * THE WHOLE ROAD, what the card need not even ask about: two million pieces of cloth hang in the box, and near in hardly any are in the window. They lie in the list by blocks (`whole-matter.ts`), and here each `BUNCH` of them has a ball that holds all of it at
 * each of the file's moments. A bunch is left out only where every piece in it would be turned away at the card by its own test (`DEAL` in `whole-card.ts`), so the picture is the same. Pure.
 */
export const BUNCH = 512;
/** For each bunch: the middle of where it began, and how far from it (4); then for each moment the middle of where it is, counted from there, how far about it the pieces' middles lie, and how long the longest piece is (5). */
const WORDS = 4 + MOMENTS * 5;
/** Nothing is rounded here as at the card: so much to spare (map widths). */
const SPARE = 1e-3;
const near = (d: number): number => d - BODY.box * Math.round(d / BODY.box);

/** The balls of a universe's bunches. */
export function ballsOf({ pieces, which, dots, home, side, gap, step, count }: Pick<Matter, 'pieces' | 'which' | 'dots' | 'home' | 'side' | 'gap' | 'step' | 'count'>): Float32Array {
  const many = Math.ceil(pieces.length / BUNCH);
  const out = new Float32Array(many * WORDS);
  const from = new Float64Array(3);
  const low = new Float64Array(3);
  const high = new Float64Array(3);
  const place = new Float64Array(BUNCH * 3);
  const first = new Float64Array(3);
  /** Where a dot is at moment `k`, along `c`, counted from `from`. */
  const is = (k: number, dot: number, c: number): number => {
    const a = (k * count + dot) * 2;
    const went = c === 0 ? (dots[a] << 16) >> 16 : c === 1 ? dots[a] >> 16 : (dots[a + 1] << 16) >> 16;
    return near((((home[dot] >>> (c * 10)) & 1023) + 0.25) * gap - 1 - from[c]) + went * step;
  };
  const middles = (there: number): void => {
    for (let c = 0; c < 3; c += 1) {
      low[c] = Infinity;
      high[c] = -Infinity;
    }
    for (let i = 0; i < there; i += 1) for (let c = 0; c < 3; c += 1) {
      low[c] = Math.min(low[c], place[i * 3 + c]);
      high[c] = Math.max(high[c], place[i * 3 + c]);
    }
  };
  const farthest = (there: number): number => {
    let most = 0;
    for (let i = 0; i < there; i += 1) most = Math.max(most, Math.hypot(place[i * 3] - (low[0] + high[0]) / 2, place[i * 3 + 1] - (low[1] + high[1]) / 2, place[i * 3 + 2] - (low[2] + high[2]) / 2));
    return most;
  };
  for (let b = 0; b < many; b += 1) {
    const begins = b * BUNCH;
    const there = Math.min(BUNCH, pieces.length - begins);
    const o = b * WORDS;
    for (let c = 0; c < 3; c += 1) from[c] = (((pieces[begins] >>> (c * 10)) & 1023) + 0.75) * gap - 1;
    for (let i = 0; i < there; i += 1) for (let c = 0; c < 3; c += 1) place[i * 3 + c] = near((((pieces[begins + i] >>> (c * 10)) & 1023) + 0.75) * gap - 1 - from[c]);
    middles(there);
    out[o + 3] = farthest(there) + SPARE;
    for (let c = 0; c < 3; c += 1) {
      from[c] += (low[c] + high[c]) / 2;
      out[o + c] = from[c];
    }
    for (let k = 0; k < MOMENTS; k += 1) {
      let long = 0;
      for (let i = 0; i < there; i += 1) {
        const piece = pieces[begins + i];
        const [x, y, z] = [piece & 1023, (piece >>> 10) & 1023, (piece >>> 20) & 1023];
        const corner = (c: number): number => which[(((z + (c >> 2)) % side) * side + ((y + ((c >> 1) & 1)) % side)) * side + ((x + (c & 1)) % side)];
        const own = corner(0);
        for (let c = 0; c < 3; c += 1) first[c] = is(k, own, c);
        // (The piece's middle is halfway from its first corner to its last, and its length the longest of the four the card takes.)
        for (const other of [1, 2, 4, 7]) {
          const dot = corner(other);
          const [dx, dy, dz] = [is(k, dot, 0) - first[0], is(k, dot, 1) - first[1], is(k, dot, 2) - first[2]];
          long = Math.max(long, Math.hypot(dx, dy, dz));
          if (other === 7) for (let c = 0; c < 3; c += 1) place[i * 3 + c] = first[c] + [dx, dy, dz][c] / 2;
        }
      }
      middles(there);
      const at = o + 4 + k * 5;
      for (let c = 0; c < 3; c += 1) out[at + c] = (low[c] + high[c]) / 2;
      out[at + 3] = farthest(there) + SPARE;
      out[at + 4] = long + SPARE;
    }
  }
  return out;
}

/** Which bunches the card has to ask about for this picture, into `list`; how many. */
export function bunchesSeen({ balls, grow, gap }: Pick<Matter, 'balls' | 'grow' | 'gap'>, { eye: { at, cosTurn: ct, sinTurn: st, cosTip: cp, sinTip: sp, far, per }, grown, w, h }: Pick<GrainAsk, 'eye' | 'grown' | 'w' | 'h'>, list: Uint32Array): number {
  const { k, f } = betweenOf(grow, grown);
  const scale = per * far;
  const nearest = LAW.passed * far;
  // (Here the round cut has left nothing, however uneven it is.)
  const none = BODY.none + 2 * BODY.waves;
  let many = 0;
  for (let b = 0, o = 0; o < balls.length; b += 1, o += WORDS) {
    const [dx, dy, dz] = [near(balls[o] - at[0]), near(balls[o + 1] - at[1]), near(balls[o + 2] - at[2])];
    const round = balls[o + 3];
    if (Math.hypot(dx, dy, dz) - round > none) continue;
    // (Where the box closes, some of it stands on this side and some on the other: asked about.)
    if (Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz)) + round + 2 * gap < 1) {
      const [p, q] = [o + 4 + k * 5, o + 4 + (k + 1) * 5];
      const mix = (j: number): number => balls[p + j] + (balls[q + j] - balls[p + j]) * f;
      const [x, y, z, reach, long] = [dx + mix(0), dy + mix(1), dz + mix(2), mix(3), mix(4)];
      const Z = z * ct - x * st;
      const away = far + Z * cp + y * sp;
      if (away + reach + long < nearest) continue;
      // (A thread bends past its piece's ends by less than that.)
      if (away - reach - 2 * long - 0.05 > LAW.ends * far) continue;
      const back = scale / Math.max(away + reach, nearest);
      const wide = (long * scale) / Math.max(away - reach - long, nearest);
      if ((Math.abs(x * ct + z * st) - reach) * back > w / 2 + wide || (Math.abs(y * cp - Z * sp) - reach) * back > h / 2 + wide) continue;
    }
    list[many] = b;
    many += 1;
  }
  return many;
}
