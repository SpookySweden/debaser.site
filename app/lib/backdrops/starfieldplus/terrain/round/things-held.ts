/**
 * THINGS ANYWHERE, the page's side: which squares are wanted from where one is and where one is going, the pool their rows lie in, and what is given up behind one. The helpers make them (`things-made.ts`); here they are only laid down,
 * so much a picture that the page never waits. What hasn't come is missing only as "plainer": the land's own skin already has the mean of it.
 */
import { ACROSS, type Cut } from './call-up';
import type { LandHelpers } from './land-helper';
import { Near, type Part, type Things } from './near';
import { FACES, RADIUS, dot, type Eye, type Three } from './squares';
import { CLASSES, thingsName, type Class, type Patch, type Things1 } from './things-made';

/** Room for so many things: today's one landing (1,431,740) and a third. Tiles and parts to go with them. */
const ROOM = { things: 1_900_544, tiles: 65_536, parts: 12_288 };
const UNIT = 256;
/** The page's own share a picture (milliseconds), and rows to the card at a time. */
const SPEND = 0.8, ROWS = 8192, CELLS = 6000;
/** From so high up what stands below is begun; past that everything is given up. */
export const FROM = 2200;
/** Seconds a square takes to grow in; how much farther than it is told it is kept (a share, and metres). */
const EASE = 0.9, KEPT = 1.25, MORE = 30;
/** Trees and great stones first, tufts and pebbles last: how much later than its nearness says a class is made. */
const LATER: Record<Class, number> = { A: 0, B: -0.25, C: 0.15, D: 0.3, E: 0.45, F: 0.6 };

/** Stretches of a row of places, taken and given back. */
class Space {
  private free: [number, number][]; left: number; /** One past the last that was ever taken. */ top = 0;
  constructor(readonly size: number, from = 0) { this.free = [[from, size - from]]; this.left = size - from; }
  take(n: number): number { for (let k = 0; k < this.free.length; k += 1) { const f = this.free[k]; if (f[1] < n) continue; const at = f[0]; f[0] += n; f[1] -= n; if (f[1] === 0) this.free.splice(k, 1); this.left -= n; this.top = Math.max(this.top, at + n); return at; } return -1; }
  give(at: number, n: number): void { let k = 0; while (k < this.free.length && this.free[k][0] < at) k += 1; this.free.splice(k, 0, [at, n]); this.left += n; const next = this.free[k + 1], was = this.free[k - 1]; if (next !== undefined && at + n === next[0]) { this.free[k][1] += next[1]; this.free.splice(k + 1, 1); } if (was !== undefined && was[0] + was[1] === at) { was[1] += this.free[k][1]; this.free.splice(k, 1); } }
}

const N = 1024, HALF = N / 2;
/** The sheet of what stands over each place (`roof.ts`), added up out of the squares' own: each is put in as it comes and taken out as it goes. It lies round the frame's own middle. */
export class Sheet {
  private readonly sum = new Float32Array(N * N * 4);
  private card: { gl: WebGL2RenderingContext; t: WebGLTexture } | null = null;
  private readonly out = new Float32Array(CELLS * 8 * 4);
  get texture(): WebGLTexture | null { return this.card?.t ?? null; }
  lost(): void { this.card = null; } early(): void { /* (nothing to be told beforehand) */ } change(): void { /* (a hand's work comes with THIRST and HAND) */ }
  /** Rows `from` to `to` of a patch, in (1) or out (-1). */
  lay(gl: WebGL2RenderingContext | null, p: Patch, from: number, to: number, sign: number): void {
    const S = this.sum, x0 = Math.max(p.x, -HALF), x1 = Math.min(p.x + p.w, HALF), w = x1 - x0; if (w <= 0) return;
    for (let r = from; r < to; r += 1) { const y = p.y + r; if (y < -HALF || y >= HALF) continue; let o = ((y + HALF) * N + x0 + HALF) * 4, q = (r * p.w + x0 - p.x) * 4; const from_ = o; for (let k = 0; k < w * 4; k += 1) S[o++] += p.a[q++] * sign; if (this.card !== null && this.card.gl === gl) this.send(this.card.gl, x0 + HALF, y + HALF, w, from_); }
  }
  /** One row of it, told as the card reads it: how much leaf, times its middle height, times how deep; and how thick the grass stands. */
  private tell(o: number, w: number, to: number): void { const S = this.sum, V = this.out; for (let k = 0; k < w; k += 1, o += 4, to += 4) { const s = Math.max(0, S[o]); V[to] = V[to + 1] = V[to + 2] = 0; if (s > 1e-3) { const e = S[o + 1] / s, d = Math.sqrt(Math.max(0.04, S[o + 2] / s - e * e)); V[to] = s; V[to + 1] = s * e; V[to + 2] = s * d; } V[to + 3] = Math.max(0, S[o + 3]); } }
  private send(gl: WebGL2RenderingContext, x: number, y: number, w: number, o: number): void { this.tell(o, w, 0); gl.activeTexture(gl.TEXTURE13); gl.bindTexture(gl.TEXTURE_2D, (this.card as { t: WebGLTexture }).t); gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, w, 1, gl.RGBA, gl.FLOAT, this.out); }
  prepare(gl: WebGL2RenderingContext): void {
    if (this.card !== null && this.card.gl === gl) return; gl.activeTexture(gl.TEXTURE13); const t = gl.createTexture() as WebGLTexture; gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, N, N); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); this.card = { gl, t };
    for (let y = 0; y < N; y += 1) this.send(gl, 0, y, N, y * N * 4); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0);
  }
}

const NOTHING: Part = { what: 'stone', x: 0, y: 0, size: 0, from: 0, n: 0, lo: 0, hi: 0, most: 0 };
/** One square's things as they lie in the pool. */
type Lying = { name: string; made: Things1; things: number; units: number; tiles: number; parts: number; /** Rows on the card so far; rows of its sheet put in so far. */ sent: number; sheet: number; come: number; /** Middle and half its width, in the frame. */ x: number; y: number; r: number; class: Class; shown: boolean };

export class Held {
  readonly near: Near; readonly roof = new Sheet();
  readonly told = { came: 0, laid: 0, gone: 0, waiting: 0, ms: 0, most: 0, things: 0, refused: 0 };
  /** Which classes are asked for at all (a bench may leave some out). */
  classes: readonly Class[] = ['A', 'B', 'C', 'D', 'E', 'F'];
  private readonly cut: Cut; private readonly lying = new Map<string, Lying>(); private readonly inbox: Things1[] = [];
  private readonly things = new Space(Math.floor(ROOM.things / UNIT)); private readonly tiles = new Space(ROOM.tiles, 1); private readonly parts = new Space(ROOM.parts, 1);
  private wanted: { name: string; mark: number }[] = []; private readonly asked = new Map<string, number>();
  private readonly F: readonly [Three, Three, Three]; private frame = 0; private last: { x: number; y: number; z: number; t: number } | null = null; private speed: Three = [0, 0, 0]; private from = { x: 1e9, y: 1e9 };
  /** `at`, `height`: the place whose frame all is told in, and the ground's height there. */
  constructor(readonly helpers: LandHelpers, readonly at: Three, readonly height: number, water?: Things['water'], private readonly clock: () => number = () => performance.now()) {
    const tall = Math.ceil((ROOM.things * 2) / ACROSS); this.cut = { things: ROOM.things, tiles: 1, rows: new Float32Array(ACROSS * tall * 4), reach: new Float32Array(ROOM.things), whose: new Uint32Array(ROOM.things), box: new Float32Array(ROOM.tiles * 6), from: new Uint32Array(ROOM.tiles + 1), big: new Float32Array(ROOM.tiles), part: new Uint32Array(ROOM.tiles), first: new Uint32Array(ROOM.parts + 1) };
    for (let t = 0; t < ROOM.tiles; t += 1) this.empty(t); this.near = new Near({ at, parts: [{ ...NOTHING, lo: height, hi: height }], body: new ArrayBuffer(0), cut: this.cut, water }); this.near.held = this; helpers.onThings = (t) => { this.inbox.push(t); this.told.came += 1; };
    const l = Math.hypot(at[0], at[2]), e: Three = [at[2] / l, 0, -at[0] / l]; this.F = [e, [at[1] * e[2], at[2] * e[0] - at[0] * e[2], -at[1] * e[0]], at];
  }
  /** A tile with nothing in it: its box lies the wrong way round, so whoever looks passes it. */
  private empty(t: number): void { const { box } = this.cut, o = t * 6; box[o] = box[o + 1] = box[o + 2] = 1e9; box[o + 3] = box[o + 4] = box[o + 5] = -1e9; }

  /** One picture's share. */
  prepare(gl: WebGL2RenderingContext, eye: Eye): void {
    const began = this.clock(), re = Math.sqrt(dot(eye.at, eye.at)), up = eye.up ?? re - RADIUS - this.height, d = dot(eye.at, this.F[2]), x = (dot(eye.at, this.F[0]) / d) * RADIUS, y = (dot(eye.at, this.F[1]) / d) * RADIUS, till = began + SPEND; this.frame += 1;
    const g = this.near.parts[0]; g.lo = g.hi = re - RADIUS - up; // (The ground under one's feet, for the sun's square.)
    const l = this.last, dt = l === null ? 0 : (began - l.t) / 1000; if (l !== null && dt > 0.004) { const s = this.speed, k = Math.min(1, dt / 0.25); s[0] += ((x - l.x) / dt - s[0]) * k; s[1] += ((y - l.y) / dt - s[1]) * k; s[2] += ((up - l.z) / dt - s[2]) * k; } if (l === null || dt > 0.004) this.last = { x, y, z: up, t: began };
    this.come(Math.min(0.1, Math.max(0, dt))); if (this.frame % 6 === 1 || Math.hypot(x - this.from.x, y - this.from.y) > 4) { this.from = { x, y }; this.want(x, y, up); }
    while (this.clock() < till && this.lay(gl)); const ms = this.clock() - began; this.told.ms = ms; this.told.most = Math.max(this.told.most, ms); this.told.waiting = this.wanted.length; this.told.things = (this.things.size - this.things.left) * UNIT;
  }
  /** All that was wanted lies there. */
  get rests(): boolean { if (this.wanted.length > 0 || this.inbox.length > 0) return false; for (const s of this.lying.values()) if (s.come < 1 || this.sheetLeft(s) > 0) return false; return true; }
  private come(dt: number): void { for (const s of this.lying.values()) if (s.shown && s.come < 1) { s.come = Math.min(1, s.come + dt / EASE); for (let k = 0; k < s.made.parts.length; k += 1) this.near.parts[s.parts + k].come = Math.max(0.02, s.come); } }
  /** (For a still picture: all of it grown in at once.) */
  whole(): void { this.come(1e9); }

  /** WHERE ONE WILL COME DOWN, as one falls: there the squares are begun; else round one's feet. */
  private want(x: number, y: number, up: number): void {
    this.wanted.length = 0; const s = this.speed; let [cx, cy] = [x, y]; if (up > FROM) { for (const v of [...this.lying.values()]) this.go(v); this.helpers.wishThings(this.at, this.height, []); return; }
    if (s[2] < -1 && up > 4) { const t = Math.min(12, up / -s[2]), far = Math.min(1, (3 * up) / Math.max(1, Math.hypot(s[0], s[1]) * t)); cx += s[0] * t * far; cy += s[1] * t * far; } else { cx += s[0] * 1.5; cy += s[1] * 1.5; }
    const seen = new Set<string>(); for (const c of this.classes) for (const [name, dist] of this.round(c, cx, cy)) { seen.add(name); if (this.lying.has(name) || this.inbox.some((t) => t.name === name)) continue; this.wanted.push({ name, mark: dist / CLASSES[c].reach + LATER[c] }); }
    // WHAT LIES BEHIND goes: past what it is told from, and a little.
    for (const v of [...this.lying.values()]) { if (seen.has(v.name)) continue; const far = Math.hypot(v.x - cx, v.y - cy) - v.r, own = Math.hypot(v.x - x, v.y - y) - v.r; if (Math.min(far, own) > CLASSES[v.class].reach * KEPT + MORE) this.go(v); }
    this.wanted.sort((a, b) => a.mark - b.mark); this.helpers.wishThings(this.at, this.height, this.wanted.map((v) => v.name));
  }
  /** The squares of a class round a place of the frame, each with how near its nearest looked-at place is. Asked place by place, so that a cube's edge is nothing special. */
  private round(c: Class, x: number, y: number): Map<string, number> {
    const { level, reach } = CLASSES[c], out = new Map<string, number>(), across = 4 ** level, m = (faceOf(this.unit(x, y)), 1 + ON[0] * ON[0] + ON[1] * ON[1]), step = (((2 / across) * RADIUS) / m) * 0.62, n = Math.ceil(reach / step);
    for (let b = -n; b <= n; b += 1) for (let a = -n; a <= n; a += 1) { const u = a * step, v = b * step, d = Math.sqrt(u * u + v * v); if (d > reach) continue; const f = faceOf(this.unit(x + u, y + v)), i = Math.min(across - 1, Math.floor(((ON[0] + 1) / 2) * across)), j = Math.min(across - 1, Math.floor(((ON[1] + 1) / 2) * across)), name = thingsName(c, f, i, j), had = out.get(name); if (had === undefined || had > d) out.set(name, d); } return out;
  }
  private readonly spot: Three = [0, 0, 0];
  private unit(x: number, y: number): Three { const [e, n, q] = this.F, s = this.spot; for (let c = 0; c < 3; c += 1) s[c] = q[c] + (e[c] * x + n[c] * y) / RADIUS; return s; }

  /** The next little piece of laying down. False: nothing is left. */
  private lay(gl: WebGL2RenderingContext): boolean {
    for (const s of this.lying.values()) {
      if (!s.shown) { const n = Math.min(ROWS, s.made.cut.things - s.sent), a = s.things * UNIT; if (n > 0) { this.cut.rows.set(s.made.cut.rows.subarray(s.sent * 8, (s.sent + n) * 8), (a + s.sent) * 8); this.near.call.rowsLaid(gl, a + s.sent, n); s.sent += n; return true; } this.show(s); return true; }
      if (this.sheetLeft(s) > 0) { const p = s.made.roof as Patch, n = Math.min(p.h - s.sheet, Math.max(1, Math.floor(CELLS / p.w))); this.roof.lay(gl, p, s.sheet, s.sheet + n, 1); s.sheet += n; gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0); return true; }
    }
    const t = this.inbox.shift(); if (t === undefined) return false; if (!this.lying.has(t.name)) this.room(t); return true;
  }
  private sheetLeft(s: Lying): number { return s.made.roof === null ? 0 : s.made.roof.h - s.sheet; }
  /** A place in the pool; where there is none, what lies farthest beyond what it is told from goes for it. */
  private room(t: Things1): void {
    const c = t.name[1] as Class, units = Math.ceil(t.cut.things / UNIT), nt = t.cut.tiles + 1, np = t.parts.length + 1; let things = 0, tiles = 0, parts = 0; const mid = this.middle(t.name);
    for (;;) { things = units === 0 ? 0 : this.things.take(units); tiles = this.tiles.take(nt); parts = this.parts.take(np); if (things >= 0 && tiles >= 0 && parts >= 0) break; if (units > 0 && things >= 0) this.things.give(things, units); if (tiles >= 0) this.tiles.give(tiles, nt); if (parts >= 0) this.parts.give(parts, np); let far: Lying | null = null, most = this.gladly(mid.x, mid.y, mid.r, c) + 0.15; for (const v of this.lying.values()) { const m = this.gladly(v.x, v.y, v.r, v.class); if (m > most) { most = m; far = v; } } if (far === null) { this.told.refused += 1; return; } this.go(far); }
    this.lying.set(t.name, { name: t.name, made: t, things, units, tiles, parts, sent: 0, sheet: 0, come: 0, ...mid, class: c, shown: false });
  }
  private gladly(x: number, y: number, r: number, c: Class): number { return Math.max(0, Math.hypot(x - this.from.x, y - this.from.y) - r) / CLASSES[c].reach + LATER[c] * 0.5; }
  private middle(name: string): { x: number; y: number; r: number } { const [l, f, i, j] = name.slice(2).split('/').map(Number), w = 2 / 4 ** l, F = FACES[f], a = -1 + (i + 0.5) * w, b = -1 + (j + 0.5) * w, p = [0, 1, 2].map((c) => F[c] + a * F[3 + c] + b * F[6 + c]) as Three, d = dot(p, this.F[2]), m = 1 + a * a + b * b; return { x: (dot(p, this.F[0]) / d) * RADIUS, y: (dot(p, this.F[1]) / d) * RADIUS, r: (w * RADIUS) / Math.sqrt(m) * 0.6 }; }
  /** Its rows are all on the card: from now on it is asked like all else. */
  private show(s: Lying): void {
    const C = this.cut, c = s.made.cut, a = s.things * UNIT, { parts } = this.near; C.reach.set(c.reach, a); C.whose.set(c.whose, a); C.box.set(c.box, s.tiles * 6); C.big.set(c.big, s.tiles); for (let t = 0; t <= c.tiles; t += 1) C.from[s.tiles + t] = c.from[t] + a; for (let t = 0; t < c.tiles; t += 1) C.part[s.tiles + t] = c.part[t] + s.parts; this.empty(s.tiles + c.tiles); C.part[s.tiles + c.tiles] = 0; for (let k = 0; k <= s.made.parts.length; k += 1) C.first[s.parts + k] = c.first[k] + s.tiles;
    while (parts.length < s.parts + s.made.parts.length + 1) parts.push(NOTHING); s.made.parts.forEach((p, k) => { parts[s.parts + k] = { ...p, come: 0.02 }; }); C.tiles = this.tiles.top; s.shown = true; this.told.laid += 1;
    // (What lies in the pool needn't be kept twice.)
    s.made = { name: s.name, parts: s.made.parts, roof: s.made.roof, cut: { ...c, rows: NONE, reach: NONE, box: NONE } };
  }
  private go(s: Lying): void {
    const { parts } = this.near; if (s.shown) { for (let k = 0; k <= s.made.parts.length; k += 1) parts[s.parts + k] = NOTHING; for (let t = 0; t <= s.made.cut.tiles; t += 1) this.empty(s.tiles + t); } if (s.units > 0) this.things.give(s.things, s.units); this.tiles.give(s.tiles, s.made.cut.tiles + 1); this.parts.give(s.parts, s.made.parts.length + 1); if (s.made.roof !== null && s.sheet > 0) this.roof.lay(null, s.made.roof, 0, s.sheet, -1); this.lying.delete(s.name); this.told.gone += 1;
  }
  /** (What lies there now, for a check.) */
  names(): string[] { return [...this.lying.values()].filter((s) => s.shown).map((s) => s.name); }
}
const NONE = new Float32Array(0);
const ON = [0, 0];
/** Which face a unit way goes through, and where on it: into `ON`. */
function faceOf(p: Three): number { let f = 0, top = -1; for (let k = 0; k < 6; k += 1) { const F = FACES[k], d = p[0] * F[0] + p[1] * F[1] + p[2] * F[2]; if (d > top) { top = d; f = k; } } const F = FACES[f]; ON[0] = (p[0] * F[3] + p[1] * F[4] + p[2] * F[5]) / top; ON[1] = (p[0] * F[6] + p[1] * F[7] + p[2] * F[8]) / top; return f; }
