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
/** A rock holds back water from its own moment on: what stood there before runs on into the new basin. */
type Stage = { at: number; basin: Basin | null; had: number };
export type Lake = { rocks: Stroke[]; /** Cubic metres a second. */ comes: number; land: number; stages: Stage[]; /** The river below, by level of the ladder. */ below: Map<number, Course>; /** The stream over the sill: x, y, how high, metres along it; and where on the river below it comes out. */ brook: [number, number, number, number][]; joins: number; box: [number, number, number, number] };
export type Stands = { level: number; holds: number; full: boolean; /** Seconds since the way was shut, and since it ran over (under nought: not yet). */ shut: number; over: number; basin: Basin | null };
/** Seconds: below this a lake doesn't count as held back. */
const LEAST = 0.3, FAR = 30_000;

/** Rocks that touch one another are one wall. In one order for everybody, whichever way they came. */
export function walls(strokes: readonly Stroke[]): Stroke[][] {
  const R = strokes.filter((s) => s.rock === true).sort((a, b) => (a.at ?? 0) - (b.at ?? 0) || a.x - b.x || a.y - b.y || a.r - b.r || a.deep - b.deep), out: Stroke[][] = [];
  for (const s of R) { const mine = out.filter((w) => w.some((o) => Math.hypot(o.x - s.x, o.y - s.y) < (o.r + s.r) * 0.85)), all = [...mine.flat(), s]; for (const w of mine) out.splice(out.indexOf(w), 1); out.push(all); }
  for (const w of out) w.sort((a, b) => (a.at ?? 0) - (b.at ?? 0) || a.x - b.x || a.y - b.y); return out;
}
/** The stream from the sill to the river below, its corners rounded off, `POINTS` places at the most. */
function brookOf(way: readonly [number, number, number][], under: Course): { brook: Lake['brook']; joins: number } {
  if (way.length < 2) return { brook: [], joins: 0 }; let P = way.map((p) => [...p] as [number, number, number]); const [ex, ey] = P[P.length - 1]; let joins = 0, by = 1e18, end = under[0]; for (const c of under) { const d = (c.x - ex) ** 2 + (c.y - ey) ** 2; if (d < by) { by = d; joins = c.along - under[0].along; end = c; } } P.push([end.x, end.y, P[P.length - 1][2]]);
  for (let t = 0; t < 3; t += 1) P = P.map((p, k) => (k === 0 || k === P.length - 1 ? p : [0, 1, 2].map((c) => (P[k - 1][c] + 2 * p[c] + P[k + 1][c]) / 4) as [number, number, number])); const every = Math.max(1, (P.length - 1) / (POINTS - 1)), out: Lake['brook'] = []; let along = 0, q = P[0]; for (let k = 0; k < Math.min(POINTS, P.length); k += 1) { const p = P[Math.min(P.length - 1, Math.round(k * every))]; along += Math.hypot(p[0] - q[0], p[1] - q[1]); out.push([p[0], p[1], p[2], along]); q = p; } return { brook: out, joins };
}
/** What one wall holds back. Null: it shuts no river. `G.lacks` says what ground is missing (then nothing it says counts). `within`: the ground as it is with only so many of the wall's rocks. */
export function lakeOf(wall: readonly Stroke[], G: Ground, within: (rocks: readonly Stroke[]) => Ground): Lake | null {
  const free = (p: { x: number; y: number }, more: number): boolean => wall.every((s) => Math.hypot(p.x - s.x, p.y - s.y) > s.r * 0.86 + more); let x = 0, y = 0; for (const s of wall) { x += s.x / wall.length; y += s.y / wall.length; }
  const all = stretches(G, 7, x, y, 1500, 2e6); let best: (typeof all)[number] | null = null; for (const s of all) if (!free({ x: s[0], y: s[1] }, -0.35 * wall[0].r) && (best === null || s[5] > best[5] * 1.02)) best = s; if (best === null || G.lacks.size > 0) return null;
  const down = follow(all, best, true, 3000, 12), up = follow(all, best, false, 1500, 12), high = (p: { x: number; y: number }): number => wall.reduce((h, s) => h + rockAt(p.x - s.x, p.y - s.y, s.r, -s.deep, seedOf(s.x, s.y), 0), 0), clear = (C: Course): number => { let k = C.length - 1; while (k >= 0 && high(C[k]) < 0.2) k -= 1; return k + 2 < C.length ? k + 2 : -1; }; /* (From where no more of it lies in the river's bed.) */ const a = up[clear(up)], b = clear(down); if (a === undefined || b < 0) return null; const under = down.slice(b);
  const stages: Stage[] = [], comes = best[5] * RUNS; let had = 0, last: Stage | null = null;
  for (let k = 0; k < wall.length; k += 1) {
    if (k + 1 < wall.length && (wall[k + 1].at ?? 0) === (wall[k].at ?? 0)) continue; const ground = within(wall.slice(0, k + 1)); let basin: Basin | null = null; for (let m = 0; m < MAPS.length; m += 1) { basin = basinOf(ground, m, x, y, [a.x, a.y], under, 90); if (ground.lacks.size > 0) { for (const n of ground.lacks) G.lacks.add(n); return null; } if (basin === null || !basin.open) break; }
    if (basin !== null && (basin.sill - basin.low < LEAST || basin.open)) basin = null; const at = wall[k].at ?? 0; if (last !== null) had = last.basin === null ? 0 : Math.min(last.basin.holds[last.basin.holds.length - 1], last.had + comes * (at - last.at)); last = { at, basin, had: basin === null ? 0 : Math.min(had, basin.holds[basin.holds.length - 1]) }; stages.push(last);
  }
  if (stages.every((s) => s.basin === null)) return null; const below = new Map<number, Course>([[7, under]]); for (const [l, half, reach] of [[6, 6000, 48], [5, 24000, 190]]) { const S = stretches(G, l, x, y, half, best[5] * 0.7); let s: (typeof S)[number] | null = null, by = reach * 4; for (const o of S) { const d = Math.hypot(o[0] - under[0].x, o[1] - under[0].y); if (d < by) { by = d; s = o; } } if (s !== null) below.set(l, follow(S, s, true, FAR, reach)); }
  const { brook, joins } = brookOf([...stages].reverse().find((s) => s.basin !== null)?.basin?.way ?? [], under); G.lacks.clear(); const box: Lake['box'] = [1e9, 1e9, -1e9, -1e9], far = (px: number, py: number, m: number): void => { box[0] = Math.min(box[0], px - m); box[1] = Math.min(box[1], py - m); box[2] = Math.max(box[2], px + m); box[3] = Math.max(box[3], py + m); };
  for (const s of wall) far(s.x, s.y, s.r); for (const g of stages) if (g.basin !== null) for (let k = 0; k < CELLS * CELLS; k += 1) if (g.basin.from[k] < NEVER) far(g.basin.x0 + (k % CELLS) * g.basin.one, g.basin.y0 + Math.floor(k / CELLS) * g.basin.one, g.basin.one * 2); for (const p of brook) far(p[0], p[1], 20); return { rocks: [...wall], comes, land: best[5], stages, below, brook, joins, box };
}
/** How it stands at a moment. */
export function standsAt(L: Lake, now: number): Stands {
  let g: Stage | null = null, shut = -1, over = -1; for (const s of L.stages) { if (s.at > now) break; if (s.basin !== null && (g === null || g.basin === null)) shut = s.at; g = s; } if (g === null || g.basin === null) return { level: -NEVER, holds: 0, full: false, shut: -1, over: -1, basin: null };
  const b = g.basin, most = b.holds[b.holds.length - 1], came = g.had + L.comes * (now - g.at), full = came >= most, holds = Math.min(most, came); if (full) over = now - (g.at + (most - g.had) / L.comes);
  /* (Over the sill it stands as much higher as it must to let through what comes in.) */ return { level: full ? b.sill + (L.comes / (1.7 * b.wide)) ** (2 / 3) * Math.min(1, over / 600) : levelFor(b, holds), holds, full, shut: now - shut, over, basin: b };
}
export { heldAt };
/** All a page needs of the rocks: the lakes, and the three maps painted out of them (`lake-words.ts` MAP says what a place holds), with where each begins. It is made at once, by a helper or by the page. `lacks`: ground that isn't here yet. */
export type Table = { list: Lake[]; maps: Float32Array[]; at: [number, number, number][]; brooks: Float32Array; lacks: string[]; n: number };
export function tableOf(hand: Hand, strokes: readonly Stroke[], raw: Get): Table {
  const rest = strokes.filter((s) => s.rock !== true).sort((a, b) => a.x - b.x || a.y - b.y || a.r - b.r || a.deep - b.deep), of = (rocks: readonly Stroke[]): Get => { const H = hand.with([...rest, ...rocks]); return (l, f, i, j) => H.square(l, f, i, j, raw); }, W = walls(strokes), all = W.flat(), G = new Ground(hand.frame, raw), list: Lake[] = [], out: Table = { list, maps: [], at: [], brooks: new Float32Array(POINTS * AWAKE * 4), lacks: [], n: strokes.length };
  for (const w of W) { const others = all.filter((s) => !w.includes(s)), L = lakeOf(w, G, (rocks) => new Ground(hand.frame, of([...others, ...rocks]))); if (G.lacks.size > 0) { out.lacks = [...G.lacks]; return out; } if (L !== null && list.length < AWAKE) list.push(L); }
  if (list.length === 0) return out; const rocks = list[0].rocks, cx = rocks.reduce((s, r) => s + r.x, 0) / rocks.length, cy = rocks.reduce((s, r) => s + r.y, 0) / rocks.length; const bx = Math.round(cx / MAPS[0].one - CELLS / 2) * MAPS[0].one, by = Math.round(cy / MAPS[0].one - CELLS / 2) * MAPS[0].one; list.forEach((L, id) => L.brook.forEach((p, k) => { const a = L.brook[Math.max(0, k - 1)], z = L.brook[Math.min(L.brook.length - 1, k + 1)]; out.brooks.set([p[0] - bx, p[1] - by, Math.max(0, a[2] - z[2]) / Math.max(1, z[3] - a[3]), p[3]], (id * POINTS + k) * 4); }));
  MAPS.forEach(({ one, level }) => {
    const A = new Float32Array(CELLS * CELLS * 4), x0 = Math.round(cx / one - CELLS / 2) * one, y0 = Math.round(cy / one - CELLS / 2) * one; out.maps.push(A); out.at.push([x0, y0, one]); for (let k = 0; k < A.length; k += 4) { A[k] = NEVER; A[k + 2] = -1; }
    /** Along a line, every place within so many cells of it. */
    const along = (a: readonly number[], z: readonly number[], wide: number, f: (o: number, t: number) => void): void => { const n = Math.max(1, Math.ceil(Math.hypot(z[0] - a[0], z[1] - a[1]) / one)); for (let t = 0; t < n; t += 1) { const c0 = Math.floor((a[0] + ((z[0] - a[0]) * t) / n - x0) / one), r0 = Math.floor((a[1] + ((z[1] - a[1]) * t) / n - y0) / one); for (let q = -wide; q <= wide; q += 1) for (let p = -wide; p <= wide; p += 1) { const c = c0 + p, r = r0 + q; if (c >= 0 && r >= 0 && c < CELLS && r < CELLS && p * p + q * q <= wide * wide + 1) f((r * CELLS + c) * 4, t / n); } } };
    list.forEach((L, id) => {
      const g = [...L.stages].reverse().find((s) => s.basin !== null)?.basin ?? null; if (g !== null) { const w = Math.max(1, Math.round(g.one / one)); for (let k = 0; k < CELLS * CELLS; k += 1) { const v = g.from[k]; if (v >= NEVER) continue; const X = g.x0 + ((k % CELLS) + 0.5) * g.one, Y = g.y0 + (Math.floor(k / CELLS) + 0.5) * g.one; for (let q = 0; q < w; q += 1) for (let p = 0; p < w; p += 1) { const c = Math.floor((X + (p - (w - 1) / 2) * one - x0) / one), r = Math.floor((Y + (q - (w - 1) / 2) * one - y0) / one); if (c < 0 || r < 0 || c >= CELLS || r >= CELLS) continue; const o = (r * CELLS + c) * 4; if (v < A[o]) { A[o] = v; A[o + 1] = id; } } } }
      // (The stream over the sill: which stretch of it is nearest, as -2 - its number.)
      const nearest = new Map<number, number>(); for (let k = 1; k < L.brook.length; k += 1) { const a = L.brook[k - 1], z = L.brook[k], dx = z[0] - a[0], dy = z[1] - a[1], l2 = Math.max(1e-6, dx * dx + dy * dy); along(a, z, one < 10 ? 2 : 1, (o) => { if (A[o + 2] >= 0) return; const c = (o / 4) % CELLS, px = x0 + (c + 0.5) * one - a[0], py = y0 + (Math.floor(o / 4 / CELLS) + 0.5) * one - a[1], t = Math.min(1, Math.max(0, (px * dx + py * dy) / l2)), d = Math.hypot(px - dx * t, py - dy * t); if (d < (nearest.get(o) ?? 1e9)) { nearest.set(o, d); A[o + 2] = -1 - k; A[o + 3] = 8 * id; } }); }
      // (The river below, as each of the squares that may be drawn here has it.)
      for (const l of [level, level - 1]) { const C = L.below.get(l); if (C === undefined) continue; for (let k = 1; k < C.length; k += 1) { const a = C[k - 1], z = C[k]; along([a.x, a.y], [z.x, z.y], Math.max(1, Math.ceil((z.half + (one < 10 ? 14 : one * 0.6)) / one)), (o, t) => { const d = a.along + (z.along - a.along) * t - C[0].along; if (A[o + 2] < 0 || d < A[o + 2]) { A[o + 2] = d; A[o + 3] = Math.min(1, L.land / z.land) * 0.999 + 8 * id; } }); } }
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
  private card: { gl: WebGL2RenderingContext; map: WebGLTexture; brooks: WebGLTexture } | null = null;
  private table: Table | null = null;
  /** What the helper was asked with. */
  private asked = -1;
  private readonly sent = new Set<number>();
  private near = new WeakMap<Node, number>();
  private readonly levels = new Float32Array(AWAKE);
  private readonly flows = new Float32Array(AWAKE * 4);
  /** Boxes of ground the second program is for: x0, y0, x1, y1. */
  private boxes: [number, number, number, number][] = [];
  constructor(readonly hand: Hand) {}
  came(s: Stroke, n: number): void { void n; if (s.rock !== true && this.list.length === 0) return; this.stale = true; if (s.rock === true) { this.boxes.push([s.x - s.r, s.y - s.r, s.x + s.r, s.y + s.r]); this.version += 1; } }
  lost(): void { this.card = null; }
  stands(k: number): Stands { return standsAt(this.list[k], this.now); }

  /** Once a picture: whoever helps is asked for the table of rocks that changed; without a helper the page makes it. `raw`: the land as nobody touched it. */
  work(raw: Get, ask: (names: readonly string[]) => void): void {
    if (!this.stale) return; const { hand } = this; if (hand.helper !== null) { if (this.asked !== hand.strokes.length || (this.told.lacks > 0 && (this.waits += 1) % 30 === 0)) { this.asked = hand.strokes.length; hand.askLakes(); } return; }
    const t0 = performance.now(), T = tableOf(hand, hand.strokes, raw); this.told.ms = performance.now() - t0; this.took(T, ask);
  }
  private waits = 0;
  /** The table has come. One that was made before the last stroke still counts until the next is here. */
  took(T: Table, ask: ((names: readonly string[]) => void) | null = null): void {
    this.told.lacks = T.lacks.length; if (T.lacks.length > 0) { ask?.(T.lacks); return; } const { hand } = this; this.table = T; this.list = T.list; this.told.lakes = T.list.length; if (T.n === hand.strokes.length) this.stale = false; this.sent.clear(); this.version += 1;
    this.boxes = hand.strokes.filter((s) => s.rock === true).map((s) => [s.x - s.r, s.y - s.r, s.x + s.r, s.y + s.r]);
    for (const L of T.list) { this.boxes.push(L.box); for (const C of L.below.values()) for (let k = 0; k < C.length; k += 24) { const P = C.slice(k, k + 25), x = P.map((p) => p.x), y = P.map((p) => p.y); this.boxes.push([Math.min(...x) - 40, Math.min(...y) - 40, Math.max(...x) + 40, Math.max(...y) + 40]); } }
  }
  /** Is a piece of land one that the second program is for? */
  touches(n: Node): boolean {
    const had = this.near.get(n); if (had !== undefined && had >> 1 === this.version) return (had & 1) === 1; const F = this.hand.frame, up = dot(n.mid, F[2]); let on = false;
    if (up > 0.5) { const x = (dot(n.mid, F[0]) / up) * RADIUS, y = (dot(n.mid, F[1]) / up) * RADIUS, r = Math.hypot(n.hx, n.hy) * 1.15 + n.wide / 8; for (const b of this.boxes) if (x + r > b[0] && x - r < b[2] && y + r > b[1] && y - r < b[3]) { on = true; break; } } this.near.set(n, this.version * 2 + (on ? 1 : 0)); return on;
  }
  /** The second program, in use, is told all of it. `eye`: on the ball. `unit`: where the maps go. Null: in the frame itself, for the river's own face. */
  tell(gl: WebGL2RenderingContext, at: Record<string, WebGLUniformLocation | null>, eye: Three | null, unit: number): void {
    const T = gl.TEXTURE_2D_ARRAY, F = this.hand.frame, ex = eye === null ? 0 : dot(eye, F[0]), ey = eye === null ? 0 : dot(eye, F[1]), w = eye === null ? 1 : this.hand.width; gl.activeTexture(gl.TEXTURE0 + unit);
    if (this.card === null || this.card.gl !== gl) { const map = gl.createTexture() as WebGLTexture; gl.bindTexture(T, map); gl.texStorage3D(T, 1, gl.RGBA32F, CELLS, CELLS, MAPS.length); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(T, k, v); const brooks = gl.createTexture() as WebGLTexture; gl.bindTexture(gl.TEXTURE_2D, brooks); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, POINTS, AWAKE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); this.card = { gl, map, brooks }; this.sent.clear(); }
    gl.bindTexture(T, this.card.map); const { table } = this; if (table !== null && table.maps.length > 0) for (let m = 0; m < MAPS.length; m += 1) if (!this.sent.has(m)) { if (m === 0) { gl.bindTexture(gl.TEXTURE_2D, this.card.brooks); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, POINTS, AWAKE, gl.RGBA, gl.FLOAT, table.brooks); } gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texSubImage3D(T, 0, 0, 0, m, CELLS, CELLS, 1, gl.RGBA, gl.FLOAT, table.maps[m]); this.sent.add(m); }
    const P = new Float32Array(MAPS.length * 3).fill(1e9); (table?.at ?? []).forEach((a, m) => { P[m * 3] = a[0] * w - ex; P[m * 3 + 1] = a[1] * w - ey; P[m * 3 + 2] = a[2] * w; }); this.levels.fill(-NEVER); this.flows.fill(-1); this.list.forEach((L, k) => { const s = this.stands(k); this.levels[k] = s.basin === null ? -NEVER : s.level; this.flows.set([s.shut, s.full ? s.over : -1, L.joins, L.brook.length > 0 ? L.brook[L.brook.length - 1][3] : 0], k * 4); });
    gl.uniform1i(at.uLakes, unit); gl.uniform3fv(at.uLakeAt, P); gl.uniform1fv(at.uLevel, this.levels); gl.uniform4fv(at.uFlow, this.flows); if (at.uBrook) gl.uniform1fv(at.uBrook, Float32Array.from({ length: AWAKE }, (_, k) => (this.list[k] === undefined ? 0 : Math.min(9, 1.9 * Math.sqrt(this.list[k].comes))))); if (at.uBrooks) { gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, this.card.brooks); gl.uniform1i(at.uBrooks, 7); } if (eye !== null) this.hand.tellRocks(gl, at, eye);
  }
}
