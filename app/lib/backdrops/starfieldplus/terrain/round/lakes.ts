/**
 * THE ROCKS AND THE WATER THEY HOLD BACK (docs/lanes/hand-on-the-land/BRIEF.md): which rocks stand together, where they shut a river, how high the water stands behind them now, and what the card is told of it. The sums are `lake.ts`'s; the words
 * `lake-words.ts`'s. Nothing of this is made before somebody raises a rock (`hand.lakes`).
 *
 * THE CLOCK. `now` is the world's own time, in seconds. A lake is told from it alone: hurry it, stop it or turn it back, and the water does the same.
 */
import type { Hand, Stroke } from './hand';
import { AWAKE } from './lake-words';
import { CELLS, Ground, MAPS, NEVER, RUNS, basinOf, follow, heldAt, levelFor, stretches, type Basin, type Course } from './lake';
import { RADIUS, dot, type Node, type Square, type Three } from './squares';

type Get = (l: number, f: number, i: number, j: number) => Square | null;
/** A rock holds back water from its own moment on: what stood there before runs on into the new basin. */
type Stage = { at: number; basin: Basin | null; had: number };
export type Lake = { rocks: Stroke[]; /** Cubic metres a second. */ comes: number; land: number; stages: Stage[]; /** The river below, by level of the ladder. */ below: Map<number, Course>; box: [number, number, number, number] };
export type Stands = { level: number; holds: number; full: boolean; /** Seconds since the way was shut, and since it ran over (under nought: not yet). */ shut: number; over: number; basin: Basin | null };
/** Seconds: below this a lake doesn't count as held back. */
const LEAST = 0.3, FAR = 30_000;

/** Rocks that touch one another are one wall. In one order for everybody, whichever way they came. */
export function walls(strokes: readonly Stroke[]): Stroke[][] {
  const R = strokes.filter((s) => s.rock === true).sort((a, b) => (a.at ?? 0) - (b.at ?? 0) || a.x - b.x || a.y - b.y || a.r - b.r || a.deep - b.deep), out: Stroke[][] = [];
  for (const s of R) { const mine = out.filter((w) => w.some((o) => Math.hypot(o.x - s.x, o.y - s.y) < (o.r + s.r) * 0.85)), all = [...mine.flat(), s]; for (const w of mine) out.splice(out.indexOf(w), 1); out.push(all); }
  for (const w of out) w.sort((a, b) => (a.at ?? 0) - (b.at ?? 0) || a.x - b.x || a.y - b.y); return out;
}
/** What one wall holds back. Null: it shuts no river. `G.lacks` says what ground is missing (then nothing it says counts). `within`: the ground as it is with only so many of the wall's rocks. */
export function lakeOf(wall: readonly Stroke[], G: Ground, within: (rocks: readonly Stroke[]) => Ground): Lake | null {
  const free = (p: { x: number; y: number }, more: number): boolean => wall.every((s) => Math.hypot(p.x - s.x, p.y - s.y) > s.r * 0.86 + more); let x = 0, y = 0; for (const s of wall) { x += s.x / wall.length; y += s.y / wall.length; }
  const all = stretches(G, 7, x, y, 1500, 2e6); let best: (typeof all)[number] | null = null; for (const s of all) if (!free({ x: s[0], y: s[1] }, -0.35 * wall[0].r) && (best === null || s[5] > best[5] * 1.02)) best = s; if (best === null || G.lacks.size > 0) return null;
  const down = follow(all, best, true, 3000, 12), up = follow(all, best, false, 1500, 12), a = up.find((p) => free(p, 9)); let b = -1; for (let k = 0; k < down.length; k += 1) if (free(down[k], 6)) { b = k; break; } if (a === undefined || b < 0) return null; const under = down.slice(b);
  const stages: Stage[] = [], comes = best[5] * RUNS; let had = 0, last: Stage | null = null;
  for (let k = 0; k < wall.length; k += 1) {
    if (k + 1 < wall.length && (wall[k + 1].at ?? 0) === (wall[k].at ?? 0)) continue; const ground = within(wall.slice(0, k + 1)); let basin: Basin | null = null; for (let m = 0; m < MAPS.length; m += 1) { basin = basinOf(ground, m, x, y, [a.x, a.y], under, 90); if (ground.lacks.size > 0) { for (const n of ground.lacks) G.lacks.add(n); return null; } if (basin === null || !basin.open) break; }
    if (basin !== null && (basin.sill - basin.low < LEAST || basin.open)) basin = null; const at = wall[k].at ?? 0; if (last !== null) had = last.basin === null ? 0 : Math.min(last.basin.holds[last.basin.holds.length - 1], last.had + comes * (at - last.at)); last = { at, basin, had: basin === null ? 0 : Math.min(had, basin.holds[basin.holds.length - 1]) }; stages.push(last);
  }
  if (stages.every((s) => s.basin === null)) return null; const below = new Map<number, Course>([[7, under]]); for (const [l, half, reach] of [[6, 6000, 48], [5, 24000, 190]]) { const S = stretches(G, l, x, y, half, best[5] * 0.7); let s: (typeof S)[number] | null = null, by = reach * 4; for (const o of S) { const d = Math.hypot(o[0] - under[0].x, o[1] - under[0].y); if (d < by) { by = d; s = o; } } if (s !== null) below.set(l, follow(S, s, true, FAR, reach)); }
  G.lacks.clear(); const box: Lake['box'] = [1e9, 1e9, -1e9, -1e9], far = (px: number, py: number, m: number): void => { box[0] = Math.min(box[0], px - m); box[1] = Math.min(box[1], py - m); box[2] = Math.max(box[2], px + m); box[3] = Math.max(box[3], py + m); };
  for (const s of wall) far(s.x, s.y, s.r); for (const g of stages) if (g.basin !== null) for (let k = 0; k < CELLS * CELLS; k += 1) if (g.basin.from[k] < NEVER) far(g.basin.x0 + (k % CELLS) * g.basin.one, g.basin.y0 + Math.floor(k / CELLS) * g.basin.one, g.basin.one * 2); return { rocks: [...wall], comes, land: best[5], stages, below, box };
}
/** How it stands at a moment. */
export function standsAt(L: Lake, now: number): Stands {
  let g: Stage | null = null, shut = -1, over = -1; for (const s of L.stages) { if (s.at > now) break; if (s.basin !== null && (g === null || g.basin === null)) shut = s.at; g = s; } if (g === null || g.basin === null) return { level: -NEVER, holds: 0, full: false, shut: -1, over: -1, basin: null };
  const b = g.basin, most = b.holds[b.holds.length - 1], came = g.had + L.comes * (now - g.at), full = came >= most, holds = Math.min(most, came); if (full) over = now - (g.at + (most - g.had) / L.comes);
  /* (Over the sill it stands as much higher as it must to let through what comes in.) */ return { level: full ? b.sill + (L.comes / (1.7 * b.wide)) ** (2 / 3) * Math.min(1, over / 600) : levelFor(b, holds), holds, full, shut: now - shut, over, basin: b };
}
export { heldAt };

export class Lakes {
  /** The world's clock, seconds. */
  now = 0;
  list: Lake[] = [];
  readonly told = { ms: 0, lakes: 0, lacks: 0 };
  private stale = true;
  private painted = -1;
  private version = 0;
  private card: { gl: WebGL2RenderingContext; map: WebGLTexture } | null = null;
  private readonly at0: [number, number, number][] = MAPS.map((m) => [0, 0, m.one]);
  private readonly maps: Float32Array[] = [];
  private readonly sent = new Set<number>();
  private near = new WeakMap<Node, number>();
  private readonly levels = new Float32Array(AWAKE);
  private readonly flows = new Float32Array(AWAKE * 2);
  /** Boxes of ground the second program is for: x0, y0, x1, y1. */
  private boxes: [number, number, number, number][] = [];
  constructor(readonly hand: Hand) {}
  came(s: Stroke, n: number): void { void n; if (s.rock !== true && this.list.length === 0) return; this.stale = true; if (s.rock === true) { this.boxes.push([s.x - s.r, s.y - s.r, s.x + s.r, s.y + s.r]); this.version += 1; } }
  lost(): void { this.card = null; this.painted = -1; }
  stands(k: number): Stands { return standsAt(this.list[k], this.now); }

  /** Once a picture: the basins of walls that changed. `raw`: the land as nobody touched it. */
  work(raw: Get, ask: (names: readonly string[]) => void): void {
    if (!this.stale) return; const t0 = performance.now(), { hand } = this, rest = hand.strokes.filter((s) => s.rock !== true), F = hand.frame, of = (rocks: readonly Stroke[]): Get => { const H = hand.with([...rest, ...rocks]); return (l, f, i, j) => H.square(l, f, i, j, raw); }, W = walls(hand.strokes), all = W.flat(), G = new Ground(F, (l, f, i, j) => raw(l, f, i, j)), list: Lake[] = [];
    for (const w of W) { const others = all.filter((s) => !w.includes(s)), L = lakeOf(w, G, (rocks) => new Ground(F, of([...others, ...rocks]))); if (G.lacks.size > 0) { this.told.lacks = G.lacks.size; ask([...G.lacks]); return; } if (L !== null) list.push(L); }
    this.list = list.slice(0, AWAKE); this.stale = false; this.told.lacks = 0; this.told.lakes = list.length; this.paint(); this.told.ms = performance.now() - t0;
  }
  /** The three maps, painted out of the basins and the rivers below them. */
  private paint(): void {
    const { list, hand } = this, rocks = list.length > 0 ? list[0].rocks : hand.strokes.filter((s) => s.rock === true), cx = rocks.reduce((s, r) => s + r.x, 0) / Math.max(1, rocks.length), cy = rocks.reduce((s, r) => s + r.y, 0) / Math.max(1, rocks.length); this.version += 1; this.painted = this.version; this.sent.clear(); this.boxes = hand.strokes.filter((s) => s.rock === true).map((s) => [s.x - s.r, s.y - s.r, s.x + s.r, s.y + s.r]);
    MAPS.forEach(({ one, level }, m) => {
      const A = (this.maps[m] ??= new Float32Array(CELLS * CELLS * 4)), x0 = Math.round(cx / one - CELLS / 2) * one, y0 = Math.round(cy / one - CELLS / 2) * one; this.at0[m] = [x0, y0, one]; for (let k = 0; k < A.length; k += 4) { A[k] = NEVER; A[k + 1] = 0; A[k + 2] = -1; A[k + 3] = 0; }
      list.forEach((L, id) => {
        const b = L.stages[L.stages.length - 1].basin; if (b !== null) for (let k = 0; k < CELLS * CELLS; k += 1) { const v = b.from[k]; if (v >= NEVER) continue; const X = b.x0 + ((k % CELLS) + 0.5) * b.one, Y = b.y0 + (Math.floor(k / CELLS) + 0.5) * b.one, w = Math.max(1, Math.round(b.one / one)); for (let q = 0; q < w; q += 1) for (let p = 0; p < w; p += 1) { const c = Math.floor((X + (p - (w - 1) / 2) * one - x0) / one), r = Math.floor((Y + (q - (w - 1) / 2) * one - y0) / one); if (c < 0 || r < 0 || c >= CELLS || r >= CELLS) continue; const o = (r * CELLS + c) * 4; if (v < A[o]) { A[o] = v; A[o + 1] = id; } } }
        // (The river below, as each of the squares that may be drawn here has it.)
        for (const l of [level, level - 1]) { const C = L.below.get(l); if (C === undefined) continue; for (let k = 1; k < C.length; k += 1) { const a = C[k - 1], z = C[k], n = Math.max(1, Math.ceil(Math.hypot(z.x - a.x, z.y - a.y) / one)), wide = Math.max(1, Math.ceil((z.half + (m === 0 ? 14 : one * 0.6)) / one)); for (let t = 0; t < n; t += 1) { const X = a.x + ((z.x - a.x) * t) / n, Y = a.y + ((z.y - a.y) * t) / n, along = a.along + ((z.along - a.along) * t) / n, c0 = Math.floor((X - x0) / one), r0 = Math.floor((Y - y0) / one); for (let q = -wide; q <= wide; q += 1) for (let p = -wide; p <= wide; p += 1) { const c = c0 + p, r = r0 + q; if (c < 0 || r < 0 || c >= CELLS || r >= CELLS || p * p + q * q > wide * wide + 1) continue; const o = (r * CELLS + c) * 4; if (A[o + 2] < 0 || along < A[o + 2]) { A[o + 2] = along; A[o + 3] = Math.min(1, L.land / z.land) * 0.999 + 8 * id; } } } } }
      });
    });
    for (const L of list) { this.boxes.push(L.box); for (const C of L.below.values()) for (let k = 0; k < C.length; k += 24) { const P = C.slice(k, k + 25), x = P.map((p) => p.x), y = P.map((p) => p.y); this.boxes.push([Math.min(...x) - 40, Math.min(...y) - 40, Math.max(...x) + 40, Math.max(...y) + 40]); } }
  }
  /** Is a piece of land one that the second program is for? */
  touches(n: Node): boolean {
    const had = this.near.get(n); if (had !== undefined && had >> 1 === this.version) return (had & 1) === 1; const F = this.hand.frame, up = dot(n.mid, F[2]); let on = false;
    if (up > 0.5) { const x = (dot(n.mid, F[0]) / up) * RADIUS, y = (dot(n.mid, F[1]) / up) * RADIUS, r = Math.hypot(n.hx, n.hy) * 1.15 + n.wide / 8; for (const b of this.boxes) if (x + r > b[0] && x - r < b[2] && y + r > b[1] && y - r < b[3]) { on = true; break; } } this.near.set(n, this.version * 2 + (on ? 1 : 0)); return on;
  }
  /** The second program, in use, is told all of it. `eye`: on the ball. `unit`: where the maps go. Null: in the frame itself, for the river's own face. */
  tell(gl: WebGL2RenderingContext, at: Record<string, WebGLUniformLocation | null>, eye: Three | null, unit: number): void {
    const T = gl.TEXTURE_2D_ARRAY, F = this.hand.frame, ex = eye === null ? 0 : dot(eye, F[0]), ey = eye === null ? 0 : dot(eye, F[1]), w = eye === null ? 1 : this.hand.width; gl.activeTexture(gl.TEXTURE0 + unit);
    if (this.card === null || this.card.gl !== gl) { const map = gl.createTexture() as WebGLTexture; gl.bindTexture(T, map); gl.texStorage3D(T, 1, gl.RGBA32F, CELLS, CELLS, MAPS.length); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(T, k, v); this.card = { gl, map }; this.sent.clear(); }
    if (this.painted < 0) this.paint(); gl.bindTexture(T, this.card.map); for (let m = 0; m < MAPS.length; m += 1) if (!this.sent.has(m)) { gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texSubImage3D(T, 0, 0, 0, m, CELLS, CELLS, 1, gl.RGBA, gl.FLOAT, this.maps[m]); this.sent.add(m); }
    const P = new Float32Array(MAPS.length * 3); this.at0.forEach((a, m) => { P[m * 3] = a[0] * w - ex; P[m * 3 + 1] = a[1] * w - ey; P[m * 3 + 2] = a[2] * w; }); this.levels.fill(-NEVER); this.flows.fill(-1); this.list.forEach((_, k) => { const s = this.stands(k); this.levels[k] = s.basin === null ? -NEVER : s.level; this.flows[k * 2] = s.shut; this.flows[k * 2 + 1] = s.full ? s.over : -1; });
    gl.uniform1i(at.uLakes, unit); gl.uniform3fv(at.uLakeAt, P); gl.uniform1fv(at.uLevel, this.levels); gl.uniform2fv(at.uFlow, this.flows); if (eye !== null) this.hand.tellRocks(gl, at, eye);
  }
}
