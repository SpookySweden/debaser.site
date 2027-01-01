/**
 * LIVING: THE ONE DOOR for whoever draws the land. `dress` gives a square of the drawer what the valley's maps say of a day: burnt ground, snow, grass eaten short, straw, woods that are gone. The maps are 31 m wide, the eye isn't: each sample asks a little beside itself, in waves of some sizes, so an edge is torn as a real one is. Only inks the land has, and one for burnt ground (`BURNT`).
 */
import { LAND } from '../round/finer';
import { CORE, EDGE, SIDE } from '../round/squares';
import { N } from '../alive/land';
import { wave } from '../alive/marks';
import { hash32 } from '../noise';
import { LAWS } from '../alive/laws';
import { MM } from './laws';
import { open, type Maps } from './maps';

/** What a sample has been through (alive/ask.ts, MARK), and burnt since. */
export const PRESSED = 3, BURNT = 5, SCORCHED = 6, FLOOD = 7, BED = 8, ASH = 9, GOLD = 10, EMBER = 11, PEBBLE = 12;
type Worn = { l: number; f: number; i: number; j: number; h: Float32Array; kind: Uint8Array; wet: Uint8Array; cover: Uint8Array; lines: Float32Array; alive?: Uint8Array; layers?: { wet: Float32Array } };
/** Changes the square in place. False: nothing of the valley lies in it. */
export function dress(m: Maps, S: Worn): boolean {
  const { P } = m; if (S.f !== P.f || S.l < 3) return false; const t = 4 ** (S.l - 5), u0 = (S.i / t - P.i) * N, v0 = (S.j / t - P.j) * N, step = N / t / CORE;
  const marks = new Uint8Array(SIDE * SIDE), at = (A: ArrayLike<number>, u: number, v: number): number => { const x = Math.min(N - 1.001, Math.max(0, u - 0.5)), y = Math.min(N - 1.001, Math.max(0, v - 0.5)), a = x | 0, b = y | 0, s = x - a, q = y - b, c = b * N + a; return (A[c] * (1 - s) + A[c + 1] * s) * (1 - q) + (A[c + N] * (1 - s) + A[c + N + 1] * s) * q; };
  const black = blackOf(m), gone = goneOf(m), short = shortOf(m), pale = paleOf(m), mean = meanOf(pale), dry = dryOf(m), dryMean = meanOf(dry), high = waterOf(m), worn = wornOf(m), soft = (k: number): void => { const d = S.kind[k]; if (d >= 17 || d === LAND.ROCK || d === LAND.SAND || d === LAND.SNOW) S.kind[k] = LAND.GRASS; };
  const beds = brooks(m, S, u0, v0, step);
  for (let y = 0; y < SIDE; y += 1) for (let x = 0; x < SIDE; x += 1) {
    const u = u0 + (x - EDGE) * step, v = v0 + (y - EDGE) * step; const k = y * SIDE + x, kind = S.kind[k]; if (kind >= LAND.ICE && kind <= LAND.DEEP) continue;
    const X = (S.i * CORE + x - EDGE) / 4 ** (S.l - 5) * 4, Y = (S.j * CORE + y - EDGE) / 4 ** (S.l - 5) * 4, torn = 0.30 * wave(X / 5, Y / 5, 71) + 0.22 * wave(X / 2.1, Y / 2.1, 72) + 0.16 * wave(X / 0.8, Y / 0.8, 73) + 0.1 * wave(X / 0.3, Y / 0.3, 74) + (S.l >= 7 ? 0.12 * wave(X / 0.11, Y / 0.11, 84) + 0.1 * wave(X / 0.05, Y / 0.05, 85) : 0);
    // (Past the piece's edge the land does as the piece does in the middle; the last 300 m go over into it.)
    const rim = Math.max(0, Math.min(1, Math.min(u, v, N - u, N - v) / 10)), isIn = rim > 0;
    // (X and Y run two to a cell: some 15 m.)
    // UNDER WATER: whatever of the ground itself lies lower than the flood stands there. So its edge is the land's own.
    // (A place of 31 m has dips and humps it doesn't know of: some decimetres, in sizes of 26, 9 and 3 m. So water reaches out in fingers and leaves islands.)
    if (isIn && high !== null && S.h[k] * 10 + 2.0 * wave(X / 1.7, Y / 1.7, 81) + 1.4 * wave(X / 0.6, Y / 0.6, 82) + (S.l >= 7 ? 0.8 * wave(X / 0.2, Y / 0.2, 83) : 0) < lies(high, u, v)) { marks[k] = FLOOD; soft(k); S.cover[k] = 0; continue; }
    if (beds !== null && beds[k] === 1) { marks[k] = wave(X / 0.16, Y / 0.16, 86) + 0.7 * wave(X / 0.05, Y / 0.05, 87) > 0.34 ? PEBBLE : BED; soft(k); S.cover[k] = 0; continue; }
    // BURNING now: the front, a ragged line of some metres; it goes on by the next hour.
    if (isIn && m.fire[Math.min(N - 1, Math.floor(v)) * N + Math.min(N - 1, Math.floor(u))] === 1 && wave(X / 0.35, Y / 0.35, 78) + 0.6 * wave(X / 0.12, Y / 0.12, 79) > 0.1) { marks[k] = EMBER; soft(k); continue; }
    const near = isIn ? (at(black, u, v) / 100) * rim : 0, b = near + torn * 4.4 * near * (1 - near);
    if (((isIn ? at(m.snow, u, v) * rim : 0) + (rim < 1 ? snowBeyond(m, S.h[k]) * (1 - rim) : 0)) / MM + 14 * torn > 9) { S.kind[k] = LAND.SNOW; S.cover[k] = (S.cover[k] & 128) | ((S.cover[k] & 127) >> 1); continue; }
    const w = isIn ? at(gone, u, v) / 100 : 0; if (w > 0.05 && (wave(X / 0.45, Y / 0.45, 75) + 1) / 2 + torn * 0.5 < w * 1.15) S.cover[k] &= 128;
    if (b > 0.5) { marks[k] = S.l >= 6 && wave(X / 0.11, Y / 0.11, 76) * 0.6 + wave(X / 0.5, Y / 0.5, 77) * 0.55 > 0.42 ? ASH : BURNT; continue; } if (b > 0.46) { marks[k] = SCORCHED; continue; }
    if (kind !== LAND.GRASS && kind !== LAND.STRAW && kind !== LAND.HEATH && kind !== LAND.SEDGE) continue;
    const hooves = isIn ? at(worn, u, v) + 260 * torn : 0; if (hooves > 800) marks[k] = PRESSED; /* (Bare ground by a whole cell would be a field, not a way: the ways themselves are `alive/marks.ts`'s.) */
    const eaten = isIn ? at(short, u, v) / 100 : 0; if (eaten + torn * 3.4 * eaten * (1 - eaten) > 0.5) marks[k] = 2;
    if (marks[k] === 0 && (dryMean * (1 - rim) + (isIn ? at(dry, u, v) * rim : 0)) / 100 + torn * 0.25 > 0.66) marks[k] = GOLD;
    const off = mean * (1 - rim) + (isIn ? at(pale, u, v) * rim : 0); S.wet[k] = Math.max(0, Math.min(255, S.wet[k] + Math.round(off))); if (S.layers !== undefined) S.layers.wet[k] = Math.max(0, Math.min(1, S.layers.wet[k] + off / 255));
  }
  S.alive = marks; return true;
}
/** How wide a brook runs today against its bed: by the root of how much runs, against the middling year's greatest; brown when it carries earth or stands high. Nought: dry. The bed it has left lies there as pale stones. */
export function flowing(m: Maps, c: number): { wide: number; brown: boolean } { const q = m.peak[c], top = m.usual[c]; if (top <= 0) return { wide: 0.5, brown: false }; const r = q / top;
  // (A river that gathers over 1,000 square km has nearly all its water from elsewhere: this valley's drought doesn't dry it.)
  if (m.F.gathers[c] * m.P.area > 1e9) return { wide: Math.max(0.62, Math.min(2, 0.55 + 0.45 * Math.sqrt(r))), brown: r > 0.6 };
  return { wide: r < 0.0015 ? 0 : Math.min(3, Math.sqrt(r) * 1.15), brown: r > 0.35 }; }
/** Writes the rivers of a square as they run today (half as wide as the water is; under nought: brown), and tells which samples are dry bed. */
function brooks(m: Maps, S: Worn, u0: number, v0: number, step: number): Uint8Array | null {
  if (S.lines.length === 0) return null; const L = S.lines, metre = (step * m.P.far[0]) / 10; let bed: Uint8Array | null = null;
  for (let k = 0; k < L.length; k += 6) {
    const u = u0 + ((L[k] + L[k + 2]) / 2) * step, v = v0 + ((L[k + 1] + L[k + 3]) / 2) * step; if (u < 2 || v < 2 || u >= N - 2 || v >= N - 2) continue;
    // (The brook this stretch is: the cell beside it that gathers most; where none there has a quarter of its water, one a little farther off.)
    let c = -1; for (const r of [1, 4]) { for (let j = -r; j <= r; j += 1) for (let i = -r; i <= r; i += 1) { const x = Math.floor(u) + i, y = Math.floor(v) + j, q = y * N + x; if (x >= 0 && y >= 0 && x < N && y < N && m.F.brook[q] === 1 && (c < 0 || m.F.gathers[q] > m.F.gathers[c])) c = q; } if (c >= 0 && m.F.gathers[c] * m.P.area > 0.25 * L[k + 5]) break; } if (c < 0) continue;
    const half = L[k + 4], { wide, brown } = flowing(m, c); L[k + 4] = brown ? -half * Math.max(1, wide) : half * wide;
    if (wide < 0.8 && half > 0.3 * metre) { bed ??= new Uint8Array(SIDE * SIDE); const r = Math.max(0.5, half / metre), x0 = L[k] + EDGE, y0 = L[k + 1] + EDGE, dx = L[k + 2] - L[k], dy = L[k + 3] - L[k + 1], n = dx * dx + dy * dy || 1e-9; for (let y = Math.max(0, Math.floor(Math.min(y0, y0 + dy) - r)); y <= Math.min(SIDE - 1, Math.ceil(Math.max(y0, y0 + dy) + r)); y += 1) for (let x = Math.max(0, Math.floor(Math.min(x0, x0 + dx) - r)); x <= Math.min(SIDE - 1, Math.ceil(Math.max(x0, x0 + dx) + r)); x += 1) { const t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / n)), a = x - x0 - t * dx, b = y - y0 - t * dy; if (a * a + b * b <= r * r) bed[y * SIDE + x] = 1; } }
  }
  return bed;
}
/** Does a tree still live (its place on the piece, and a number of its own)? Of a wood that burnt as many stand dead, bare stems, as the map says are gone. */
export function lives(m: Maps, u: number, v: number, own: number): boolean { if (u < 0 || v < 0 || u >= N || v >= N) return true; const c = Math.floor(v) * N + Math.floor(u), lot = hash32(own, 77) % 100; return m.woodTo[c] === 0 || m.wood[c] === m.woodTo[c] ? !(m.ash[c] > 0 && m.ash[c] < 1500 && lot < 70) : lot >= (100 * (m.woodTo[c] - m.wood[c])) / m.woodTo[c]; }
const kept = new WeakMap<Maps, { day: number; had: Map<string, Int16Array> }>();
function once(m: Maps, name: string, tell: (c: number) => number): Int16Array { let o = kept.get(m); if (o === undefined || o.day !== m.day) { o = { day: m.day, had: new Map() }; kept.set(m, o); } let a = o.had.get(name); if (a === undefined) { a = new Int16Array(N * N); for (let c = 0; c < N * N; c += 1) a[c] = tell(c); o.had.set(name, a); } return a; }
const meanOf = (a: Int16Array): number => { let s = 0; for (let c = 0; c < a.length; c += 17) s += a[c]; return (s * 17) / a.length; };
/** Black until grass stands over it again. */
const blackOf = (m: Maps): Int16Array => once(m, 'black wide', (c) => wide(blackAt(m), c));
/** The mean of the nine places round one: an edge is then some 90 m wide, room enough to be torn in; the middle stays whole. */
const wide = (a: Int16Array, c: number): number => { const x = c % N, y = (c - x) / N; let s = 0, n = 0; for (let j = Math.max(0, y - 1); j <= Math.min(N - 1, y + 1); j += 1) for (let i = Math.max(0, x - 1); i <= Math.min(N - 1, x + 1); i += 1) { const w = (i === x ? 2 : 1) * (j === y ? 2 : 1); s += a[j * N + i] * w; n += w; } return Math.round(s / n); };
const blackAt = (m: Maps): Int16Array => once(m, 'black', (c) => (m.ash[c] === 0 || m.ash[c] > SOOT[1] ? 0 : Math.round(Math.max(0, Math.min(100, 100 - ((m.green[c] + m.straw[c] - 150) * open(m, c)) / 900)) * Math.min(1, (SOOT[1] - m.ash[c]) / (SOOT[1] - SOOT[0])))));
/** Rain washes soot and ash in: black for so many days at the most, and after the second none is seen, whatever has grown. (So ground that lost its first grass again in winter is bare and not black. Ours, not measured.) */
const SOOT = [60, 150] as const;
/** Past the piece's edge as much snow lies as lies in it at that height (fifty metres of height together). */
function snowBeyond(m: Maps, h: number): number { const a = once(m, 'snow by height', () => 0), n = (v: number): number => Math.max(0, Math.min(199, Math.floor(v / 50))); if (a[1000] === 0) { a[1000] = 1; const sum = new Float64Array(200), many = new Float64Array(200); for (let c = 0; c < N * N; c += 3) { const k = n(m.P.high[c] / 10); sum[k] += m.snow[c]; many[k] += 1; } let last = 0; for (let k = 0; k < 200; k += 1) { if (many[k] > 20) last = sum[k] / many[k]; a[k] = Math.min(30000, last); } } return a[n(h)]; }
const goneOf = (m: Maps): Int16Array => once(m, 'gone', (c) => (m.woodTo[c] === 0 ? 0 : Math.round((100 * (m.woodTo[c] - m.wood[c])) / m.woodTo[c])));
const wornOf = (m: Maps): Int16Array => once(m, 'worn', (c) => Math.min(3000, m.worn[c]));
const shortOf = (m: Maps): Int16Array => once(m, 'short wide', (c) => wide(shortAt(m), c));
const shortAt = (m: Maps): Int16Array => once(m, 'short', (c) => (m.eaten[c] > 120 && m.green[c] + m.straw[c] < LAWS.foot + 450 ? 100 : 0));
/** How much of a meadow is straw (in 100). */
const dryOf = (m: Maps): Int16Array => once(m, 'dry', (c) => { const all = m.green[c] + m.straw[c]; return all === 0 ? 0 : Math.round((100 * m.straw[c]) / all); });
/** ...at a place: evenly between the four cells round it where water stands in all of them, else the nearest's. */
function lies(a: Int32Array, u: number, v: number): number { const x = Math.min(N - 2, Math.max(0, Math.floor(u - 0.5))), y = Math.min(N - 2, Math.max(0, Math.floor(v - 0.5))), c = y * N + x, p = a[c], q = a[c + 1], r = a[c + N], s = a[c + N + 1]; if (Math.min(p, q, r, s) < -900000) return a[Math.min(N - 1, Math.floor(v)) * N + Math.min(N - 1, Math.floor(u))]; const i = Math.min(1, u - 0.5 - x), j = Math.min(1, v - 0.5 - y); return (p * (1 - i) + q * i) * (1 - j) + (r * (1 - i) + s * i) * j; }
/** How high a flood stands (decimetres over the sea), two places past its rim as well; null: no flood. */
function waterOf(m: Maps): Int32Array | null {
  let any = false; const out = new Int32Array(N * N).fill(-1000000);
  for (let c = 0; c < N * N; c += 1) if (m.flood[c] > 0) { any = true; const x = c % N, y = (c - x) / N, v = m.P.high[c] + m.flood[c]; for (let j = Math.max(0, y - 2); j <= Math.min(N - 1, y + 2); j += 1) for (let i = Math.max(0, x - 2); i <= Math.min(N - 1, x + 2); i += 1) { const q = j * N + i; if (m.F.at[q] >= 0 && Math.abs(m.P.high[m.F.at[q]] - m.P.high[m.F.at[c]]) < 40 && v > out[q]) out[q] = v; } }
  return any ? out : null;
}
/** How far a meadow's own wetness, by which its ink goes from lush to straw, is off the usual: by how much of its grass is straw. */
const paleOf = (m: Maps): Int16Array => once(m, 'pale', (c) => { const all = m.green[c] + m.straw[c]; return all === 0 ? 0 : Math.round(50 - (130 * m.straw[c]) / all); });
