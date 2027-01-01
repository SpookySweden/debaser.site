/**
 * THINGS ANYWHERE, the page's side: which squares are wanted from where one is and where one is going, the pool their rows lie in, and what is given up behind one. The helpers make them (`things-made.ts`); here they are only laid down,
 * so much a picture that the page never waits. What hasn't come is missing only as "plainer": the land's own skin already has the mean of it.
 */
import type { Cut } from './call-up';
import type { LandHelpers } from './land-helper';
import { Near, type Part, type Things } from './near';
import { FACES, RADIUS, dot, type Eye, type Three } from './squares';
import { CLASSES, thingsName, type Class, type Flow, type Patch, type Things1 } from './things-made';

/** Room for so many things: today's one landing (1,431,740) and a third. Tiles and parts to go with them. */
const ROOM = { things: 1_900_544, tiles: 65_536, parts: 12_288, water: 16_384 };
const UNIT = 256;
/** The page's own share a picture (milliseconds), and rows to the card at a time. */
const SPEND = 0.6, ROWS = 4096, CELLS = 5000;
/** From so high up what stands below is begun; past that everything is given up. */
export const FROM = 2200;
/** Seconds a square takes to grow in; how much farther than it is told it is kept (a share, and metres). */
const EASE = 0.9, KEPT = 1.5, MORE = 40;
/** THE ORDER things are made in: trees and great stones first, tufts and pebbles last, and all that is told within a hundred metres before the far-off trees: for each class where it begins, and how much later its farthest square is than its nearest. */
const ORDER: Record<Class, readonly [number, number]> = { A: [0.5, 3.5], B: [-0.25, 1], C: [0.2, 1.7], D: [0.35, 0.85], E: [0.4, 0.5], F: [0.5, 0.35], I: [0.55, 0.3], G: [0.05, 0.75], H: [0, 0.85], W: [-0.1, 1] };
/** So much wider than it is told a class is asked for, so that a few steps need no new asking; so many names are handed on at a time. */
const WIDER = 1.12, FEW = 40, EACH = 8;
/** From higher than this (metres) a class isn't begun: one doesn't know yet where one will come down to a few metres. */
const UNDER: Record<Class, number> = { A: 9e9, B: 800, C: 400, D: 300, E: 200, F: 130, I: 90, G: 300, H: 500, W: 9e9 };

/** Stretches of a row of places, taken and given back. */
class Space {
  private free: [number, number][]; left: number; /** One past the last that was ever taken. */ top = 0;
  constructor(readonly size: number, from = 0) { this.free = [[from, size - from]]; this.left = size - from; }
  take(n: number): number { for (let k = 0; k < this.free.length; k += 1) { const f = this.free[k]; if (f[1] < n) continue; const at = f[0]; f[0] += n; f[1] -= n; if (f[1] === 0) this.free.splice(k, 1); this.left -= n; this.top = Math.max(this.top, at + n); return at; } return -1; }
  give(at: number, n: number): void { let k = 0; while (k < this.free.length && this.free[k][0] < at) k += 1; this.free.splice(k, 0, [at, n]); this.left += n; const next = this.free[k + 1], was = this.free[k - 1]; if (next !== undefined && at + n === next[0]) { this.free[k][1] += next[1]; this.free.splice(k + 1, 1); } if (was !== undefined && was[0] + was[1] === at) { was[1] += this.free[k][1]; this.free.splice(k, 1); } }
}

const N = 1024, HALF = N / 2, STEP = 0.625, STRIDE = 64;
/** A piece of work on the sheet: a patch put in or taken out, from its so-manieth sample on; `strip`: only what lies in the part the sheet has just come over. */
type Work = { p: Patch; sign: number; k: number; strip: readonly [number, number, number, number, number, number, number, number] | null };
/**
 * The sheet of what stands over each place (`roof.ts`), added up out of the squares' own: each is put in as it comes and taken out as it goes, so many samples a picture. It wraps round: a sample keeps its place in it, and as one walks on the strip that falls
 * behind is wiped and becomes the strip ahead. That is done 270 m off, where nobody asks the sheet (the shader stops at 0.43 of its width).
 */
export class Sheet {
  private readonly sum = new Float32Array(N * N * 4); private readonly from = new Int16Array(N).fill(N); private readonly to = new Int16Array(N).fill(-1); private dirty = 0; private row = 0;
  private card: { gl: WebGL2RenderingContext; t: WebGLTexture } | null = null; private readonly out = new Float32Array(N * 4); private work: Work[] = []; private cx = 0; private cy = 0;
  readonly middle: [number, number] = [0, 0]; readonly reach = 0.43;
  get texture(): WebGLTexture | null { return this.card?.t ?? null; }
  /** Nothing is left to be done on it. */
  get rests(): boolean { return this.work.length === 0 && (this.card === null || this.dirty === 0); }
  lost(): void { this.card = null; } end(gl: WebGL2RenderingContext): void { if (this.card !== null) gl.deleteTexture(this.card.t); this.card = null; } early(): boolean { return true; /* (nothing to be told beforehand) */ } change(): void { /* (what a hand digs or fells: with the lane that brings it) */ }
  put(p: Patch, sign: number): void { this.work.push({ p, sign, k: 0, strip: null }); }
  /** Goes along with whoever walks, a stride at a time, once all else is done. `lying`: all that is in it. */
  follow(x: number, y: number, lying: () => Patch[]): void {
    if (this.work.length > 0) return; const go = (v: number, c: number): number => (Math.abs(v / STEP - c) > STRIDE * 1.2 ? Math.round((v / STEP - c) / STRIDE) * STRIDE : 0), dx = go(x, this.cx), dy = go(y, this.cy); if (dx === 0 && dy === 0) return;
    const was = [this.cx, this.cy]; this.cx += dx; this.cy += dy; this.middle[0] = this.cx / N; this.middle[1] = this.cy / N; const all = Math.abs(dx) >= N || Math.abs(dy) >= N, strip = [this.cx - HALF, this.cy - HALF, this.cx + HALF, this.cy + HALF, ...(all ? [9e9, 9e9, 9e9, 9e9] : [was[0] - HALF, was[1] - HALF, was[0] + HALF, was[1] + HALF])] as unknown as NonNullable<Work['strip']>;
    for (let v = 0; v < N; v += 1) { const wy = this.cy - HALF + v, Y = wy & (N - 1), fresh = wy < strip[5] || wy >= strip[7]; if (fresh) { this.sum.fill(0, Y * N * 4, (Y + 1) * N * 4); this.touch(Y, 0, N - 1); } else if (dx !== 0) { const a = dx > 0 ? strip[6] : this.cx - HALF, n = Math.abs(dx); for (let u = 0; u < n; u += 1) { const X = (a + u) & (N - 1), o = (Y * N + X) * 4; this.sum[o] = this.sum[o + 1] = this.sum[o + 2] = this.sum[o + 3] = 0; } const X = a & (N - 1); if (X + n > N) this.touch(Y, 0, N - 1); else this.touch(Y, X, X + n - 1); } }
    for (const p of lying()) this.work.push({ p, sign: 1, k: 0, strip });
  }
  private touch(y: number, a: number, b: number): void { if (this.to[y] < 0) this.dirty += 1; if (a < this.from[y]) this.from[y] = a; if (b > this.to[y]) this.to[y] = b; }
  /** So many samples of what is waiting, then so many rows of what has changed to the card. False: nothing was left. */
  go(gl: WebGL2RenderingContext): boolean {
    const w = this.work[0]; if (w !== undefined) {
      const { p, sign, strip } = w, S = this.sum, e = Math.min(p.at.length, w.k + CELLS), x0 = this.cx - HALF, y0 = this.cy - HALF; for (let k = w.k; k < e; k += 1) { const x = p.x + (p.at[k] & 65535), y = p.y + (p.at[k] >>> 16); if (x < x0 || y < y0 || x >= x0 + N || y >= y0 + N || (strip !== null && x >= strip[4] && x < strip[6] && y >= strip[5] && y < strip[7])) continue; const X = x & (N - 1), Y = y & (N - 1), o = (Y * N + X) * 4; if (p.each === 1) S[o + 3] += p.sums[k] * sign; else { S[o] += p.sums[k * 3] * sign; S[o + 1] += p.sums[k * 3 + 1] * sign; S[o + 2] += p.sums[k * 3 + 2] * sign; } this.touch(Y, X, X); }
      w.k = e; if (e >= p.at.length) this.work.shift(); return true;
    }
    if (this.dirty === 0 || this.card === null || this.card.gl !== gl) return false; gl.activeTexture(gl.TEXTURE13); gl.bindTexture(gl.TEXTURE_2D, this.card.t); let n = 0; for (let t = 0; t < N && n < CELLS; t += 1) { const y = this.row; this.row = (y + 1) & (N - 1); if (this.to[y] < 0) continue; const a = this.from[y], m = this.to[y] - a + 1; this.tell((y * N + a) * 4, m); gl.texSubImage2D(gl.TEXTURE_2D, 0, a, y, m, 1, gl.RGBA, gl.FLOAT, this.out); this.from[y] = N; this.to[y] = -1; this.dirty -= 1; n += m + 40; } gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0); return true;
  }
  /** Samples as the card reads them: how much leaf, times its middle height, times how deep; and how thick the grass stands. */
  private tell(o: number, w: number): void { const S = this.sum, V = this.out; for (let k = 0, to = 0; k < w; k += 1, o += 4, to += 4) { const s = Math.max(0, S[o]); V[to] = V[to + 1] = V[to + 2] = 0; if (s > 1e-3) { const e = S[o + 1] / s, d = Math.sqrt(Math.max(0.04, S[o + 2] / s - e * e)); V[to] = s; V[to + 1] = s * e; V[to + 2] = s * d; } V[to + 3] = Math.max(0, S[o + 3]); } }
  prepare(gl: WebGL2RenderingContext): void {
    if (this.card !== null && this.card.gl === gl) return; gl.activeTexture(gl.TEXTURE13); const t = gl.createTexture() as WebGLTexture; gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, N, N); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.REPEAT); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0); this.card = { gl, t }; for (let y = 0; y < N; y += 1) this.touch(y, 0, N - 1);
  }
}

const NOTHING: Part = { what: 'stone', x: 0, y: 0, size: 0, from: 0, n: 0, lo: 0, hi: 0, most: 0 };
/** One square's things as they lie in the pool. */
type Lying = { name: string; made: Things1; things: number; units: number; tiles: number; parts: number; /** Rows on the card so far. */ sent: number; come: number; /** Its rows in the water's pool. */ row: number; many: number; /** Middle and half its width, in the frame. */ x: number; y: number; r: number; class: Class; shown: boolean };

export class Held {
  readonly near: Near; readonly roof = new Sheet();
  readonly told = { came: 0, laid: 0, gone: 0, waiting: 0, ms: 0, most: 0, things: 0, refused: 0 };
  /** Which classes are asked for at all (a bench may leave some out). */
  classes: readonly Class[] = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'W'];
  private readonly cut: Cut; private readonly lying = new Map<string, Lying>(); private readonly inbox: Things1[] = [];
  /** The water's own pool, in rows of seven corners; and how far round one all of it lies there, so that the land may leave its river to it. */
  private readonly water: { body: ArrayBuffer; index: Uint32Array; parts: number[][]; reach: number; level: number } | null; private readonly flows: Float32Array; private readonly rows = new Space(ROOM.water); private readonly dead: [number, number][] = []; private clear = 0; private readonly foot: Three = [0, 0, 0];
  private readonly things = new Space(Math.floor(ROOM.things / UNIT)); private readonly tiles = new Space(ROOM.tiles, 1); private readonly parts = new Space(ROOM.parts, 1);
  /** WHERE THE POOL IS FULL: what counts for no more than the last that had to go, or was turned away, isn't asked for (`gladly`); it loosens only as room comes free. So who stands still in a thick wood comes to rest. */
  private limit = 1e9;
  /** What each class wants round the place it was last worked out for, the nearest first; and what has a place in the pool but isn't all there. */
  private readonly wants = new Map<Class, { x: number; y: number; list: [string, number][] }>(); private readonly coming: Lying[] = []; private readonly growing = new Set<Lying>(); private readonly here = new Set<string>(); private centre = { x: 0, y: 0, high: true }; private next = 0; private lack = true;
  private readonly F: readonly [Three, Three, Three]; private frame = 0; private last: { x: number; y: number; z: number; t: number } | null = null; private speed: Three = [0, 0, 0]; private from = { x: 1e9, y: 1e9 };
  /** `at`, `height`: the place whose frame all is told in, and the ground's height there. */
  constructor(readonly helpers: LandHelpers, readonly at: Three, readonly height: number, water?: Things['water'], private readonly clock: () => number = () => performance.now()) {
    this.cut = { things: ROOM.things, tiles: 1, rows: NONE, whose: NOBODY, few: new Array<Float32Array | null>(ROOM.tiles).fill(null), fewAt: new Uint32Array(ROOM.tiles), reach: new Float32Array(ROOM.things), box: new Float32Array(ROOM.tiles * 6), from: new Uint32Array(ROOM.tiles + 1), big: new Float32Array(ROOM.tiles), part: new Uint32Array(ROOM.tiles), first: new Uint32Array(ROOM.parts + 1) };
    this.water = water === undefined ? { body: new ArrayBuffer(ROOM.water * 280), index: new Uint32Array(ROOM.water * 36), parts: [], reach: CLASSES.W.reach, level: height } : null; this.flows = new Float32Array(this.water?.body ?? new ArrayBuffer(0)); if (this.water === null) this.classes = this.classes.filter((c) => c !== 'W');
    for (let t = 0; t < ROOM.tiles; t += 1) this.empty(t); this.near = new Near({ at: [at[0], at[1], at[2]], parts: [{ ...NOTHING, lo: height, hi: height }], body: new ArrayBuffer(0), cut: this.cut, water: this.water ?? water }); this.near.held = this; helpers.onThings = (t) => { if (t.at !== undefined && (t.at[0] !== at[0] || t.at[1] !== at[1] || t.at[2] !== at[2])) return; /* (made for a frame one has left) */ this.inbox.push(t); this.here.add(t.name); this.told.came += 1; };
    const l = Math.hypot(at[0], at[2]), e: Three = [at[2] / l, 0, -at[0] / l]; this.F = [e, [at[1] * e[2], at[2] * e[0] - at[0] * e[2], -at[1] * e[0]], at];
  }
  /** A tile with nothing in it: its box lies the wrong way round, so whoever looks passes it. */
  private empty(t: number): void { const { box } = this.cut, o = t * 6; box[o] = box[o + 1] = box[o + 2] = 1e9; box[o + 3] = box[o + 4] = box[o + 5] = -1e9; }

  /** One picture's share. */
  prepare(gl: WebGL2RenderingContext, eye: Eye): void {
    const began = this.clock(), re = Math.sqrt(dot(eye.at, eye.at)), up = eye.up ?? re - RADIUS - this.height, d = dot(eye.at, this.F[2]), x = (dot(eye.at, this.F[0]) / d) * RADIUS, y = (dot(eye.at, this.F[1]) / d) * RADIUS, till = began + SPEND; this.frame += 1;
    const g = this.near.parts[0]; g.lo = g.hi = re - RADIUS - up; // (The ground under one's feet, for the sun's square.)
    if (this.water !== null) { this.water.level = g.lo; const h = RADIUS + g.lo; for (let c = 0; c < 3; c += 1) this.foot[c] = (eye.at[c] / re) * h - eye.at[c]; const all = this.dry(x, y); this.clear = all < this.clear ? all : Math.min(all, this.clear + 3); }
    const l = this.last, dt = l === null ? 0 : (began - l.t) / 1000; if (l !== null && dt > 0.004) { const s = this.speed, k = Math.min(1, dt / 0.25); s[0] += ((x - l.x) / dt - s[0]) * k; s[1] += ((y - l.y) / dt - s[1]) * k; s[2] += ((up - l.z) / dt - s[2]) * k; } if (l === null || dt > 0.004) this.last = { x, y, z: up, t: began };
    this.come(Math.min(0.1, Math.max(0, dt))); this.from = { x, y }; this.want(x, y, up);
    this.roof.follow(x, y, () => [...this.lying.values()].flatMap((s) => (s.shown && s.made.roof !== null ? [s.made.roof] : []))); while (this.clock() < till && this.lay(gl)); const ms = this.clock() - began; this.told.ms = ms; this.told.most = Math.max(this.told.most, ms); this.told.waiting = this.lack ? 1 : 0; this.told.things = (this.things.size - this.things.left) * UNIT;
  }
  /** How far off the nearest water is that hasn't come (0: some is lacking right here). */
  private dry(x: number, y: number): number { const w = this.wants.get('W'); if (w === undefined) return 0; const gone = Math.hypot(x - w.x, y - w.y); for (const [name, far] of w.list) { const s = this.lying.get(name); if (s === undefined || !s.shown) return Math.max(0, Math.min(CLASSES.W.reach, far - gone)); } return Math.max(0, CLASSES.W.reach - gone); }
  /** OVER THE CROWNS: so far out every grown tree stands there, and is done growing in; nothing where none are told (`crowns.ts` leaves them room only so far: with none here, late or for good, the crowns stand up to one's feet). */
  grown(x: number, y: number): number { const w = this.wants.get('B'); if (w === undefined || w.list.length === 0) return 0; const gone = Math.hypot(x - w.x, y - w.y); for (const [name, far] of w.list) { const s = this.lying.get(name); if (s === undefined || !s.shown || this.growing.has(s)) return Math.max(0, Math.min(CLASSES.B.reach, far - gone)); } return Math.max(0, CLASSES.B.reach - gone); }
  /** Where the land leaves its rivers to this water: round one's feet, told from the eye. */
  face(): [number, number, number, number] | null { return this.clear > 1 ? [this.foot[0], this.foot[1], this.foot[2], this.clear] : null; }
  /**
   * WHERE THE EYE IS IN THE FRAME, and which ways the frame's east, north and up are THERE (into `F`): only its counting of metres is the place's own. So one can go miles from where one landed, and what stands there stands as upright, and its shade lies as
   * true, as at the landing. (In a frame that stays as it was, the ground eight kilometres off lies five metres too low.)
   */
  stand(eye: Eye, F: readonly [Three, Three, Three]): Three {
    const re = Math.sqrt(dot(eye.at, eye.at)), d = dot(eye.at, this.F[2]), p = eye.at, [e, n, u] = F, E = this.F[0]; let l = 0; for (let c = 0; c < 3; c += 1) u[c] = p[c] / re; const s = dot(E, u); for (let c = 0; c < 3; c += 1) { e[c] = E[c] - u[c] * s; l += e[c] * e[c]; } l = Math.sqrt(l); for (let c = 0; c < 3; c += 1) e[c] /= l;
    n[0] = u[1] * e[2] - u[2] * e[1]; n[1] = u[2] * e[0] - u[0] * e[2]; n[2] = u[0] * e[1] - u[1] * e[0]; return [(dot(p, this.F[0]) / d) * RADIUS, (dot(p, this.F[1]) / d) * RADIUS, re - RADIUS];
  }
  /** All that was wanted lies there. */
  get rests(): boolean { return !this.lack && this.inbox.length === 0 && this.coming.length === 0 && this.growing.size === 0 && this.roof.rests; }
  private come(dt: number): void { for (const s of this.growing) { s.come = Math.min(1, s.come + dt / EASE); const c = Math.max(0.02, s.come); for (const p of s.made.parts) p.come = c; if (s.come >= 1) this.growing.delete(s); } }
  /** (For a still picture: all of it grown in at once.) */
  whole(): void { this.come(1e9); }

  /** WHERE ONE WILL COME DOWN, as one falls: there the squares are begun; else round one's feet. */
  private want(x: number, y: number, up: number): void {
    const s = this.speed; let [cx, cy] = [x, y]; if (up > FROM) { if (this.centre.high) { this.lack = false; return; } this.centre.high = true; this.wants.clear(); this.lack = false; for (const v of [...this.lying.values()]) this.go(v); this.helpers.wishThings(this.at, Math.round(this.height), []); return; } this.centre.high = false;
    if (s[2] < -1 && up > 4) { const t = Math.min(12, up / -s[2]), far = Math.min(1, (3 * up) / Math.max(1, Math.hypot(s[0], s[1]) * t)); cx += s[0] * t * far; cy += s[1] * t * far; } else { cx += s[0] * 1.5; cy += s[1] * 1.5; } this.centre.x = cx; this.centre.y = cy;
    if (this.limit < 9 && this.frame % 20 === 0 && this.inbox.length === 0 && this.things.left > this.things.size * 0.12 && this.tiles.left > this.tiles.size * 0.12 && this.parts.left > this.parts.size * 0.12) this.limit += 0.04;
    if (this.frame % 2 === 1 && this.wants.size > 0) { this.wish(); return; }
    // (One class a picture, and only where one has gone a good part of one of its squares since.)
    for (let k = 0; k < this.classes.length; k += 1) {
      this.next = (this.next + 1) % this.classes.length; const c = this.classes[this.next], was = this.wants.get(c); if (up > UNDER[c]) { if (was === undefined || was.list.length > 0) this.wants.set(c, { x: 1e9, y: 1e9, list: [] }); continue; } if (was !== undefined && Math.hypot(was.x - cx, was.y - cy) < CLASSES[c].reach * 0.1) continue;
      const round = this.round(c, cx, cy); this.wants.set(c, { x: cx, y: cy, list: [...round].sort((a, b) => a[1] - b[1]) });
      // WHAT LIES BEHIND goes: past what it is told from, and a little.
      const reach = CLASSES[c].reach * KEPT + MORE; for (const v of this.lying.values()) if (v.class === c && !round.has(v.name) && Math.min(Math.hypot(v.x - cx, v.y - cy), Math.hypot(v.x - x, v.y - y)) - v.r > reach) this.go(v); break;
    }
  }
  /** THE NEXT FEW, out of the six lists, each in its order: by how near it is against how far its class is told, and trees before tufts. */
  private wish(): void {
    const names: string[] = [], at = this.classes.map(() => 0), lists = this.classes.map((c) => this.wants.get(c)?.list ?? []); let all = this.wants.size === this.classes.length;
    while (names.length < FEW) { let best = -1, least = 1e9; for (let k = 0; k < lists.length; k += 1) { const l = lists[k]; while (at[k] < l.length && this.here.has(l[at[k]][0])) at[k] += 1; if (at[k] >= l.length) continue; const c = this.classes[k], m = (l[at[k]][1] / CLASSES[c].reach) * ORDER[c][1] + ORDER[c][0]; if (m < least && m < this.limit) { least = m; best = k; } } if (best < 0) break; names.push(lists[best][at[best]][0]); at[best] += 1; all = false; }
    this.lack = !all; this.helpers.wishThings(this.at, Math.round(this.height), names, EACH); // (The sheet's heights are told from a whole metre, `shade.ts`, base.)
  }
  /** The squares of a class round a place of the frame, each with how near its nearest edge is. They are found place by place, so that a cube's edge is nothing special: a net of places closer than any square is narrow, a square's width past the reach; then each is measured by its corners. */
  private round(c: Class, x: number, y: number): Map<string, number> {
    const { level } = CLASSES[c], reach = Math.max(CLASSES[c].reach * WIDER, CLASSES[c].reach + 8), out = new Map<string, number>(), names = new Set<number>(), across = 4 ** level, m = (faceOf(this.unit(x, y)), 1 + ON[0] * ON[0] + ON[1] * ON[1]), narrow = ((2 / across) * RADIUS) / m, step = narrow * 0.62, all = reach + narrow * 0.75, n = Math.ceil(all / step); let last = -1;
    for (let b = -n; b <= n; b += 1) for (let a = -n; a <= n; a += 1) { const u = a * step, v = b * step; if (u * u + v * v > all * all) continue; const f = faceOf(this.unit(x + u, y + v)), i = Math.min(across - 1, Math.floor(((ON[0] + 1) / 2) * across)), j = Math.min(across - 1, Math.floor(((ON[1] + 1) / 2) * across)), key = (f * 262144 + i) * 262144 + j; if (key === last || names.has(key)) continue; last = key; names.add(key); const d = this.off(level, f, i, j, x, y); if (d <= reach) out.set(thingsName(c, f, i, j), d); } return out;
  }
  private readonly corner = new Float64Array(8);
  /** How far a square lies from a place of the frame (0: it is in it). */
  private off(level: number, f: number, i: number, j: number, x: number, y: number): number {
    const w = 2 / 4 ** level, F = FACES[f], P = this.corner, [E, N, U] = this.F; for (let k = 0; k < 4; k += 1) { const a = -1 + (i + (k === 1 || k === 2 ? 1 : 0)) * w, b = -1 + (j + (k > 1 ? 1 : 0)) * w, px = F[0] + a * F[3] + b * F[6], py = F[1] + a * F[4] + b * F[7], pz = F[2] + a * F[5] + b * F[8], d = px * U[0] + py * U[1] + pz * U[2]; P[k * 2] = ((px * E[0] + py * E[1] + pz * E[2]) / d) * RADIUS - x; P[k * 2 + 1] = ((px * N[0] + py * N[1] + pz * N[2]) / d) * RADIUS - y; }
    let least = 1e18, left = 0; for (let k = 0; k < 4; k += 1) { const ax = P[k * 2], ay = P[k * 2 + 1], q = (k + 1) & 3, dx = P[q * 2] - ax, dy = P[q * 2 + 1] - ay, t = Math.min(1, Math.max(0, -(ax * dx + ay * dy) / (dx * dx + dy * dy))), ex = ax + dx * t, ey = ay + dy * t; least = Math.min(least, ex * ex + ey * ey); if (dx * ay - dy * ax < 0) left += 1; } return left === 0 || left === 4 ? 0 : Math.sqrt(least);
  }
  private readonly spot: Three = [0, 0, 0];
  private unit(x: number, y: number): Three { const [e, n, q] = this.F, s = this.spot; for (let c = 0; c < 3; c += 1) s[c] = q[c] + (e[c] * x + n[c] * y) / RADIUS; return s; }

  /** The next little piece of laying down. False: nothing is left. */
  private lay(gl: WebGL2RenderingContext): boolean {
    const d = this.dead.pop(); if (d !== undefined) { this.near.flowed(gl, d[0], d[1]); return true; }
    const s = this.coming[0]; if (s !== undefined) { const n = Math.min(ROWS, s.made.cut.things - s.sent), a = s.things * UNIT; if (n > 0) { this.near.call.begin(gl); this.near.call.rowsLaid(gl, a + s.sent, n, s.made.cut.rows, s.sent * 8); s.sent += n; } else { this.coming.shift(); this.show(gl, s); } return true; }
    const t = this.inbox.shift(); if (t === undefined) return this.roof.go(gl); if (!this.lying.has(t.name)) this.room(t); return true;
  }
  /** A place in the pool; where there is none, what lies farthest beyond what it is told from goes for it. */
  private room(t: Things1): void {
    const c = t.name[1] as Class, units = Math.ceil(t.cut.things / UNIT), nt = t.cut.tiles + 1, np = t.parts.length + 1; let things = 0, tiles = 0, parts = 0; const mid = this.middle(t.name);
    for (;;) { things = units === 0 ? 0 : this.things.take(units); tiles = this.tiles.take(nt); parts = this.parts.take(np); if (things >= 0 && tiles >= 0 && parts >= 0) break; if (units > 0 && things >= 0) this.things.give(things, units); if (tiles >= 0) this.tiles.give(tiles, nt); if (parts >= 0) this.parts.give(parts, np); let far: Lying | null = null, most = this.gladly(mid.x, mid.y, mid.r, c) + 0.05; for (const v of this.lying.values()) { const m = this.gladly(v.x, v.y, v.r, v.class); if (m > most) { most = m; far = v; } } if (far === null) { this.told.refused += 1; this.here.delete(t.name); const w = this.wants.get(c)?.list.find((v) => v[0] === t.name); this.limit = Math.min(this.limit, most - 0.05, w === undefined ? 1e9 : (w[1] / CLASSES[c].reach) * ORDER[c][1] + ORDER[c][0]); /* (by the wish list's own measure too, or the very same one is wished for again) */ return; } this.limit = Math.min(this.limit, most); this.go(far); }
    const s: Lying = { name: t.name, made: t, things, units, tiles, parts, sent: 0, come: 0, row: 0, many: 0, ...mid, class: c, shown: false }; this.lying.set(t.name, s); this.coming.push(s);
  }
  private gladly(x: number, y: number, r: number, c: Class): number { return (Math.max(0, Math.hypot(x - this.from.x, y - this.from.y) - r) / CLASSES[c].reach) * ORDER[c][1] + ORDER[c][0]; }
  private middle(name: string): { x: number; y: number; r: number } { const [l, f, i, j] = name.slice(2).split('/').map(Number), w = 2 / 4 ** l, F = FACES[f], a = -1 + (i + 0.5) * w, b = -1 + (j + 0.5) * w, p = [0, 1, 2].map((c) => F[c] + a * F[3 + c] + b * F[6 + c]) as Three, d = dot(p, this.F[2]), m = 1 + a * a + b * b; return { x: (dot(p, this.F[0]) / d) * RADIUS, y: (dot(p, this.F[1]) / d) * RADIUS, r: (w * RADIUS) / Math.sqrt(m) * 0.6 }; }
  /** Its rows are all on the card: from now on it is asked like all else. */
  private show(gl: WebGL2RenderingContext, s: Lying): void {
    const C = this.cut, c = s.made.cut, a = s.things * UNIT, { parts } = this.near; C.reach.set(c.reach, a); this.stones(s, c); C.box.set(c.box, s.tiles * 6); C.big.set(c.big, s.tiles); for (let t = 0; t <= c.tiles; t += 1) C.from[s.tiles + t] = c.from[t] + a; for (let t = 0; t < c.tiles; t += 1) C.part[s.tiles + t] = c.part[t] + s.parts; this.empty(s.tiles + c.tiles); C.part[s.tiles + c.tiles] = 0; for (let k = 0; k <= s.made.parts.length; k += 1) C.first[s.parts + k] = c.first[k] + s.tiles;
    while (parts.length < s.parts + s.made.parts.length + 1) parts.push(NOTHING); s.made.parts.forEach((p, k) => { p.come = 0.02; parts[s.parts + k] = p; }); this.growing.add(s); C.tiles = this.tiles.top; s.shown = true; if (s.made.water !== undefined) this.flow(gl, s, s.made.water); if (s.made.roof !== null) this.roof.put(s.made.roof, 1); this.told.laid += 1;
    // (What lies in the pool or on the card needn't be kept twice.)
    s.made = { name: s.name, parts: s.made.parts, roof: s.made.roof, cut: { things: c.things, tiles: c.tiles, rows: NONE, reach: NONE, box: NONE, big: NONE, whose: NOBODY, from: NOBODY, part: NOBODY, first: NOBODY } };
  }
  /** Of its stones, where each lies and how wide it is (`Cut.few`): the rows themselves lie on the card alone. */
  private stones(s: Lying, c: Cut): void {
    const { few, fewAt } = this.cut as Required<Cut>, is = (t: number): boolean => s.made.parts[c.part[t]].what === 'stone'; let n = 0; for (let t = 0; t < c.tiles; t += 1) if (is(t)) n += c.from[t + 1] - c.from[t]; if (n === 0) return;
    const F = new Float32Array(n * 4), { rows } = c; let to = 0; for (let t = 0; t < c.tiles; t += 1) { if (!is(t)) continue; few[s.tiles + t] = F; fewAt[s.tiles + t] = to; for (let k = c.from[t] * 8, e = c.from[t + 1] * 8; k < e; k += 8, to += 4) { F[to] = rows[k]; F[to + 1] = rows[k + 1]; F[to + 2] = rows[k + 2]; F[to + 3] = rows[k + 3]; } }
  }
  /** THE CARD WAS LOST, and with it the rows: all of it is let go, and asked for anew. (The water's pool lies here as well, and is sent whole when there is a card again.) */
  lost(): void { for (const s of [...this.lying.values()]) this.go(s); this.dead.length = 0; this.limit = 1e9; this.lack = true; }
  /** Its water into the pool: the rows, and faces from each row of a stretch to the next. Where there is no room the land's own paint stays (the square isn't told as there). */
  private flow(gl: WebGL2RenderingContext, s: Lying, f: Flow): void {
    const w = this.water, n = f.body.length / 70; if (w === null || n === 0) return; const at = this.rows.take(n); if (at < 0) { this.told.refused += 1; s.shown = false; return; } s.row = at; s.many = n; this.flows.set(f.body, at * 70); w.index.fill(0, at * 36, (at + n) * 36);
    for (const p of f.parts) { let i = (at + p[0]) * 36; for (let r = at + p[0], e = r + p[1]; r < e; r += 1) for (let m = 0; m < 6; m += 1) { const a = r * 7 + m; w.index[i++] = a; w.index[i++] = a + 1; w.index[i++] = a + 7; w.index[i++] = a + 1; w.index[i++] = a + 8; w.index[i++] = a + 7; } w.parts.push([at + p[0], ...p.slice(1)]); } w.parts.sort((a, b) => a[0] - b[0]); this.near.flowed(gl, at, n); s.made.water = undefined;
  }
  private go(s: Lying): void {
    if (s.many > 0 && this.water !== null) { this.rows.give(s.row, s.many); const w = this.water; let n = 0; for (const p of w.parts) if (p[0] < s.row || p[0] >= s.row + s.many) w.parts[n++] = p; w.parts.length = n; w.index.fill(0, s.row * 36, (s.row + s.many) * 36); this.dead.push([s.row, s.many]); }
    const { parts } = this.near; if (s.shown) { for (let k = 0; k <= s.made.parts.length; k += 1) parts[s.parts + k] = NOTHING; for (let t = 0; t <= s.made.cut.tiles; t += 1) { this.empty(s.tiles + t); (this.cut.few as (Float32Array | null)[])[s.tiles + t] = null; } } if (s.units > 0) this.things.give(s.things, s.units); this.tiles.give(s.tiles, s.made.cut.tiles + 1); this.parts.give(s.parts, s.made.parts.length + 1); if (s.made.roof !== null && s.shown) this.roof.put(s.made.roof, -1); this.lying.delete(s.name); this.here.delete(s.name); this.growing.delete(s); const k = this.coming.indexOf(s); if (k >= 0) this.coming.splice(k, 1); this.told.gone += 1;
  }
  /** Its places on the card are given back. */
  end(gl: WebGL2RenderingContext): void { this.roof.end(gl); }
  /** (What lies there now, for a check.) */
  names(): string[] { return [...this.lying.values()].filter((s) => s.shown).map((s) => s.name); }
}
/** From so far off the middle of its frame (metres) a new one is begun: farther, floats and the level frame tell heights and ways too roughly. Only from higher up than anything near is told from, so nobody sees it. */
const FRAME = 15_000;
/** WHEREVER ONE COMES DOWN (`round.anywhere`): the near things of the place under one, a new frame where the last lies too far off. `now`: what there is; it is given back unchanged as long as it will do. */
export function landHere(gl: WebGL2RenderingContext, now: Near | null, helpers: LandHelpers | null, eye: Eye): Near | null {
  if (helpers === null || helpers.failed) return now; const re = Math.sqrt(dot(eye.at, eye.at)), up = eye.up ?? re - RADIUS; if (up > FROM * 2) return now;
  const held = now?.held ?? null; if (held !== null) { const d = dot(eye.at, held.at); if (d > 0 && Math.sqrt(Math.max(0, re * re - d * d)) < FRAME) return now; if (up < FROM * 0.5) return now; }
  const next = new Held(helpers, [eye.at[0] / re, eye.at[1] / re, eye.at[2] / re], re - RADIUS - up); if (now !== null) { next.near.takes(now); now.end(gl); } return next.near;
}
const NONE = new Float32Array(0), NOBODY = new Uint32Array(0);
const ON = [0, 0];
/** Which face a unit way goes through, and where on it: into `ON`. */
function faceOf(p: Three): number { let f = 0, top = -1; for (let k = 0; k < 6; k += 1) { const F = FACES[k], d = p[0] * F[0] + p[1] * F[1] + p[2] * F[2]; if (d > top) { top = d; f = k; } } const F = FACES[f]; ON[0] = (p[0] * F[3] + p[1] * F[4] + p[2] * F[5]) / top; ON[1] = (p[0] * F[6] + p[1] * F[7] + p[2] * F[8]) / top; return f; }
