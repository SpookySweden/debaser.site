/**
 * LAND WITHOUT WATER: a whole square at once, the same numbers as `dead-square.ts` has a sample at a time (`sample`, planet.ts), for a fifth of the time.
 *
 *  - WHAT IS SMOOTH OVER THE SQUARE (the warp, the plates, the lower octaves of the hills, how a rim wanders) is reckoned at every second or fourth sample and laid between by a cubic; only what is too fine for
 *    that is reckoned at each. The places it is reckoned at are the face's own samples, so two neighbours come to the same number along their edge.
 *  - WHAT HAPPENED TO IT is laid down as a painter does: one thing after another over all the samples it reaches, and between two of them the small craters that fell between, each looked up once for the square.
 *
 * It says over again what planet.ts (`rawHeight`), finish.ts (`finishOver`) and past.ts (`pastAt` and its shapes) keep to themselves, for a dead world alone. Those are other hands' files and will change: so before a world's
 * first square some places of it are held against `sample` itself (`fastHolds`), and a world for which they don't agree is made the plain way. Everybody asks the same places, so everybody makes the same land.
 */
import { GRAD, hash32, snoise } from '../noise';
import { deepNow, rimNow, type Happening, type Past } from '../past';
import { OUT, RELIEF, sample, type World } from '../planet';
import { ASIDE, MAPPED, TOO_STEEP, aside, atLarge, kindAt, lieOf, tornKinds, type DeadLie } from './dead-square';
import { CORE, EDGE, FACES, SIDE, facePoint, type Three } from './squares';

const N = SIDE * SIDE;
/** Every how many samples the smooth is reckoned, by level; from the last on that one. */
const EVERY = [1, 2, 2, 4] as const;
/** An octave is smooth enough for that where so much of its wave lies between two of those places. */
const BENDS = 0.5;
/** ...and for what a rim wanders by: there a wall moves with it, and a wall is as steep as a sample allows, so this has to be nearer the truth; most of all where a sample is wider than a wall. */
const BENDS_WALL = [0.125, 0.125, 0.125, 0.125, 0.125, 0.125, 0.25] as const;

const smooth = (a: number, b: number, x: number): number => { const t = x <= a ? 0 : x >= b ? 1 : (x - a) / (b - a); return t * t * (3 - 2 * t); };
const smoothSlope = (a: number, b: number, x: number): number => { const t = (x - a) / (b - a); return t <= 0 || t >= 1 ? 0 : (6 * t * (1 - t)) / (b - a); };
const fadeOf = (f: number, fp: number): number => { const k = f * fp; return k <= 1 ? 1 : k >= 2 ? 0 : 2 - k; };

/* ------------------------------------------------------------------ the ground before its past: what of it is smooth */

/** What is reckoned at such a place: 0 the land without its hills, 1-3 its slope; 4 the hills' lower octaves, 5-7 the sum of their waves' slopes (what damps the finer ones), 8-10 their own slope; 11 the calm ground, 12-14 its slope; 15 how a rim wanders, 16-18 its slope; 19 what frays the kinds' edges. */
const FIELDS = 20;
const AT = new Float64Array(FIELDS);
const PLATES = 64;
const DOT = new Float64Array(PLATES), NEAR = new Int32Array(PLATES), OFF = new Float64Array(PLATES), DE = new Float64Array(PLATES * 3), J = new Float64Array(9);
const WARP = 1.6, BLEND = 0.09;
/** finish.ts: the calm slope's own fineness. */
const CALM_FP = 0.003 * 2 * 0.6;

/** planet.ts `rawHeight` with its slope, twice over (as fine as `fp` shows, and as the calm ground has it), its hills only up to octave `top`. */
function smoothAt(w: World, x: number, y: number, z: number, fp: number, top: number, calm: boolean): void {
  const s = [w.warpAmp, WARP] as const;
  const wx = snoise(w.warpNoise, x * WARP, y * WARP, z * WARP, true); J[0] = GRAD[0]; J[1] = GRAD[1]; J[2] = GRAD[2];
  const wy = snoise(w.warpNoise, x * WARP + 31.4, y * WARP + 17.2, z * WARP - 9.1, true); J[3] = GRAD[0]; J[4] = GRAD[1]; J[5] = GRAD[2];
  const wz = snoise(w.warpNoise, x * WARP - 22.6, y * WARP + 8.3, z * WARP + 41.7, true); J[6] = GRAD[0]; J[7] = GRAD[1]; J[8] = GRAD[2];
  const qx = x + s[0] * wx, qy = y + s[0] * wy, qz = z + s[0] * wz, cp = calm ? CALM_FP : fp;
  let h = 0, gx = 0, gy = 0, gz = 0, H = 0, Gx = 0, Gy = 0, Gz = 0, amp = w.contAmp, f = w.contFreq;
  for (let o = 0; o < 5; o += 1) {
    const a = fadeOf(f, fp), b = fadeOf(f, cp); if (a <= 0) break;
    const n = snoise(w.contNoise, qx * f, qy * f, qz * f, true), p = amp * a, q = amp * b;
    h += p * n; gx += p * f * GRAD[0]; gy += p * f * GRAD[1]; gz += p * f * GRAD[2];
    H += q * n; Gx += q * f * GRAD[0]; Gy += q * f * GRAD[1]; Gz += q * f * GRAD[2];
    amp *= 0.5; f *= 2.03;
  }
  // The plates. (No ranges where they meet and no rifts where they part: planet.ts takes both from a dead world, and `knows` asks for that.)
  const ql = Math.sqrt(qx * qx + qy * qy + qz * qz), ux = qx / ql, uy = qy / ql, uz = qz / ql, { plates, lift: lifts } = w;
  let d1 = -2, a1 = 0;
  for (let n = 0; n < w.plateCount; n += 1) { const d = ux * plates[n * 3] + uy * plates[n * 3 + 1] + uz * plates[n * 3 + 2]; DOT[n] = d; if (d > d1) { d1 = d; a1 = n; } }
  let near = 0, weights = 0, lifted = 0;
  for (let n = 0; n < w.plateCount; n += 1) {
    const e = d1 - DOT[n]; if (e >= BLEND) continue;
    const cx = plates[a1 * 3] - plates[n * 3], cy = plates[a1 * 3 + 1] - plates[n * 3 + 1], cz = plates[a1 * 3 + 2] - plates[n * 3 + 2], uc = ux * cx + uy * cy + uz * cz;
    NEAR[near] = n; OFF[near] = e; DE[near * 3] = (cx - uc * ux) / ql; DE[near * 3 + 1] = (cy - uc * uy) / ql; DE[near * 3 + 2] = (cz - uc * uz) / ql; near += 1;
    const wt = 1 - smooth(0, BLEND, e); weights += wt; lifted += wt * lifts[n];
  }
  const lift = lifted / weights; h += lift; H += lift;
  for (let i = 0; i < near; i += 1) {
    const dl = (-(lifts[NEAR[i]] - lift) * smoothSlope(0, BLEND, OFF[i])) / weights, ax = dl * DE[i * 3], ay = dl * DE[i * 3 + 1], az = dl * DE[i * 3 + 2];
    gx += ax; gy += ay; gz += az; Gx += ax; Gy += ay; Gz += az;
  }
  // The hills.
  const land = 0.5 + 2.5 * (H - w.seaPre), kc = w.hillAmp * (0.25 + 0.75 * Math.min(1, Math.max(0, land)));
  let sum = 0, hx = 0, hy = 0, hz = 0, dx = 0, dy = 0, dz = 0, lx = 0, ly = 0, lz = 0, csum = 0, cx = 0, cy = 0, cz = 0; AT[4] = 0; AT[5] = AT[6] = AT[7] = 0; AT[8] = AT[9] = AT[10] = 0; amp = 1; f = w.hillFreq;
  for (let o = 0; o < 18; o += 1) {
    const a = o < top ? fadeOf(f, fp) : 0, b = calm ? fadeOf(f, cp) : 0; if (a <= 0 && b <= 0) break;
    const n = snoise(w.hillNoise, x * f + 5.2, y * f - 1.3, z * f + 8.8, true); dx += GRAD[0]; dy += GRAD[1]; dz += GRAD[2];
    const p = amp / (1 + w.erosion * (dx * dx + dy * dy + dz * dz));
    if (o < top) { sum += p * a * n; hx += p * a * f * GRAD[0]; hy += p * a * f * GRAD[1]; hz += p * a * f * GRAD[2]; lx = dx; ly = dy; lz = dz; }
    csum += p * b * n; cx += p * b * f * GRAD[0]; cy += p * b * f * GRAD[1]; cz += p * b * f * GRAD[2];
    amp *= 0.5; f *= 2;
  }
  const k = s[0] * s[1];
  AT[0] = h; AT[1] = gx + k * (gx * J[0] + gy * J[3] + gz * J[6]); AT[2] = gy + k * (gx * J[1] + gy * J[4] + gz * J[7]); AT[3] = gz + k * (gx * J[2] + gy * J[5] + gz * J[8]);
  AT[4] = sum; AT[5] = lx; AT[6] = ly; AT[7] = lz; AT[8] = hx; AT[9] = hy; AT[10] = hz;
  const dm = 1 + (land > 0 && land < 1 ? w.hillAmp * 0.75 * 2.5 * csum : 0);
  AT[11] = H + kc * csum; AT[12] = (Gx + k * (Gx * J[0] + Gy * J[3] + Gz * J[6])) * dm + kc * cx; AT[13] = (Gy + k * (Gx * J[1] + Gy * J[4] + Gz * J[7])) * dm + kc * cy; AT[14] = (Gz + k * (Gx * J[2] + Gy * J[5] + Gz * J[8])) * dm + kc * cz;
}

/* ------------------------------------------------------------------ the past's shapes, as past.ts has them */

/** How far a rim is off its way (past.ts `wander`): octaves `from` to `to` of the finer ones, added onto [0] and its slope [1..3]. */
const W = new Float64Array(4);
function wanderOn(p: Past, x: number, y: number, z: number, fp: number, from: number, to: number): void {
  let f = 23, calm = 0.4;
  for (let o = 0; o < to; o += 1, f *= 2.7, calm *= 0.62) {
    if (o < from) continue; const k = f * fp; if (k >= 2) return;
    const a = ((k <= 1 ? 1 : 2 - k) * calm) / f; W[0] += a * snoise(p.lobes, x * f + 5, y * f, z * f - o, true); W[1] += a * f * GRAD[0]; W[2] += a * f * GRAD[1]; W[3] += a * f * GRAD[2];
  }
}
const wallOf = (high: number, fp: number): number => { const w = (high * RELIEF) / 0.6; return w > fp ? w : fp; };
const DROWNED = 0.05, GONE = 0.86, BROKEN = 13;
const B = new Float64Array(5);
function ring(at: number, wide: number, high: number, q: number): void { const t = (q - at) / wide; if (t <= -1 || t >= 1) return; const v = 1 - t * t; B[0] += high * v * v; B[1] -= (high * 4 * v * t) / wide; }
function basin(e: Happening, q: number, fp: number, wob: number): void {
  const { size, soft } = e, deep = deepNow(e), rim = rimNow(e), broken = 1 + BROKEN * soft * wob;
  B[2] = GONE * (1 - smooth(0.9, 1.7, q)); B[3] = -GONE * smoothSlope(0.9, 1.7, q);
  if (q >= 1) {
    const t = q - 1, end = t >= 1 ? 0 : (1 - t) * (1 - t), thin = 1 / (q * q * q);
    B[0] = rim * thin * end * broken; B[1] = t >= 1 ? 0 : rim * ((-3 * thin * end) / q - 2 * (1 - t) * thin) * broken; B[4] = rim * thin * end * BROKEN * soft;
  } else {
    const foot = (size < 0.03 ? 0.45 : size < 0.12 ? 0.68 : 0.76) * (1 - 0.75 * soft), t = q <= foot ? 0 : (q - foot) / (1 - foot), steps = size < 0.03 ? 1 : size < 0.12 ? 2 : 3, k = Math.min(steps - 1, Math.floor(t * steps)), u = t * steps - k;
    const wide = Math.min(0.9, (wallOf(((deep + rim) * 0.65) / steps, fp) * steps) / (size * (1 - foot))), old = Math.min(1, 1.8 * soft);
    const by = (1 - old) * (0.35 * t + (0.65 * (k + smooth(1 - wide, 1, u))) / steps) + old * t * t * (3 - 2 * t), dby = (1 - old) * (0.35 + 0.65 * smoothSlope(1 - wide, 1, u)) + old * 6 * t * (1 - t), climb = deep + rim * broken, left = e.deep * (1 - soft) * (1 - soft);
    B[0] = -deep + climb * by; B[1] = q <= foot ? 0 : (climb * dby) / (1 - foot); B[4] = rim * BROKEN * soft * by;
    if (size < 0.09) { const c = 0.16; if (size >= 0.02 && q < c) { const v = 1 - (q * q) / (c * c); B[0] += left * 0.45 * v * v; B[1] -= (left * 0.45 * 4 * v * q) / (c * c); } }
    else { ring(0.5, 0.055, left * 0.42, q); if (size > 0.32) ring(0.71, 0.04, left * 0.3, q); }
  }
  if (size > 0.32) ring(1.42, 0.09, rim * 0.75, q);
}
function dome(e: Happening, q: number, fp: number): void {
  B[0] = 0; B[1] = 0; B[2] = 0; B[3] = 0;
  if (e.what === 'swell') { if (q >= 1) return; const v = 1 - q * q; B[0] = e.deep * v * v; B[1] = -4 * e.deep * v * q; return; }
  if (q >= 1.1) return;
  B[2] = 1 - smooth(1, 1.1, q); B[3] = -smoothSlope(1, 1.1, q);
  const wide = Math.min(0.1, wallOf(e.deep * 0.24, fp) / e.size), cliff = 0.24 * (1 - smooth(1.02 - wide, 1.02, q)), dcliff = -0.24 * smoothSlope(1.02 - wide, 1.02, q), t = q < 1 ? 1 - q : 0;
  B[0] = e.deep * (cliff + 0.76 * t * (0.45 + 0.55 * t)); B[1] = e.deep * (dcliff - (q < 1 ? 0.76 * (0.45 + 1.1 * t) : 0));
  if (q < 0.15) { B[0] -= e.deep * 0.2 * (1 - smooth(0.09, 0.15, q)); B[1] += e.deep * 0.2 * smoothSlope(0.09, 0.15, q); }
}
/** What its flows left on a mountain's flank (past.ts `gullies`): [0] height, [1..3] how it changes, [4] rib or gully. */
const FLOWS = new Float64Array(5), GULLY = 0.034;
function gullies(p: Past, e: Happening, x: number, y: number, z: number, far: number, f: number, fp: number): void {
  FLOWS.fill(0); if (far < 1e-6 || f >= 1) return;
  const tx = (x - e.x) / far, ty = (y - e.y) / far, tz = (z - e.z) / far, on = 4 * f * (1 - f), don = (4 * (1 - 2 * f)) / e.size;
  let k = 2.1, turn = 9, high = e.deep * GULLY, share = 0.7;
  for (let o = 0; o < 4; o += 1, k *= 2.2, turn *= 2.2, high *= 0.3, share *= 0.4) {
    const fine = (k / far + turn) * fp; if (fine >= 0.6) return;
    const shown = fine <= 0.3 ? 1 : 2 - fine / 0.3, v = snoise(p.lobes, tx * k + x * turn, ty * k + y * turn, tz * k + z * turn, true) * shown, c = GRAD[0] * tx + GRAD[1] * ty + GRAD[2] * tz, m = high * shown * on, n = high * v * don;
    FLOWS[4] += v * share; FLOWS[0] += high * on * v;
    FLOWS[1] += m * ((k * (GRAD[0] - c * tx)) / far + turn * GRAD[0]) + n * tx; FLOWS[2] += m * ((k * (GRAD[1] - c * ty)) / far + turn * GRAD[1]) + n * ty; FLOWS[3] += m * ((k * (GRAD[2] - c * tz)) / far + turn * GRAD[2]) + n * tz;
  }
}
function line(e: Happening, s: number, on: number, fp: number): void {
  B[0] = 0; B[1] = 0; B[2] = 0;
  if (e.what === 'crack') {
    const half = e.own * (0.35 + 0.65 * on), a = s < 0 ? -s : s; if (a >= half * 1.5) return;
    const from = half - Math.min(half * 0.6, wallOf(e.deep * on, fp)), v = smooth(from, half, a);
    B[2] = -e.deep * (1 - v); B[0] = B[2] * on; B[1] = e.deep * on * smoothSlope(from, half, a) * (s < 0 ? -1 : 1); return;
  }
  const w = Math.min(0.03, wallOf(e.deep * on, 2 * fp)), back = 0.11; if (s <= 0 || s >= back) return;
  const up = smooth(0, w, s), down = 1 - smooth(w, back, s);
  B[2] = e.deep * up * down; B[0] = B[2] * on; B[1] = e.deep * on * (smoothSlope(0, w, s) * down - up * smoothSlope(w, back, s));
}

/* ------------------------------------------------------------------ the square */

const X = new Float64Array(N), Y = new Float64Array(N), Z = new Float64Array(N), H = new Float64Array(N), M = new Float64Array(N), PX = new Float64Array(N), PY = new Float64Array(N), PZ = new Float64Array(N), SX = new Float64Array(N), SY = new Float64Array(N), SZ = new Float64Array(N), LAVA = new Uint8Array(N);
const FULL = Array.from({ length: FIELDS }, () => new Float64Array(N));
/** The smooth reckoned: places along a side, one before the first sample to one after the last. */
const MOST = SIDE + 4;
const NODES = Array.from({ length: FIELDS }, () => new Float64Array(MOST * MOST)), ROWS = new Float64Array(MOST * SIDE);

/** From the places it was reckoned at onto every sample: a cubic through four, first along x, then along y. */
function spread(k: number, every: number, many: number): void {
  const A = NODES[k], O = FULL[k];
  if (every === 1) { O.set(A.subarray(0, N)); return; }
  for (let c = 0; c < SIDE; c += 1) {
    const q = Math.floor(c / every), t = (c - q * every) / every;
    if (t === 0) { for (let r = 0; r < many; r += 1) ROWS[r * SIDE + c] = A[r * many + q + 1]; continue; }
    const a = ((-t + 2) * t - 1) * t * 0.5, b = ((3 * t - 5) * t * t + 2) * 0.5, d = ((-3 * t + 4) * t + 1) * t * 0.5, e = (t - 1) * t * t * 0.5;
    for (let r = 0; r < many; r += 1) { const o = r * many + q; ROWS[r * SIDE + c] = a * A[o] + b * A[o + 1] + d * A[o + 2] + e * A[o + 3]; }
  }
  for (let r = 0; r < SIDE; r += 1) {
    const q = Math.floor(r / every), t = (r - q * every) / every, o = q * SIDE, to = r * SIDE;
    if (t === 0) { for (let c = 0; c < SIDE; c += 1) O[to + c] = ROWS[o + SIDE + c]; continue; }
    const a = ((-t + 2) * t - 1) * t * 0.5, b = ((3 * t - 5) * t * t + 2) * 0.5, d = ((-3 * t + 4) * t + 1) * t * 0.5, e = (t - 1) * t * t * 0.5;
    for (let c = 0; c < SIDE; c += 1) O[to + c] = a * ROWS[o + c] + b * ROWS[o + SIDE + c] + d * ROWS[o + 2 * SIDE + c] + e * ROWS[o + 3 * SIDE + c];
  }
}

/* finish.ts: flat planes where the land is steep or high. */
const PLANE = new Float64Array(4), AXES = [[0, 1, 2], [0, 1, 2], [1, 2, 0], [1, 2, 0], [2, 0, 1], [2, 0, 1]] as const, V = new Float64Array(3);
class Planes {
  private readonly had = new Map<number, number>();
  private last = -1; private a = 0; private b = 0; private c = 0;
  constructor(private readonly bare: World, private readonly d: number, private readonly fp: number) {}
  private corner(face: number, i: number, j: number): number {
    const key = (face * 8192 + i + 4096) * 8192 + j + 4096, got = this.had.get(key); if (got !== undefined) return got;
    const [m, a, b] = AXES[face], s = face % 2 === 0 ? 1 : -1, { d } = this; V[m] = s; V[a] = i * d * s; V[b] = j * d * s; const l = Math.sqrt(V[0] * V[0] + V[1] * V[1] + V[2] * V[2]), h = sample(this.bare, V[0] / l, V[1] / l, V[2] / l, Math.max(this.fp, d * 0.6), false);
    this.had.set(key, h); return h;
  }
  /** The plane under a place: its height, and its slope along the ball, into PLANE. */
  at(x: number, y: number, z: number): void {
    const ax = x < 0 ? -x : x, ay = y < 0 ? -y : y, az = z < 0 ? -z : z, face = ax >= ay && ax >= az ? (x > 0 ? 0 : 1) : ay >= az ? (y > 0 ? 2 : 3) : z > 0 ? 4 : 5, [m, a, b] = AXES[face], { d } = this;
    V[0] = x; V[1] = y; V[2] = z; const pm = V[m], u = V[a] / pm, v = V[b] / pm, gu = u / d, gv = v / d, i = Math.floor(gu), j = Math.floor(gv), fu = gu - i, fv = gv - j, low = fu + fv < 1, key = ((face * 8192 + i + 4096) * 8192 + j + 4096) * 2 + (low ? 0 : 1);
    if (key !== this.last) { this.last = key; this.b = this.corner(face, i + 1, j); this.c = this.corner(face, i, j + 1); this.a = low ? this.corner(face, i, j) : this.corner(face, i + 1, j + 1); }
    let h: number, du: number, dv: number;
    if (low) { h = this.a + (this.b - this.a) * fu + (this.c - this.a) * fv; du = (this.b - this.a) / d; dv = (this.c - this.a) / d; } else { h = this.a + (this.c - this.a) * (1 - fu) + (this.b - this.a) * (1 - fv); du = (this.a - this.c) / d; dv = (this.a - this.b) / d; }
    V[a] = du / pm; V[b] = dv / pm; V[m] = -(du * u) / pm - (dv * v) / pm; const out = V[0] * x + V[1] * y + V[2] * z; PLANE[0] = h; PLANE[1] = V[0] - out * x; PLANE[2] = V[1] - out * y; PLANE[3] = V[2] - out * z;
  }
}

/** The small craters of a square, seven numbers each: its middle, its radius, how deep, and how far its cell is looked for (past.ts asks only the eight cells next to a place). `rank`: before which of the list it fell. */
type Small = { x: number; y: number; z: number; r: number; deep: number; rim: number; rank: number; box: readonly number[] | null };
const FROM = 6.6, STEP = 1.9, LAYERS = 14;
function smallsOf(p: Past, f: number, a0: number, b0: number, a1: number, b1: number, fp: number): Small[] {
  const out: Small[] = [], F = FACES[f], m = F[0] !== 0 ? 0 : F[1] !== 0 ? 1 : 2, right = F[3] !== 0 ? 0 : F[4] !== 0 ? 1 : 2, up = 3 - m - right, sm = F[m], sr = F[3 + right], su = F[6 + up], C = [0, 0, 0];
  // How far the square runs along its two ways (on the ball itself): greatest and least at its corners and where it crosses a middle.
  const us = [a0, a1, ...(a0 < 0 && a1 > 0 ? [0] : [])], vs = [b0, b1, ...(b0 < 0 && b1 > 0 ? [0] : [])]; let r0 = 9, r1 = -9, t0 = 9, t1 = -9;
  for (const u of us) for (const v of vs) { const l = Math.sqrt(1 + u * u + v * v), r = (sr * u) / l, t = (su * v) / l; if (r < r0) r0 = r; if (r > r1) r1 = r; if (t < t0) t0 = t; if (t > t1) t1 = t; }
  let s = FROM;
  for (let layer = 0; layer < LAYERS; layer += 1, s *= STEP) {
    const k = 3 * s * fp * 3.2; if (k >= 2) break; const shown = k <= 1 ? 1 : 2 - k, worn = p.thick > 0 ? 1 / (1 + p.thick * 0.02 * s * s * p.age) : 1; if (worn < 0.02) break;
    const i0 = Math.floor(r0 * s - 0.5), i1 = Math.floor(r1 * s - 0.5) + 1, j0 = Math.floor(t0 * s - 0.5), j1 = Math.floor(t1 * s - 0.5) + 1;
    for (let i = i0; i <= i1; i += 1) for (let j = j0; j <= j1; j += 1) {
      // (Its middle lies between a quarter and three quarters of its cell, and within 0.29 of the ball.)
      const la = i + 0.25 > 0 ? i + 0.25 : i + 0.75 < 0 ? i + 0.75 : 0, lb = j + 0.25 > 0 ? j + 0.25 : j + 0.75 < 0 ? j + 0.75 : 0, ga = Math.max(i + 0.75, -i - 0.25), gb = Math.max(j + 0.75, -j - 0.25);
      const hi = (s + 0.29) * (s + 0.29) - la * la - lb * lb; if (hi <= 0) continue; const lo = Math.max(0, (s - 0.29) * (s - 0.29) - ga * ga - gb * gb), far = Math.sqrt(hi), close = Math.sqrt(lo), n0 = Math.floor(sm > 0 ? close - 0.75 : -far - 0.75), n1 = Math.floor(sm > 0 ? far - 0.25 : -close - 0.25) + 1;
      for (let n = n0; n <= n1; n += 1) {
        C[m] = n; C[right] = i; C[up] = j; const h1 = hash32(C[0] ^ p.seed, C[1], C[2]); if ((h1 & 0xffff) / 65536 > p.small) continue;
        const h2 = hash32(h1, 17, layer), mx = C[0] + 0.25 + (h2 & 0xffff) / 131072, my = C[1] + 0.25 + (h2 >>> 16) / 131072, mz = C[2] + 0.25 + (h1 >>> 16) / 131072, l = Math.sqrt(mx * mx + my * my + mz * mz) / s; if (l < 1 - 0.29 / s || l > 1 + 0.29 / s) continue;
        const h3 = hash32(h2, 3, layer), r = 0.33 / s / (1 + (0.9 * (h3 & 0xffff)) / 65536), share = (h3 >>> 16) / 65536, x = mx / (l * s), y = my / (l * s), z = mz / (l * s), reach = 1.5 * r;
        const safe = [x, y, z].every((v, c) => (v - reach) * s >= C[c] - 0.5 && (v + reach) * s < C[c] + 1.5);
        let rank = 0; while (rank < p.list.length && p.list[rank].share < share) rank += 1;
        out.push({ x, y, z, r, deep: 0.4 * Math.sqrt(r / 0.05) * (0.2 + 0.8 * share * share) * shown * worn, rim: 0.35 * share, rank, box: safe ? null : [(C[0] - 0.5) / s, (C[0] + 1.5) / s, (C[1] - 0.5) / s, (C[1] + 1.5) / s, (C[2] - 0.5) / s, (C[2] + 1.5) / s] });
      }
    }
  }
  return out;
}
/** One of them laid on what is there. */
function press(e: Small, F: readonly number[], a0: number, b0: number, step: number): void {
  const out = e.x * F[0] + e.y * F[1] + e.z * F[2]; if (out <= 0.2) return;
  const u = (e.x * F[3] + e.y * F[4] + e.z * F[5]) / out, v = (e.x * F[6] + e.y * F[7] + e.z * F[8]) / out, half = 1.5 * e.r * (1 + u * u + v * v) * (1 + 5 * e.r) + step, x0 = Math.max(0, Math.ceil((u - half - a0) / step)), x1 = Math.min(SIDE - 1, Math.floor((u + half - a0) / step)), y0 = Math.max(0, Math.ceil((v - half - b0) / step)), y1 = Math.min(SIDE - 1, Math.floor((v + half - b0) / step));
  const { x: ex, y: ey, z: ez, r, deep, box } = e, rim = deep * e.rim, most = 2.25 * r * r;
  for (let row = y0; row <= y1; row += 1) for (let k = row * SIDE + x0, end = row * SIDE + x1; k <= end; k += 1) {
    const x = X[k], y = Y[k], z = Z[k], dx = x - ex, dy = y - ey, dz = z - ez, d2 = dx * dx + dy * dy + dz * dz; if (d2 >= most) continue;
    if (box !== null && (x < box[0] || x >= box[1] || y < box[2] || y >= box[3] || z < box[4] || z >= box[5])) continue;
    const d = Math.sqrt(d2), q = d / r; let dq: number;
    if (q < 1) { H[k] += (rim + deep) * q * q - deep; dq = 2 * (rim + deep) * q; } else { const t = (q - 1) / 0.5; H[k] += rim * (1 - t * t * (3 - 2 * t)); dq = (rim * (-6 * t + 6 * t * t)) / 0.5; }
    if (d > 1e-12) { const g = dq / r / d; PX[k] += g * dx; PY[k] += g * dy; PZ[k] += g * dz; }
  }
}

/** Blocks of samples, so that what doesn't reach a block costs nothing there. */
const BLOCK = 8, BLOCKS = SIDE / BLOCK;
const MID = new Float64Array(BLOCKS * BLOCKS * 4);

/** Everything that happened, laid on H. `finer`: from which octave on the wandering is reckoned at each sample. */
function lay(p: Past, f: number, a0: number, b0: number, step: number, finer: number): void {
  const F = FACES[f], span = (SIDE - 1) * step, smalls = smallsOf(p, f, a0, b0, a0 + span, b0 + span, step);
  M.fill(1); PX.fill(0); PY.fill(0); PZ.fill(0); LAVA.fill(0);
  for (let c = 0; c < BLOCKS * BLOCKS; c += 1) {
    const i = (c % BLOCKS) * BLOCK, j = Math.floor(c / BLOCKS) * BLOCK, k = (j + 4) * SIDE + i + 4; let r = 0;
    for (const o of [j * SIDE + i, j * SIDE + i + 7, (j + 7) * SIDE + i, (j + 7) * SIDE + i + 7]) { const dx = X[o] - X[k], dy = Y[o] - Y[k], dz = Z[o] - Z[k]; r = Math.max(r, dx * dx + dy * dy + dz * dz); }
    MID[c * 4] = X[k]; MID[c * 4 + 1] = Y[k]; MID[c * 4 + 2] = Z[k]; MID[c * 4 + 3] = Math.sqrt(r) * 1.02;
  }
  const by: Small[][] = p.list.map(() => []); by.push([]); for (const e of smalls) by[e.rank].push(e);
  const W0 = FULL[15], W1 = FULL[16], W2 = FULL[17], W3 = FULL[18], done = finer < 7 ? new Uint8Array(N) : null;
  for (let n = 0; n <= p.list.length; n += 1) {
    for (const e of by[n]) press(e, F, a0, b0, step);
    if (n === p.list.length) break;
    const e = p.list[n];
    if (e.what === 'flood') {
      for (let k = 0; k < N; k += 1) {
        const level = e.deep + e.px * X[k] + e.py * Y[k] + e.pz * Z[k]; if (H[k] >= level) continue;
        LAVA[k] = 1; H[k] = level + (H[k] - level) * DROWNED; M[k] *= DROWNED;
        PX[k] = PX[k] * DROWNED + e.px * (1 - DROWNED); PY[k] = PY[k] * DROWNED + e.py * (1 - DROWNED); PZ[k] = PZ[k] * DROWNED + e.pz * (1 - DROWNED);
      }
      continue;
    }
    const hit = e.what === 'basin', cone = e.what === 'mountain', round = hit || cone || e.what === 'swell', tx = e.py * e.z - e.pz * e.y, ty = e.pz * e.x - e.px * e.z, tz = e.px * e.y - e.py * e.x, bend = e.what === 'scarp' ? 0.7 : e.cause === 'lid' ? 0.5 : 0.35, reach2 = e.reach * e.reach, aside1 = (e.what === 'crack' ? e.own * 1.5 : 0.11) + 0.1 * bend, aside0 = e.what === 'crack' ? -aside1 : -0.1 * bend;
    for (let c = 0; c < BLOCKS * BLOCKS; c += 1) {
      { const dx = MID[c * 4] - e.x, dy = MID[c * 4 + 1] - e.y, dz = MID[c * 4 + 2] - e.z, far = e.reach + MID[c * 4 + 3]; if (dx * dx + dy * dy + dz * dz >= far * far) continue; }
      const from = Math.floor(c / BLOCKS) * BLOCK * SIDE + (c % BLOCKS) * BLOCK;
      for (let r = 0; r < BLOCK; r += 1) for (let k = from + r * SIDE, end = k + BLOCK; k < end; k += 1) {
        const x = X[k], y = Y[k], z = Z[k], dx = x - e.x, dy = y - e.y, dz = z - e.z, d2 = dx * dx + dy * dy + dz * dz; if (d2 >= reach2) continue;
        let u = 0;
        if (!round) { if (x * e.x + y * e.y + z * e.z <= 0) continue; u = (x * tx + y * ty + z * tz) / e.size; if (u <= -1 || u >= 1) continue; const s = x * e.px + y * e.py + z * e.pz; /* (No rim wanders by a tenth.) */ if (s < aside0 || s > aside1) continue; }
        if (done !== null && done[k] === 0) { done[k] = 1; W[0] = W0[k]; W[1] = W1[k]; W[2] = W2[k]; W[3] = W3[k]; wanderOn(p, x, y, z, step, finer, 7); W0[k] = W[0]; W1[k] = W[1]; W2[k] = W[2]; W3[k] = W[3]; }
        const wob = W0[k];
        if (round) {
          const far = Math.sqrt(d2), t = far / e.size, by_ = hit ? 1 : cone ? 1.4 * smooth(0.5, 0.9, t) : 0, q = t + wob * by_, old = H[k];
          if (hit) basin(e, q, step, wob); else dome(e, q, step);
          const keep = 1 - B[2], dq = B[1] - (old - e.ground) * B[3], g = far > 1e-9 ? (dq * (cone ? 1 + (by_ > 0 ? 1.4 * wob * smoothSlope(0.5, 0.9, t) : 0) : 1)) / (e.size * far) : 0, v = hit ? dq + B[4] : dq * by_;
          H[k] = old * keep + e.ground * B[2] + B[0];
          if (hit) { if (q < 0.93) LAVA[k] = 0; } else if (cone && q < 1.02) { gullies(p, e, x, y, z, far, t, step); H[k] += FLOWS[0]; LAVA[k] = t < 0.5 - 0.55 * FLOWS[4] ? 1 : 0; } else FLOWS.fill(0);
          M[k] *= keep; PX[k] = PX[k] * keep + g * dx + v * W1[k]; PY[k] = PY[k] * keep + g * dy + v * W2[k]; PZ[k] = PZ[k] * keep + g * dz + v * W3[k];
          if (cone) { PX[k] += FLOWS[1]; PY[k] += FLOWS[2]; PZ[k] += FLOWS[3]; }
        } else {
          line(e, x * e.px + y * e.py + z * e.pz + bend * wob, 1 - u * u, step); if (B[0] === 0 && B[1] === 0) continue;
          H[k] += B[0]; if (LAVA[k] === 1 && e.what === 'crack' && B[0] < -0.02) LAVA[k] = 0;
          const du = (B[2] * -2 * u) / e.size; PX[k] += B[1] * (e.px + bend * W1[k]) + du * tx; PY[k] += B[1] * (e.py + bend * W2[k]) + du * ty; PZ[k] += B[1] * (e.pz + bend * W3[k]) + du * tz;
        }
      }
    }
  }
}

/** Whether this file knows the ground of such a world at all. */
const knows = (w: World): boolean => w.past !== undefined && w.past.dead && w.eight && !w.hasSea && w.reefs === undefined && w.seas === undefined && w.dry === undefined && w.craterDensity === 0 && w.rangeAmp === 0 && w.riftDepth === 0 && (w.kind === 'airless' || w.kind === 'metal') && w.plateCount <= PLATES;

/** `slope`: the ground's own, at every sample (heights a radian). */
function reckon(w: World, l: number, f: number, i: number, j: number): DeadLie & { slope: Float64Array } {
  const p = w.past as Past, side = 2 / 4 ** l, step = side / CORE, a0 = -1 + i * side - EDGE * step, b0 = -1 + j * side - EDGE * step, every = EVERY[Math.min(EVERY.length - 1, l)], calm = step < CALM_FP, P: Three = [0, 0, 0];
  for (let y = 0, k = 0; y < SIDE; y += 1) for (let x = 0; x < SIDE; x += 1, k += 1) { facePoint(f, a0 + x * step, b0 + y * step, P); X[k] = P[0]; Y[k] = P[1]; Z[k] = P[2]; }
  // THE SMOOTH.
  const finest = every === 1 ? 4 / step : BENDS / (every * step), walls = every === 1 ? 4 / step : BENDS_WALL[Math.min(BENDS_WALL.length - 1, l)] / (every * step); let top = 0, finer = 0;
  while (top < 18 && w.hillFreq * 2 ** top <= finest) top += 1;
  for (let q = 23; finer < 7 && q <= walls; q *= 2.7) finer += 1;
  const from = every === 1 ? 0 : -every, many = every === 1 ? SIDE : SIDE / every + 3, frays = 60 <= finest / 2;
  for (let r = 0, n = 0; r < many; r += 1) for (let c = 0; c < many; c += 1, n += 1) {
    facePoint(f, a0 + (from + c * every) * step, b0 + (from + r * every) * step, P); const [x, y, z] = P;
    smoothAt(w, x, y, z, step, top, calm);
    W[0] = 0.05 * snoise(p.lobes, x * 7, y * 7, z * 7, true); W[1] = 0.35 * GRAD[0]; W[2] = 0.35 * GRAD[1]; W[3] = 0.35 * GRAD[2]; wanderOn(p, x, y, z, step, 0, finer);
    AT[15] = W[0]; AT[16] = W[1]; AT[17] = W[2]; AT[18] = W[3]; AT[19] = frays ? snoise(p.lobes, x * 60, y * 60, z * 60) : 0;
    for (let k = 0; k < FIELDS; k += 1) NODES[k][n] = AT[k];
  }
  for (let k = 0; k < FIELDS; k += 1) if (calm || k < 11 || k > 14) spread(k, every, many);
  // THE GROUND, at every sample.
  const [h0, sx, sy, sz, sum0, d0, d1, d2, e0, e1, e2, raw0, cx, cy, cz] = FULL, bare: World = { ...w, past: undefined, eight: false }, planes = [0.009, 0.00225, 0.0005625].map((d) => new Planes(bare, d, step));
  const parts = [0, 1, 2].map((n) => { if (n === 0) return 1; const d = n === 1 ? 0.00225 : 0.0005625; return 1 - smooth(0.3 * d, 0.8 * d, step); }), f0 = w.hillFreq * 2 ** top, amp0 = 0.5 ** top;
  for (let k = 0; k < N; k += 1) {
    const x = X[k], y = Y[k], z = Z[k], low = h0[k], at = 0.5 + 2.5 * (low - w.seaPre), kh = w.hillAmp * (0.25 + 0.75 * (at < 0 ? 0 : at > 1 ? 1 : at));
    let sum = sum0[k], hx = e0[k], hy = e1[k], hz = e2[k], dx = d0[k], dy = d1[k], dz = d2[k];
    for (let o = top, q = f0, amp = amp0; o < 18; o += 1, q *= 2, amp *= 0.5) {
      const fade = fadeOf(q, step); if (fade <= 0) break;
      const n = snoise(w.hillNoise, x * q + 5.2, y * q - 1.3, z * q + 8.8, true), a = GRAD[0], b = GRAD[1], c = GRAD[2]; dx += a; dy += b; dz += c;
      const v = (amp * fade) / (1 + w.erosion * (dx * dx + dy * dy + dz * dz)), g = v * q; sum += v * n; hx += g * a; hy += g * b; hz += g * c;
    }
    const raw = low + kh * sum, scale = raw >= w.sea ? w.landScale : w.seaScale, dm = 1 + (at > 0 && at < 1 ? w.hillAmp * 1.875 * sum : 0), h = (raw - w.sea) * scale;
    let gx = (sx[k] * dm + kh * hx) * scale, gy = (sy[k] * dm + kh * hy) * scale, gz = (sz[k] * dm + kh * hz) * scale, out = gx * x + gy * y + gz * z; gx -= out * x; gy -= out * y; gz -= out * z;
    const s2 = gx * gx + gy * gy + gz * gz, tS = s2 <= 64 ? 0 : smooth(8, 20, Math.sqrt(s2)), tH = smooth(0.5, 1.1, h), t = tS > tH ? tS : tH;
    if (calm) { const by = raw0[k] >= w.sea ? w.landScale : w.seaScale; gx = cx[k] * by; gy = cy[k] * by; gz = cz[k] * by; out = gx * x + gy * y + gz * z; gx -= out * x; gy -= out * y; gz -= out * z; }
    let high = h;
    if (t > 0) for (let n = 0; n < 3; n += 1) { const by = parts[n] * t; if (by <= 0) break; planes[n].at(x, y, z); high += (PLANE[0] - high) * by; gx += (PLANE[1] - gx) * by; gy += (PLANE[2] - gy) * by; gz += (PLANE[3] - gz) * by; }
    H[k] = high; SX[k] = gx; SY[k] = gy; SZ[k] = gz;
  }
  // ITS PAST.
  lay(p, f, a0, b0, step, finer);
  // WHAT LIES THERE. (Of its rays only those that come so far.)
  const mid = ((SIDE >> 1) * SIDE) + (SIDE >> 1); let wide = 0; for (const o of [0, SIDE - 1, N - SIDE, N - 1]) { const dx = X[o] - X[mid], dy = Y[o] - Y[mid], dz = Z[o] - Z[mid]; wide = Math.max(wide, Math.sqrt(dx * dx + dy * dy + dz * dz)); }
  const apart = (e: Happening): number => { const dx = X[mid] - e.x, dy = Y[mid] - e.y, dz = Z[mid] - e.z; return Math.sqrt(dx * dx + dy * dy + dz * dz) - wide * 1.05; };
  // (Of its lines only those that run through here, and of its hits those that may have wiped them out; where no line runs none is asked for.)
  const lines = (e: Happening): boolean => { if (e.what !== 'scarp' && (e.what !== 'crack' || e.cause !== 'lid')) return false; const s = X[mid] * e.px + Y[mid] * e.py + Z[mid] * e.pz; return (s < 0 ? -s : s) < 0.1 + wide * 1.05 && apart(e) < e.reach; };
  const off = l > MAPPED ? aside(w, l, f, i, j) : null, cell = off === null && p.list.some(lines) ? step : 0, list = p.belts > 0 ? p.list : cell === 0 ? [] : p.list.filter((e) => (e.what === 'basin' ? apart(e) < e.size : lines(e)));
  const its: Past = { ...p, list, rays: p.rays.filter((e) => { const dx = X[mid] - e.x, dy = Y[mid] - e.y, dz = Z[mid] - e.z; return Math.sqrt(dx * dx + dy * dy + dz * dz) <= e.long + wide * 1.05 + ASIDE; }) }, h = new Float64Array(N), kinds = new Uint8Array(N), slope = new Float64Array(N), tear = FULL[19], broad = off !== null ? atLarge(w, l, f, i, j, off) : null;
  for (let k = 0; k < N; k += 1) {
    const x = X[k], y = Y[k], z = Z[k], m = M[k], out = PX[k] * x + PY[k] * y + PZ[k] * z, gx = SX[k] * m + PX[k] - out * x, gy = SY[k] * m + PY[k] - out * y, gz = SZ[k] * m + PZ[k] - out * z; const own = Math.sqrt(gx * gx + gy * gy + gz * gz); h[k] = H[k] - p.sea; slope[k] = own;
    const o = k * 3, ax = off === null ? x : x + off[o], ay = off === null ? y : y + off[o + 1], az = off === null ? z : z + off[o + 2]; // (torn: dead-square.ts `aside`)
    kinds[k] = kindAt(its, ax, ay, az, h[k], broad === null || own * RELIEF > TOO_STEEP ? own : broad[k], LAVA[k] > 0, frays ? tear[k] : snoise(p.lobes, x * 60, y * 60, z * 60), cell);
  }
  return { h, kinds: off === null ? kinds : tornKinds(kinds, l, i, j), slope };
}

/* ------------------------------------------------------------------ the guard */

/** (For the bench: the share of slopes that were another, of the world asked last.) */
export const LAST_OFF = { is: 0 };
const KNOWN = new WeakMap<World, boolean>();
/** How far off a height may be (heights), beside a sample's own width: this much of it. */
const TOLERANCE = 0.02;
/**
 * Whether squares made here are the land `sample` tells, for this world: the same places asked by everybody, once. On the page three squares, which is what it costs before a world's first own one (some 60 ms); `whole`: a dozen, one of each
 * sort of thing that happened (the check asks that of every dead world: `Temp/land-without-water/guard.cjs`, to be run whenever past.ts, planet.ts or finish.ts changes).
 */
export function fastHolds(w: World, whole = false): boolean {
  const had = whole ? undefined : KNOWN.get(w); if (had !== undefined) return had;
  let good = knows(w);
  if (good) {
    // One of each sort of thing that happened to it, where it is steepest: a hit's or a mountain's rim, a line's middle; a coarse square and a fine one of anywhere beside.
    const p = w.past as Past, P: Three = [0, 0, 0]; let at: [number, number, number, number][] = [[1, 0.6, 0.48, 0.64], [7, -0.48, 0.64, 0.6]];
    for (const what of ['basin', 'mountain', 'swell', 'crack', 'scarp']) {
      let e: Happening | null = null; for (const o of p.list) if (o.what === what && (e === null || o.size > e.size)) e = o; if (e === null) continue;
      const m = [e.x, e.y, e.z], aside = e.y > 0.8 || e.y < -0.8 ? [1, 0, 0] : [0, 1, 0], c = aside[0] * m[0] + aside[1] * m[1], by = what === 'crack' || what === 'scarp' ? 0 : e.size / Math.sqrt(1 - c * c);
      const off = (by_: number): Three => m.map((v, n) => v + by_ * (aside[n] - c * v)) as Three;
      at.push([3, ...off(by)], [5, ...off(-by)]); if (what === 'basin' || what === 'mountain') at.push([3, ...off(-by / 2)]);
    }
    // (Where its lava stands highest over the ball; and `sea` 0 or not, it is asked everywhere.)
    { const e = p.list.find((o) => o.what === 'flood'); if (e !== undefined) at.push([3, e.px, e.py, e.pz]); }
    if (!whole) { const rim = at.findIndex((o) => o[0] === 3), last = at.length - 1; at = [at[1], ...(rim < 0 ? [] : [at[rim]]), ...(last > rim ? [at[last]] : [])]; }
    let other = 0, asked = 0;
    for (const [l, x, y, z] of at) {
      let f = 0, top = -9; FACES.forEach((F, k) => { const d = F[0] * x + F[1] * y + F[2] * z; if (d > top) { top = d; f = k; } });
      const F = FACES[f], t4 = 4 ** l, side = 2 / t4, step = side / CORE, in_ = (v: number): number => Math.min(t4 - 1, Math.max(0, Math.floor(((v / top + 1) / 2) * t4))), i = in_(x * F[3] + y * F[4] + z * F[5]), j = in_(x * F[6] + y * F[7] + z * F[8]), lie = reckon(w, l, f, i, j);
      for (let n = 0; n < 60 && good; n += 1) {
        const k = (n * 769 + 97) % N, c = k % SIDE, r = (k - c) / SIDE; facePoint(f, -1 + i * side + (c - EDGE) * step, -1 + j * side + (r - EDGE) * step, P);
        const h = sample(w, P[0], P[1], P[2], step, true), off = h - lie.h[k], slope = Math.sqrt(OUT[1] * OUT[1] + OUT[2] * OUT[2] + OUT[3] * OUT[3]), aslant = slope - lie.slope[k]; if ((off < 0 ? -off : off) * RELIEF > step * TOLERANCE) good = false;
        asked += 1; if ((aslant < 0 ? -aslant : aslant) > 0.3 + 0.1 * slope) other += 1;
      }
      if (!good) break;
    }
    // (Its slope, which tells what lies there: five in a thousand may be another, where a wall's edge runs just between.)
    if (other > Math.max(2, (asked * 5) / 1000)) good = false;
    LAST_OFF.is = other / asked;
  }
  if (!whole) KNOWN.set(w, good); return good;
}

/** A square, all of it at once; for a world this file doesn't know, a sample at a time. */
export function fastLieOf(w: World, l: number, f: number, i: number, j: number): DeadLie {
  return fastHolds(w) ? reckon(w, l, f, i, j) : lieOf(w, l, f, i, j);
}
