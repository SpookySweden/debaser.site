/**
 * ALIVE: WHAT THEY LEAVE BEHIND on a day: how high the grass stands at any place, where a way is worn bare or only pressed, where the bank is trodden. Told at a place (cells of the piece, whole or not), so a map, a hillside and one's own feet all ask the same sum.
 * The year (`year.ts`) decided it in whole numbers; here it only gets its shape: an edge torn by where single animals went, ways that bend.
 */
import { hash32 } from '../noise';
import { LAWS } from './laws';
import { N, type Piece } from './land';
import type { Places } from './places';
import { DOES, planOf, stands, type Year } from './year';

/** The ground at a place, as whoever draws it has it: how high it lies over the water beside it (metres; 9: none near), how high at all. */
export type Here = (u: number, v: number) => { h: number; up: number; deep: number; wood: number };
export type Spot = { u: number; v: number; /** Toward the water, metres east-like and north-like of the piece's own square net. */ x: number; y: number };
/** A piece's cells in metres: along its rows, and up. (They lie askew to each other: `la`, `lean`, `lb`.) */
export type Net = { la: number; lean: number; lb: number };
export function netOf(P: Piece): Net { const a = P.far[0] / 10, b = P.far[1] / 10, d = P.far[4] / 10, lean = (d * d - a * a - b * b) / (2 * a); return { la: a, lean, lb: Math.sqrt(b * b - lean * lean) }; }
export const metresOn = (n: Net, u: number, v: number): [number, number] => [u * n.la + v * n.lean, v * n.lb];
export const cellsOn = (n: Net, x: number, y: number): [number, number] => { const v = y / n.lb; return [(x - v * n.lean) / n.la, v]; };

/** -1 to 1, softly from one whole place to the next. */
export function wave(x: number, y: number, s: number): number {
  const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), r = (p: number, q: number): number => hash32(p, q, s) / 2147483648 - 1;
  return (r(i, j) * (1 - u) + r(i + 1, j) * u) * (1 - v) + (r(i, j + 1) * (1 - u) + r(i + 1, j + 1) * u) * v;
}
/** THE DRINKING PLACE to the metre: within reach of the cell they come to, on its side of the water, where the last ten metres are gentlest: gravel and sand before a cut edge. */
export function spotOf(P: Piece, cell: number, here: Here): Spot {
  const n = netOf(P), u0 = (cell % N) + 0.5, v0 = Math.floor(cell / N) + 0.5, [x0, y0] = metresOn(n, u0, v0); let best: Spot = { u: u0, v: v0, x: 0, y: 1 }, least = Infinity;
  for (let j = -34; j <= 34; j += 1) for (let i = -34; i <= 34; i += 1) {
    const x = x0 + i * 2, y = y0 + j * 2, at = (dx: number, dy: number): ReturnType<Here> => here(...cellsOn(n, x + dx, y + dy)), a = at(0, 0); if (a.up > 0.12 || a.up < -0.12) continue;
    for (let w = 0; w < 16; w += 1) {
      const dx = Math.cos((w * Math.PI) / 8), dy = Math.sin((w * Math.PI) / 8), wet = at(dx * 2, dy * 2); if (!(wet.deep > 0.12)) continue; const wide = at(dx * 5, dy * 5); let v = Math.hypot(i, j) * 0.02 + (wide.deep > 0.1 ? 0 : 3), was = a.h, ok = true;
      for (let m = 1; m <= 10; m += 1) { const g = at(-dx * m, -dy * m); if (g.deep > 0.05) { ok = false; break; } v += Math.max(0, Math.abs(g.h - was) - 0.12) * 1.5; was = g.h; }
      if (ok && v < least) { least = v; const [u, q] = cellsOn(n, x, y); best = { u, v: q, x: dx, y: dy }; }
    }
  }
  return best;
}

type Bit = { x0: number; y0: number; x1: number; y1: number; wear: number; long: number; key: number };
/** So wide is one lane of a way, and so far apart two of them lie (metres). */
const LANE = 0.42, APART = 0.95;
export class Marks {
  readonly net: Net;
  private readonly took = new Map<number, number>();
  private readonly wear = new Map<number, number>();
  private readonly beside = new Map<number, Map<number, number>>();
  private readonly fixed = new Map<number, [number, number]>();
  private readonly at = new Map<number, [number, number]>();
  private readonly bits = new Map<number, Bit[]>();
  /** Each drinking place in use: where, how many come there, how often of late. */
  readonly banks: { spot: Spot; many: number; x: number; y: number; long: number }[] = [];
  /** `spots`: the drinking places to the metre (by cell), for those that are known so finely. */
  constructor(readonly L: Places, readonly Ys: readonly Year[], readonly day: number, readonly spots: ReadonlyMap<number, Spot> = new Map()) {
    this.net = netOf(L.P); const come = new Map<number, number>();
    for (const Y of Ys) {
      for (const [c, log] of Y.took) { let e = 0; for (const [d, k] of log) if (d <= day) e += k; if (e > 0) this.took.set(c, (this.took.get(c) ?? 0) + e); }
      for (let d = Math.max(0, day - LAWS.mends + 1); d <= day; d += 1) { const w = (Y.herd.many * (LAWS.mends - (day - d))) / LAWS.mends; for (const s of planOf(L, Y, d)) { if (s.does === DOES.DRINK) come.set(s.way[0], (come.get(s.way[0]) ?? 0) + w); if (s.does === DOES.WAY) for (let k = 1; k < s.way.length; k += 1) this.goes(s.way[k - 1], s.way[k], w); } }
    }
    for (const [c, s] of spots) this.fixed.set(c, metresOn(this.net, s.u, s.v));
    for (const [c, w] of come) { const s = spots.get(c); if (s === undefined) continue; const [x, y] = metresOn(this.net, s.u, s.v), many = Math.max(...Ys.map((Y) => (Y.days.some((d) => L.drinks[L.water.to[d.at]] === c) ? Y.herd.many : 0))); if (w > LAWS.pressed) this.banks.push({ spot: s, many, x, y, long: Math.min(1, w / LAWS.bare) * (2 + many * 0.55) }); }
    // A WAY IS NO ROW OF CELLS: each of its places is drawn toward those before and after it, the more trodden the more.
    for (const c of this.beside.keys()) this.at.set(c, this.fixed.get(c) ?? metresOn(this.net, (c % N) + 0.5, Math.floor(c / N) + 0.5));
    for (let t = 0; t < 4; t += 1) { const next = new Map<number, [number, number]>(); for (const [c, near] of this.beside) { const own = this.at.get(c)!; if (this.fixed.has(c) || near.size < 2) { next.set(c, own); continue; } let x = 0, y = 0, w = 0; for (const [q, v] of near) { const p = this.at.get(q)!; x += p[0] * v; y += p[1] * v; w += v; } next.set(c, [own[0] * 0.45 + (0.55 * x) / w, own[1] * 0.45 + (0.55 * y) / w]); } for (const [c, p] of next) this.at.set(c, p); }
    for (const [k, w] of this.wear) { if (w < LAWS.pressed) continue; const a = Math.floor(k / 65536), b = k % 65536; let [x0, y0] = this.curve(a, b, 0); for (let s = 1; s <= 12; s += 1) { const [x1, y1] = this.curve(a, b, s / 12), bit: Bit = { x0, y0, x1, y1, wear: w, long: (s - 0.5) / 12, key: k }; for (let v = Math.floor((Math.min(y0, y1) - 4) / 16); v <= Math.floor((Math.max(y0, y1) + 4) / 16); v += 1) for (let u = Math.floor((Math.min(x0, x1) - 4) / 16); u <= Math.floor((Math.max(x0, x1) + 4) / 16); u += 1) { const o = v * 65536 + u, l = this.bits.get(o); if (l === undefined) this.bits.set(o, [bit]); else l.push(bit); } x0 = x1; y0 = y1; } }
  }
  private goes(a: number, b: number, w: number): void { const k = Math.min(a, b) * 65536 + Math.max(a, b); this.wear.set(k, (this.wear.get(k) ?? 0) + w); for (const [p, q] of [[a, b], [b, a]]) { let m = this.beside.get(p); if (m === undefined) { m = new Map(); this.beside.set(p, m); } m.set(q, (m.get(q) ?? 0) + w); } }
  private place(c: number): [number, number] { return this.at.get(c) ?? this.fixed.get(c) ?? metresOn(this.net, (c % N) + 0.5, Math.floor(c / N) + 0.5); }
  /** Which way the way runs at one of its places: from the most trodden neighbour to the next. */
  private along(c: number): [number, number] { const near = this.beside.get(c); if (near === undefined || near.size < 2) return [0, 0]; const [a, b] = [...near].sort((p, q) => q[1] - p[1] || p[0] - q[0]).slice(0, 2).map(([q]) => q).sort((p, q) => p - q), [x0, y0] = this.place(a), [x1, y1] = this.place(b); return [(x1 - x0) / 2, (y1 - y0) / 2]; }
  /** A place on the way from one cell to the next, in metres: a smooth line through both, with bends of its own as a way over rough ground has them. */
  curve(a: number, b: number, t: number): [number, number] {
    if (a > b) return this.curve(b, a, 1 - t); const p = this.place(a), q = this.place(b), dx = q[0] - p[0], dy = q[1] - p[1], turn = (c: number): [number, number] => { const m = this.along(c), s = m[0] * dx + m[1] * dy; return m[0] === 0 && m[1] === 0 ? [dx, dy] : s < 0 ? [-m[0], -m[1]] : m; }, m = turn(a), n = turn(b), t2 = t * t, t3 = t2 * t, h0 = 2 * t3 - 3 * t2 + 1, h1 = t3 - 2 * t2 + t, h2 = -2 * t3 + 3 * t2, h3 = t3 - t2;
    const x = h0 * p[0] + h1 * m[0] + h2 * q[0] + h3 * n[0], y = h0 * p[1] + h1 * m[1] + h2 * q[1] + h3 * n[1], much = Math.min(1, this.free(a) * (1 - t) + this.free(b) * t); return [x + much * (4 * wave(x / 47, y / 47, 911) + 1.3 * wave(x / 15, y / 15, 912)), y + much * (4 * wave(x / 47, y / 47, 913) + 1.3 * wave(x / 15, y / 15, 914))];
  }
  private free = (c: number): number => (this.fixed.has(c) ? 0 : 1);
  /** Centimetres of grass on the meadow there, and what it would be if nobody had grazed; `step`: 0 full height, 1 half grown again, 2 short. */
  grass(u: number, v: number): { high: number; whole: number; step: number } {
    const [x, y] = metresOn(this.net, u, v), a = u + 0.42 * wave(x / 17, y / 17, 921) + 0.2 * wave(x / 5, y / 5, 922) + 0.05 * wave(x / 1.3, y / 1.3, 923), b = v + 0.42 * wave(x / 17, y / 17, 924) + 0.2 * wave(x / 5, y / 5, 925) + 0.05 * wave(x / 1.3, y / 1.3, 926), c = Math.floor(b) * N + Math.floor(a), { S } = this.Ys[0] ?? { S: null }; if (S === null) return { high: 40, whole: 40, step: 0 };
    const whole = stands(S, this.day, 0) / LAWS.perCm, high = stands(S, this.day, this.took.get(c) ?? 0) / LAWS.perCm; return { high, whole, step: high >= whole * 0.8 ? 0 : high < 7.5 ? 2 : 1 };
  }
  /** How trodden the ground is: 0 not, 1 pressed grass, 2 bare soil. `wide`: metres a sample of the asker stands for: a way is never thinner than that. */
  trodden(u: number, v: number, wide = 0): number {
    const [x, y] = metresOn(this.net, u, v); let most = 0;
    for (const b of this.banks) { const dx = x - b.x, dy = y - b.y, out = dx * b.spot.x + dy * b.spot.y, side = Math.abs(-dx * b.spot.y + dy * b.spot.x); const r = Math.hypot(side / Math.max(1, b.long), out > 0 ? out / 5 : out / 7) + 0.16 * wave(x / 3.1, y / 3.1, 931) + 0.1 * wave(x / 0.9, y / 0.9, 932); if (r < 0.85) return 2; if (r < 1.15) most = 1; }
    for (const s of this.bits.get(Math.floor(y / 16) * 65536 + Math.floor(x / 16)) ?? []) {
      const dx = s.x1 - s.x0, dy = s.y1 - s.y0, l = dx * dx + dy * dy, t = l > 0 ? Math.max(0, Math.min(1, ((x - s.x0) * dx + (y - s.y0) * dy) / l)) : 0, ex = x - s.x0 - dx * t, ey = y - s.y0 - dy * t, d = (ex * -dy + ey * dx) / Math.sqrt(l || 1), far = Math.hypot(ex, ey); if (far > 4) continue;
      const bare = s.wear >= LAWS.bare, lanes = bare ? Math.min(4, 1 + Math.floor(s.wear / (1.6 * LAWS.bare))) : 1, half = (lanes * APART) / 2; if (wide > APART) { if (far < Math.max(half, wide * 0.55)) most = Math.max(most, bare ? 2 : 1); continue; }
      if (far > half + 0.5) continue; const o = (Math.abs(d) <= far * 0.99 + 1e-6 ? d : Math.sign(d) * far) + half + 0.22 * wave(x / 2.7, y / 2.7, 941), k = Math.floor(o / APART); if (k < 0 || k >= lanes) { if (bare) most = Math.max(most, 1); continue; }
      const off = Math.abs(o - (k + 0.5) * APART); if (off < (LANE / 2) * (1 + 0.35 * wave(x / 0.7, y / 0.7, 942))) { if (bare) return 2; most = 1; } else if (bare) most = Math.max(most, 1);
    }
    return most;
  }
}
