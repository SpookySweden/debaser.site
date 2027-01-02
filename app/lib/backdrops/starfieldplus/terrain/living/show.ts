/**
 * LIVING: THE ONE DOOR for whoever draws the land. `dress` gives a square of the drawer what the valley's maps say of a day: burnt ground, snow, grass eaten short, straw, woods that are gone. The maps are 31 m wide, the eye isn't: each sample asks a little beside itself, in waves of some sizes, so an edge is torn as a real one is. Only inks the land has, and one for burnt ground (`BURNT`).
 */
import { LAND } from '../round/finer';
import { CORE, EDGE, SIDE } from '../round/squares';
import { N } from '../alive/land';
import { wave } from '../alive/marks';
import { hash32 } from '../noise';
import { LAWS } from '../alive/laws';
import { LIVE, MM } from './laws';
import { LIES } from './lying';
import { open, type Maps } from './maps';

/** What a sample is (alive/ask.ts, MARK): the few things that are a kind and no amount. After these, four numbers for each sample (`uLive`, words.ts): soot, wet, water, and straw (to 127) or eaten short (from 128). */
export const PRESSED = 3, BED = 8, EMBER = 11, PEBBLE = 12;
type Worn = { l: number; f: number; i: number; j: number; h: Float32Array; kind: Uint8Array; wet: Uint8Array; cover: Uint8Array; lines: Float32Array; alive?: Uint8Array; layers?: { wet: Float32Array } };
/** Changes the square in place. False: nothing of the valley lies in it. */
export function dress(m: Maps, S: Worn): boolean {
  const { P } = m; if (S.f !== P.f || S.l < 3) return false; const t = 4 ** (S.l - 5), u0 = (S.i / t - P.i) * N, v0 = (S.j / t - P.j) * N, step = N / t / CORE;
  const marks = new Uint8Array(SIDE * SIDE * 5), at = (A: ArrayLike<number>, u: number, v: number): number => { const x = Math.min(N - 1.001, Math.max(0, u - 0.5)), y = Math.min(N - 1.001, Math.max(0, v - 0.5)), a = x | 0, b = y | 0, s = x - a, q = y - b, c = b * N + a; return (A[c] * (1 - s) + A[c + 1] * s) * (1 - q) + (A[c + N] * (1 - s) + A[c + N + 1] * s) * q; };
  const black = blackOf(m), gone = goneOf(m), short = shortOf(m), pale = paleOf(m), mean = meanOf(pale), dry = dryOf(m), dryMean = meanOf(dry), lying = m.cut.lies === false ? null : pondOf(m), high = lying === null && m.cut.lies === false ? waterOf(m) : null, worn = wornOf(m), damp = dampOf(m), soft = (k: number): void => { const d = S.kind[k]; if (d >= 17 || d === LAND.ROCK || d === LAND.SAND || d === LAND.SNOW) S.kind[k] = LAND.GRASS; };
  const beds = brooks(m, S, u0, v0, step);
  for (let y = 0; y < SIDE; y += 1) for (let x = 0; x < SIDE; x += 1) {
    const u = u0 + (x - EDGE) * step, v = v0 + (y - EDGE) * step; const k = y * SIDE + x, kind = S.kind[k]; if (kind >= LAND.ICE && kind <= LAND.DEEP) continue;
    const X = (S.i * CORE + x - EDGE) / 4 ** (S.l - 5) * 4, Y = (S.j * CORE + y - EDGE) / 4 ** (S.l - 5) * 4, torn = 0.30 * wave(X / 5, Y / 5, 71) + 0.22 * wave(X / 2.1, Y / 2.1, 72) + 0.16 * wave(X / 0.8, Y / 0.8, 73) + 0.1 * wave(X / 0.3, Y / 0.3, 74) + (S.l >= 7 ? 0.12 * wave(X / 0.11, Y / 0.11, 84) + 0.1 * wave(X / 0.05, Y / 0.05, 85) : 0);
    // (Past the piece's edge the land does as the piece does in the middle; the last 300 m go over into it.)
    const rim = Math.max(0, Math.min(1, Math.min(u, v, N - u, N - v) / 10)), isIn = rim > 0;
    // (X and Y run two to a cell: some 15 m.)
    // AMOUNTS, never a line: how deep water stands on this very spot, how much soot lies, how wet it is, how much is straw or eaten short. The drawer mixes its inks by them.
    // WATER: whatever of the ground itself lies lower than it stands there, so its edge is the land's own. (A place of 31 m has dips and humps it doesn't know of: some decimetres, in sizes of 26, 9 and 3 m. So water reaches out in fingers and leaves islands.) Of a shallow one the ground is seen through it, and grass stands out of it: two thirds of the spot are water at 12 cm.
    const o = SIDE * SIDE + k * 4, ground = (S.h[k] * 10 + 2.0 * wave(X / 1.7, Y / 1.7, 81) + 1.4 * wave(X / 0.6, Y / 0.6, 82) + (S.l >= 7 ? 0.8 * wave(X / 0.2, Y / 0.2, 83) : 0)), come = lying === null || !isIn ? 0 : at(lying.there, u, v), deep = !isIn || (lying !== null && come < 0.4) ? -1 /* (Where none has come there is none, however deep a gully lies under its place's mean.) */ : lying !== null ? at(lying.top, u, v) - ground - 60 * Math.max(0, 0.62 - come) : high !== null ? lies(high, u, v) - ground : -1;
    if (deep > 0) { marks[o + 2] = Math.round(255 * (1 - Math.exp(-deep / 1.2))); if (deep > 1) { soft(k); S.cover[k] = 0; } }
    const near = isIn ? (at(black, u, v) / 100) * rim : 0, b = Math.max(0, Math.min(1, near + torn * 4.4 * near * (1 - near))), moist = isIn ? at(damp, u, v) / 100 : 0;
    if (beds !== null && beds[k] === 1 && deep < 1) { marks[k] = wave(X / 0.16, Y / 0.16, 86) + 0.7 * wave(X / 0.05, Y / 0.05, 87) > 0.34 ? PEBBLE : BED; soft(k); S.cover[k] = 0; continue; }
    // BURNING now: the front, a ragged line of some metres; it goes on by the next hour.
    if (isIn && m.fire[Math.min(N - 1, Math.floor(v)) * N + Math.min(N - 1, Math.floor(u))] === 1 && wave(X / 0.35, Y / 0.35, 78) + 0.6 * wave(X / 0.12, Y / 0.12, 79) > 0.1) { marks[k] = EMBER; soft(k); continue; }
    if (((isIn ? at(m.snow, u, v) * rim : 0) + (rim < 1 ? snowBeyond(m, S.h[k]) * (1 - rim) : 0)) / MM + 14 * torn > 9) { S.kind[k] = LAND.SNOW; S.cover[k] = (S.cover[k] & 128) | ((S.cover[k] & 127) >> 1); continue; }
    const w = isIn ? at(gone, u, v) / 100 : 0; if (w > 0.05 && (wave(X / 0.45, Y / 0.45, 75) + 1) / 2 + torn * 0.5 < w * 1.15) S.cover[k] &= 128;
    // (Ash lies on the soot in paler patches. Wet comes in spots under the first drops and closes; it dries the same way.)
    marks[o] = Math.round(255 * b * (1 - 0.3 * Math.max(0, Math.min(1, 0.5 + 0.7 * wave(X / 0.11, Y / 0.11, 76) + 0.5 * wave(X / 0.5, Y / 0.5, 77))))); marks[o + 1] = Math.round(255 * Math.max(0, Math.min(1, moist + 2.4 * (0.6 * wave(X / 0.07, Y / 0.07, 88) + 0.4 * wave(X / 0.021, Y / 0.021, 89)) * moist * (1 - moist))));
    if (kind !== LAND.GRASS && kind !== LAND.STRAW && kind !== LAND.HEATH && kind !== LAND.SEDGE) continue;
    const hooves = isIn ? at(worn, u, v) + 260 * torn : 0; if (hooves > 800 && b < 0.5) marks[k] = PRESSED; /* (Bare ground by a whole cell would be a field, not a way: the ways themselves are `alive/marks.ts`'s.) */
    const e0 = isIn ? at(short, u, v) / 100 : 0, eaten = Math.max(0, Math.min(1, e0 + torn * 3.4 * e0 * (1 - e0))), straw = Math.max(0, Math.min(1, ((dryMean * (1 - rim) + (isIn ? at(dry, u, v) * rim : 0)) / 100 + torn * 0.25 - 0.45) / 0.35));
    marks[o + 3] = eaten > 0.5 * straw ? 128 + Math.round(127 * eaten) : Math.round(127 * straw);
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
function once(m: Maps, name: string, tell: (c: number) => number, all?: (a: Int16Array) => void): Int16Array { let o = kept.get(m); if (o === undefined || o.day !== m.day) { o = { day: m.day, had: new Map() }; kept.set(m, o); } let a = o.had.get(name); if (a === undefined) { a = new Int16Array(N * N); for (let c = 0; c < N * N; c += 1) a[c] = tell(c); all?.(a); o.had.set(name, a); } return a; }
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
function lies(a: ArrayLike<number>, u: number, v: number): number { const x = Math.min(N - 2, Math.max(0, Math.floor(u - 0.5))), y = Math.min(N - 2, Math.max(0, Math.floor(v - 0.5))), c = y * N + x, p = a[c], q = a[c + 1], r = a[c + N], s = a[c + N + 1]; if (Math.min(p, q, r, s) < -900000) return a[Math.min(N - 1, Math.floor(v)) * N + Math.min(N - 1, Math.floor(u))]; const i = Math.min(1, u - 0.5 - x), j = Math.min(1, v - 0.5 - y); return (p * (1 - i) + q * i) * (1 - j) + (r * (1 - i) + s * i) * j; }
/** How wet the ground is (in 100): what rain has left on leaves and litter, or what the soil holds more than it can keep. */
const dampOf = (m: Maps): Int16Array => once(m, 'damp', () => 0, (a) => { for (let c = 0; c < N * N; c += 1) { const top = ((LIVE.wets[0] * (100 - m.wood[c]) + LIVE.wets[1] * m.wood[c]) * MM) / 100, room = m.holds[c], keep = (room * LIVE.keeps) / 100; a[c] = Math.round(100 * Math.max(Math.min(1, m.skin[c] / top), room > 0 ? 0.9 * Math.max(0, Math.min(1, ((m.soil[c] - keep) * 2) / (room - keep))) : 0)); } });
/** WATER THAT LIES, as high as it stands: a little of it fills only the lowest of a place's own dips (ground is uneven by some three decimetres either way; by volume, so that as much is seen as is there), more of it all. Up the slope it reaches as far as the ground lets it; down the slope only where it has come. */
function pondOf(m: Maps): { top: Float64Array; there: Float32Array } | null {
  let any = false; const out = new Float64Array(N * N).fill(-1000000), { pond, P } = m, top = (c: number): number => { const d = pond[c] / LIES.dm, r = 3 + 1.3 * P.steep[c]; /* (its own ups and downs: three decimetres on level ground, and by its slope half of what 31 m of it climb) */ return P.high[c] + (d < r ? 2 * Math.sqrt(r * d) - r : d); };
  for (let c = 0; c < N * N; c += 1) { if (pond[c] <= LIES.dips * MM) continue; any = true; const x = c % N, y = (c - x) / N, v = top(c); for (let j = Math.max(0, y - 1); j <= Math.min(N - 1, y + 1); j += 1) for (let i = Math.max(0, x - 1); i <= Math.min(N - 1, x + 1); i += 1) { const q = j * N + i; if ((q === c || (pond[q] <= LIES.dips * MM && P.high[q] >= P.high[c])) && v > out[q]) out[q] = v; } }
  if (!any) return null;
  // (Where no water has come it stands a little under the ground, and `there` says so: between the two it ends in a line of its own and never along a place's square, for in a river's bed the true ground lies far under a place's mean.)
  const there = new Float32Array(N * N); for (let c = 0; c < N * N; c += 1) if (out[c] >= -900000) there[c] = 1;
  // (Up a slope the surface goes on as level as it is: were it to rise with the land, the finer ground would lie under it here and there, and water stand on a hillside.)
  const level = out.slice(); for (let c = 0; c < N * N; c += 1) { if (there[c] === 1) continue; let v = 1e9; const x = c % N, y = (c - x) / N; for (let j = Math.max(0, y - 1); j <= Math.min(N - 1, y + 1); j += 1) for (let i = Math.max(0, x - 1); i <= Math.min(N - 1, x + 1); i += 1) { const q = j * N + i; if (there[q] === 1 && level[q] < v) v = level[q]; } out[c] = Math.min(P.high[c] - 4.2, v); }
  return { top: out, there };
}
/** How high a flood stands (decimetres over the sea), two places past its rim as well; null: no flood. */
function waterOf(m: Maps): ArrayLike<number> | null {
  let any = false; const out = new Int32Array(N * N).fill(-1000000);
  for (let c = 0; c < N * N; c += 1) if (m.flood[c] > 0) { any = true; const x = c % N, y = (c - x) / N, v = m.P.high[c] + m.flood[c]; for (let j = Math.max(0, y - 2); j <= Math.min(N - 1, y + 2); j += 1) for (let i = Math.max(0, x - 2); i <= Math.min(N - 1, x + 2); i += 1) { const q = j * N + i; if (m.F.at[q] >= 0 && Math.abs(m.P.high[m.F.at[q]] - m.P.high[m.F.at[c]]) < 40 && v > out[q]) out[q] = v; } }
  return any ? out : null;
}
/** How far a meadow's own wetness, by which its ink goes from lush to straw, is off the usual: by how much of its grass is straw. */
const paleOf = (m: Maps): Int16Array => once(m, 'pale', (c) => { const all = m.green[c] + m.straw[c]; return all === 0 ? 0 : Math.round(50 - (130 * m.straw[c]) / all); });
