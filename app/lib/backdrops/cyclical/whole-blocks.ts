import { betweenOf, type GrainAsk } from './whole-grains';
import { LAW, pointsOf, TABLES, tablesOf, toldAt } from './whole-laws';
import type { Matter } from './whole-matter';
import { BODY, MOMENTS } from './whole-points';

/**
 * THE WHOLE ROAD, what the card need not even ask about: two million pieces of cloth hang in the box, and near in hardly any are in the window. They lie in the list by blocks (`whole-matter.ts`), and here each `BUNCH` of them has a ball that holds all of it at
 * each of the file's moments. A bunch is left out only where every piece in it would be turned away at the card by its own test (`DEAL` in `whole-card.ts`), so the picture is the same. Pure.
 */
const SHIFT = 9;
export const BUNCH = 1 << SHIFT;
/** For each bunch: the middle of where it began, and how far from it (4); then for each moment the middle of where it is, counted from there, how far about it the pieces' middles lie, and how long the longest piece is (5). */
const WORDS = 4 + MOMENTS * 5;
/** From one place on the list to the next: the bunch in the low half, and in the high one `opensOf`. */
const OPENS = 16;
/** How clear of its neighbours the thinnest matter's galaxy could stand. */
const THINNEST = tablesOf()[TABLES.gap];
/** Nothing is rounded here as at the card: so much to spare (map widths). */
const SPARE = 1e-3;
const near = (d: number): number => d - BODY.box * Math.round(d / BODY.box);

/** The balls of a universe's bunches, as `whole-matter.ts` goes through its pieces: first `begin`, then for each moment every piece in its turn. */
export class Balls {
  readonly all: Float32Array;
  private readonly place = new Float64Array(BUNCH * 3);
  private long = 0;
  constructor(private readonly pieces: Uint32Array, private readonly gap: number) {
    this.all = new Float32Array(Math.ceil(pieces.length / BUNCH) * WORDS);
    const { all, place } = this;
    for (let b = 0, o = 0; o < all.length; b += 1, o += WORDS) {
      const there = Math.min(BUNCH, pieces.length - b * BUNCH);
      const from = [0, 1, 2].map((c) => this.began(pieces[b * BUNCH], c));
      for (let i = 0; i < there; i += 1) for (let c = 0; c < 3; c += 1) place[i * 3 + c] = near(this.began(pieces[b * BUNCH + i], c) - from[c]);
      this.close(there, o);
      for (let c = 0; c < 3; c += 1) all[o + c] += from[c];
    }
  }
  private began(piece: number, c: number): number { return (((piece >>> (c * 10)) & 1023) + 0.75) * this.gap - 1; }
  /** The ball about the first `there` places: its middle and how far it reaches, at `o`. */
  private close(there: number, o: number): void {
    const { place, all } = this;
    let reach = 0;
    for (let c = 0; c < 3; c += 1) {
      let [low, high] = [Infinity, -Infinity];
      for (let i = c; i < there * 3; i += 3) {
        if (place[i] < low) low = place[i];
        if (place[i] > high) high = place[i];
      }
      all[o + c] = (low + high) / 2;
    }
    for (let i = 0; i < there * 3; i += 3) {
      const [x, y, z] = [place[i] - all[o], place[i + 1] - all[o + 1], place[i + 2] - all[o + 2]];
      reach = Math.max(reach, x * x + y * y + z * z);
    }
    all[o + 3] = Math.sqrt(reach) + SPARE;
  }
  /** The `m`-th piece at moment `k`: its middle, and the square of how long it is. */
  piece(k: number, m: number, x: number, y: number, z: number, long2: number): void {
    const { place, all } = this;
    const b = m >> SHIFT;
    const i = (m - (b << SHIFT)) * 3;
    const o = b * WORDS;
    if (i === 0) this.long = 0;
    place[i] = near(x - all[o]);
    place[i + 1] = near(y - all[o + 1]);
    place[i + 2] = near(z - all[o + 2]);
    if (long2 > this.long) this.long = long2;
    if (i !== (BUNCH - 1) * 3 && m !== this.pieces.length - 1) return;
    this.close(i / 3 + 1, o + 4 + k * 5);
    all[o + 4 + k * 5 + 4] = Math.sqrt(this.long) + SPARE;
  }
}

/**
 * ONLY SO MANY PIECES ARE OPENED AS GIVE A POINT. From far out a piece has a point in one picture of several, and to find that out costs as much as to lay it. So of such a bunch one piece in 2 ** this is opened, by the pieces' own numbers, and has so many times
 * the points and the light; at rest each has its turn (`shiftOf`). Never where a thread of it begins to be told apart, or a galaxy to stand clear: there all of them are.
 */
export function opensOf({ balls, grow, gap }: Pick<Matter, 'balls' | 'grow' | 'gap'>, { eye: { at, cosTurn: ct, sinTurn: st, cosTip: cp, sinTip: sp, far, per }, grown, fine = 1 }: Pick<GrainAsk, 'eye' | 'grown' | 'fine'>, b: number): number {
  const o = b * WORDS;
  const { k, f } = betweenOf(grow, grown);
  const p = o + 4 + k * 5;
  const mix = (j: number): number => balls[p + j] + (balls[p + 5 + j] - balls[p + j]) * f;
  const [dx, dy, dz] = [near(balls[o] - at[0]), near(balls[o + 1] - at[1]), near(balls[o + 2] - at[2])];
  // (Where the box closes some of it stands on the other side: all of it is opened.)
  if (Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz)) + balls[o + 3] + 2 * gap >= 1) return 0;
  const [x, y, z] = [dx + mix(0), dy + mix(1), dz + mix(2)];
  const away = far + (z * ct - x * st) * cp + y * sp;
  const close = away - mix(3) - mix(4);
  if (close <= LAW.passed * far) return 0;
  const g = (per * far) / close;
  if (toldAt(g, gap) > 0 || (g * THINNEST) / Math.sqrt(close) > LAW.apart) return 0;
  const points = pointsOf(gap, (per * far) / away, gap, away, fine);
  // (One that is opened gives one or two on each of its three ways: the opening is what costs.)
  return points > 2 ? 0 : points > 1 ? 1 : points > 0.5 ? 2 : 3;
}

/** Which bunches the card has to ask about for this picture, into `list`, each with `opensOf`; how many. */
export function bunchesSeen(matter: Pick<Matter, 'balls' | 'grow' | 'gap'>, ask: Pick<GrainAsk, 'eye' | 'grown' | 'w' | 'h' | 'fine'>, list: Uint32Array): number {
  const { balls, grow, gap } = matter;
  const { eye: { at, cosTurn: ct, sinTurn: st, cosTip: cp, sinTip: sp, far, per }, grown, w, h } = ask;
  const { k, f } = betweenOf(grow, grown);
  const scale = per * far;
  const nearest = LAW.passed * far;
  // (Here the round cut has left nothing, however uneven it is.)
  const none = BODY.none + 2 * BODY.waves;
  const p = 4 + k * 5;
  const q = p + 5;
  /** Whether a piece of the bunch at `o` may be in the window, its beginning's middle standing at x, y, z from what one looks at. */
  const may = (o: number, dx: number, dy: number, dz: number): boolean => {
    const x = dx + balls[o + p] + (balls[o + q] - balls[o + p]) * f;
    const y = dy + balls[o + p + 1] + (balls[o + q + 1] - balls[o + p + 1]) * f;
    const z = dz + balls[o + p + 2] + (balls[o + q + 2] - balls[o + p + 2]) * f;
    const reach = balls[o + p + 3] + (balls[o + q + 3] - balls[o + p + 3]) * f;
    const long = balls[o + p + 4] + (balls[o + q + 4] - balls[o + p + 4]) * f;
    const Z = z * ct - x * st;
    const away = far + Z * cp + y * sp;
    if (away + reach + long < nearest) return false;
    // (A thread bends past its piece's ends by less than that.)
    if (away - reach - 2 * long - 0.05 > LAW.ends * far) return false;
    const back = scale / Math.max(away + reach, nearest);
    const wide = (long * scale) / Math.max(away - reach - long, nearest);
    return (Math.abs(x * ct + z * st) - reach) * back <= w / 2 + wide && (Math.abs(y * cp - Z * sp) - reach) * back <= h / 2 + wide;
  };
  let many = 0;
  for (let b = 0, o = 0; o < balls.length; b += 1, o += WORDS) {
    const dx = near(balls[o] - at[0]);
    const dy = near(balls[o + 1] - at[1]);
    const dz = near(balls[o + 2] - at[2]);
    const round = balls[o + 3];
    if (Math.hypot(dx, dy, dz) - round > none) continue;
    // (Where the box closes, some of it stands on this side and some on the other: asked about as if all of it stood on either. A piece that has dots on both is torn, and nobody draws it.)
    const over = 1 - round - 2 * gap;
    let seen = false;
    for (let i = 0; i < 8 && !seen; i += 1) {
      if ((i & 1 && Math.abs(dx) < over) || (i & 2 && Math.abs(dy) < over) || (i & 4 && Math.abs(dz) < over)) continue;
      seen = may(o, i & 1 ? dx - BODY.box * Math.sign(dx) : dx, i & 2 ? dy - BODY.box * Math.sign(dy) : dy, i & 4 ? dz - BODY.box * Math.sign(dz) : dz);
    }
    if (!seen) continue;
    list[many] = b | (opensOf(matter, ask, b) << OPENS);
    many += 1;
  }
  return many;
}
