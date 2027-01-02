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
export type Here = (u: number, v: number) => { h: number; up: number; deep: number; wood: number; /** The nearest trunk to a place, in metres of the net. */ trunk?: (x: number, y: number) => readonly [number, number] | null };
export type Spot = { u: number; v: number; /** Toward the water, metres east-like and north-like of the piece's own square net. */ x: number; y: number; /** How high the water stands there (metres over the sea). */ level: number };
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
  const n = netOf(P), u0 = (cell % N) + 0.5, v0 = Math.floor(cell / N) + 0.5, [x0, y0] = metresOn(n, u0, v0); let best: Spot = { u: u0, v: v0, x: 0, y: 1, level: -1e9 }, least = Infinity;
  for (let j = -34; j <= 34; j += 1) for (let i = -34; i <= 34; i += 1) {
    const x = x0 + i * 2, y = y0 + j * 2, at = (dx: number, dy: number): ReturnType<Here> => here(...cellsOn(n, x + dx, y + dy)), a = at(0, 0); if (a.up > 0.12 || a.up < -0.12) continue;
    for (let w = 0; w < 16; w += 1) {
      const dx = Math.cos((w * Math.PI) / 8), dy = Math.sin((w * Math.PI) / 8), wet = at(dx * 2, dy * 2); if (!(wet.deep > 0.12)) continue; const wide = at(dx * 5, dy * 5); let v = Math.hypot(i, j) * 0.02 + (wide.deep > 0.1 ? 0 : 3), was = a.h, ok = true;
      for (let m = 1; m <= 10; m += 1) { const g = at(-dx * m, -dy * m); if (g.deep > 0.05) { ok = false; break; } v += Math.max(0, Math.abs(g.h - was) - 0.12) * 1.5; was = g.h; }
      if (ok && v < least) { least = v; const [u, q] = cellsOn(n, x, y); best = { u, v: q, x: dx, y: dy, level: a.h - a.up }; }
    }
  }
  // (Which way the water lies: the middle of all ways that lead into it.)
  const [x, y] = metresOn(n, best.u, best.v); let sx = 0, sy = 0; for (let w = 0; w < 32; w += 1) for (const r of [2, 4]) { const dx = Math.cos((w * Math.PI) / 16), dy = Math.sin((w * Math.PI) / 16), g = here(...cellsOn(n, x + dx * r, y + dy * r)); if (g.deep > 0.05) { sx += dx; sy += dy; } }
  const l = Math.hypot(sx, sy); return l > 0.1 ? { ...best, x: sx / l, y: sy / l } : best;
}

type Bit = { x0: number; y0: number; x1: number; y1: number; wear: number; long: number; key: number };
/** So wide is one lane of a way, and so far apart two of them lie (metres). */
const LANE = 0.42, APART = 0.95;
/** Who stands and shifts for a quarter of an hour treads the ground as often as so many who go by (ours, not measured). */
const STANDING = 3;
/** Steeper than this (over three metres) a way goes round it. */
const CRAG = 0.55;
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
  constructor(readonly L: Places, readonly Ys: readonly Year[], readonly day: number, readonly spots: ReadonlyMap<number, Spot> = new Map(), private readonly here: ((u: number, v: number) => ReturnType<Here> | null) | null = null) {
    this.net = netOf(L.P); const come = new Map<number, number>();
    for (const Y of Ys) {
      for (const [c, log] of Y.took) { let e = 0; for (const [d, k] of log) if (d <= day) e += k; if (e > 0) this.took.set(c, (this.took.get(c) ?? 0) + e); }
      for (let d = Math.max(0, day - LAWS.mends + 1); d <= day; d += 1) { const w = (Y.herd.many * (LAWS.mends - (day - d))) / LAWS.mends; for (const s of planOf(L, Y, d)) { if (s.does === DOES.DRINK) come.set(s.way[0], (come.get(s.way[0]) ?? 0) + STANDING * w); if (s.does === DOES.WAY) for (let k = 1; k < s.way.length; k += 1) this.goes(s.way[k - 1], s.way[k], w); } }
    }
    for (const [c, s] of spots) this.fixed.set(c, metresOn(this.net, s.u, s.v));
    for (const [c, w] of come) { const s = spots.get(c); if (s === undefined) continue; const [x, y] = metresOn(this.net, s.u, s.v), many = Math.max(...Ys.map((Y) => (Y.days.some((d) => L.drinks[L.water.to[d.at]] === c) ? Y.herd.many : 0))); if (w > LAWS.pressed) this.banks.push({ spot: s, many, x, y, long: Math.min(1, w / LAWS.bare) * (2 + many * 0.55) }); }
    // A WAY IS NO ROW OF CELLS: each of its places is drawn toward those before and after it, the more trodden the more.
    for (const c of this.beside.keys()) this.at.set(c, this.fixed.get(c) ?? metresOn(this.net, (c % N) + 0.5, Math.floor(c / N) + 0.5));
    for (let t = 0; t < 4; t += 1) { const next = new Map<number, [number, number]>(); for (const [c, near] of this.beside) { const own = this.at.get(c)!; if (this.fixed.has(c) || near.size < 2) { next.set(c, own); continue; } let x = 0, y = 0, w = 0; for (const [q, v] of near) { const p = this.at.get(q)!; x += p[0] * v; y += p[1] * v; w += v; } next.set(c, [own[0] * 0.45 + (0.55 * x) / w, own[1] * 0.45 + (0.55 * y) / w]); } for (const [c, p] of next) this.at.set(c, p); }
    // A crag at one of its places: the way goes by beside it.
    if (here !== null) for (const [c, p] of this.at) { if (this.fixed.has(c) || this.lean(p[0], p[1]) <= CRAG) continue; for (let k = 1; k < 60; k += 1) { const q = 1.2 * Math.sqrt(k), x = p[0] + q * Math.cos(k * 2.4), y = p[1] + q * Math.sin(k * 2.4); if (this.lean(x, y) < CRAG * 0.8) { this.at.set(c, [x, y]); break; } } }
    for (const [k, w] of this.wear) { if (w < LAWS.pressed) continue; const a = Math.floor(k / 65536), b = k % 65536; let [x0, y0] = this.curve(a, b, 0); for (let s = 1; s <= 12; s += 1) { const [x1, y1] = this.curve(a, b, s / 12), bit: Bit = { x0, y0, x1, y1, wear: w, long: (s - 0.5) / 12, key: k }; for (let v = Math.floor((Math.min(y0, y1) - 4) / 16); v <= Math.floor((Math.max(y0, y1) + 4) / 16); v += 1) for (let u = Math.floor((Math.min(x0, x1) - 4) / 16); u <= Math.floor((Math.max(x0, x1) + 4) / 16); u += 1) { const o = v * 65536 + u, l = this.bits.get(o); if (l === undefined) this.bits.set(o, [bit]); else l.push(bit); } x0 = x1; y0 = y1; } }
  }
  private goes(a: number, b: number, w: number): void { const k = Math.min(a, b) * 65536 + Math.max(a, b); this.wear.set(k, (this.wear.get(k) ?? 0) + w); for (const [p, q] of [[a, b], [b, a]]) { let m = this.beside.get(p); if (m === undefined) { m = new Map(); this.beside.set(p, m); } m.set(q, (m.get(q) ?? 0) + w); } }
  private place(c: number): [number, number] { return this.at.get(c) ?? this.fixed.get(c) ?? metresOn(this.net, (c % N) + 0.5, Math.floor(c / N) + 0.5); }
  /** Which way the way runs at one of its places: from the most trodden neighbour to the next. */
  private along(c: number): [number, number] { const near = this.beside.get(c); if (near === undefined || near.size < 2) return [0, 0]; const [a, b] = [...near].sort((p, q) => q[1] - p[1] || p[0] - q[0]).slice(0, 2).map(([q]) => q).sort((p, q) => p - q), [x0, y0] = this.place(a), [x1, y1] = this.place(b); return [(x1 - x0) / 2, (y1 - y0) / 2]; }
  /** A place on the way from one cell to the next, in metres: a smooth line through both, with bends of its own as a way over rough ground has them. */
  curve(a: number, b: number, t: number): [number, number] {
    if (a > b) return this.curve(b, a, 1 - t); const [x, y] = this.plain(a, b, t); if (this.here === null || a === b) return [x, y];
    const key = a * 65536 + b; let o = this.aside.get(key); if (o === undefined) { o = this.goBy(a, b); this.aside.set(key, o); } if (o === null) return [x, y]; const q = Math.min(23.999, t * 24), k = Math.floor(q), f = q - k; return [x + o[k * 2] * (1 - f) + o[k * 2 + 2] * f, y + o[k * 2 + 1] * (1 - f) + o[k * 2 + 3] * f];
  }
  private readonly aside = new Map<number, Float64Array | null>();
  /** How steep it is there over three metres, as an animal feels it. */
  private lean(x: number, y: number): number { const at = (dx: number, dy: number): number | null => this.here!(...cellsOn(this.net, x + dx, y + dy))?.h ?? null, a = at(1.5, 0), b = at(-1.5, 0), c = at(0, 1.5), d = at(0, -1.5); return a === null || b === null || c === null || d === null ? 0 : Math.hypot(a - b, c - d) / 3; }
  /** Where the way would lead over a crag no more than some metres wide: how far aside it goes, at 25 places between two cells; null: nowhere. */
  private goBy(a: number, b: number): Float64Array | null {
    const P = Array.from({ length: 25 }, (_, k) => this.plain(a, b, k / 24)), out: Float64Array[] = [], sum = [0, 0];
    // (To one side or to the other, whichever is the shorter round: never first here and then there.)
    if (!P.some((p, k) => k > 0 && k < 24 && this.lean(p[0], p[1]) > CRAG)) return null;
    for (const s of [0, 1]) { const o = new Float64Array(50); for (let k = 1; k < 24; k += 1) { if (this.lean(P[k][0], P[k][1]) <= CRAG) continue; const dx = P[k + 1][0] - P[k - 1][0], dy = P[k + 1][1] - P[k - 1][1], l = Math.hypot(dx, dy) || 1; let far = 0; for (let m = 1; m <= 8 && far === 0; m += 1) if (this.lean(P[k][0] - (dy / l) * m * (s ? 1 : -1), P[k][1] + (dx / l) * m * (s ? 1 : -1)) < CRAG * 0.8) far = m; if (far === 0) { sum[s] += 9; continue; } sum[s] += far; for (let q = 1; q < 24; q += 1) { const t = Math.abs(q - k) / 9, w = t >= 1 ? 0 : 1 - t * t * (3 - 2 * t), f = far * w * (s ? 1 : -1); if (Math.abs(f) > Math.hypot(o[q * 2], o[q * 2 + 1])) { o[q * 2] = (-dy / l) * f; o[q * 2 + 1] = (dx / l) * f; } } } out.push(o); }
    return out[sum[1] < sum[0] ? 1 : 0];
  }
  private plain(a: number, b: number, t: number): [number, number] {
    const p = this.place(a), q = this.place(b), dx = q[0] - p[0], dy = q[1] - p[1], turn = (c: number): [number, number] => { const m = this.along(c), s = m[0] * dx + m[1] * dy; return m[0] === 0 && m[1] === 0 ? [dx, dy] : s < 0 ? [-m[0], -m[1]] : m; }, m = turn(a), n = turn(b), t2 = t * t, t3 = t2 * t, h0 = 2 * t3 - 3 * t2 + 1, h1 = t3 - 2 * t2 + t, h2 = -2 * t3 + 3 * t2, h3 = t3 - t2;
    const x = h0 * p[0] + h1 * m[0] + h2 * q[0] + h3 * n[0], y = h0 * p[1] + h1 * m[1] + h2 * q[1] + h3 * n[1], much = Math.min(1, this.free(a) * (1 - t) + this.free(b) * t); return [x + much * (4 * wave(x / 47, y / 47, 911) + 1.3 * wave(x / 15, y / 15, 912)), y + much * (4 * wave(x / 47, y / 47, 913) + 1.3 * wave(x / 15, y / 15, 914))];
  }
  private free = (c: number): number => (this.fixed.has(c) ? 0 : 1);
  /** Centimetres of grass on the meadow there, and what it would be if nobody had grazed; `step`: 0 full height, 1 half grown again, 2 short. */
  grass(u: number, v: number): { high: number; whole: number; step: number } {
    const [x, y] = metresOn(this.net, u, v), a = u + 0.42 * wave(x / 17, y / 17, 921) + 0.2 * wave(x / 5, y / 5, 922) + 0.05 * wave(x / 1.3, y / 1.3, 923), b = v + 0.42 * wave(x / 17, y / 17, 924) + 0.2 * wave(x / 5, y / 5, 925) + 0.05 * wave(x / 1.3, y / 1.3, 926), c = Math.floor(b) * N + Math.floor(a), { S } = this.Ys[0] ?? { S: null }; if (S === null) return { high: 40, whole: 40, step: 0 };
    const whole = stands(S, this.day, 0) / LAWS.perCm, high = stands(S, this.day, this.took.get(c) ?? 0) / LAWS.perCm; return { high, whole, step: high >= whole * 0.8 ? 0 : high < 7.5 ? 2 : 1 };
  }
  /**
   * THE BANK TRODDEN DOWN: hooves break an edge until it is a ramp they can go (`LAWS.bank`), as wide as those are who drink side by side; to its sides it goes up to the old edge at the angle loose earth lies at. How high the ground may be there at the most (metres over the sea); Infinity: as it was.
   * (It is there the whole year, whoever's herd drinks there: an edge doesn't grow again in a winter.)
   */
  cap(u: number, v: number): number {
    if (this.banks.length === 0) return Infinity; const [x, y] = metresOn(this.net, u, v); let most = Infinity;
    for (const b of this.banks) { const dx = x - b.x, dy = y - b.y; if (Math.abs(dx) > 60 || Math.abs(dy) > 60) continue; const back = -(dx * b.spot.x + dy * b.spot.y); if (back < -2.5) continue; /* (The other bank is another's.) */ const side = Math.abs(-dx * b.spot.y + dy * b.spot.x) - (Math.min(24, b.many) * 0.75 + 3), rough = 0.05 * wave(x / 1.7, y / 1.7, 951) + 0.02 * wave(x / 0.5, y / 0.5, 952); most = Math.min(most, b.spot.level + 0.04 + (Math.max(0, back) * LAWS.bank) / 100 + Math.max(0, side + 0.5 * wave(x / 2.3, y / 2.3, 953)) * 0.6 + rough); }
    return most;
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
