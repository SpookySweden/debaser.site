/**
 * THE ROCKS AND THE WATER THEY HOLD BACK (docs/lanes/hand-on-the-land/BRIEF.md): which rocks stand together, where they shut a river, how high the water stands behind them now, and what the card is told of it. The sums are `lake.ts`'s; the words
 * `lake-words.ts`'s. Nothing of this is made before somebody raises a rock (`hand.lakes`).
 *
 * THE CLOCK. `now` is the world's own time, in seconds. A lake is told from it alone: hurry it, stop it or turn it back, and the water does the same.
 */
import type { Hand, Stroke } from './hand';
import { rockAt, seedOf } from './raise';
import { AWAKE, POINTS } from './lake-words';
import { CELLS, Ground, MAPS, NEVER, RUNS, basinOf, follow, heldAt, levelFor, stretches, type Basin, type Course } from './lake';
import { RADIUS, dot, type Node, type Square, type Three } from './squares';

type Get = (l: number, f: number, i: number, j: number) => Square | null;
/** A rock holds back water from its own moment on: what stood there before runs on into the new basin. `had`: how much that was; `full`: when it runs over; `shut`: since when nothing has gone down the river, `since`: since when it goes over the sill. */
type Stage = { at: number; basin: Basin | null; had: number; full: number; shut: number; since: number };
/** A time in which a lake farther up lets nothing by: from, to, how much is missing then (cubic metres a second). */
type Gap = [number, number, number];
export type Lake = { rocks: Stroke[]; /** Cubic metres a second. */ comes: number; land: number; /** What lakes above it keep back. */ gaps: Gap[]; stages: Stage[]; /** The river below, by level of the ladder. */ below: Map<number, Course>; /** The stream over the sill: x, y, how high, metres along it; and where on the river below it comes out. */ brook: [number, number, number, number][]; joins: number; box: [number, number, number, number] };
export type Stands = { level: number; /** The hollow that is just filling, and its own level (`lake.ts`, Level). */ hollow: number; inIt: number; holds: number; full: boolean; /** Seconds since the way was shut, and since it ran over (under nought: not yet). */ shut: number; over: number; basin: Basin | null };
/** A season, seconds: so long a tree lives in water, and so long reed takes to come. */
export const SEASON = 90 * 86_400;
/** Metres: a lake less deep than this isn't one. Metres: so far down a river is followed. */
const LEAST = 0.3, FAR = 30_000;

/** Rocks that touch one another are one wall. In one order for everybody, whichever way they came. */
export function walls(strokes: readonly Stroke[]): Stroke[][] {
  const R = strokes.filter((s) => s.rock === true).sort((a, b) => (a.at ?? 0) - (b.at ?? 0) || a.x - b.x || a.y - b.y || a.r - b.r || a.deep - b.deep), out: Stroke[][] = [];
  for (const s of R) { const mine = out.filter((w) => w.some((o) => Math.hypot(o.x - s.x, o.y - s.y) < (o.r + s.r) * 0.85)), all = [...mine.flat(), s]; for (const w of mine) out.splice(out.indexOf(w), 1); out.push(all); }
  for (const w of out) w.sort((a, b) => (a.at ?? 0) - (b.at ?? 0) || a.x - b.x || a.y - b.y); return out;
}
/** What has come down between two moments. */
function cameIn(comes: number, gaps: readonly Gap[], a: number, b: number): number { let v = comes * (b - a); for (const [p, q, c] of gaps) v -= c * Math.max(0, Math.min(b, q) - Math.max(a, p)); return Math.max(0, v); }
/** When so much more has come: what comes only grows, so it is found by halving. */
function fullBy(comes: number, gaps: readonly Gap[], at: number, more: number): number { let a = 0, b = 60; while (cameIn(comes, gaps, at, at + b) < more) { a = b; b *= 2; if (b > 1e12) return NEVER * 1e6; } for (let k = 0; k < 60; k += 1) { const m = (a + b) / 2; if (cameIn(comes, gaps, at, at + m) < more) a = m; else b = m; } return at + b; }
/** Over the sill it stands as much higher as it must to let through what comes in. */
const headOf = (comes: number, b: Basin, since: number): number => (comes / (1.7 * b.wide)) ** (2 / 3) * Math.min(1, Math.max(0, since) / 600);
/** The times in which a lake lets nothing by. */
function quiet(L: Lake): Gap[] { return L.stages.flatMap((s, k): Gap[] => { const next = L.stages[k + 1]?.at ?? 1e15, to = Math.min(next, s.full); return s.basin === null || to <= s.at ? [] : [[s.at, to, L.comes]]; }); }
/** The stream from the sill to the river below, its corners rounded off, `POINTS` places at the most. */
function brookOf(way: readonly [number, number, number][], under: Course): { brook: Lake['brook']; joins: number } {
  if (way.length < 2) return { brook: [], joins: 0 }; let P = way.map((p) => [...p] as [number, number, number]); const [ex, ey] = P[P.length - 1]; let joins = 0, by = 1e18, end = under[0]; for (const c of under) { const d = (c.x - ex) ** 2 + (c.y - ey) ** 2; if (d < by) { by = d; joins = c.along; end = c; } } P.push([end.x, end.y, P[P.length - 1][2]]);
  for (let t = 0; t < 3; t += 1) P = P.map((p, k) => (k === 0 || k === P.length - 1 ? p : [0, 1, 2].map((c) => (P[k - 1][c] + 2 * p[c] + P[k + 1][c]) / 4) as [number, number, number])); const every = Math.max(1, (P.length - 1) / (POINTS - 1)), out: Lake['brook'] = []; let along = 0, q = P[0]; for (let k = 0; k < Math.min(POINTS, P.length); k += 1) { const p = P[Math.min(P.length - 1, Math.round(k * every))]; along += Math.hypot(p[0] - q[0], p[1] - q[1]); out.push([p[0], p[1], p[2], along]); q = p; } return { brook: out, joins };
}
/** A coarser line of the same river, told by the finer one's metres where the two go side by side, so that a place is as far down the river on either. */
function paced(C: Course, fine: Course): Course { let k = 0, was = 0, off = 0; return C.map((p) => { let best = -1, by = 260; for (let q = k; q < Math.min(fine.length, k + 400); q += 1) { const d = Math.hypot(fine[q].x - p.x, fine[q].y - p.y); if (d < by) { by = d; best = q; } } if (best >= 0 && best < fine.length - 1) { k = best; was = Math.max(was, fine[best].along); off = was - p.along; return { ...p, along: was }; } was = Math.max(was, p.along + off); return { ...p, along: was }; }); }
/** A wall less than this across is a rock in the river: running water (`pool.ts`) goes round it, or over the meadow. No map of 6 m places could tell it. */
const BROAD = 45;
export const isSmall = (w: readonly Stroke[]): boolean => Math.max(Math.max(...w.map((s) => s.x + s.r)) - Math.min(...w.map((s) => s.x - s.r)), Math.max(...w.map((s) => s.y + s.r)) - Math.min(...w.map((s) => s.y - s.r))) < BROAD;
/** What one wall holds back. Null: it shuts no river. `G.lacks` says what ground is missing (then nothing it says counts). `within`: the ground as it is with only so many of the wall's rocks. */
export function lakeOf(wall: readonly Stroke[], G: Ground, within: (rocks: readonly Stroke[]) => Ground, others: readonly Lake[] = []): Lake | null {
  const free = (p: { x: number; y: number }, more: number): boolean => wall.every((s) => Math.hypot(p.x - s.x, p.y - s.y) > s.r * 0.86 + more); let x = 0, y = 0; for (const s of wall) { x += s.x / wall.length; y += s.y / wall.length; }
  const all = stretches(G, 7, x, y, 1500, 2e6); let best: (typeof all)[number] | null = null; for (const s of all) if (!free({ x: s[0], y: s[1] }, -0.35 * wall[0].r) && (best === null || s[5] > best[5] * 1.02)) best = s; if (best === null || G.lacks.size > 0) return null;
  const down = follow(all, best, true, 3000, 12), up = follow(all, best, false, 1500, 12), high = (p: { x: number; y: number }): number => wall.reduce((h, s) => h + rockAt(p.x - s.x, p.y - s.y, s.r, -s.deep, seedOf(s.x, s.y), 0), 0), clear = (C: Course): number => { let k = C.length - 1; while (k >= 0 && high(C[k]) < 0.2) k -= 1; return k + 2 < C.length ? k + 2 : -1; }; /* (From where no more of it lies in the river's bed.) */ const a = up[clear(up)], b = clear(down); if (a === undefined || b < 0) return null; const under = down.slice(b).map((p) => ({ ...p, along: p.along - down[b].along }));
  // (Lakes above it: those whose river comes by here.)
  const stages: Stage[] = [], comes = best[5] * RUNS, bx = best[0], by_ = best[1], gaps: Gap[] = others.filter((L) => L.land < best[5] * 1.001 && (L.below.get(7) ?? []).some((p) => Math.hypot(p.x - bx, p.y - by_) < 30)).flatMap((L) => quiet(L)); let last: Stage | null = null;
  for (let k = 0; k < wall.length; k += 1) {
    if (k + 1 < wall.length && (wall[k + 1].at ?? 0) === (wall[k].at ?? 0)) continue; const ground = within(wall.slice(0, k + 1)); let basin: Basin | null = null; for (let m = 0; m < MAPS.length; m += 1) { basin = basinOf(ground, m, x, y, [a.x, a.y], under, 90); if (ground.lacks.size > 0) { for (const n of ground.lacks) G.lacks.add(n); return null; } if (basin === null || !basin.open) break; }
    if (basin !== null && (basin.sill - basin.low < LEAST || basin.open)) basin = null; const at = wall[k].at ?? 0, prev = last as Stage | null, went: boolean = prev === null || prev.basin === null || at >= prev.full; let had = 0; if (prev !== null && prev.basin !== null) had = at >= prev.full ? prev.basin.most + prev.basin.area * headOf(comes, prev.basin, at - prev.since) : prev.had + cameIn(comes, gaps, prev.at, at);
    if (basin === null) last = { at, basin, had: 0, full: at, shut: at, since: at }; else { const at0 = had >= basin.most, full = at0 ? at : fullBy(comes, gaps, at, basin.most - had); last = { at, basin, had: Math.min(had, basin.most), full, shut: went && !(at0 && prev?.basin) ? at : (prev as Stage).shut, since: at0 && prev !== null && prev.basin !== null && went ? prev.since : full }; } stages.push(last);
  }
  if (stages.every((s) => s.basin === null)) return null; const below = new Map<number, Course>([[7, under]]); for (const [l, half, reach] of [[6, 6000, 48], [5, 24000, 190]]) { const S = stretches(G, l, x, y, half, best[5] * 0.7); let s: (typeof S)[number] | null = null, by = reach * 4; for (const o of S) { const d = Math.hypot(o[0] - under[0].x, o[1] - under[0].y); if (d < by) { by = d; s = o; } } if (s !== null) below.set(l, paced(follow(S, s, true, FAR, reach), below.get(l + 1) ?? under)); }
  const { brook, joins } = brookOf([...stages].reverse().find((s) => s.basin !== null)?.basin?.way ?? [], under); G.lacks.clear(); const box: Lake['box'] = [1e9, 1e9, -1e9, -1e9], far = (px: number, py: number, m: number): void => { box[0] = Math.min(box[0], px - m); box[1] = Math.min(box[1], py - m); box[2] = Math.max(box[2], px + m); box[3] = Math.max(box[3], py + m); };
  for (const s of wall) far(s.x, s.y, s.r); for (const g of stages) if (g.basin !== null) for (let k = 0; k < CELLS * CELLS; k += 1) if (g.basin.from[k] < NEVER) far(g.basin.x0 + (k % CELLS) * g.basin.one, g.basin.y0 + Math.floor(k / CELLS) * g.basin.one, g.basin.one * 2); for (const p of brook) far(p[0], p[1], 20); return { rocks: [...wall], comes, land: best[5], gaps, stages, below, brook, joins, box };
}
/** How it stands at a moment. */
export function standsAt(L: Lake, now: number): Stands {
  let g: Stage | null = null; for (const s of L.stages) { if (s.at > now) break; g = s; } if (g === null || g.basin === null) return { level: -NEVER, hollow: 0, inIt: -NEVER, holds: 0, full: false, shut: -1, over: -1, basin: null };
  const b = g.basin, full = now >= g.full, holds = full ? b.most : Math.min(b.most, g.had + cameIn(L.comes, L.gaps, g.at, now)), l = levelFor(b, holds), over = now - g.since;
  return full ? { level: b.sill + headOf(L.comes, b, over), hollow: b.hollows.length + 1, inIt: -NEVER, holds, full, shut: now - g.shut, over, basin: b } : { ...l, holds, full, shut: now - g.shut, over: -1, basin: b };
}
export { heldAt };
/** All a page needs of the rocks: the lakes, and the three maps painted out of them (`lake-words.ts` MAP says what a place holds), with where each begins. It is made at once, by a helper or by the page. `lacks`: ground that isn't here yet. */
export type Table = { list: Lake[]; maps: Float32Array[]; at: [number, number, number][]; brooks: Float32Array; lacks: string[]; n: number };
export function tableOf(hand: Hand, strokes: readonly Stroke[], raw: Get): Table {
  const rest = strokes.filter((s) => s.rock !== true).sort((a, b) => a.x - b.x || a.y - b.y || a.r - b.r || a.deep - b.deep), of = (rocks: readonly Stroke[]): Get => { const H = hand.with([...rest, ...rocks]); return (l, f, i, j) => H.square(l, f, i, j, raw); }, every = walls(strokes), all = every.flat(), W = every.filter((w) => !isSmall(w)), G = new Ground(hand.frame, raw), list: Lake[] = [], out: Table = { list, maps: [], at: [], brooks: new Float32Array(POINTS * AWAKE * 4), lacks: [], n: strokes.length };
  // (The walls highest up a river first: what they keep back doesn't come to those below. How much land a river has says so.)
  const F = new Ground(hand.frame, raw), landOf = new Map(W.map((w) => { let most = 0; for (const o of stretches(F, 7, w[0].x, w[0].y, 1500, 2e6)) if (w.some((s) => Math.hypot(o[0] - s.x, o[1] - s.y) < s.r)) most = Math.max(most, o[5]); return [w, most]; })); if (F.lacks.size > 0) { out.lacks = [...F.lacks]; return out; } W.sort((a, b) => (landOf.get(a) as number) - (landOf.get(b) as number));
  for (const w of W) { const others = all.filter((s) => !w.includes(s)), L = lakeOf(w, G, (rocks) => new Ground(hand.frame, of([...others, ...rocks])), list); if (G.lacks.size > 0) { out.lacks = [...G.lacks]; return out; } if (L !== null && list.length < AWAKE) list.push(L); }
  if (list.length === 0) return out; const rocks = list[0].rocks, cx = rocks.reduce((s, r) => s + r.x, 0) / rocks.length, cy = rocks.reduce((s, r) => s + r.y, 0) / rocks.length; const bx = Math.round(cx / MAPS[0].one - CELLS / 2) * MAPS[0].one, by = Math.round(cy / MAPS[0].one - CELLS / 2) * MAPS[0].one; list.forEach((L, id) => L.brook.forEach((p, k) => { const a = L.brook[Math.max(0, k - 1)], z = L.brook[Math.min(L.brook.length - 1, k + 1)]; out.brooks.set([p[0] - bx, p[1] - by, Math.max(0, a[2] - z[2]) / Math.max(1, z[3] - a[3]), p[3]], (id * POINTS + k) * 4); }));
  MAPS.forEach(({ one, level }) => {
    const A = new Float32Array(CELLS * CELLS * 4), x0 = Math.round(cx / one - CELLS / 2) * one, y0 = Math.round(cy / one - CELLS / 2) * one; out.maps.push(A); out.at.push([x0, y0, one]); for (let k = 0; k < A.length; k += 4) { A[k] = NEVER; A[k + 2] = -1; }
    /** Along a line, every place within so many cells of it. */
    const along = (a: readonly number[], z: readonly number[], wide: number, f: (o: number, t: number) => void): void => { const n = Math.max(1, Math.ceil(Math.hypot(z[0] - a[0], z[1] - a[1]) / one)); for (let t = 0; t < n; t += 1) { const c0 = Math.floor((a[0] + ((z[0] - a[0]) * t) / n - x0) / one), r0 = Math.floor((a[1] + ((z[1] - a[1]) * t) / n - y0) / one); for (let q = -wide; q <= wide; q += 1) for (let p = -wide; p <= wide; p += 1) { const c = c0 + p, r = r0 + q; if (c >= 0 && r >= 0 && c < CELLS && r < CELLS && p * p + q * q <= wide * wide + 1) f((r * CELLS + c) * 4, t / n); } } };
    list.forEach((L, id) => {
      const g = [...L.stages].reverse().find((s) => s.basin !== null)?.basin ?? null; if (g !== null) { const w = Math.max(1, Math.round(g.one / one)); for (let k = 0; k < CELLS * CELLS; k += 1) { const v = g.from[k]; if (v >= NEVER) continue; const X = g.x0 + ((k % CELLS) + 0.5) * g.one, Y = g.y0 + (Math.floor(k / CELLS) + 0.5) * g.one; for (let q = 0; q < w; q += 1) for (let p = 0; p < w; p += 1) { const c = Math.floor((X + (p - (w - 1) / 2) * one - x0) / one), r = Math.floor((Y + (q - (w - 1) / 2) * one - y0) / one); if (c < 0 || r < 0 || c >= CELLS || r >= CELLS) continue; const o = (r * CELLS + c) * 4; if (v < A[o]) { A[o] = v; A[o + 1] = id + AWAKE * g.hollow[k]; } } } }
      // (The stream over the sill: which stretch of it is nearest, as -2 - its number.)
      const nearest = new Map<number, number>(), by = (a: readonly number[], z: readonly number[], wide: number, put: (o: number, t: number) => void): void => { const dx = z[0] - a[0], dy = z[1] - a[1], l2 = Math.max(1e-6, dx * dx + dy * dy); along(a, z, wide, (o) => { const c = (o / 4) % CELLS, px = x0 + (c + 0.5) * one - a[0], py = y0 + (Math.floor(o / 4 / CELLS) + 0.5) * one - a[1], t = Math.min(1, Math.max(0, (px * dx + py * dy) / l2)), d = Math.hypot(px - dx * t, py - dy * t); if (d < (nearest.get(o) ?? 1e9)) { nearest.set(o, d); put(o, t); } }); };
      for (let k = 1; k < L.brook.length; k += 1) by(L.brook[k - 1], L.brook[k], one < 10 ? 2 : 1, (o) => { if (A[o + 2] < 0) { A[o + 2] = -1 - k; A[o + 3] = 8 * id; } });
      // (The river below, as each of the squares that may be drawn here has it: the finer line first, the coarser one where that has none.)
      for (const l of [level, level - 1]) { const C = L.below.get(l); if (C === undefined) continue; const mine = new Map<number, [number, number]>(); nearest.clear(); for (let k = 1; k < C.length; k += 1) { const a = C[k - 1], z = C[k]; by([a.x, a.y], [z.x, z.y], Math.max(1, Math.ceil((z.half + (one < 10 ? 14 : one * 0.6)) / one)), (o, t) => mine.set(o, [a.along + (z.along - a.along) * t, z.land])); } for (const [o, [d, land]] of mine) if (A[o + 2] < 0) { A[o + 2] = d; A[o + 3] = Math.min(1, L.land / land) * 0.999 + 8 * id; } }
    });
  });
  return out;
}

export class Lakes {
  /** The world's clock, seconds. */
  now = 0;
  list: Lake[] = [];
  readonly told = { ms: 0, lakes: 0, lacks: 0 };
  private stale = true;
  private version = 0;
  private card: { gl: WebGL2RenderingContext; map: WebGLTexture } | null = null;
  table: Table | null = null;
  private readonly sent = new Set<number>();
  private near = new WeakMap<Node, number>();
  private readonly levels = new Float32Array(AWAKE);
  private readonly hollows = new Float32Array(AWAKE * 2);
  private readonly flows = new Float32Array(AWAKE * 4);
  /** Boxes of ground the second program is for: x0, y0, x1, y1. */
  private boxes: [number, number, number, number][] = [];
  constructor(readonly hand: Hand) {}
  came(s: Stroke, n: number): void { void n; if (s.rock !== true && this.list.length === 0) return; this.stale = true; if (s.rock === true) { this.boxes.push([s.x - s.r, s.y - s.r, s.x + s.r, s.y + s.r]); this.version += 1; } }
  /** A rock is just rising (null: no more). */
  rises(s: Stroke | null): void { this.version += 1; this.rising = s === null ? null : [s.x - s.r, s.y - s.r, s.x + s.r, s.y + s.r]; }
  private rising: [number, number, number, number] | null = null;
  /** A stroke is being taken back, so much of it still stands: the lakes it holds run out with it. */
  ebbs(s: Stroke, left: number): void { for (const L of this.list) if (L.rocks.some((o) => o.x === s.x && o.y === s.y && o.r === s.r && o.deep === s.deep)) this.left.set(L, left); }
  private readonly left = new Map<Lake, number>();
  /** ...and it is gone. */
  went(): void { this.stale = true; this.version += 1; if (!this.hand.strokes.some((o) => o.rock === true)) { this.list = []; this.table = null; this.boxes = []; this.left.clear(); this.told.lakes = 0; } }
  lost(): void { this.card = null; }
  /** Has water risen or gone since the picture before, or a river come or dried? Then it is shown at once, and not eased in as what only grows clearer is. */
  moves(): boolean { const s = this.list.map((L, k) => { const q = this.stands(k); return `${q.level.toFixed(3)} ${q.hollow} ${q.inIt.toFixed(3)} ${this.left.get(L) ?? 1} ${q.shut < 9e4 ? q.shut : 0} ${q.over < 9e4 ? q.over : 0}`; }).join(); if (s === this.said) return false; this.said = s; return true; }
  private said = '';
  stands(k: number): Stands { return standsAt(this.list[k], this.now); }

  /** Once a picture: whoever helps is asked for the table of rocks that changed; without a helper the page makes it. `raw`: the land as nobody touched it. */
  work(raw: Get, ask: (names: readonly string[]) => void): void {
    if (this.list.length > 0) this.dies(); if (this.hand.water !== null || !this.stale) return; const poolDone = this.small(raw, ask), { hand } = this;
    const t0 = performance.now(), T = tableOf(hand, hand.strokes, raw); this.told.ms = performance.now() - t0; this.took(T, ask); if (!poolDone) this.stale = true;
  }
  /** All of it is made anew. */
  again(): void { this.stale = true; this.inPool.clear(); }
  private readonly inPool = new Set<Stroke>();
  /** Rocks in the river, near where water runs: `pool.ts` is told each once. */
  private small(raw: Get, ask: (names: readonly string[]) => void): boolean {
    const { pool, strokes, frame } = this.hand; if (pool === null) return true; for (const s of this.inPool) if (!strokes.includes(s)) { this.inPool.clear(); this.hand.poolAgain(); break; }
    for (const w of walls(strokes)) { if (!isSmall(w)) continue; for (const s of w) { if (this.inPool.has(s)) continue; const G = new Ground(frame, raw), near = stretches(G, 7, s.x, s.y, 60, 2e6).filter((o) => Math.hypot(o[0] - s.x, o[1] - s.y) < s.r + 30); if (G.lacks.size > 0) { ask([...G.lacks]); return false; } this.inPool.add(s); const seed = seedOf(s.x, s.y); if (near.length > 0) pool.rock(s.x, s.y, s.r, Math.max(...near.map((o) => o[5])) * RUNS, (x, y) => rockAt(x - s.x, y - s.y, s.r, -s.deep, seed, 0)); } }
    return true;
  }
  /** The table has come. One that was made before the last stroke still counts until the next is here. */
  took(T: Table, ask: ((names: readonly string[]) => void) | null = null): void {
    this.told.lacks = T.lacks.length; if (T.lacks.length > 0) { ask?.(T.lacks); return; } const { hand } = this; this.table = T; this.list = T.list; this.left.clear(); this.told.lakes = T.list.length; if (T.n === hand.strokes.length) this.stale = false; this.sent.clear(); this.version += 1;
    this.boxes = hand.strokes.filter((s) => s.rock === true).map((s) => [s.x - s.r, s.y - s.r, s.x + s.r, s.y + s.r]);
    for (const L of T.list) { this.boxes.push(L.box); for (const C of L.below.values()) for (let k = 0; k < C.length; k += 24) { const P = C.slice(k, k + 25), x = P.map((p) => p.x), y = P.map((p) => p.y); this.boxes.push([Math.min(...x) - 40, Math.min(...y) - 40, Math.max(...x) + 40, Math.max(...y) + 40]); } }
  }
  /** Trees die as the water of a season ago rises: each half metre of it their shade is told anew. */
  private died = '';
  private dies(): void { const s = this.list.map((L) => { const q = standsAt(L, this.now - SEASON); return q.basin === null ? '' : Math.floor(q.level * 2); }).join(); if (s === this.died) return; this.died = s; for (const L of this.list) { const [a, b, c, d] = L.box; this.hand.moved.push([(a + c) / 2, (b + d) / 2, Math.min(300, Math.hypot(c - a, d - b) / 2), 'lies']); } }
  /** Has any lake stood for a season? */
  drowns(): boolean { return this.list.some((L) => standsAt(L, this.now - SEASON).basin !== null); }
  /** A piece under a lake stands as high as the water may come: by its height it is told whether it lies in the picture. */
  lifts(n: Node): void {
    if (this.list.length === 0) return; const F = this.hand.frame, up = dot(n.mid, F[2]); if (up <= 0.5) return; const x = (dot(n.mid, F[0]) / up) * RADIUS, y = (dot(n.mid, F[1]) / up) * RADIUS, r = Math.hypot(n.hx, n.hy) * 1.15 + n.wide / 8;
    for (const L of this.list) { const b = L.box; if (x + r < b[0] || x - r > b[2] || y + r < b[1] || y - r > b[3]) continue; for (const s of L.stages) if (s.basin !== null && n.low < s.basin.sill) n.high = Math.max(n.high, s.basin.sill + 1); }
  }
  private lifted: Table | null = null;
  /** ...told to all there are, once a table has come (those made later are told as they are made). */
  lift(roots: readonly Node[]): void { if (this.table === this.lifted) return; this.lifted = this.table; const walk = (n: Node): void => { this.lifts(n); n.kids?.forEach(walk); }; roots.forEach(walk); }
  /** Is a piece of land one that the second program is for? */
  touches(n: Node): boolean {
    const had = this.near.get(n); if (had !== undefined && had >> 1 === this.version) return (had & 1) === 1; const F = this.hand.frame, up = dot(n.mid, F[2]); let on = false;
    if (up > 0.5) { const x = (dot(n.mid, F[0]) / up) * RADIUS, y = (dot(n.mid, F[1]) / up) * RADIUS, r = Math.hypot(n.hx, n.hy) * 1.15 + n.wide / 8; for (const b of this.rising === null ? this.boxes : [this.rising, ...this.boxes]) if (x + r > b[0] && x - r < b[2] && y + r > b[1] && y - r < b[3]) { on = true; break; } } this.near.set(n, this.version * 2 + (on ? 1 : 0)); return on;
  }
  /** The second program, in use, is told all of it. `eye`: on the ball. `unit`: where the maps go. Null: in the frame itself, for the river's own face. `late`: the levels as they were a season ago, half a metre lower, for what stands in the water. */
  tell(gl: WebGL2RenderingContext, at: Record<string, WebGLUniformLocation | null>, eye: Three | null, unit: number, late = false): void {
    const T = gl.TEXTURE_2D_ARRAY, F = this.hand.frame, ex = eye === null ? 0 : dot(eye, F[0]), ey = eye === null ? 0 : dot(eye, F[1]), w = eye === null ? 1 : this.hand.width; gl.activeTexture(gl.TEXTURE0 + unit);
    if (this.card === null || this.card.gl !== gl) { const map = gl.createTexture() as WebGLTexture; gl.bindTexture(T, map); gl.texStorage3D(T, 1, gl.RGBA32F, CELLS, CELLS, MAPS.length + 1); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(T, k, v); this.card = { gl, map }; this.sent.clear(); }
    gl.bindTexture(T, this.card.map); const { table } = this; if (table !== null && table.maps.length > 0) for (let m = 0; m < MAPS.length; m += 1) if (!this.sent.has(m)) { if (m === 0) gl.texSubImage3D(T, 0, 0, 0, MAPS.length, POINTS, AWAKE, 1, gl.RGBA, gl.FLOAT, table.brooks); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texSubImage3D(T, 0, 0, 0, m, CELLS, CELLS, 1, gl.RGBA, gl.FLOAT, table.maps[m]); this.sent.add(m); }
    const P = new Float32Array(MAPS.length * 3).fill(1e9); (table?.at ?? []).forEach((a, m) => { P[m * 3] = a[0] * w - ex; P[m * 3 + 1] = a[1] * w - ey; P[m * 3 + 2] = a[2] * w; }); this.levels.fill(-NEVER); this.flows.fill(-1); this.list.forEach((L, k) => { const s = late ? standsAt(L, this.now - SEASON) : this.stands(k), left = this.left.get(L) ?? 1; this.levels[k] = s.basin === null ? -NEVER : s.basin.low + (s.level - s.basin.low) * left; this.hollows[k * 2] = s.hollow; this.hollows[k * 2 + 1] = left < 1 && s.basin !== null ? Math.min(s.inIt, this.levels[k]) : s.inIt; this.flows.set([s.shut, s.full ? s.over : -1, L.joins, L.brook.length > 0 ? L.brook[L.brook.length - 1][3] : 0], k * 4); });
    gl.uniform1i(at.uLakes, unit); gl.uniform3fv(at.uLakeAt, P); if (late) for (let k = 0; k < this.list.length; k += 1) { this.levels[k] -= 0.5; this.hollows[k * 2 + 1] -= 0.5; } gl.uniform1fv(at.uLevel, this.levels); if (at.uSpan) gl.uniform1fv(at.uSpan, Float32Array.from({ length: AWAKE }, (_, k) => { const L = this.list[k], s = L === undefined ? null : this.stands(k); return s === null || s.basin === null ? 0 : Math.sqrt(s.basin.area * (s.full ? 1 : Math.min(1, s.holds / s.basin.most) ** 0.6)); })); if (at.uGrownBy) gl.uniform1fv(at.uGrownBy, Float32Array.from({ length: AWAKE }, (_, k) => { const s = this.list[k] === undefined ? null : this.stands(k), t = s === null || !s.full ? 0 : Math.min(1, Math.max(0, s.over / SEASON - 0.3) / 1.2); return t * t * (3 - 2 * t); })); gl.uniform4fv(at.uFlow, this.flows); gl.uniform2fv(at.uHollow, this.hollows); if (at.uBrook) gl.uniform1fv(at.uBrook, Float32Array.from({ length: AWAKE }, (_, k) => (this.list[k] === undefined ? 0 : Math.min(9, 1.9 * Math.sqrt(this.list[k].comes))))); if (eye !== null) this.hand.tellRocks(gl, at, eye);
  }
}
