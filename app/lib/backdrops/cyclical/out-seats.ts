import { eyeOf, type Stand } from './web-eye';
import type { Eye } from './web-paint';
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
  eases: 0.1,
  /** Which of them are seen: at the map all; by `few` those on the greatest `least` of the strands, the dice moving each by up to `dice`, and each comes over `soft`. */
  all: 1.6, few: 1.65, least: 0.12, dice: 0.3, soft: 0.25,
  /** One without a strand stands as low as this (1: the thinnest strand). */
  lone: 1.15,
  /** One in so many looks for its strand in a picture. */
  part: 6,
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
type Seen = { stand: Stand; w: number; h: number; lens: number; much: number; strands?: Strands };
/** How far each galaxy goes to its seat (map widths, three numbers), and how great its strand is (0 the greatest; `SEATS.lone`: none); nine times over: itself (4), and as the map shown again beside itself (all of one of the nine together, for so they are gone through). */
export type Seated = { of: string; n: number; at: Float32Array; great: Float32Array; part: number; /** Steps since each part of them was last looked at. */ since: number[]; there: boolean };
export const newSeated = (): Seated => ({ of: '', n: 0, at: new Float32Array(0), great: new Float32Array(0), part: 0, since: [], there: false });
/** How far they are on their way to their seats, and which are seen, so far out. */
export const sitsAt = (k: number): number => ease(k / Math.log(SEATS.sits)) * (1 - backAt(k));
const backAt = (k: number): number => ease((k - Math.log(SEATS.back[0])) / Math.log(SEATS.back[1] / SEATS.back[0]));
/** Which of them are seen so far out: those whose strand (moved by their dice) is greater than `to`, each coming over `SEATS.soft`; and `back`: how far all of them are, as the shape has them. */
export const upToAt = (k: number): { to: number; back: number } => ({ to: SEATS.all + (SEATS.least - SEATS.all) * ease(k / Math.log(SEATS.few)) ** 0.7, back: backAt(k) });
/** What part of the map's plane is in a window: from and to, across and down. */
export function planeIn({ right, down, ahead, lens }: Eye, { at }: Stand, w: number, h: number): [number, number, number, number] {
  const out: [number, number, number, number] = [Infinity, -Infinity, Infinity, -Infinity];
  for (const u of [-1, 1]) for (const v of [-1, 1]) {
    const [x, y, z] = [0, 1, 2].map((q) => ahead[q] + right[q] * u * lens + (down[q] * v * lens * h) / w);
    const t = z > 0.05 ? -at[2] / z : 40;
    out[0] = Math.min(out[0], at[0] + x * t);
    out[1] = Math.max(out[1], at[0] + x * t);
    out[2] = Math.min(out[2], at[1] + y * t);
    out[3] = Math.max(out[3], at[1] + y * t);
  }
  return out;
}
/** Whether any seat is used so far out: at the whole shape none is. */
export const seatsAt = (k: number): boolean => k < Math.log(SEATS.back[1]);
/** A share of them look for their strands in the newest picture there is, each first by the seat it has. `matterX`, `matterY`: where each stands, `gone`: which are no more; `deep` times `comes`: how far before the map's plane; `beside`: the map is seen again beside itself; `steps`: since this was last done. */
export function seatSome(seated: Seated, of: string, n: number, pictures: readonly Seen[], stand: Stand, matterX: ArrayLike<number>, matterY: ArrayLike<number>, gone: ArrayLike<number>, deep: Float32Array, comes: number, beside: boolean, steps: number): void {
  if (seated.of !== of || seated.n !== n) Object.assign(seated, { of, n, at: new Float32Array(n * 27), great: new Float32Array(n * 9).fill(SEATS.lone), part: 0, since: new Array<number>(SEATS.part).fill(1e9), there: false });
  for (let i = 0; i < SEATS.part; i += 1) seated.since[i] += steps;
  let picture: Seen | undefined;
  // (The newest that is more there than not: its strands are the ones one sees.)
  for (const it of pictures) if (it.strands !== undefined && (picture === undefined || it.much >= 0.5)) picture = it;
  if (picture === undefined) return;
  look(seated, picture, stand, matterX, matterY, gone, deep, comes, beside);
  seated.part = (seated.part + 1) % SEATS.part;
  // (Used once each of them has looked.)
  if (seated.part === 0) seated.there = true;
}
const NUMBERS = new Float64Array(28);
/** A picture's own numbers, all of one kind however whole some of them are: a browser that has met only whole ones in a loop throws its quick way through it away at the first that isn't, and that costs a picture. */
export function evenly(...all: number[]): Float64Array {
  NUMBERS.set(all);
  return NUMBERS;
}
let FLAT = new Float32Array(0);
const flat = (n: number): Float32Array => (FLAT.length === n ? FLAT : (FLAT = new Float32Array(n)));
function look(seated: Seated, { stand, w, h, lens, strands }: Seen, now: Stand, matterX: ArrayLike<number>, matterY: ArrayLike<number>, gone: ArrayLike<number>, deep: Float32Array, comes: number, beside: boolean): void {
  const { at, w: w2, h: h2 } = strands as Strands;
  const eye = eyeOf(stand);
  const { right, down, ahead } = eye;
  // (The eye by the shortest way round from where one looks now.)
  const at0 = stand.at.map((v, c) => now.at[c] + nearest(v - now.at[c]));
  const { part, n, at: to, great: greats, there } = seated;
  const numbers = evenly(...right, ...down, ...ahead, ...at0, w / 2 / lens, w / 600, there ? 1 - (1 - SEATS.eases) ** Math.min(600, seated.since[part]) : 1);
  seated.since[part] = 0;
  numbers.set([w, h, ...planeIn({ ...eye, lens }, { ...stand, at: [numbers[9], numbers[10], numbers[11]] }, w, h)], 15);
  // (Not known yet at the map itself, where all of them stand in its plane.)
  seek(numbers, part, n, beside, there, at, w2, h2, to, greats, matterX, matterY, gone, deep.length === n ? deep : flat(n), comes);
}
/** All of a part of them, in every place they are seen in. (Lists of numbers alone, as `placed` in `out-map.ts`.) */
function seek(numbers: Float64Array, part: number, n: number, beside: boolean, there: boolean, at: Uint8Array, w2: number, h2: number, to: Float32Array, greats: Float32Array, matterX: ArrayLike<number>, matterY: ArrayLike<number>, gone: ArrayLike<number>, depths: Float32Array, comes: number): void {
  const [r0, r1, r2, d0, d1, d2, a0, a1, a2, X, Y, Z, f, scale, by, w, h, x0, x1, y0, y1] = numbers;
  const same = (SEATS.same * scale) ** 2;
  const far = (SEATS.far * scale) ** 2;
  const most = SEATS.most * scale;
  const strewn = (SEATS.strewn * scale) / 128;
  const [first, last] = beside ? [0, 9] : [4, 5];
  const wide = w2 * 2;
  const high = h2 * 2;
  for (let i = part; i < n; i += SEATS.part) {
    if (gone[i] === 1) continue;
    const z = depths[i] * comes - Z;
    for (let q = first; q < last; q += 1) {
      const px = matterX[i] + ((q % 3) - 1) * W;
      if (q !== 4 && (px < x0 || px > x1)) continue;
      const py = matterY[i] + (((q / 3) | 0) - 1) * H;
      if (q !== 4 && (py < y0 || py > y1)) continue;
      const x = px - X;
      const y = py - Y;
      const d = x * a0 + y * a1 + z * a2;
      if (d <= 0.05) continue;
      const cell = d / f;
      const u = (x * r0 + y * r1 + z * r2) / cell + w / 2;
      if (!(u >= 0 && u < wide)) continue;
      const v = (x * d0 + y * d1 + z * d2) / cell + h / 2;
      if (!(v >= 0 && v < high)) continue;
      const its = q * n + i;
      const o = its * 3;
      // First from its seat; if the strand it sat by has gone, from its own place.
      let sx = 0;
      let sy = 0;
      let great = NONE;
      if (there) {
        const s0 = (to[o] * r0 + to[o + 1] * r1 + to[o + 2] * r2) / cell;
        const s1 = (to[o] * d0 + to[o + 1] * d1 + to[o + 2] * d2) / cell;
        const p = ((u + s0) / 2) | 0;
        const r = ((v + s1) / 2) | 0;
        if ((s0 !== 0 || s1 !== 0) && u + s0 >= 0 && v + s1 >= 0 && p < w2 && r < h2) {
          const j = (r * w2 + p) * 3;
          const c = at[j] - 127.5 + p * 2 - u;
          const e = at[j + 1] - 127.5 + r * 2 - v;
          if (at[j + 2] !== NONE && (c - s0) * (c - s0) + (e - s1) * (e - s1) <= same && c * c + e * e < far) {
            sx = c;
            sy = e;
            great = at[j + 2];
          }
        }
      }
      if (great === NONE) {
        const p = (u / 2) | 0;
        const r = (v / 2) | 0;
        const j = (r * w2 + p) * 3;
        if (at[j + 2] !== NONE) {
          sx = at[j] - 127.5 + p * 2 - u;
          sy = at[j + 1] - 127.5 + r * 2 - v;
          great = at[j + 2];
        }
      }
      let gx = 0;
      let gy = 0;
      if (great !== NONE) {
        // (A little of its own way off is left, so they lie about the strand and not in one line; and the sum of two dice each way: most of them near it.)
        const long = Math.sqrt(sx * sx + sy * sy);
        const left = long * SEATS.keeps > most ? most / long : SEATS.keeps;
        const dice = Math.imul(its + 1, 0x9e3779b1);
        gx = (sx * (1 - left) + ((dice & 255) + ((dice >>> 8) & 255) - 255) * strewn) * cell;
        gy = (sy * (1 - left) + (((dice >>> 16) & 255) + (dice >>> 24) - 255) * strewn) * cell;
      }
      // (One that has never looked, as it comes in at the window's edge, sits down at once: gliding there it would shine beside every strand. Till then it stands as low as one without any.)
      const now = to[o] === 0 && to[o + 1] === 0 && to[o + 2] === 0 ? 1 : by;
      to[o] += (r0 * gx + d0 * gy - to[o]) * now;
      to[o + 1] += (r1 * gx + d1 * gy - to[o + 1]) * now;
      to[o + 2] += (r2 * gx + d2 * gy - to[o + 2]) * now;
      greats[its] += ((great === NONE ? SEATS.lone : great / 254) - greats[its]) * now;
    }
  }
}
