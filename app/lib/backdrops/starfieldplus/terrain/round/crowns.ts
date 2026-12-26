/**
 * OVER THE CROWNS (docs/lanes/over-the-crowns/BRIEF.md): the trees between some 100 m and 2.4 km off, each at the place METRE gave it (`crown-lists.ts`), in a form that goes by how many cells its crown covers (`crown-words.ts`). Nearer the grown trees stand (`near.ts`),
 * farther off the wood is the country's one ink. Which squares are drawn is chosen here, a square at a time; which form a tree has the card says, a tree at a time.
 *
 * THE SUN LOOKS AT THEM TOO: two sheets, one round the eye and a broad one, hold how far the light comes through the crowns. Crowns and ground ask them (`CROWN_SUN`), so each tree throws its shadow on its neighbour. They are made anew where the sun or the trees have changed.
 */
import { FADE } from './crown-sun';
import { CELLS, CROWN_PROGRAMS, FACES_COARSE, FACES_FINE } from './crown-words';
import { EACH, crownsOf, frameAt, squaresRound, type Crowns as Trees, type Frame } from './crown-lists';
import { airWay, airsAt } from './paper-country';
import { RADIUS, dot, type Eye, type Square, type Three } from './squares';
import type { Look, Source } from './round';

/** Metres: so far trees are told one by one; from so high up on none are; so far one goes before the frame is begun anew (floats and a level frame hold that far). */
export const REACH = 2400;
const HIGH = 2600, FRAME = 6000;
/** Room for so many trees, given out in lots. */
const ROOM = 262_144, LOT = 64;
/** Squares laid on the card in a picture, and milliseconds it may take; names asked for at once. */
/** A square of level 8 from its middle to its corner, at the most (metres). */
const SQUARE = ((RADIUS / 65536) * Math.SQRT2);
const LAID = 6, SPEND = 0.5, ASKED = 24;
/** The sun's sheets: samples across, and half of what each covers (metres); and so many trees go into one in a picture (twelve faces each): the last sheet is shown until the new one is whole. */
const SHEET = 2048, WIDE = [620, 2450] as const, SUNNED = 9000;
type Program = { p: WebGLProgram; at: Record<string, WebGLUniformLocation | null> };
type Lying = Trees & { name: string; at: number; lots: number };
type SunWay = { x: number; y: number; z: number; u: Three; v: Three; w: Three; su: number; sv: number; deep: number; layer: number };
type Card = { gl: WebGL2RenderingContext; P: Record<string, Program>; rows: WebGLBuffer; all: WebGLVertexArrayObject; map: WebGLTexture; frame: WebGLFramebuffer };

export class Crowns {
  readonly told = { trees: 0, faces: 0, draws: 0, squares: 0, lacks: 0, sun: 0, ms: 0 };
  /** What of it is drawn at all (to measure one by one). */
  shows = { coarse: true, clumps: true, sun: true };
  private card: Card | null = null;
  private F: Frame | null = null;
  private readonly here = new Map<string, Lying>();
  private free: [number, number][] = [[0, ROOM / LOT]];
  private wants: ReturnType<typeof squaresRound> = [];
  private from: [number, number] = [1e9, 1e9];
  /** So far out (metres along the ground) every square lies there that is wanted; it grows evenly and falls back at once (`knownAt`). */
  private known = 0;
  private ways: (SunWay | null)[] = [null, null];
  private sunWas: (Three | null)[] = [null, null];
  /** A sheet that is being made: which, and the squares that are still to go into it. */
  private job: { k: number; way: SunWay; left: Lying[] } | null = null;
  /** By how many changes of the trees each sheet is behind. */
  private changes = 0;
  private readonly had = [-1, -1];
  /** The eye in the frame, and which ways east, north and up are there. */
  private E: Three = [0, 0, 0];
  private readonly A: [Three, Three, Three] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  private readonly out: { from: number; n: number; /** The first so many may be clumps; from there on some may be coarse. */ clumps: number; coarse: number; /** The coarse ones have an underside. */ whole: boolean }[] = [];
  on = false;

  lost(): void { this.card = null; this.known = 0; this.here.clear(); this.free = [[0, ROOM / LOT]]; this.from = [1e9, 1e9]; this.changes += 1; this.job = null; this.ways = [null, null]; this.on = false; }
  private start(gl: WebGL2RenderingContext): Card {
    if (this.card !== null && this.card.gl === gl) return this.card; if (this.card !== null) this.lost(); const P: Card['P'] = {};
    for (const [name, [v, f]] of Object.entries(CROWN_PROGRAMS)) {
      const p = gl.createProgram() as WebGLProgram; for (const [k, t] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) { const s = gl.createShader(k) as WebGLShader; gl.shaderSource(s, t); gl.compileShader(s); gl.attachShader(p, s); } gl.linkProgram(p);
      if (gl.getProgramParameter(p, gl.LINK_STATUS) !== true && !gl.isContextLost()) throw new Error(`${name}: ${gl.getProgramInfoLog(p)} ${(gl.getAttachedShaders(p) ?? []).map((s) => gl.getShaderInfoLog(s)).join(' ')}`);
      const at: Program['at'] = {}; for (let k = 0, n = (gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) as number) || 0; k < n; k += 1) { const u = gl.getActiveUniform(p, k); if (u !== null) at[u.name.replace('[0]', '')] = gl.getUniformLocation(p, u.name); } P[name] = { p, at };
    }
    const rows = gl.createBuffer() as WebGLBuffer, all = gl.createVertexArray() as WebGLVertexArrayObject; gl.bindVertexArray(all); gl.bindBuffer(gl.ARRAY_BUFFER, rows); gl.bufferData(gl.ARRAY_BUFFER, ROOM * EACH * 4, gl.DYNAMIC_DRAW); for (const k of [0, 1]) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 4, gl.FLOAT, false, EACH * 4, k * 16); gl.vertexAttribDivisor(k, 1); } gl.bindVertexArray(null);
    gl.activeTexture(gl.TEXTURE4); const map = gl.createTexture() as WebGLTexture, T = gl.TEXTURE_2D_ARRAY; gl.bindTexture(T, map); gl.texStorage3D(T, 1, gl.DEPTH_COMPONENT24, SHEET, SHEET, WIDE.length * 2); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]] as const) gl.texParameteri(T, k, v); gl.bindTexture(T, null); gl.activeTexture(gl.TEXTURE0);
    return (this.card = { gl, P, rows, all, map, frame: gl.createFramebuffer() as WebGLFramebuffer });
  }
  private take(n: number): number { for (let k = 0; k < this.free.length; k += 1) { const f = this.free[k]; if (f[1] < n) continue; const at = f[0]; f[0] += n; f[1] -= n; if (f[1] === 0) this.free.splice(k, 1); return at; } return -1; }
  private give(at: number, n: number): void { let k = 0; while (k < this.free.length && this.free[k][0] < at) k += 1; this.free.splice(k, 0, [at, n]); const next = this.free[k + 1], was = this.free[k - 1]; if (next !== undefined && at + n === next[0]) { this.free[k][1] += next[1]; this.free.splice(k + 1, 1); } if (was !== undefined && was[0] + was[1] === at) { was[1] += this.free[k][1]; this.free.splice(k, 1); } }

  /** The eye in the frame, and the frame's ways there (`things-held.ts`, stand): so what stands miles from the frame's middle stands upright too. */
  private stand(eye: Eye): void {
    const F = this.F as Frame, p = eye.at, re = Math.sqrt(dot(p, p)), d = dot(p, F[2]), [e, n, u] = this.A; for (let c = 0; c < 3; c += 1) u[c] = p[c] / re; const s = dot(F[0], u); for (let c = 0; c < 3; c += 1) e[c] = F[0][c] - u[c] * s; const l = Math.sqrt(dot(e, e)); for (let c = 0; c < 3; c += 1) e[c] /= l;
    n[0] = u[1] * e[2] - u[2] * e[1]; n[1] = u[2] * e[0] - u[0] * e[2]; n[2] = u[0] * e[1] - u[1] * e[0]; this.E = [(dot(p, F[0]) / d) * RADIUS, (dot(p, F[1]) / d) * RADIUS, re - RADIUS];
  }
  /** One picture's share before anything is drawn: which trees are there, and the sun's sheets. `whole`: all of it now (a still). */
  prepare(gl: WebGL2RenderingContext, eye: Eye, look: Look, land: Source, whole = false): void {
    const began = performance.now(), re = Math.sqrt(dot(eye.at, eye.at)), up = eye.up ?? 0; this.on = false; this.told.sun = 0; if (up > HIGH || gl.isContextLost()) return; const c = this.start(gl);
    if (this.F === null || dot(eye.at, this.F[2]) / re < 1 - 0.5 * (FRAME / RADIUS) ** 2) { this.F = frameAt([eye.at[0] / re, eye.at[1] / re, eye.at[2] / re]); this.job = null; this.ways = [null, null]; this.here.clear(); this.free = [[0, ROOM / LOT]]; this.from = [1e9, 1e9]; }
    this.stand(eye); const [x, y] = this.E;
    if (Math.hypot(x - this.from[0], y - this.from[1]) > 60) { this.from = [x, y]; this.wants = squaresRound(this.F, x, y, REACH); for (const s of this.here.values()) if (Math.hypot(s.x - x, s.y - y) - s.r > REACH * 1.15) this.leave(s); }
    gl.bindBuffer(gl.ARRAY_BUFFER, c.rows); const ask: string[] = []; let laid = 0; for (const w of this.wants) { if (this.here.has(w.name)) continue; if (!whole && (laid >= LAID || (laid > 0 && performance.now() - began > SPEND))) break; const S = land.get(8, w.f, w.i, w.j); if (S === null || S.stands === undefined) { if (ask.length < ASKED) ask.push(w.name); continue; } this.lay(gl, w.name, S); laid += 1; } gl.bindBuffer(gl.ARRAY_BUFFER, null);
    this.told.lacks = ask.length; if (ask.length > 0) land.ask(ask); this.told.squares = this.here.size; if (this.here.size === 0) { this.known = 0; return; }
    { const lack = this.wants.find((w) => !this.here.has(w.name)), to = lack === undefined ? 4 * REACH : Math.max(1, lack.far - SQUARE); this.known = whole || to < this.known ? to : this.known + (to - this.known) * 0.06; } this.on = true; if (this.shows.sun) this.sun(c, look, whole); this.told.ms = performance.now() - began;
  }
  private lay(gl: WebGL2RenderingContext, name: string, S: Square): void { this.put(gl, name, crownsOf(S, this.F as Frame)); }
  private put(gl: WebGL2RenderingContext, name: string, t: Trees): void { const lots = Math.ceil(t.n / LOT), at = lots === 0 ? 0 : this.take(lots); if (at < 0) return; if (t.n > 0) { gl.bufferSubData(gl.ARRAY_BUFFER, at * LOT * EACH * 4, t.rows); this.changes += 1; } this.here.set(name, { ...t, rows: NONE, name, at, lots }); }
  private leave(s: Lying): void { this.here.delete(s.name); if (s.lots > 0) this.give(s.at, s.lots); }

  /* ---- The sun's sheets. */
  private sun(c: Card, look: Look, whole: boolean): void {
    const to: Three = [dot(look.sun, this.A[0]), dot(look.sun, this.A[1]), dot(look.sun, this.A[2])], [x, y] = this.E; if (to[2] <= 0.02) { this.ways = [null, null]; this.job = null; return; } let left = whole ? 1e9 : SUNNED;
    for (let k = 0; k < WIDE.length && left > 0; k += 1) {
      if (this.job === null) {
        const was = this.ways[k], half = WIDE[k], sun = this.sunWas[k]; if (was !== null && sun !== null && dot(to, sun) > 0.999998 && this.had[k] === this.changes && Math.hypot(was.x - x, was.y - y) < half * 0.12) continue;
        // East and west across the sun's way, and up along it: from low down the sheet is as much flatter.
        const h = Math.hypot(to[0], to[1]) || 1e-6, u: Three = [-to[1] / h, to[0] / h, 0], v: Three = [(-to[0] * to[2]) / h, (-to[1] * to[2]) / h, h], in_: Lying[] = []; let lo = 1e9, hi = -1e9; for (const q of this.here.values()) { if (q.n === 0) continue; const d = Math.hypot(q.x - x, q.y - y) - q.r; if (d < half) { lo = Math.min(lo, q.lo); hi = Math.max(hi, q.hi); } if (d < half * 1.42) in_.push(q); } this.had[k] = this.changes; this.sunWas[k] = to; if (hi < lo) { this.ways[k] = null; continue; }
        this.job = { k, left: in_, way: { x, y, z: (lo + hi) / 2, u, v, w: to, su: half, sv: Math.min(half, half * to[2] + ((hi - lo) / 2) * h + 10), deep: half * h + (hi - lo) + 50, layer: was === null ? k * 2 : was.layer ^ 1 } }; this.into_(c, this.job.way, true);
      } else if (this.job.k !== k) continue; else this.into_(c, this.job.way, false);
      left = this.fill(c, this.job, left);
    }
    c.gl.bindVertexArray(null);
  }
  private into_(c: Card, way: SunWay, empty: boolean): void {
    const { gl } = c, { p, at } = c.P.sun; gl.bindFramebuffer(gl.FRAMEBUFFER, c.frame); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, c.map, 0, way.layer); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.viewport(0, 0, SHEET, SHEET); gl.depthMask(true); if (empty) { gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); } gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
    // (Told from the sheet's own middle, wherever the eye has gone since it was begun.)
    gl.useProgram(p); gl.uniform3f(at.uFrom, way.x, way.y, way.z); const put = (n: string, a: Three, one: number): void => gl.uniform4f(at[n], a[0] * one, a[1] * one, a[2] * one, 0); put('uSu', way.u, 1 / way.su); put('uSv', way.v, 1 / way.sv); put('uSw', way.w, -1 / way.deep);
  }
  /** So many trees more into the sheet that is being made; when all are in it is the one that is asked. */
  private fill(c: Card, j: NonNullable<Crowns['job']>, most: number): number {
    const { gl } = c; let left = most; gl.bindVertexArray(c.all); gl.bindBuffer(gl.ARRAY_BUFFER, c.rows); for (let q = j.left.pop(); q !== undefined; q = left > 0 ? j.left.pop() : undefined) { if (this.here.get(q.name) !== q) continue; this.row(gl, q.at * LOT); gl.drawArraysInstanced(gl.TRIANGLES, 0, FACES_COARSE * 3, q.n); left -= q.n; this.told.sun += q.n; }
    if (j.left.length === 0) { this.ways[j.k] = j.way; this.job = null; } return left;
  }
  private row(gl: WebGL2RenderingContext, first: number): void { gl.vertexAttribPointer(0, 4, gl.FLOAT, false, EACH * 4, first * EACH * 4); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, EACH * 4, first * EACH * 4 + 16); }
  /** For whoever asks the sheets (`CROWN_SUN`), places told from the eye in the ball's ways. The sheet's unit is 4, or `unit`; `from`: only farther off than that. */
  tell(gl: WebGL2RenderingContext, at: Program['at'], unit = 4, from = 1): void {
    if (!at.uCrownMap) return; const c = this.card, U = new Float32Array(8), V = new Float32Array(8), W = new Float32Array(8); let some = false; gl.uniform1i(at.uCrownMap, unit);
    this.ways.forEach((w, k) => { U[k * 4 + 3] = 9; if (w === null) return; some = true; const d: Three = [w.x - this.E[0], w.y - this.E[1], w.z - this.E[2]], put = (o: Float32Array, a: Three, one: number): void => { for (let q = 0; q < 3; q += 1) o[k * 4 + q] = (this.A[0][q] * a[0] + this.A[1][q] * a[1] + this.A[2][q] * a[2]) * one; o[k * 4 + 3] = 0.5 - dot(a, d) * one; }; put(U, w.u, 0.5 / w.su); put(V, w.v, 0.5 / w.sv); put(W, w.w, -0.5 / w.deep); });
    gl.uniform1f(at.uCrownKnown, this.known);
    const on = this.on && some && c !== null && c.gl === gl; gl.uniform1f(at.uCrownOn, on ? Math.max(1, from) : 0); gl.uniform4fv(at.uCrownU, U); gl.uniform4fv(at.uCrownV, V); gl.uniform4fv(at.uCrownW, W); gl.uniform2f(at.uCrownLayer, this.ways[0]?.layer ?? 0, this.ways[1]?.layer ?? 0); if (on) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D_ARRAY, c.map); gl.activeTexture(gl.TEXTURE0); }
  }

  /** THE WEATHER BETWEEN (`clouds.ts`): the same words with a cloud's shade in them, once they are translated; null: none is there. */
  under: { crown(gl: WebGL2RenderingContext, kind: 'crown' | 'clump'): Program | undefined; shades(gl: WebGL2RenderingContext, at: Program['at'], eye: Eye): void } | null = null;
  /** The crowns over the land, into the same picture and depth. `swap`: metres along the ground within which the grown trees stand; `shade`: tells a program what the land shades. */
  draw(gl: WebGL2RenderingContext, eye: Eye, look: Look, swap: number, shade: (at: Program['at']) => void): void {
    const c = this.card; this.told.trees = this.told.faces = this.told.draws = 0; if (!this.on || c === null || c.gl !== gl) return; const [ex, ey, ez] = this.E, px = 1 / eye.cell, out = this.out; let n = 0;
    const R = this.into(eye.right), D = this.into(eye.down), H = this.into(eye.ahead), hw = (eye.w / 2 + 2) * eye.cell, hh = (eye.h / 2 + 2) * eye.cell, sides = [0, 1, 2, 3].map((k) => { const o = k < 2 ? R : D, s = k & 1 ? 1 : -1, w = k < 2 ? hw : hh, l = Math.hypot(1, w); return [0, 1, 2].map((q) => (H[q] * w + s * o[q]) / l) as Three; });
    for (const q of this.here.values()) {
      if (q.n === 0) continue; const x = q.x - ex, y = q.y - ey, flat = Math.hypot(x, y), z = (q.lo + q.hi) / 2 - ez - (flat * flat) / (2 * RADIUS), tall = (q.hi - q.lo) / 2, r = Math.hypot(q.r, tall); if (flat + q.r < swap || sides.some((s) => s[0] * x + s[1] * y + s[2] * z < -r)) continue;
      const near = Math.max(1, Math.hypot(Math.max(0, flat - q.r), Math.max(0, Math.abs(z) - tall))), far = Math.hypot(flat, z) + r; if (near * eye.cell > FADE.none) continue;
      const o = (out[n] ??= { whole: true, from: 0, n: 0, coarse: 0, clumps: 0 }); o.from = q.at * LOT; o.n = q.n; o.clumps = wider(q.wides, (CELLS.clumps * (1 - CELLS.own) * near) / (2 * px)); o.coarse = wider(q.wides, (CELLS.clumps * (1 + CELLS.own) * far) / (2 * px)); o.whole = 2 * (q.wides[Math.min(o.coarse, q.n - 1)] ?? 0) * px > CELLS.half * near; n += 1; this.told.trees += q.n;
    }
    if (n === 0) return; gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(c.all); gl.bindBuffer(gl.ARRAY_BUFFER, c.rows);
    for (const kind of ['clump', 'crown'] as const) { // (The nearer form first: what it hides needn't be worked out.)
      if (!(kind === 'clump' ? this.shows.clumps : this.shows.coarse)) continue; const clouded = this.under?.crown(gl, kind), { p, at } = clouded ?? c.P[kind], faces = kind === 'clump' ? FACES_FINE : FACES_COARSE; gl.useProgram(p); shade(at); this.tell(gl, at); if (clouded !== undefined) { gl.uniform3fv(at.uSun, look.sun); this.under?.shades(gl, at, eye); } const A = 2 / Math.log2(2e8 / 0.04), f3 = (u: string, v: ArrayLike<number>): void => gl.uniform3f(at[u], v[0], v[1], v[2]);
      f3('uE', this.A[0]); f3('uN', this.A[1]); f3('uU', this.A[2]); f3('uUp', this.A[2]); f3('uFrom', this.E); f3('uRight', eye.right); f3('uDown', eye.down); f3('uAhead', eye.ahead); f3('uSunTo', look.sun); f3('uSunInk', look.sunInk); f3('uSkyInk', look.skyInk); f3('uThere', look.there); f3('uRound', look.round); gl.uniform3f(at.uGrass, look.matters[15], look.matters[16], look.matters[17]);
      gl.uniform4f(at.uLens, 2 / (eye.w * eye.cell), 2 / (eye.h * eye.cell), A, -1 - A * Math.log2(0.04)); gl.uniform1f(at.uPx, px); gl.uniform2f(at.uSwap, swap, 0); gl.uniform1f(at.uHigh, ez); gl.uniform1f(at.uUnder, Math.min(1, Math.max(0, 1 - ((eye.up ?? 0) - 3) / 9))); gl.uniform1f(at.uAirWay, airWay(eye.up ?? 0)); gl.uniform1f(at.uAirs, airsAt(eye.up ?? 0)); gl.uniform4fv(at.uAirClean, look.air.uAirClean); gl.uniform4fv(at.uAirLow, look.air.uAirLow); gl.uniform2fv(at.uAirBend, look.air.uAirBend);
      for (let k = 0; k < n; k += 1) { const o = out[k]; if (kind === 'clump' ? o.clumps === 0 : o.coarse >= o.n) continue; const a = kind === 'clump' ? 0 : o.coarse, m = kind === 'clump' ? o.clumps : o.n - o.coarse, f = kind === 'crown' && !o.whole ? faces / 2 : faces; if (kind === 'crown') gl.uniform1f(at.uWhole, o.whole ? 1 : 0); this.row(gl, o.from + a); gl.drawArraysInstanced(gl.TRIANGLES, 0, f * 3, m); this.told.draws += 1; this.told.faces += f * m; }
    }
    gl.bindVertexArray(null); gl.disable(gl.BLEND); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D_ARRAY, null); gl.activeTexture(gl.TEXTURE0);
  }
  private into(v: Three): Three { return [dot(v, this.A[0]), dot(v, this.A[1]), dot(v, this.A[2])]; }
  /** (For a check: every tree that lies there, as it lies.) */
  lying(): { name: string; at: number; n: number }[] { return [...this.here.values()].map((s) => ({ name: s.name, at: s.at * LOT, n: s.n })); }
}
const NONE = new Float32Array(0);
/** How many are wider than that (they lie by width, the widest first). */
function wider(a: Float32Array, than: number): number { let lo = 0, hi = a.length; while (lo < hi) { const m = (lo + hi) >> 1; if (a[m] > than) lo = m + 1; else hi = m; } return lo; }
