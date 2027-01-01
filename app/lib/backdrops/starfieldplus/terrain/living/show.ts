/**
 * LIVING: THE ONE DOOR for whoever draws the land. `dress` gives a square of the drawer what the valley's maps say of a day: burnt ground, snow, grass eaten short, straw, woods that are gone. The maps are 31 m wide, the eye isn't: each sample asks a little beside itself, in waves of some sizes, so an edge is torn as a real one is. Only inks the land has, and one for burnt ground (`BURNT`).
 */
import { LAND } from '../round/finer';
import { CORE, EDGE, SIDE } from '../round/squares';
import { N } from '../alive/land';
import { wave } from '../alive/marks';
import { LAWS } from '../alive/laws';
import { MM } from './laws';
import { open, type Maps } from './maps';

/** What a sample has been through (alive/ask.ts, MARK), and burnt since. */
export const BURNT = 5, SCORCHED = 6;
type Worn = { l: number; f: number; i: number; j: number; kind: Uint8Array; wet: Uint8Array; cover: Uint8Array; alive?: Uint8Array; layers?: { wet: Float32Array } };
/** Changes the square in place. False: nothing of the valley lies in it. */
export function dress(m: Maps, S: Worn): boolean {
  const { P } = m; if (S.f !== P.f || S.l < 3) return false; const t = 4 ** (S.l - 5), u0 = (S.i / t - P.i) * N, v0 = (S.j / t - P.j) * N, step = N / t / CORE;
  const marks = new Uint8Array(SIDE * SIDE), at = (A: ArrayLike<number>, u: number, v: number): number => { const x = Math.min(N - 1.001, Math.max(0, u - 0.5)), y = Math.min(N - 1.001, Math.max(0, v - 0.5)), a = x | 0, b = y | 0, s = x - a, q = y - b, c = b * N + a; return (A[c] * (1 - s) + A[c + 1] * s) * (1 - q) + (A[c + N] * (1 - s) + A[c + N + 1] * s) * q; };
  const black = blackOf(m), gone = goneOf(m), short = shortOf(m), pale = paleOf(m), mean = meanOf(pale);
  for (let y = 0; y < SIDE; y += 1) for (let x = 0; x < SIDE; x += 1) {
    const u = u0 + (x - EDGE) * step, v = v0 + (y - EDGE) * step; const k = y * SIDE + x, kind = S.kind[k]; if (kind >= LAND.ICE && kind <= LAND.DEEP) continue;
    const X = (S.i * CORE + x - EDGE) / 4 ** (S.l - 5) * 4, Y = (S.j * CORE + y - EDGE) / 4 ** (S.l - 5) * 4, torn = 0.30 * wave(X / 5, Y / 5, 71) + 0.22 * wave(X / 2.1, Y / 2.1, 72) + 0.16 * wave(X / 0.8, Y / 0.8, 73) + 0.1 * wave(X / 0.3, Y / 0.3, 74);
    // (Past the piece's edge the land does as the piece does in the middle; the last 300 m go over into it.)
    const rim = Math.max(0, Math.min(1, Math.min(u, v, N - u, N - v) / 10)), isIn = rim > 0;
    // (X and Y run two to a cell: some 15 m.)
    const near = isIn ? (at(black, u, v) / 100) * rim : 0, b = near + torn * 3.4 * near * (1 - near);
    if (isIn && at(m.snow, u, v) / MM + 14 * torn > 9) { S.kind[k] = LAND.SNOW; S.cover[k] = (S.cover[k] & 128) | ((S.cover[k] & 127) >> 1); continue; }
    const w = isIn ? at(gone, u, v) / 100 : 0; if (w > 0.05 && (wave(X / 0.45, Y / 0.45, 75) + 1) / 2 + torn * 0.5 < w * 1.15) S.cover[k] &= 128;
    if (b > 0.5) { marks[k] = BURNT; continue; } if (b > 0.4) { marks[k] = SCORCHED; continue; }
    if (kind !== LAND.GRASS && kind !== LAND.STRAW && kind !== LAND.HEATH && kind !== LAND.SEDGE) continue;
    const eaten = isIn ? at(short, u, v) / 100 : 0; if (eaten + torn * 3.4 * eaten * (1 - eaten) > 0.5) marks[k] = 2;
    const off = mean * (1 - rim) + (isIn ? at(pale, u, v) * rim : 0); S.wet[k] = Math.max(0, Math.min(255, S.wet[k] + Math.round(off))); if (S.layers !== undefined) S.layers.wet[k] = Math.max(0, Math.min(1, S.layers.wet[k] + off / 255));
  }
  S.alive = marks; return true;
}
const kept = new WeakMap<Maps, { day: number; had: Map<string, Int16Array> }>();
function once(m: Maps, name: string, tell: (c: number) => number): Int16Array { let o = kept.get(m); if (o === undefined || o.day !== m.day) { o = { day: m.day, had: new Map() }; kept.set(m, o); } let a = o.had.get(name); if (a === undefined) { a = new Int16Array(N * N); for (let c = 0; c < N * N; c += 1) a[c] = tell(c); o.had.set(name, a); } return a; }
const meanOf = (a: Int16Array): number => { let s = 0; for (let c = 0; c < a.length; c += 17) s += a[c]; return (s * 17) / a.length; };
/** Black until grass stands over it again. */
const blackOf = (m: Maps): Int16Array => once(m, 'black wide', (c) => wide(blackAt(m), c));
/** The mean of the nine places round one: an edge is then some 90 m wide, room enough to be torn in; the middle stays whole. */
const wide = (a: Int16Array, c: number): number => { const x = c % N, y = (c - x) / N; let s = 0, n = 0; for (let j = Math.max(0, y - 1); j <= Math.min(N - 1, y + 1); j += 1) for (let i = Math.max(0, x - 1); i <= Math.min(N - 1, x + 1); i += 1) { const w = (i === x ? 2 : 1) * (j === y ? 2 : 1); s += a[j * N + i] * w; n += w; } return Math.round(s / n); };
const blackAt = (m: Maps): Int16Array => once(m, 'black', (c) => (m.ash[c] === 0 || m.ash[c] > 500 ? 0 : Math.max(0, Math.min(100, Math.round(100 - ((m.green[c] + m.straw[c] - 150) * open(m, c)) / 900)))));
const goneOf = (m: Maps): Int16Array => once(m, 'gone', (c) => (m.woodTo[c] === 0 ? 0 : Math.round((100 * (m.woodTo[c] - m.wood[c])) / m.woodTo[c])));
const shortOf = (m: Maps): Int16Array => once(m, 'short wide', (c) => wide(shortAt(m), c));
const shortAt = (m: Maps): Int16Array => once(m, 'short', (c) => (m.eaten[c] > 120 && m.green[c] + m.straw[c] < LAWS.foot + 450 ? 100 : 0));
/** How far a meadow's own wetness, by which its ink goes from lush to straw, is off the usual: by how much of its grass is straw. */
const paleOf = (m: Maps): Int16Array => once(m, 'pale', (c) => { const all = m.green[c] + m.straw[c]; return all === 0 ? 0 : Math.round(50 - (130 * m.straw[c]) / all); });
