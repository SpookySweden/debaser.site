/**
 * A WORLD FROM AFAR (docs/lanes/world-afar/BRIEF.md): the ball the card draws, once it is so small that a sample of the land's coarsest level is under a cell. From 40 cells of radius down the page's own thread draws it, out of THE SMALL
 * SHEET; under 2.5 it is a point. Told by the size of the disc on the screen alone, never by the way to it.
 *
 *  - THE SMALL SHEET is level 0 halved again and again: 64, 32, 16 and 8 samples along a face. HALVED BY THE SHARES, never by the inks: what lies there is summed, then land or sea by which has more, then the family, then the kind.
 *  - Two bytes a sample. Land: its ink (four bits) and how it leans, read broad (six bits each way). Sea: its ink and how far the coast is.
 *  - Inks, lights, night and air are the ball's own (`paper.ts`, `one-air.ts`): read, never told anew. The few numbers of its look that `paper.ts` writes only in the card's language stand in `BALL`, and the check draws both.
 */
import { nightFrom } from './light-words';
import { veil } from '../one-air';
import { DEPTHS, LIGHTS, NUMBER, PAPER, leadOf, tearLight, through } from './paper';
import type { Look } from './round';
import { CORE, EDGE, FACES, RADIUS, SIDE, dot, facePoint, type Three } from './squares';

/** Radius of the disc in cells: from the first down it is drawn here, from the second down it is a point. */
export const AFAR = { from: 40, point: 2.5 } as const;
/** Samples along a face, and the sheet's sizes one behind the other: 32,640 samples. */
export const SIZES = [64, 32, 16, 8] as const;
const STARTS = SIZES.map((_, k) => SIZES.slice(0, k).reduce((s, n) => s + 6 * n * n, 0));
export const SAMPLES = SIZES.reduce((s, n) => s + 6 * n * n, 0);

/** What `paper.ts` says in the card's words of a cell that covers over 25 km: the land so many times steeper than it is; the pale rim so many samples of level 0 wide, which is all a sheet knows of it: 1.8 cells at 40 cells of radius, one cell from some 25 down. The sheet's two smallest sizes know of no rim, so it goes between 20 and 10 cells, a patch at a time. */
const BALL = { steep: 60, rim: 2.8 } as const;

/** The sixteen inks in four bits: PAPER's names without its gaps. */
const OF16 = Uint8Array.from(PAPER.map((n, k) => (n === '' ? -1 : k)).filter((k) => k >= 0)), TO16 = PAPER.map((_, k) => OF16.indexOf(k));
/** A slope's six bits, as the card's sheet has its eight: finer where it is small, up to 0.3. */
const MOST = 0.3, lean6 = (g: number): number => Math.round(Math.sign(g) * Math.sqrt(Math.min(Math.abs(g), MOST) / MOST) * 31) + 32, LEAN = Float64Array.from({ length: 64 }, (_, k) => { const x = (k - 32) / 31; return x * Math.abs(x) * MOST; });
/** How far the coast is: sixteenths of a sample of level 0. */
const FINE = 16;

/** One face of level 0: its shares (fifteen to a sample, `grown/shares.ts`) and its heights, SIDE a side. */
export type Face = { shares: ArrayLike<number>; h: ArrayLike<number> };
const KINDS = 15, FRESH = 13, SEA = 14, LOTS = KINDS + 3; // (After the kinds: how much of the sea is pale, middling, deep.)

/** Which ink so much of everything is. Coasts first: land or water by which has more. `force`: 1 land, 2 water, whatever has more. */
const one = new Float64Array(LOTS);
function inkOf(a: Float64Array, o: number, force = 0): number {
  let land = 0; for (let q = 0; q < FRESH; q += 1) land += a[o + q];
  const water = a[o + FRESH] + a[o + SEA], dry = force === 1 ? land > 0 : force === 2 ? water <= 0 : land >= water;
  for (let q = 0; q < KINDS; q += 1) one[q] = q < FRESH === dry ? a[o + q] : 0;
  const ink = leadOf(one, 0); if (ink !== NUMBER.SEA) return ink;
  const p = a[o + KINDS], s = a[o + KINDS + 1], d = a[o + KINDS + 2]; return p > s && p > d ? NUMBER.SHALLOWS : d > s ? NUMBER.DEEP : NUMBER.SEA;
}
const wet = (ink: number): boolean => ink >= NUMBER.FRESH;

/** The four samples beside one, over the faces' edges too (their numbers in one list of all six faces). */
const BESIDE = new Map<number, Int32Array>();
function besideOf(n: number): Int32Array {
  const had = BESIDE.get(n); if (had !== undefined) return had;
  const out = new Int32Array(6 * n * n * 4), P: Three = [0, 0, 0];
  for (let f = 0; f < 6; f += 1) for (let j = 0; j < n; j += 1) for (let i = 0; i < n; i += 1) [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([a, b], k) => {
    const x = i + a, y = j + b, o = ((f * n + j) * n + i) * 4 + k; if (x >= 0 && y >= 0 && x < n && y < n) { out[o] = (f * n + y) * n + x; return; }
    facePoint(f, (2 * x + 1) / n - 1, (2 * y + 1) / n - 1, P); out[o] = placeOf(P, n);
  });
  BESIDE.set(n, out); return out;
}
/** The sample a way from the middle lies in. */
export function placeOf(p: ArrayLike<number>, n: number): number {
  let f = 0, top = -1; for (let k = 0; k < 6; k += 1) { const d = dot(p, FACES[k]); if (d > top) { top = d; f = k; } }
  const F = FACES[f], a = (p[0] * F[3] + p[1] * F[4] + p[2] * F[5]) / top, b = (p[0] * F[6] + p[1] * F[7] + p[2] * F[8]) / top, in_ = (v: number): number => Math.min(n - 1, Math.max(0, Math.floor(((v + 1) / 2) * n)));
  return (f * n + in_(b)) * n + in_(a);
}

/** AN ISLAND OR A LAKE THAT WOULD VANISH in the next size and was over a sample wide stays that one size more: where it has most, there it stands. (`was`: the finer inks; what was only kept there isn't kept twice.) */
function keepSmall(was: Uint8Array, kept: Uint8Array, all: Float64Array, now: Uint8Array, n: number): Uint8Array {
  const m = n / 2, beside = besideOf(n), seen = new Uint8Array(was.length), stays = new Uint8Array(now.length), mine: number[] = [], up = (k: number): number => { const i = k % n, j = ((k / n) | 0) % n, f = (k / (n * n)) | 0; return (f * m + (j >> 1)) * m + (i >> 1); };
  for (let s = 0; s < was.length; s += 1) {
    if (seen[s] === 1) continue; const w = wet(was[s]); mine.length = 0; mine.push(s); seen[s] = 1;
    for (let q = 0; q < mine.length && mine.length < 4000; q += 1) for (let k = 0; k < 4; k += 1) { const o = beside[mine[q] * 4 + k]; if (seen[o] === 0 && wet(was[o]) === w) { seen[o] = 1; mine.push(o); } }
    if (mine.length < 2 || mine.length > 40 || mine.every((k) => kept[k] === 1) || mine.some((k) => wet(now[up(k)]) === w)) continue;
    let best = -1, most = 0; for (const k of mine) { const o = up(k) * LOTS; let land = 0; for (let q = 0; q < FRESH; q += 1) land += all[o + q]; const much = w ? all[o + FRESH] + all[o + SEA] : land; if (much > most) { most = much; best = up(k); } }
    if (best >= 0) { now[best] = inkOf(all, best * LOTS, w ? 2 : 1); stays[best] = 1; }
  }
  return stays;
}

/** THE SMALL SHEET of a world, out of its level 0. */
export function smallSheet(faces: readonly Face[]): Uint16Array {
  const out = new Uint16Array(SAMPLES), step = (2 * RADIUS) / CORE, N = SIDE * SIDE, first = SIZES[0], many = 6 * first * first;
  let all = new Float64Array(many * LOTS), gx = new Float64Array(many), gy = new Float64Array(many); const coast = new Float64Array(6 * N);
  faces.forEach(({ shares, h }, f) => {
    const sea = new Uint8Array(N), lx = new Float64Array(N), ly = new Float64Array(N); for (let k = 0; k < N; k += 1) sea[k] = leadOf(shares, k * KINDS) === NUMBER.SEA ? 1 : 0;
    // How it leans, read broad, in metres to a metre along the ball: the card's own sums for a square's sheet (paper.ts, `sheetF`).
    for (let y = 0; y < SIDE; y += 1) for (let x = 0; x < SIDE; x += 1) {
      const k = y * SIDE + x; let w9 = 0, da = 0, db = 0, near = 9801;
      for (let b = -4; b <= 4; b += 1) for (let a = -4; a <= 4; a += 1) {
        const u = Math.min(SIDE - 1, Math.max(0, x + a)), v = Math.min(SIDE - 1, Math.max(0, y + b)), c = v * SIDE + u; if (sea[c] !== sea[k]) { const d2 = a * a + b * b; if (d2 < near) near = d2; } if (Math.abs(a) > 3 || Math.abs(b) > 3) continue;
        const z = h[c] > 0 ? h[c] : 0, w = ROUND[(b + 3) * 7 + a + 3]; w9 += w; da += w * z * a; db += w * z * b;
      }
      const s = w9 * BROAD * BROAD * step, A = ((x - EDGE) / CORE) * 2 - 1, B = ((y - EDGE) / CORE) * 2 - 1, m = 1 + A * A + B * B, la = Math.sqrt(1 + B * B) / m, lean = (-A * B) / (m * m) / la, lb = Math.sqrt(Math.max(1e-6, (1 + A * A) / (m * m) - lean * lean));
      lx[k] = da / s / la; ly[k] = (db / s - lx[k] * lean) / lb; coast[f * N + k] = sea[k] === 1 ? Math.sqrt(near) - 0.5 : 0;
    }
    // A sample of the first size covers two steps of level 0 each way: the one in its middle whole, those on its rim shared with what lies beside.
    for (let j = 0; j < first; j += 1) for (let i = 0; i < first; i += 1) {
      const to = (f * first + j) * first + i;
      for (let b = 0; b < 3; b += 1) for (let a = 0; a < 3; a += 1) {
        const k = (EDGE + 2 * j + b) * SIDE + EDGE + 2 * i + a, w = ((a === 1 ? 2 : 1) * (b === 1 ? 2 : 1)) / 16; gx[to] += w * lx[k]; gy[to] += w * ly[k];
        for (let q = 0; q < KINDS; q += 1) all[to * LOTS + q] += w * shares[k * KINDS + q];
        all[to * LOTS + KINDS + (h[k] > -DEPTHS[0] ? 0 : h[k] > -DEPTHS[1] ? 1 : 2)] += w * shares[k * KINDS + SEA];
      }
    }
  });
  let was: Uint8Array = new Uint8Array(0), kept: Uint8Array = new Uint8Array(0);
  SIZES.forEach((n, s) => {
    if (s > 0) { // (Four into one, all that lies there.)
      const m = n * 2, more = new Float64Array(6 * n * n * LOTS), x2 = new Float64Array(6 * n * n), y2 = new Float64Array(6 * n * n);
      for (let k = 0; k < 6 * m * m; k += 1) { const i = k % m, j = ((k / m) | 0) % m, to = (((k / (m * m)) | 0) * n + (j >> 1)) * n + (i >> 1); x2[to] += gx[k] / 4; y2[to] += gy[k] / 4; for (let q = 0; q < LOTS; q += 1) more[to * LOTS + q] += all[k * LOTS + q] / 4; }
      all = more; gx = x2; gy = y2;
    }
    const now = new Uint8Array(6 * n * n); for (let k = 0; k < now.length; k += 1) now[k] = inkOf(all, k * LOTS);
    kept = s > 0 ? keepSmall(was, kept, all, now, n * 2) : new Uint8Array(now.length); was = now;
    for (let k = 0; k < now.length; k += 1) {
      const i = k % n, j = ((k / n) | 0) % n, f = (k / (n * n)) | 0, sea = now[k] >= NUMBER.SHALLOWS;
      out[STARTS[s] + k] = TO16[now[k]] + (sea ? n < 32 ? 65520 : Math.min(4095, Math.round(offOf(coast, f * N, i, j, CORE / n) * FINE)) * 16 : (lean6(gx[k]) + lean6(gy[k]) * 64) * 16);
    }
  });
  return out;
}
/** How far the coast is from most of a sample's sea: the middle one of all its distances (`w` steps of level 0 each way, both rims with it). */
function offOf(coast: Float64Array, face: number, i: number, j: number, w: number): number {
  const all: number[] = []; for (let b = 0; b <= w; b += 1) for (let a = 0; a <= w; a += 1) { const c = coast[face + (EDGE + j * w + b) * SIDE + EDGE + i * w + a]; if (c > 0) all.push(c); }
  return all.length === 0 ? 0 : all.sort((p, q) => p - q)[all.length >> 1];
}
/** How broad a slope is read, in samples (`paper.ts` BROAD), and how much each sample round one counts. */
const BROAD = 1.7, ROUND = Float64Array.from({ length: 49 }, (_, k) => { const a = (k % 7) - 3, b = Math.floor(k / 7) - 3; return Math.exp(-(a * a + b * b) / (2 * BROAD * BROAD)); });

/* ---- The drawing. */
/** An eye before the ball, all in the land's own frame: where it is (radii from the middle), its three ways, how wide a cell is (at one ahead), the cell that lies straight ahead, and the sun's way. */
export type From = { at: Three; right: Three; down: Three; ahead: Three; cell: number; cx: number; cy: number; sun: Three };
/** How many cells of radius the ball has for it. */
export const cellsOf = (d: From): number => 1 / Math.sqrt(Math.max(1e-9, dot(d.at, d.at) - 1)) / d.cell;
/** The ball as a disc: its middle and radius (cells), how far off the eye is (radii), the way from the facing frame (right, down, away from one) to the land's, a row after another. */
export function fromDisc(cx: number, cy: number, r: number, away: number, M: ArrayLike<number>, sun: Three): From {
  const D = Math.min(1e4, away), way = (k: number): Three => [M[k], M[3 + k], M[6 + k]], z = way(2); return { at: [-z[0] * D, -z[1] * D, -z[2] * D], right: way(0), down: way(1), ahead: z, cell: 1 / Math.sqrt(D * D - 1) / r, cx, cy, sun };
}
const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** What of the light goes by how high the sun stands, and what of the air by how flat one looks: told once for a look, read at every cell. */
const SUNS = 1024, WAYS = 512;
type Tables = { look: Look; inks: Float64Array; day: Float64Array; floor: Float64Array; fade: Float64Array; dusk: Float64Array; air: Float64Array; there: Float64Array; /** How much of the night there is (`light-words.ts` says the same to the card). */ dark: Float64Array };
let told: Tables | null = null;
function tablesFor(look: Look): Tables {
  if (told !== null && told.look === look) return told;
  const day = new Float64Array(SUNS * 3), floor = new Float64Array(SUNS * 3), fade = new Float64Array(SUNS), dusk = new Float64Array(SUNS), air = new Float64Array(WAYS * 3), there = new Float64Array(WAYS * 3), dark = new Float64Array(SUNS), up = through(look.air), { uAirClean: C, uAirLow: L, uAirBend: B } = look.air, V = [0, 0, 0];
  for (let k = 0; k < SUNS; k += 1) {
    const z = ((k + 0.5) / SUNS) * 2 - 1, sky = 0.05 + 0.95 * smooth(-0.2, 0.1, z), sun = Math.min(0.6822, Math.max(0, z) * 1.22) * smooth(-0.03, 0.06, z);
    for (let c = 0; c < 3; c += 1) day[k * 3 + c] = look.skyInk[c] * sky + look.sunInk[c] * sun;
    for (let c = 0; c < 3; c += 1) floor[k * 3 + c] = (LIGHTS.floor[c] / 255) * smooth(0, 0.3, z); fade[k] = look.dead === true ? 1 - smooth(0, 0.2, z) : 0.7 * (1 - smooth(0.08, 0.5, z)); dusk[k] = 0.04 + 0.96 * smooth(-0.15, 0.2, z); dark[k] = look.night === undefined ? 0 : 1 - smooth(-0.2, 0.1, z);
  }
  const own = { none: B[1] < 0.5, clean: [C[0], C[1], C[2]] as const, high: C[3], low: [L[0], L[1], L[2]] as const, lowHigh: L[3], bend: B[0] }, R = RADIUS / 1000;
  for (let k = 0; k < WAYS; k += 1) {
    // (The way begins where the air does, 90 km over the ground.)
    const down = (k + 0.5) / WAYS, across = 1 - down * down, far = Math.sqrt(R * R * down * down + 90 * (90 + 2 * R)) - R * down; veil(own, 90, 0, far, V);
    for (let c = 0; c < 3; c += 1) { air[k * 3 + c] = Math.max(0, 1 - (1 - V[c]) * up[c]) * smooth(0.95, 1, across); there[k * 3 + c] = look.round[c] + (look.there[c] - look.round[c]) * across * across; }
  }
  return (told = { look, inks: Float64Array.from(look.paper), day, floor, fade, dusk, air, there, dark });
}
/** A patch's own number, 0 to 1, fixed to the ground. */
const chance = (k: number): number => { let h = Math.imul(k ^ 0x9e3779b9, 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const CHANCES = SIZES.map((n) => Float32Array.from({ length: 6 * n * n }, (_, k) => chance(k + n * 7919)));
const Q = new Uint16Array(4), INKS = PAPER.length, RIM = BALL.rim * FINE, { lit: LIT, dark: DARK } = LIGHTS;

/** THE SMALL BALL into the page's cells (as `pixel` packs them). How many cells it laid. */
export function drawAfar(pixels: Uint32Array, w: number, h: number, sheet: Uint16Array, look: Look, d: From): number {
  const { cx, cy, sun: S, at: O, right: E, down: G, ahead: H, cell: wide } = d, r = cellsOf(d), T = tablesFor(look), { day, floor, fade, dusk, air, there, dark } = T, N = look.night, two = N !== undefined && N.twoLit > 0, P = T.inks, [O0, O1, O2] = O, D2 = dot(O, O) - 1, e0_ = E[0] * wide, e1_ = E[1] * wide, e2_ = E[2] * wide, g0_ = G[0] * wide, g1_ = G[1] * wide, g2_ = G[2] * wide;
  // Which sizes: the ball's own, and how much of the finer one there still is.
  const lie = Math.min(3, Math.max(0, Math.log2(AFAR.from / r))), s = Math.min(2, Math.floor(lie)), finer = 1 - (lie - s), n = SIZES[s], m = n / 2, A = STARTS[s], B = STARTS[s + 1], luck = CHANCES[s + 1], half = n / 2, flattest = 1 - 0.95;
  // (Where it lies in the picture: a ball aside of straight ahead is a little longer than wide, so by its middle and a fifth more than its radius there.)
  const oz = -dot(O, H), mx = cx - dot(O, E) / oz / wide, my = cy - dot(O, G) / oz / wide, aside = Math.hypot(mx - cx, my - cy) * wide, reach = r * (1 + 1.5 * aside), x0 = Math.max(0, Math.floor(mx - reach)), x1 = Math.min(w - 1, Math.ceil(mx + reach)), y0 = Math.max(0, Math.floor(my - reach)), y1 = Math.min(h - 1, Math.ceil(my + reach)); let laid = 0; const much = nightFrom((Math.sqrt(D2 + 1) - 1) * RADIUS);
  if (!(oz > 0)) return 0;
  for (let y = y0; y <= y1; y += 1) {
    // (No farther out in a row than the ball can reach.)
    const wide_ = Math.sqrt(Math.max(0, (reach + 1) * (reach + 1) - (y + 0.5 - my) * (y + 0.5 - my))), from = Math.max(x0, Math.floor(mx - wide_)), to = Math.min(x1, Math.ceil(mx + wide_));
    for (let x = from; x <= to; x += 1) {
    // A CELL TAKES THE INK MOST OF ITS FOUR QUARTERS HAVE (the first of them where two have as many), and how those lean.
    let many = 0, thin = 0, a0 = 0, a1 = 0, a2 = 0, X = 0, Y = 0, Z = 0, level = 0;
    for (let q = 0; q < 4; q += 1) {
      const u = x + 0.25 + (q & 1) * 0.5 - cx, v = y + 0.25 + (q >> 1) * 0.5 - cy, d0 = H[0] + u * e0_ + v * g0_, d1 = H[1] + u * e1_ + v * g1_, d2 = H[2] + u * e2_ + v * g2_, l2 = d0 * d0 + d1 * d1 + d2 * d2, on = O0 * d0 + O1 * d1 + O2 * d2, in_ = on * on - l2 * D2; if (in_ <= 0) continue;
      const deep = Math.sqrt(in_), t = (-on - deep) / l2, x_ = O0 + t * d0, y_ = O1 + t * d1, z_ = O2 + t * d2, ax = x_ < 0 ? -x_ : x_, ay = y_ < 0 ? -y_ : y_, az = z_ < 0 ? -z_ : z_; X += x_; Y += y_; Z += z_;
      let f: number, g: number, e: number; // (`FACES`, said out: outward, right, up)
      if (ax >= ay && ax >= az) { f = x_ > 0 ? 0 : 1; g = -z_ / x_; e = y_ / ax; } else if (ay >= az) { f = y_ > 0 ? 2 : 3; g = x_ / ay; e = -z_ / y_; } else { f = z_ > 0 ? 4 : 5; g = x_ / z_; e = y_ / az; }
      let i = ((g + 1) * half) | 0, j = ((e + 1) * half) | 0; if (i >= n) i = n - 1; if (j >= n) j = n - 1;
      const up = (f * m + (j >> 1)) * m + (i >> 1); Q[many] = finer >= 1 || luck[up] < finer ? sheet[A + (f * n + j) * n + i] : sheet[B + up]; many += 1;
      if (in_ < flattest * l2) { const flat = (deep / Math.sqrt(l2)) * WAYS, k = (flat | 0) * 3; thin += 1; level += flat; a0 += air[k]; a1 += air[k + 1]; a2 += air[k + 2]; } // (The line of air on the rim is thinner than a cell: of each quarter its own.)
    }
    if (many < 2) continue; // (Half the cell at the least, or it is sky.)
    let best = Q[0], most = 0; const alike = many === 4 && (((best ^ Q[1]) | (best ^ Q[2]) | (best ^ Q[3])) & 15) === 0; if (!alike) for (let q = 0; q < many; q += 1) { let c = 0; for (let o = q; o < many; o += 1) if (((Q[o] ^ Q[q]) & 15) === 0) c += 1; if (c > most) { most = c; best = Q[q]; } }
    let ink = OF16[best & 15]; const sea = ink >= NUMBER.SHALLOWS;
    // Its middle: how high the sun stands there (and, on the rim, how flat one looks).
    const part = 1 / many; X *= part; Y *= part; Z *= part; const sz = X * S[0] + Y * S[1] + Z * S[2], k = Math.min(SUNS - 1, Math.max(0, ((sz + 1) * (SUNS / 2)) | 0)), way = thin === 0 ? 0 : Math.min(WAYS - 1, (level / thin) | 0);
    let light = 1;
    if (sea) { if (ink !== NUMBER.SHALLOWS) { let near = 0; for (let q = 0; q < many; q += 1) if (((Q[q] ^ best) & 15) === 0) near += (Q[q] >> 4) - RIM; if (near < 0) ink = NUMBER.SHALLOWS; } }
    else if (sz > 0.01 && ink !== NUMBER.FRESH) {
      let gx = 0, gy = 0, all = 0; if (alike) { all = 4; gx = LEAN[(Q[0] >> 4) & 63] + LEAN[(Q[1] >> 4) & 63] + LEAN[(Q[2] >> 4) & 63] + LEAN[(Q[3] >> 4) & 63]; gy = LEAN[Q[0] >> 10] + LEAN[Q[1] >> 10] + LEAN[Q[2] >> 10] + LEAN[Q[3] >> 10]; } else for (let q = 0; q < many; q += 1) if (((Q[q] ^ best) & 15) === 0) { gx += LEAN[(Q[q] >> 4) & 63]; gy += LEAN[Q[q] >> 10]; all += 1; }
      gx *= BALL.steep / all; gy *= BALL.steep / all;
      const ax = X < 0 ? -X : X, ay = Y < 0 ? -Y : Y, az = Z < 0 ? -Z : Z, F = FACES[ax >= ay && ax >= az ? (X > 0 ? 0 : 1) : ay >= az ? (Y > 0 ? 2 : 3) : Z > 0 ? 4 : 5];
      // (East-like and north-like there, as the card has them: along the face's right, and square to it.)
      const on = F[3] * X + F[4] * Y + F[5] * Z; let e0 = F[3] - X * on, e1 = F[4] - Y * on, e2 = F[5] - Z * on; const len = 1 / Math.sqrt(e0 * e0 + e1 * e1 + e2 * e2); e0 *= len; e1 *= len; e2 *= len;
      let n0 = Y * e2 - Z * e1, n1 = Z * e0 - X * e2, n2 = X * e1 - Y * e0; if (n0 * F[6] + n1 * F[7] + n2 * F[8] < 0) { n0 = -n0; n1 = -n1; n2 = -n2; }
      const se = S[0] * e0 + S[1] * e1 + S[2] * e2, sn = S[0] * n0 + S[1] * n1 + S[2] * n2, flat = Math.sqrt(se * se + sn * sn) || 1, low = sz < 0.64 ? sz : 0.64, told_ = (low - ((gx * se + gy * sn) / flat) * Math.sqrt(1 - low * low)) / Math.sqrt(1 + gx * gx + gy * gy) / low, out = Math.sqrt(X * X + Y * Y + Z * Z), got = look.dead === true ? tearLight(told_, sz, X / out, Y / out, Z / out, 1 / r) : told_;
      light = got > LIT ? 2 : got < DARK ? 0 : 1;
    }
    let night = dark[k], tz = 0, t2 = 0, sun2 = 0, lamp = 0, grey = 0; if (N !== undefined && (night > 0 || two)) {
      if (two) { tz = X * N.twoWay[0] + Y * N.twoWay[1] + Z * N.twoWay[2]; t2 = N.twoLit * smooth(-0.2, 0.1, tz); sun2 = Math.min(1.25, Math.max(0, tz) * 1.22) * smooth(-0.03, 0.06, tz); t2 = 0.95 * Math.max(0, t2 - (1 - night)); night = Math.min(night, 1 - N.twoLit * smooth(-0.2, 0.1, tz)); }
      const m = X * N.lampWay[0] + Y * N.lampWay[1] + Z * N.lampWay[2]; lamp = Math.max(0, m) * smooth(0, 0.1, m);
    }
    const o = (light * INKS + ink) * 3, plain = (INKS + ink) * 3; if (night > 0) for (let q = 0; q < 3; q += 1) grey += (P[o + q] + (light === 0 ? (P[plain + q] - P[o + q]) * fade[k] : 0)) * (q === 0 ? 0.3 : q === 1 ? 0.59 : 0.11);
    let cell = 0xff000000;
    for (let q = 0; q < 3; q += 1) {
      let i = P[o + q]; if (light === 0) i += (P[plain + q] - i) * fade[k];
      const own = i; i *= day[k * 3 + q]; if (!sea) { const f = floor[k * 3 + q]; if (i < f) i = f; }
      if (N !== undefined) { if (two) i += own * (look.skyInk[q] * t2 + N.two[q] * sun2); if (night > 0) i += night * (own + (grey - own) * 0.7 * night) * (N.sky[q] + lamp * N.lamp[q]) * much; }
      if (thin > 0) i += (Math.max(there[way * 3 + q] * (two ? Math.max(dusk[k], (N as NonNullable<typeof N>).twoLit * smooth(-0.15, 0.2, tz)) : dusk[k]), N === undefined ? 0 : N.air[q] * night) - i) * ((q === 0 ? a0 : q === 1 ? a1 : a2) / many); cell |= (i >= 1 ? 255 : i <= 0 ? 0 : (i * 255 + 0.5) | 0) << (q * 8);
    }
    pixels[y * w + x] = cell >>> 0; laid += 1;
    }
  }
  return laid;
}
