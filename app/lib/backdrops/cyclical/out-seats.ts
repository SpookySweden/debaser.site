import { eyeOf, type Stand, type V3 } from './web-eye';
import { nearest } from './web-cloth';
import { H, W } from './rails';
import { ease } from './web-ripples';

/**
 * EACH OF THE MAP'S GALAXIES ON ITS OWN STRAND, on the way out past the map and back (`out-map.ts`). The map strews them some cells about its threads, and shows itself again past its faces; the cloth has its strands where they truly lie, and
 * from every width a little elsewhere. So whoever makes a picture of the cloth also says, for every place in it, where the nearest strand is and how great (`strandsIn`, by the helper), and each galaxy glides to its own and
 * stays by it from picture to picture. How many are seen goes by how great their strand is, over the whole picture alike: rolling in, those of the greatest knots are there first, then more, and at the map all.
 */
export const SEATS = {
  /** So far off a strand is looked for (cells at 600 across); one twice as thick, with all about it, may lie so many cells farther (by a crest's own cells they would gather in beads); and only what is among the thickest so much of the picture, against what lies about it, is one. */
  far: 26, bold: 2.5, of: 0.8,
  /** Fewer cells than this together (at 600) are a crumb, and no strand. */
  crumb: 200,
  /** A crest's own place draws from a line across it; one where a strand ends draws from half a disc, and all of that would lie in one heap: so what draws from more than so many widths of the line reaches so much less far. */
  fans: 3,
  /** So near its seat a strand is still the same one (cells at 600). */
  same: 5,
  /** How much is left of a galaxy's own way off its thread, and at most (cells); and by its dice it lies so far about it (cells). */
  keeps: 0.16, most: 2.6, strewn: 1.6,
  /** By here (times the map's width) each has its seat; and from here to there it goes back to its own place, where the shape hangs in the dark. */
  sits: 1.13, back: [2.35, 2.7] as const,
  /** Of what is left to its seat, so much a step. */
  eases: 0.07,
  /** Which of them are seen: at the map all; by `few` those on the greatest `least` of the strands, the dice moving each by up to `dice`, and each comes over `soft`. */
  all: 1.6, few: 1.65, least: 0.12, dice: 0.3, soft: 0.25,
  /** One without a strand stands as low as this (1: the thinnest strand). */
  lone: 1.15,
  /** One in so many looks for its strand in a picture. */
  part: 3,
};
/** For every second place across and down: how far right and how far down the nearest strand lies (cells), and how many of the strands are greater (0 to 254; 255: there is none). */
export type Strands = { at: Uint8Array; w: number; h: number };
const NONE = 255;
/** Run together over `r` places each way, along rows and then columns. */
function softer(from: Float32Array, w: number, h: number, r: number): Float32Array {
  let now = from;
  for (const [step, n, other, across] of [[1, w, h, w], [w, h, w, 1]]) {
    const to = new Float32Array(now.length);
    for (let k = 0; k < other; k += 1) {
      const o = k * across;
      let sum = now[o] * (r + 1);
      for (let j = 1; j <= r; j += 1) sum += now[o + Math.min(n - 1, j) * step];
      for (let j = 0; j < n; j += 1) {
        to[o + j * step] = sum / (2 * r + 1);
        sum += now[o + Math.min(n - 1, j + r + 1) * step] - now[o + Math.max(0, j - r) * step];
      }
    }
    now = to;
  }
  return now;
}
/** The cells above `least` that hang together with so many others. */
function strandsOf(out: Float32Array, least: number, w: number, h: number, many: number): Uint8Array {
  const to = new Uint8Array(w * h);
  const seen = new Uint8Array(w * h);
  const list = new Int32Array(w * h);
  for (let s = 0; s < to.length; s += 1) {
    if (seen[s] === 1 || out[s] < least) continue;
    let end = 1;
    list[0] = s;
    seen[s] = 1;
    for (let q = 0; q < end; q += 1) {
      const i = list[q];
      const x = i % w;
      for (let b = -w; b <= w; b += w) for (let a = -1; a <= 1; a += 1) {
        const j = i + b + a;
        if (j < 0 || j >= to.length || x + a < 0 || x + a >= w || seen[j] === 1 || out[j] < least) continue;
        seen[j] = 1;
        list[end++] = j;
      }
    }
    if (end >= many) for (let q = 0; q < end; q += 1) to[list[q]] = 1;
  }
  return to;
}
/** The strands of a picture (`lit`: four numbers a cell, the first is matter), from every place of it. */
export function strandsIn(lit: Float32Array, w: number, h: number): Strands {
  const scale = w / 600;
  const thick = new Float32Array(w * h);
  for (let i = 0; i < thick.length; i += 1) thick[i] = Math.log2(lit[i * 4] + 0.05);
  const soft = softer(thick, w, h, 1);
  const about = softer(soft, w, h, Math.max(3, Math.round(9 * scale)));
  const out = soft.map((v, i) => v + 0.5 * (v - about[i]));
  const some = Float32Array.from({ length: Math.floor(out.length / 7) }, (_, i) => out[i * 7]).sort();
  const least = some[Math.floor(some.length * SEATS.of)];
  // (How great it is: by what lies about it too, so a knot is greater than its ropes.)
  const great = softer(thick.map((v) => Math.max(0, v - least)), w, h, Math.max(2, Math.round(5 * scale)));
  const whole = strandsOf(out, least, w, h, SEATS.crumb * scale);
  const far = SEATS.far * scale;
  const which = new Int32Array(w * h).fill(-1);
  const cost = new Float32Array(w * h).fill(Infinity);
  const crests: number[] = [];
  for (let y = 1; y < h - 1; y += 1) for (let x = 1, i = y * w + 1; x < w - 1; x += 1, i += 1) {
    const v = out[i];
    if (v < least || !whole[i]) continue;
    // (Only its crest, across any way.)
    if (!((v >= out[i - 1] && v >= out[i + 1]) || (v >= out[i - w] && v >= out[i + w]))) continue;
    which[i] = i;
    cost[i] = -SEATS.bold * scale * Math.min(4, great[i]);
    crests.push(i);
  }
  const rank = new Uint8Array(w * h);
  const order = Float32Array.from(crests, (i) => great[i]).sort();
  for (const i of crests) {
    let [lo, hi] = [0, order.length];
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (order[mid] < great[i]) lo = mid + 1;
      else hi = mid;
    }
    rank[i] = Math.round(254 * (1 - lo / order.length));
  }
  // (Handed on from place to place, down and up again.)
  const own = Float32Array.from(cost);
  const from = (i: number, x: number, y: number, j: number): void => {
    const k = which[j];
    if (k < 0 || k === which[i]) return;
    const [a, b] = [(k % w) - x, Math.floor(k / w) - y];
    const c = Math.sqrt(a * a + b * b) + own[k];
    if (c < cost[i]) [cost[i], which[i]] = [c, k];
  };
  for (let y = 1; y < h; y += 1) {
    for (let x = 1, i = y * w + 1; x < w - 1; x += 1, i += 1) for (const j of [i - 1, i - w - 1, i - w, i - w + 1]) from(i, x, y, j);
    for (let x = w - 2, i = y * w + x; x >= 0; x -= 1, i -= 1) from(i, x, y, i + 1);
  }
  for (let y = h - 2; y >= 0; y -= 1) {
    for (let x = w - 2, i = y * w + x; x > 0; x -= 1, i -= 1) for (const j of [i + 1, i + w + 1, i + w, i + w - 1]) from(i, x, y, j);
    for (let x = 1, i = y * w + 1; x < w; x += 1, i += 1) from(i, x, y, i - 1);
  }
  const fan = new Uint16Array(w * h);
  for (let y = 0; y < h; y += 1) for (let x = 0, i = y * w; x < w; x += 1, i += 1) {
    const k = which[i];
    if (k >= 0 && ((k % w) - x) ** 2 + (Math.floor(k / w) - y) ** 2 <= far * far) fan[k] += 1;
  }
  const [w2, h2] = [w >> 1, h >> 1];
  const at = new Uint8Array(w2 * h2 * 3);
  for (let y = 0, o = 0; y < h2; y += 1) for (let x = 0; x < w2; x += 1, o += 3) {
    const k = which[y * 2 * w + x * 2];
    const [a, b] = k < 0 ? [0, 0] : [(k % w) - x * 2, Math.floor(k / w) - y * 2];
    const there = k >= 0 && a * a + b * b <= (far * Math.min(1, (SEATS.fans * 2 * far) / fan[k])) ** 2;
    at[o] = there ? a + 128 : 128;
    at[o + 1] = there ? b + 128 : 128;
    at[o + 2] = there ? rank[k] : NONE;
  }
  return { at, w: w2, h: h2 };
}

/** A picture of the cloth, as `web-near.ts` keeps it, as far as it is needed here. */
type Seen = { stand: Stand; w: number; h: number; lens: number; strands?: Strands };
/** How far each galaxy goes to its seat (map widths, three) and how great its strand is (0 the greatest; `SEATS.lone`: none); nine times over: itself (4), and as the map shown again beside itself. */
export type Seated = { of: string; n: number; at: Float32Array; part: number; picture: Seen | null; /** Steps since each part of them was last looked at. */ since: number[]; there: boolean };
export const newSeated = (): Seated => ({ of: '', n: 0, at: new Float32Array(0), part: 0, picture: null, since: [], there: false });
/** How far they are on their way to their seats, and which are seen, so far out. */
export const sitsAt = (k: number): number => ease(k / Math.log(SEATS.sits)) * (1 - backAt(k));
const backAt = (k: number): number => ease((k - Math.log(SEATS.back[0])) / Math.log(SEATS.back[1] / SEATS.back[0]));
/** Up to which strand they are seen. */
const upTo = (k: number): number => SEATS.all + (SEATS.least - SEATS.all) * ease(k / Math.log(SEATS.few)) ** 0.7;
/** How much of one is seen, by its strand and its dice, so far out. */
export function seenAt(k: number): (great: number, i: number) => number {
  const to = upTo(k);
  const back = backAt(k);
  return (great, i) => {
    const luck = ((Math.imul(i + 1, 0x9e3779b1) >>> 0) / 4294967296 - 0.5) * SEATS.dice;
    const much = Math.max(0, Math.min(1, (to - great - luck) / SEATS.soft));
    return much + (1 - much) * back;
  };
}
/** A share of them look for their strands in the newest picture there is, each first by the seat it has. `place`: where a galaxy stands (NaN: gone); `steps`: since this was last done. */
export function seatSome(seated: Seated, of: string, n: number, pictures: readonly Seen[], stand: Stand, matterX: ArrayLike<number>, matterY: ArrayLike<number>, gone: ArrayLike<number>, deepOf: (i: number) => number, steps: number, /** None of it shows yet: all are at their seats at once. */ unseen: boolean): void {
  const anew = seated.of !== of || seated.n !== n;
  if (anew) Object.assign(seated, { of, n, at: new Float32Array(n * 9 * 4), part: 0, since: new Array<number>(SEATS.part).fill(1e9), there: false });
  for (let i = 0; i < SEATS.part; i += 1) seated.since[i] += steps;
  const picture = pictures.filter((it) => it.strands !== undefined).at(-1);
  if (picture === undefined) return;
  const all = !seated.there && unseen;
  for (let part = all ? 0 : seated.part; part < (all ? SEATS.part : seated.part + 1); part += 1) look(seated, picture, stand, matterX, matterY, gone, deepOf, part, all);
  seated.part = (seated.part + 1) % SEATS.part;
  seated.there = true;
}
function look(seated: Seated, { stand, w, h, lens, strands }: Seen, now: Stand, matterX: ArrayLike<number>, matterY: ArrayLike<number>, gone: ArrayLike<number>, deepOf: (i: number) => number, part: number, first: boolean): void {
  const { at, w: w2, h: h2 } = strands as Strands;
  const { right, down, ahead } = eyeOf(stand);
  const f = w / 2 / lens;
  // (The eye by the shortest way round from where one looks now.)
  const eye = stand.at.map((v, c) => now.at[c] + nearest(v - now.at[c])) as unknown as V3;
  const by = first ? 1 : 1 - (1 - SEATS.eases) ** Math.min(600, seated.since[part]);
  seated.since[part] = 0;
  const scale = w / 600;
  const same = (SEATS.same * scale) ** 2;
  const to = seated.at;
  for (let i = part; i < seated.n; i += SEATS.part) {
    if (gone[i] === 1) continue;
    const z = deepOf(i) - eye[2];
    for (let q = 0; q < 9; q += 1) {
      const x = matterX[i] + ((q % 3) - 1) * W - eye[0];
      const y = matterY[i] + (Math.floor(q / 3) - 1) * H - eye[1];
      const d = x * ahead[0] + y * ahead[1] + z * ahead[2];
      if (d <= 0.05) continue;
      const cell = d / f;
      const u = (x * right[0] + y * right[1] + z * right[2]) / cell + w / 2;
      const v = (x * down[0] + y * down[1] + z * down[2]) / cell + h / 2;
      if (!(u >= 0 && v >= 0 && u < w2 * 2 && v < h2 * 2)) continue;
      const o = (i * 9 + q) * 4;
      // First from its seat; if the strand it sat by has gone, from its own place.
      const [a0, b0] = [(to[o] * right[0] + to[o + 1] * right[1] + to[o + 2] * right[2]) / cell, (to[o] * down[0] + to[o + 1] * down[1] + to[o + 2] * down[2]) / cell];
      let [sx, sy, great] = [0, 0, NONE];
      const ask = (a: number, b: number, far: number): boolean => {
        const [p, r] = [Math.floor(a / 2), Math.floor(b / 2)];
        if (p < 0 || r < 0 || p >= w2 || r >= h2) return false;
        const j = (r * w2 + p) * 3;
        if (at[j + 2] === NONE) return false;
        const [c, e] = [at[j] - 128 + p * 2 - a + 0.5, at[j + 1] - 128 + r * 2 - b + 0.5];
        if (c * c + e * e > far) return false;
        [sx, sy, great] = [a + c - u, b + e - v, at[j + 2]];
        return true;
      };
      const had = !first && (a0 !== 0 || b0 !== 0) && ask(u + a0, v + b0, same) && sx * sx + sy * sy < (SEATS.far * scale) ** 2;
      if (!had && !ask(u, v, Infinity)) [sx, sy, great] = [0, 0, NONE];
      // (A little of its own way off is left, so they lie about the strand and not in one line.)
      const long = Math.sqrt(sx * sx + sy * sy);
      const left = long < 1e-6 ? 0 : Math.min(SEATS.keeps, (SEATS.most * scale) / long);
      // (The sum of two dice each way: most of them near it.)
      const dice = Math.imul(i * 9 + q + 1, 0x9e3779b1) >>> 0;
      const strewn = great === NONE ? 0 : (SEATS.strewn * scale) / 128;
      const [ex, ey] = [((dice & 255) + ((dice >>> 8) & 255) - 255) * strewn, (((dice >>> 16) & 255) + (dice >>> 24) - 255) * strewn];
      const [gx, gy] = [(sx * (1 - left) + ex) * cell, (sy * (1 - left) + ey) * cell];
      for (let c = 0; c < 3; c += 1) to[o + c] += (right[c] * gx + down[c] * gy - to[o + c]) * by;
      to[o + 3] += ((great === NONE ? SEATS.lone : great / 254) - to[o + 3]) * by;
    }
  }
}
