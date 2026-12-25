/**
 * ROUND GROUND: what stands and lies on the land close by. It is given rows of numbers, a square at a time (the valley's own lists, `Temp/valley/page/lists.cjs`: eight to a stone, a tuft, a branch, a leaf), and draws of them what
 * can be told from where one stands: each comes in by its own number, small, at its own moment, so nothing appears at once. The valley's rungs say how much; here one number, `fine`, goes evenly between them, and it gives way
 * whenever the faces of a picture would pass their budget.
 */
import { BALL, BLADES, NEAR_PROGRAMS } from './near-words';
import { RADIUS, dot, type Eye, type Three } from './squares';
import type { Look } from './round';

export type Part = { what: 'stone' | 'tuft' | 'wood' | 'leaf'; x: number; y: number; size: number; from: number; n: number; /** The lowest and highest of it. */ lo: number; hi: number; /** The widest stone. */ most?: number; rank?: number; thin?: number; thick?: number[] };
/** `at`: the place (a unit way) whose east, north and up the rows are told in; heights over the sea. `body`: eight numbers a thing, as floats. */
/** `water`: running water's face, ten numbers a corner, seven corners across at each step (`lists.cjs` water); its stretches: first corner, steps, and the box round it. `reach`: how far round the place it goes. */
export type Things = { at: Three; parts: Part[]; body: ArrayBuffer; water?: { body: ArrayBuffer; parts: number[][]; reach: number; level: number } };
/** The valley's third rung, the middle one, at `fine` 1 (`Temp/valley/page/page.cjs`, RUNGS); its first is near 2, its last near 0.4. */
const RUNG = { ball: 9, stones: 260_000, full: 9, last: 150, blades: 0.62, leaf: 6 };
export const NEAR_BUDGET = { faces: 1_600_000, shade: 500_000 };
const TWIGS = [0.12, 0.06, 0.03, 0.015, 0.0075], SHADE = 1024, WIDE = 38, EVERY = 8;
type Program = { p: WebGLProgram; at: Record<string, WebGLUniformLocation | null> };
type Lot = { part: Part; far: number; n: number; mesh: number; thin: boolean; blades: number; from: number };
export type NearTold = { faces: number; shade: number; draws: number; fine: number; drewShade: boolean; by: Record<string, number> };

export class Near {
  readonly told: NearTold = { faces: 0, shade: 0, draws: 0, fine: 1, drewShade: false, by: {} };
  /** How much is told: 1 the valley's middle rung. */
  most = 1;
  budget = { ...NEAR_BUDGET };
  /** What is drawn at all, and whether it throws shadows (to measure one by one). */
  shows: Record<Part['what'], boolean> = { stone: true, tuft: true, wood: true, leaf: true };
  shadows = true;
  /** ...and how much of that just now (it comes back a hundredth a picture; a bench may set it outright). */
  fine = 0.8;
  private card: { gl: WebGL2RenderingContext; P: Record<string, Program>; rows: WebGLBuffer; stones: WebGLVertexArrayObject; blades: WebGLVertexArrayObject; plain: WebGLVertexArrayObject; face: WebGLVertexArrayObject; faces: WebGLBuffer | null; shade: WebGLTexture; frame: WebGLFramebuffer } | null = null;
  private frame = 0;
  private shadeAt = '';
  private drawnAt = -99;
  /** The sun's square: its middle and three ways, in the place's own frame; and the same ways on the ball for the land. */
  readonly sun = { middle: [0, 0, 0] as Three, su: [1, 0, 0] as Three, sv: [0, 1, 0] as Three, to: [0, 0, 1] as Three, one: 0 };
  private readonly F: readonly [Three, Three, Three];
  constructor(readonly things: Things) {
    const q = things.at, l = Math.hypot(q[0], q[2]), e: Three = [q[2] / l, 0, -q[0] / l];
    this.F = [e, [q[1] * e[2], q[2] * e[0] - q[0] * e[2], -q[1] * e[0]], q];
  }
  lost(): void { this.card = null; this.shadeAt = ''; }
  private into = (v: Three): Three => [dot(v, this.F[0]), dot(v, this.F[1]), dot(v, this.F[2])];
  private outOf = (v: Three): Three => [0, 1, 2].map((c) => v[0] * this.F[0][c] + v[1] * this.F[1][c] + v[2] * this.F[2][c]) as Three;

  private start(gl: WebGL2RenderingContext): NonNullable<Near['card']> {
    if (this.card !== null && this.card.gl === gl) return this.card;
    const P: Record<string, Program> = {};
    for (const [name, [v, f]] of Object.entries(NEAR_PROGRAMS)) {
      const p = gl.createProgram() as WebGLProgram; for (const [kind, text] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) { const s = gl.createShader(kind) as WebGLShader; gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(p, s); }
      gl.linkProgram(p); if (gl.getProgramParameter(p, gl.LINK_STATUS) !== true && !gl.isContextLost()) throw new Error(`${name}: ${gl.getProgramInfoLog(p)} ${(gl.getAttachedShaders(p) ?? []).map((s) => gl.getShaderInfoLog(s)).join(' ')}`);
      const at: Program['at'] = {}; for (let k = 0, n = (gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) as number) || 0; k < n; k += 1) { const u = gl.getActiveUniform(p, k); if (u !== null) at[u.name.replace('[0]', '')] = gl.getUniformLocation(p, u.name); }
      P[name] = { p, at };
    }
    const buffer = (target: number, data: ArrayBuffer | ArrayBufferView): WebGLBuffer => { const b = gl.createBuffer() as WebGLBuffer; gl.bindBuffer(target, b); gl.bufferData(target, data as ArrayBuffer, gl.STATIC_DRAW); return b; }, vao = (f: () => void): WebGLVertexArrayObject => { const v = gl.createVertexArray() as WebGLVertexArrayObject; gl.bindVertexArray(v); f(); gl.bindVertexArray(null); return v; };
    const rows = buffer(gl.ARRAY_BUFFER, this.things.body), each = (): void => { gl.bindBuffer(gl.ARRAY_BUFFER, rows); for (const k of [1, 2]) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 4, gl.FLOAT, false, 32, (k - 1) * 16); gl.vertexAttribDivisor(k, 1); } };
    const stones = vao(() => { buffer(gl.ARRAY_BUFFER, BALL.corners); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 12, 0); each(); buffer(gl.ELEMENT_ARRAY_BUFFER, BALL.index); }), blades = vao(() => { each(); buffer(gl.ELEMENT_ARRAY_BUFFER, BLADES.index); }), plain = vao(each); let faces: WebGLBuffer | null = null; const face = vao(() => { if (this.things.water === undefined) return; faces = buffer(gl.ARRAY_BUFFER, this.things.water.body); for (const [k, n, from] of [[0, 4, 0], [1, 4, 16], [2, 2, 32]]) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, n, gl.FLOAT, false, 40, from); } const { parts } = this.things.water, I = new Uint32Array(parts.reduce((n, p) => n + p[1] * 36, 0)); let i = 0; for (const [first, steps] of parts) for (let q = 0; q < steps; q += 1) for (let m = 0; m < 6; m += 1) { const a = first + q * 7 + m; for (const v of [a, a + 1, a + 7, a + 1, a + 8, a + 7]) I[i++] = v; } buffer(gl.ELEMENT_ARRAY_BUFFER, I); });
    const shade = gl.createTexture() as WebGLTexture; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, shade); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SHADE, SHADE); for (const [k, v] of [[gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const frame = gl.createFramebuffer() as WebGLFramebuffer; gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shade, 0);
    this.shadeAt = ''; this.drawnAt = -99; return (this.card = { gl, P, rows, stones, blades, plain, face, faces, shade, frame });
  }

  /** How many faces this picture's near things are, as they were picked. */
  costs = 0;
  private lots: Lot[] = [];
  /** What of all there is can be told from there, and how many faces it is. */
  private pick(at: Three, planes: readonly Three[], px: number, fine: number, out: Lot[]): number {
    out.length = 0; const full_: Lot[] = [], last = RUNG.last * Math.min(1.35, 0.5 + 0.5 * fine), full = RUNG.full * fine, leaf = RUNG.leaf / (fine * fine), swap = Math.sqrt((0.15 * 0.15 * px * px * 1.3 * 16) / leaf); let faces = 0;
    for (const p of this.things.parts) {
      if (!this.shows[p.what]) continue;
      const x = Math.max(p.x - at[0], 0, at[0] - p.x - p.size), y = Math.max(p.y - at[1], 0, at[1] - p.y - p.size), z = Math.max(p.lo - at[2], 0, at[2] - p.hi), far = Math.max(0.3, Math.sqrt(x * x + y * y + z * z));
      if (p.what === 'stone') { if ((p.most as number) * px * fine < 0.62 * far) continue; } else if (p.what === 'tuft') { if (far > last || full * 1.6 * 2 ** ((p.rank as number) + 1) < far) continue; } else if (p.thin === 1 ? Math.hypot(Math.max(Math.abs(p.x - at[0]), Math.abs(p.x + p.size - at[0])), Math.max(Math.abs(p.y - at[1]), Math.abs(p.y + p.size - at[1]))) < swap : Math.hypot(x, y) > swap) continue;
      if (planes.some((n) => (n[0] > 0 ? p.x + p.size + 1 - at[0] : p.x - 1 - at[0]) * n[0] + (n[1] > 0 ? p.y + p.size + 1 - at[1] : p.y - 1 - at[1]) * n[1] + (n[2] > 0 ? p.hi + 1 - at[2] : p.lo - 1 - at[2]) * n[2] < 0)) continue;
      const lot: Lot = { part: p, far, n: p.n, mesh: 0, thin: false, blades: 1, from: 0 };
      if (p.what === 'stone') { const cells = ((p.most as number) * px) / far; if (cells >= RUNG.ball) { lot.mesh = cells < 22 ? 1 : cells < 70 ? 2 : 3; lot.blades = cells; full_.push(lot); } if (((p.most as number) * 0.4 * px) / (far + p.size * 1.42) < RUNG.ball) { lot.thin = true; faces += 2 * p.n; } }
      else if (p.what === 'tuft') { lot.blades = Math.min(1, (far < 9 ? 1 : far < 24 ? 0.62 : 0.4) * RUNG.blades * Math.min(1.6, fine)); lot.thin = far > 3 * fine; faces += Math.max(3, Math.round(13 * lot.blades)) * (lot.thin ? 1 : 3) * p.n; }
      else if (p.what === 'wood') { const least = (0.16 * far) / px / 2; let w = 0; while (w < 5 && TWIGS[w] > least) w += 1; lot.n = w >= 5 ? p.n : (p.thick as number[])[w]; faces += 2 * lot.n; }
      else { const u = Math.min(1, (0.15 * 0.15 * px * px) / (far * far) / leaf); lot.n = Math.min(p.n, Math.ceil(p.n * Math.min(1, u * 1.3 * (p.thin === 1 ? 16 : 1)) + 1)); lot.mesh = far < 13 ? 3 : 1; faces += 2 * lot.mesh * lot.n; }
      if (lot.n > 0) out.push(lot);
    }
    // (The stones share so many faces: the largest in the picture take theirs first, the rest get a coarser ball.)
    full_.sort((a, b) => b.blades - a.blades); let left = RUNG.stones * fine;
    for (const l of full_) { while (l.mesh > 1 && l.n * BALL.faces[l.mesh - 1] > left * 0.6) l.mesh -= 1; if (l.n * 20 > left) { l.mesh = 0; if (!l.thin) { l.thin = true; faces += 2 * l.n; } continue; } const f = l.n * BALL.faces[l.mesh - 1]; left -= f; faces += f; }
    return faces;
  }
  private use(gl: WebGL2RenderingContext, name: string, eye: Eye, look: Look, light: number): Program {
    const o = (this.card as NonNullable<Near['card']>).P[name], { at } = o, E = this.eyeHere, px = 1 / eye.cell, S = this.sun, A = 2 / Math.log2(2e8 / 0.04), lens = [2 / (eye.w * eye.cell), 2 / (eye.h * eye.cell), A, -1 - A * Math.log2(0.04)];
    gl.useProgram(o.p); const f3 = (n: string, v: ArrayLike<number>): void => { if (at[n]) gl.uniform3f(at[n], v[0], v[1], v[2]); };
    f3('uTile', [-E[0], -E[1], -E[2]]); f3('uRight', this.into(eye.right)); f3('uDown', this.into(eye.down)); f3('uAhead', this.into(eye.ahead)); f3('uSun', S.to); f3('uSU', S.su); f3('uSV', S.sv); gl.uniform4f(at.uLens, lens[0], lens[1], lens[2], lens[3]); gl.uniform4f(at.uS, ...(this.fromEye()), S.one); gl.uniform2f(at.uPx, px, SHADE / 2); gl.uniform1f(at.uLight, light); gl.uniform1f(at.uTell, Math.min(1.5, this.fine)); gl.uniform1f(at.uHigh, E[2]);
    gl.uniform4fv(at.uAirClean, look.air.uAirClean); gl.uniform4fv(at.uAirLow, look.air.uAirLow); gl.uniform2fv(at.uAirBend, look.air.uAirBend);
    if (light === 0) { f3('uSunInk', look.sunInk); f3('uSkyInk', look.skyInk); f3('uThere', look.there); f3('uRound', look.round); gl.uniform3fv(at.uInk, look.matters); gl.uniform1i(at.uShade, 4); }
    gl.uniform2f(at.uFull, RUNG.full * this.fine, RUNG.last * Math.min(1.35, 0.5 + 0.5 * this.fine)); gl.uniform1f(at.uLeaf, RUNG.leaf / (this.fine * this.fine)); gl.uniform1f(at.uWind, this.wind); gl.uniform1f(at.uTime, this.time); return o;
  }
  /** Seconds, for what moves (water; blades and leaves by `wind`, 0 to 1). */
  time = 0; wind = 0;
  /** Where the water has a face of its own: for the land's program, which then paints none there. */
  face(eye: Eye): [number, number, number, number] | null { const w = this.things.water; if (w === undefined || this.card === null) return null; const r = RADIUS + w.level; return [this.things.at[0] * r - eye.at[0], this.things.at[1] * r - eye.at[1], this.things.at[2] * r - eye.at[2], w.reach]; }
  wets(eye: Eye): boolean { const f = this.face(eye); return f !== null && Math.hypot(f[0], f[1], f[2]) < f[3] + 500; }
  /** ...drawn over the picture so far, `under` (its cells, its depth). */
  water(gl: WebGL2RenderingContext, eye: Eye, look: Look, under: readonly WebGLTexture[]): void {
    const c = this.card, w = this.things.water; if (c === null || w === undefined || c.faces === null) return; const o = this.use(gl, 'water', eye, look, 0), E = this.eyeHere;
    under.forEach((t, k) => { gl.activeTexture(gl.TEXTURE5 + k); gl.bindTexture(gl.TEXTURE_2D, t); }); gl.uniform1i(o.at.uUnder, 5); gl.uniform1i(o.at.uDepth, 6); gl.uniform2f(o.at.uSize, eye.w, eye.h); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, c.shade); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.bindVertexArray(c.face);
    // (One call for all that lie one after another and are in sight, a few out of sight between them going along.)
    const run = (from: number, to: number): void => { const n = (to - from) * 12; if (n <= 0) return; gl.drawElements(gl.TRIANGLES, n * 3, gl.UNSIGNED_INT, from * 144); this.told.faces += n; this.told.draws += 1; this.told.by.water = (this.told.by.water ?? 0) + n; }; let from = 0, to = 0, k = 0;
    for (const [, steps, lx, ly, lz, hx, hy, hz] of w.parts) { const at = k; k += steps; const x = Math.max(lx - E[0], 0, E[0] - hx), y = Math.max(ly - E[1], 0, E[1] - hy); if (Math.hypot(x, y, Math.max(0, E[2] - w.level - 30)) > 500 || this.planes.some((n) => (n[0] > 0 ? hx + 3 - E[0] : lx - 3 - E[0]) * n[0] + (n[1] > 0 ? hy + 3 - E[1] : ly - 3 - E[1]) * n[1] + (n[2] > 0 ? hz + 1 - E[2] : lz - 1 - E[2]) * n[2] < 0)) continue; if (at - to > 40) { run(from, to); from = at; } to = k; }
    run(from, to);
    gl.bindVertexArray(null); under.forEach((_, k) => { gl.activeTexture(gl.TEXTURE5 + k); gl.bindTexture(gl.TEXTURE_2D, null); });
  }
  private eyeHere: Three = [0, 0, 0];
  private planes: Three[] = [];
  private fromEye = (): Three => [0, 1, 2].map((c) => dot([this.sun.su, this.sun.sv, this.sun.to][c], this.sun.middle) - dot([this.sun.su, this.sun.sv, this.sun.to][c], this.eyeHere)) as Three;
  /** For the land's program: the same square in the ball's own ways, told from the eye. */
  forLand(): { su: Three; sv: Three; to: Three; at: [number, number, number, number]; texture: WebGLTexture } | null { if (this.card === null || this.sun.one === 0) return null; return { su: this.outOf(this.sun.su), sv: this.outOf(this.sun.sv), to: this.outOf(this.sun.to), at: [...this.fromEye(), this.sun.one], texture: this.card.shade }; }

  private go(gl: WebGL2RenderingContext, lots: readonly Lot[], eye: Eye, look: Look, light: number): void {
    const c = this.card as NonNullable<Near['card']>, tail = light ? 'S' : '', point = (l: Lot): void => { for (const k of [1, 2]) gl.vertexAttribPointer(k, 4, gl.FLOAT, false, 32, l.part.from * 4 + (k - 1) * 16); }, count = (what: string, n: number): void => { if (light) this.told.shade += n; else { this.told.faces += n; this.told.by[what] = (this.told.by[what] ?? 0) + n; } this.told.draws += 1; };
    const leaf = RUNG.leaf / (this.fine * this.fine), swap = Math.sqrt((0.15 * 0.15 * 1.3 * 16) / leaf) / eye.cell, of = (w: Part['what']): Lot[] => lots.filter((l) => l.part.what === w);
    // (Squares that lie one after another in the rows, and are drawn alike, go in one call; a few out of sight between them go along.)
    const runs = (all: readonly Lot[], like: (l: Lot) => string): Lot[] => { const out: Lot[] = []; let was = ''; for (const l of [...all].sort((a, b) => a.part.from - b.part.from)) { const name = `${l.part.most}|${l.part.rank}|${like(l)}`, p = out[out.length - 1]; if (p !== undefined && name === was && l.part.from / 8 - (p.part.from / 8 + p.n) <= 400) { p.n = l.part.from / 8 + l.n - p.part.from / 8; p.far = Math.min(p.far, l.far); } else out.push({ ...l }); was = name; } return out.sort((a, b) => a.far - b.far); }; // (Near ones first.)
    const S = of('stone'); if (S.length > 0) {
      let o = this.use(gl, `stone${tail}`, eye, look, light); gl.bindVertexArray(c.stones); gl.bindBuffer(gl.ARRAY_BUFFER, c.rows); gl.uniform2f(o.at.uSpan, light ? 0 : RUNG.ball, 1e9); for (const l of runs(S.filter((v) => v.mesh > 0), (v) => String(v.mesh))) { point(l); const m = l.mesh - 1; gl.drawElementsInstanced(gl.TRIANGLES, BALL.faces[m] * 3, gl.UNSIGNED_SHORT, BALL.from[m] * 2, l.n); count('stones', BALL.faces[m] * l.n); }
      o = this.use(gl, `pebble${tail}`, eye, look, light); gl.bindVertexArray(c.plain); gl.bindBuffer(gl.ARRAY_BUFFER, c.rows); for (const l of runs(S.filter((v) => v.thin && (light === 0 || v.mesh === 0)), (v) => String(v.mesh === 0))) { point(l); gl.uniform2f(o.at.uSpan, 0, light || l.mesh === 0 ? 1e9 : RUNG.ball); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, l.n); count('pebbles', 2 * l.n); }
    }
    const B = of('tuft'); if (B.length > 0) { const o = this.use(gl, `blade${tail}`, eye, look, light); gl.bindVertexArray(c.blades); gl.bindBuffer(gl.ARRAY_BUFFER, c.rows); for (const l of runs(B, (v) => `${v.blades}|${v.thin}`)) { point(l); gl.uniform1f(o.at.uBlades, l.blades); const n = Math.max(3, Math.round(13 * l.blades)), per = l.thin ? 3 : 9; gl.drawElementsInstanced(gl.TRIANGLES, n * per, gl.UNSIGNED_SHORT, (l.thin ? BLADES.thin : 0) * 2, l.n); count('blades', (n * per) / 3 * l.n); } }
    for (const what of ['wood', 'leaf'] as const) { const L = of(what); if (L.length === 0) continue; const o = this.use(gl, `${what}${tail}`, eye, look, light); gl.bindVertexArray(c.plain); gl.bindBuffer(gl.ARRAY_BUFFER, c.rows); L.sort((a, b) => a.far - b.far); for (const l of L) { point(l); gl.uniform2f(o.at.uSwap, swap, l.part.thin ?? 0); if (what === 'wood') { gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, l.n); count('wood', 2 * l.n); } else { gl.uniform1i(o.at.uSingle, l.mesh); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6 * l.mesh, l.n); count('leaves', 2 * l.mesh * l.n); } } }
    gl.bindVertexArray(null);
  }

  /** Before the land is drawn: what is in sight, and the sun's square when it has moved (one picture in eight at the most). False: too far off for any of it. */
  prepare(gl: WebGL2RenderingContext, eye: Eye, look: Look): boolean {
    this.frame += 1; this.told.faces = this.told.shade = this.told.draws = 0; this.told.by = {}; this.told.drewShade = false; this.lots.length = 0;
    const q = this.things.at, re = Math.sqrt(dot(eye.at, eye.at)), d = dot(eye.at, q), E: Three = [dot(eye.at, this.F[0]), dot(eye.at, this.F[1]), 0]; if (d <= 0 || Math.hypot(E[0], E[1]) > 30_000 || re - RADIUS > 9000) return false;
    // (The frame is level where one landed; the ball bends away under it, which the card takes off again thing by thing.)
    E[2] = re - RADIUS; this.eyeHere = E;
    const c = this.start(gl), px = 1 / eye.cell, hw = (eye.w / 2) * eye.cell, hh = (eye.h / 2) * eye.cell, R = this.into(eye.right), D = this.into(eye.down), A = this.into(eye.ahead), planes = ([[hw, 1, 0], [hw, -1, 0], [hh, 0, 1], [hh, 0, -1]] as const).map(([a, r, w]) => [0, 1, 2].map((k) => A[k] * a + R[k] * r + D[k] * w) as Three);
    this.planes = planes;
    // THE BUDGET: fewer things, all alike, while there are too many; and back again slowly.
    const was = Math.min(this.most, this.fine), costs = (fine: number): number => (this.costs = this.pick(E, planes, px, fine, this.lots));
    this.fine = Math.min(this.most, was * 1.01); if (costs(this.fine) > this.budget.faces) { this.fine = was; for (let t = 0; t < 60 && costs(this.fine) > this.budget.faces; t += 1) this.fine *= 0.97; }
    this.told.fine = this.fine; if (this.lots.length === 0) { this.sun.one = 0; return true; }
    const S = this.sun, to = this.into(look.sun), hl = Math.hypot(to[0], to[1]) || 1e-6; S.to = to; S.su = [-to[1] / hl, to[0] / hl, 0]; S.sv = [(-to[0] * to[2]) / hl, (-to[1] * to[2]) / hl, hl];
    const feet: Three = [E[0] + A[0] * WIDE * 0.45, E[1] + A[1] * WIDE * 0.45, Math.max(this.things.parts[0]?.lo ?? 0, E[2] - 40)], step = (2 * WIDE) / SHADE * 32, snap = (v: number): number => Math.floor(v / step) * step, abc = [snap(dot(feet, S.su)), snap(dot(feet, S.sv)), snap(dot(feet, S.to))], name = `${abc}|${to.map((v) => v.toFixed(3))}`;
    if (!this.shadows || E[2] - (this.things.parts[0]?.lo ?? 0) > 400) { S.one = 0; return true; }
    if (name !== this.shadeAt && this.frame - this.drawnAt >= EVERY) {
      this.shadeAt = name; this.drawnAt = this.frame; S.middle = [0, 1, 2].map((k) => abc[0] * S.su[k] + abc[1] * S.sv[k] + abc[2] * S.to[k]) as Three; S.one = 1 / WIDE; const lots: Lot[] = [], m = S.middle, box = WIDE * 1.3;
      this.pick(E, [], px, Math.min(1, this.fine), lots); const near = lots.filter((l) => { const p = l.part, x = Math.max(p.x - m[0], 0, m[0] - p.x - p.size), y = Math.max(p.y - m[1], 0, m[1] - p.y - p.size); return x * x + y * y < box * box * (l.part.what === 'wood' || l.part.what === 'leaf' ? 2.2 : 1) && (l.part.what !== 'stone' || (l.part.most as number) > 0.15) && (l.part.what !== 'tuft' || l.far < 26); }); for (const l of near) if (l.part.what === 'tuft') { l.thin = true; l.blades = Math.min(l.blades, 0.4); } else if (l.part.what === 'leaf') l.mesh = 1; else if (l.part.what === 'stone') l.mesh = Math.min(l.mesh, 2);
      gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, null); gl.bindFramebuffer(gl.FRAMEBUFFER, c.frame); gl.viewport(0, 0, SHADE, SHADE); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); this.go(gl, near, eye, look, 1); this.told.drewShade = true;
    }
    return true;
  }
  /** After the land, into the same picture and depth. */
  draw(gl: WebGL2RenderingContext, eye: Eye, look: Look): void { if (this.card === null || this.lots.length === 0) return; gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, this.card.shade); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); this.go(gl, this.lots, eye, look, 0); }
}
