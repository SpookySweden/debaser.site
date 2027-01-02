/**
 * THE FAR REACH AS IT WAS BEFORE THE GREAT SHADOW, and what the line draws while `great-switch.ts` is off. Nothing here is mended for looks: whoever switches the great shadow on for good takes this file out.
 *
 * GROUND SHADOWS, the far reach (docs/lanes/ground-shadows/BRIEF.md): hills and walls of rock shade the land, one another and all that stands on it, with no limit but the horizon.
 *
 * Over every place lies the shadow's upper edge: so high one must stand there to see the middle of the sun over the land. It is told by walking the land's own heights toward the sun, twice as far with every step (seven steps are 128 samples), in four nets
 * laid one round the other; where a finer one ends it goes on in the coarser. So a cell asks once, at any distance, on the ground or in a tree's top. All of it in the level frame of the place one landed on, where the ball bends away under it and
 * the sun's rays are straight and all alike.
 *
 * While the sun stands and nobody goes far it costs nothing. When it runs, some steps are made each picture, and the edge glides from the last told to the new.
 */
import { CROWNS_ON } from './crown-switch';
import { groundAt } from './air-lit';
import { Programs } from './programs';
import { CORE, EDGE, FACES, RADIUS, SIDE, dot, facePoint, nameOf, type Square, type Three } from './squares';

/** Samples along a net; metres from one to the next; the ladder's levels its heights are read from, the coarser ones first, for where the finest isn't there yet. */
const N = 512, NETS = [{ step: 0.375, levels: [8, 9] }, { step: 1.5, levels: [6, 7, 8] }, { step: 12, levels: [5, 6] }, { step: 96, levels: [3, 4, 5] }] as const, STEPS = 7, FIRST = 0.8;
/** So many milliseconds of a picture the nets may wait for their squares: a square that was never asked for is opened where it is asked, and all four nets' first ones together held a fall for over half a second. What isn't got goes on in the next picture. */
export const WAIT = 4;
/** How far from a net's middle it may be asked; toward the sun it is walked 128 samples: together they never leave it. */
export const HOLDS = NETS.map((n) => n.step * 120);
const HIGH = '#version 300 es\nprecision highp float; precision highp sampler2D;\n';
const PUTV = `${HIGH}layout(location = 0) in vec4 aP; out vec2 vS; out vec2 vP; uniform vec3 uNet; void main() { vS = aP.zw; vP = aP.xy; gl_Position = vec4((aP.xy - uNet.xy) * uNet.z, 0, 1); }`;
const PUTF = `${HIGH}in vec2 vS; in vec2 vP; uniform sampler2D uH; uniform float uBase; out vec4 oC;
void main() { vec2 p = vS + ${EDGE}.0, f = floor(p), t = p - f; ivec2 i = clamp(ivec2(f), ivec2(0), ivec2(${SIDE - 2})); vec4 h = vec4(texelFetch(uH, i, 0).r, texelFetch(uH, i + ivec2(1, 0), 0).r, texelFetch(uH, i + ivec2(0, 1), 0).r, texelFetch(uH, i + ivec2(1, 1), 0).r); oC = vec4(mix(mix(h.x, h.y, t.x), mix(h.z, h.w, t.x), t.y) - uBase - dot(vP, vP) / ${2 * RADIUS}.0, 0, 0, 1); }`;
/** x: the edge's height over the frame's own nought; y: how far off what throws it stands; z: how much of the sky the land leaves the place; w: how high the ground was there it was told with. */
const FULLV = `${HIGH}void main() { gl_Position = vec4(gl_VertexID == 1 ? 3 : -1, gl_VertexID == 2 ? 3 : -1, 0, 1); }`;
const WALKF = `${HIGH}uniform sampler2D uFrom, uMore, uOpen, uOwn; uniform vec4 uGo; uniform vec3 uOn; uniform int uHow; out vec4 oC;
/* uGo: samples to go, metres that is, how far a ray falls on it. uHow: 0 begin from the heights, 1 twice as far, 2 go on in the net round this one: uOn, a place of ours there; 3 there is none round it. */
void main() { vec2 p = gl_FragCoord.xy / ${N}.0, q = p + uGo.xy / ${N}.0; if (uHow == 0) { oC = vec4(texture(uFrom, q).r - uGo.w, uGo.z, 1, 1); return; } if (uHow == 3) { oC = vec4(texture(uFrom, p).rg, texture(uOpen, p).r, texture(uOwn, p).r); return; }
  vec2 a = texture(uFrom, p).rg, b = uHow == 1 ? texture(uFrom, q).rg : texture(uMore, (p - 0.5) * uOn.z + uOn.xy + uGo.xy / ${N}.0).rg; b += vec2(-uGo.w, uGo.z); oC = vec4(b.x > a.x ? b : a, uHow == 2 ? min(texture(uOpen, p).r, texture(uMore, (p - 0.5) * uOn.z + uOn.xy).b) : 1.0, uHow == 2 ? texture(uOwn, p).r : 1.0); }`;
/** THE SKY a place is left by the land: the steepest rise in eight ways out to 64 samples, a way a time, an eighth each. */
const OPENF = `${HIGH}uniform sampler2D uFrom; uniform vec3 uWay; out vec4 oC; void main() { vec2 p = gl_FragCoord.xy / ${N}.0; float h = texture(uFrom, p).r, s = 0.0, d = 1.0; for (int k = 0; k < 7; k += 1) { s = max(s, (texture(uFrom, p + uWay.xy * d / ${N}.0).r - h) / (d * uWay.z)); d *= 2.0; } oC = vec4(0.125 / (1.0 + s * s)); }`;

type Net = { /** Its middle, metres in the frame. */ x: number; y: number; heights: WebGLTexture | null; name: string; asked: boolean; /** From which height it is told (`low`). */ low: number };
type Told = { x: number; y: number; layer: number };
/** One pass: of which net, and which (`WAYS` of the sky, then the walk). */
type Pass = readonly [number, number]; const WAYS = 8;
type Card = { gl: WebGL2RenderingContext; put: WebGLProgram; walk: WebGLProgram; sky: WebGLProgram; at: Record<string, WebGLUniformLocation | null>; h: WebGLTexture; quad: WebGLVertexArrayObject; corners: WebGLBuffer; none: WebGLVertexArrayObject; heights: WebGLTexture[]; hf: WebGLFramebuffer[]; open: WebGLTexture[]; ff: WebGLFramebuffer[]; work: WebGLTexture[]; wf: WebGLFramebuffer[]; out: WebGLTexture; of: WebGLFramebuffer };

/** What a drawer's program is told: `at` two nets' worth of middles, `glide` 0 the last told, 1 the new. */
export type FarTold = { texture: WebGLTexture; nets: Float32Array; glide: number; /** From which height its own are told. */ base: number; /** How far the ground that is drawn may be another than the nets were told with (0: it lies still, and all is as told). */ loose: number };

/** The levels the ground under one is read from, and how far (metres) it may lie from the height the nets are told from. */
const GROUND = [6, 5, 4, 3] as const, FAR_OFF = 60;
/** Four tenths of a degree, as a cosine. */
const RUNS = Math.cos((0.4 * Math.PI) / 180);
export class FarFirst {
  /** Steps a picture may take (one is a net's 262,000 samples read three times); more of them while the sun runs. */
  most = 2;
  readonly told = { passes: 0, squares: 0, whole: 0 };
  private card: Card | null = null;
  private nets: Net[] = [];
  private now: Told[] | null = null; private was: Told[] | null = null;
  /** FROM WHICH HEIGHT the nets' own are told: near the ground under one. (They are kept in half numbers, which are 2 m apart at 2,000: a frame begun on a mountain and gone down from laid whole river banks in the shade of a rounding.) `lows`: of the last told, the new, and what is being made. */
  private low: number; private lows: [number, number] = [0, 0];
  private glide = 1; private took = 1; private since = 0;
  /** What is being made: which sun, and the next step of it. */
  private job: { sun: Three; nets: Told[]; passes: Pass[]; step: number } | null = null;
  /** Land comes in (`shade.ts` says so); how loose the nets are for it, and whether they have looked at the land since it lies still. */
  moves = false; private loose = 0; private seen = true;
  /** Seconds since the last picture: where pictures are few more is told in each, and a new edge has come in within half a second. */
  dt = 0;
  private sun: Three = [0, 0, 0]; /** (...and of the last told, which still shows while the new glides in: for a check.) */ sunWas: Three = [0, 0, 0]; private readonly ran: Three = [0, 0, 0];
  /** Which land lies under the nets is asked anew when one has gone some metres, and three times a second. */
  private looked = 0; private eye: [number, number] = [0, 0];
  private readonly F: readonly [Three, Three, Three];
  /** `at`: the place the frame stands on; `base`: a height near the ground there, told from which all heights are small numbers. */
  constructor(readonly at: Three, readonly base: number, readonly get: (l: number, f: number, i: number, j: number) => Square | null, readonly ask: (names: readonly string[]) => void) {
    const l = Math.hypot(at[0], at[2]), e: Three = [at[2] / l, 0, -at[0] / l]; this.F = [e, [at[1] * e[2], at[2] * e[0] - at[0] * e[2], -at[1] * e[0]], at]; this.low = base;
  }
  /** Somebody dug or heaped close by: the finest net is read anew, and told in the next picture. */
  /** Rock has come or gone: every net holds it, not the finest alone. */
  rocked(): void { for (const n of this.nets) n.name = ''; this.fell = false; this.looked = 99; }
  dug(): void { this.fell = true; this.job = null; if (this.nets.length > 0) this.nets[0].name = ''; this.looked = 99; }
  private fell = false;
  lost(): void { this.card = null; this.made = null; this.rounds = null; this.nets = []; this.now = this.was = null; this.job = null; this.glide = 1; this.ahead = ''; }

  /** Its three programs, made in the background (`programs.ts`). False: not done yet, and there is no such shade until they are. */
  private made: Programs | null = null;
  private awake(gl: WebGL2RenderingContext): boolean { if (this.made === null || this.made.gl !== gl) this.made = new Programs(gl, 'far', [['put', [PUTV, PUTF]], ['walk', [FULLV, WALKF]], ['sky', [FULLV, OPENF]]]); return this.made.look(); }
  private start(gl: WebGL2RenderingContext): Card {
    if (this.card !== null && this.card.gl === gl) return this.card; if (this.card !== null) this.lost(); gl.getExtension('EXT_color_buffer_float');
    const T2 = gl.TEXTURE_2D, TA = gl.TEXTURE_2D_ARRAY, tex = (target: number, format: number, size: number, layers: number, filter: number): WebGLTexture => { const t = gl.createTexture() as WebGLTexture; gl.bindTexture(target, t); if (layers > 0) gl.texStorage3D(target, 1, format, size, size, layers); else gl.texStorage2D(target, 1, format, size, size); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(target, k, filter); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(target, k, gl.CLAMP_TO_EDGE); return t; }, frame = (t: WebGLTexture): WebGLFramebuffer => { const f = gl.createFramebuffer() as WebGLFramebuffer; gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T2, t, 0); return f; };
    gl.activeTexture(gl.TEXTURE0); const made = this.made as Programs, put = made.done.put.p, walk = made.done.walk.p, sky = made.done.sky.p, at: Card['at'] = {}; for (const [p, names] of [[put, ['uNet', 'uH', 'uBase']], [walk, ['uFrom', 'uMore', 'uOpen', 'uOwn', 'uGo', 'uOn', 'uHow']], [sky, ['uWay']]] as const) for (const n of names) at[n] = gl.getUniformLocation(p, n);
    const quad = gl.createVertexArray() as WebGLVertexArrayObject, corners = gl.createBuffer() as WebGLBuffer; gl.bindVertexArray(quad); gl.bindBuffer(gl.ARRAY_BUFFER, corners); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
    const heights = NETS.map(() => tex(T2, gl.RG16F, N, 0, gl.LINEAR)), open = NETS.map(() => tex(T2, gl.R8, N, 0, gl.LINEAR)), work = [0, 1].map(() => tex(T2, gl.RG16F, N, 0, gl.LINEAR)), out = tex(TA, gl.RGBA16F, N, NETS.length * 3, gl.LINEAR), h = tex(T2, gl.R32F, SIDE, 0, gl.NEAREST);
    this.nets = NETS.map(() => ({ x: 0, y: 0, heights: null, name: '', asked: false, low: NaN })); return (this.card = { gl, put, walk, sky, at, h, quad, corners, none: gl.createVertexArray() as WebGLVertexArrayObject, heights, hf: heights.map(frame), open, ff: open.map(frame), work, wf: work.map(frame), out, of: gl.createFramebuffer() as WebGLFramebuffer });
  }

  /** The squares of a level that a net lies over, by its rim and by every few samples within it. */
  private over(l: number, x: number, y: number, half: number): string[] {
    const names = new Set<string>(), t = 4 ** l, wide = (2 / t) * RADIUS, n = Math.max(2, Math.ceil((half * 2) / (wide * 0.45)));
    for (let b = 0; b <= n; b += 1) for (let a = 0; a <= n; a += 1) {
      const u = x - half + (2 * half * a) / n, v = y - half + (2 * half * b) / n, p = [0, 1, 2].map((c) => this.F[2][c] + (u * this.F[0][c] + v * this.F[1][c]) / RADIUS); let f = 0, top = -9; FACES.forEach((F, k) => { const d = dot(p, F); if (d > top) { top = d; f = k; } });
      const F = FACES[f], i = Math.floor((((p[0] * F[3] + p[1] * F[4] + p[2] * F[5]) / top + 1) / 2) * t), j = Math.floor((((p[0] * F[6] + p[1] * F[7] + p[2] * F[8]) / top + 1) / 2) * t); if (i >= 0 && j >= 0 && i < t && j < t) names.add(nameOf(l, f, i, j));
    }
    return [...names];
  }
  /** One square's heights into a net: a small sheet of 8 by 8, bent as the ball is. */
  private lay(c: Card, S: Square): void {
    const { gl } = c, n = 8, side = 2 / 4 ** S.l, P: Three = [0, 0, 0], at = (a: number, b: number): number[] => { facePoint(S.f, -1 + (S.i + a / n) * side, -1 + (S.j + b / n) * side, P); const up = dot(P, this.F[2]); return [(dot(P, this.F[0]) / up) * RADIUS, (dot(P, this.F[1]) / up) * RADIUS, (a / n) * CORE, (b / n) * CORE]; }, V: number[] = [];
    for (let b = 0; b < n; b += 1) for (let a = 0; a < n; a += 1) V.push(...at(a, b), ...at(a + 1, b), ...at(a, b + 1), ...at(a + 1, b), ...at(a + 1, b + 1), ...at(a, b + 1));
    gl.bindTexture(gl.TEXTURE_2D, c.h); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, SIDE, SIDE, gl.RED, gl.FLOAT, S.h); gl.bindBuffer(gl.ARRAY_BUFFER, c.corners); gl.bufferData(gl.ARRAY_BUFFER, Float32Array.from(V), gl.STREAM_DRAW); gl.drawArrays(gl.TRIANGLES, 0, n * n * 6); this.told.squares += 1;
  }
  /** A net's heights, where one has gone too far from its middle or more of its land has come. True: they were made anew. `until`: when this picture has waited enough; what is open by then stays open, so the next one gets further. */
  private settle(c: Card, k: number, x: number, y: number, until: number): boolean {
    const net = this.nets[k], { step, levels } = NETS[k], every = step * 32, far = Math.max(Math.abs(x - net.x), Math.abs(y - net.y)); let nx = net.x, ny = net.y; if (net.heights === null || far > step * 40) { nx = Math.round(x / every) * every; ny = Math.round(y / every) * every; }
    const there: Square[] = [], lack: string[] = []; for (const l of levels) for (const name of this.over(l, nx, ny, (N / 2) * step)) { if (performance.now() > until) { this.looked = 99; return false; } const [a, f, i, j] = name.split('/').map(Number), s = this.get(a, f, i, j); if (s !== null) there.push(s); else if (l === levels[levels.length - 1] || l === levels[0]) lack.push(name); }
    if (lack.length > 0) this.ask(lack); const name = `${nx},${ny},${there.map((s) => `${s.l}/${s.f}/${s.i}/${s.j}`).join()}`; if (name === net.name || (there.length === 0 && (net.heights === null || net.low === this.low))) return false;
    const { gl } = c; gl.bindFramebuffer(gl.FRAMEBUFFER, c.hf[k]); gl.viewport(0, 0, N, N); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.colorMask(true, true, true, true); gl.clearColor(-6000, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(c.put); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(c.at.uH, 0); gl.uniform3f(c.at.uNet, nx, ny, 2 / (N * step)); gl.uniform1f(c.at.uBase, this.low); gl.bindVertexArray(c.quad); for (const s of there) this.lay(c, s); gl.bindVertexArray(null);
    net.x = nx; net.y = ny; net.name = name; net.low = this.low; net.heights = c.heights[k]; return true;
  }

  /** Still too high for the hills' shade to count: the squares the nets will want are opened ahead, a part each picture. Nothing is asked for that isn't there, and nothing drawn. */
  early(x: number, y: number): void {
    const at = NETS.map(({ step }) => [Math.round(x / (step * 32)) * step * 32, Math.round(y / (step * 32)) * step * 32] as const), name = at.join(); if (name === this.ahead) return; const until = performance.now() + WAIT;
    for (let k = NETS.length - 1; k >= 0; k -= 1) for (const l of NETS[k].levels) for (const s of this.over(l, at[k][0], at[k][1], (N / 2) * NETS[k].step)) { if (performance.now() > until) return; const [a, f, i, j] = s.split('/').map(Number); this.get(a, f, i, j); }
    this.ahead = name;
  }
  private ahead = '';

  /** One step of the job. The coarsest net first; each ends by going on in the one round it. */
  private pass(c: Card): void {
    const j = this.job as NonNullable<FarFirst['job']>, { gl } = c, [k, n0] = j.passes[j.step], n = n0 - WAYS, { step } = NETS[k];
    if (n < 0) { gl.bindFramebuffer(gl.FRAMEBUFFER, c.ff[k]); gl.viewport(0, 0, N, N); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.colorMask(true, true, true, true); if (n0 === 0) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); } gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(c.sky); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, c.heights[k]); const a = ((n0 + 0.5) / WAYS) * 2 * Math.PI; gl.uniform3f(c.at.uWay, Math.cos(a), Math.sin(a), step); gl.bindVertexArray(c.none); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null); gl.disable(gl.BLEND); gl.bindTexture(gl.TEXTURE_2D, null); j.step += 1; this.told.passes += 1; return; }
    const flat = Math.max(1e-6, Math.hypot(j.sun[0], j.sun[1])), tan = j.sun[2] / flat, ux = j.sun[0] / flat, uy = j.sun[1] / flat;
    // (0: begin most of a sample off, so that no slope shades itself; 1 to 7: twice as far; last: on in the net round it, and kept.)
    const last = n === STEPS + 1, q = n === 0 ? FIRST : last ? 2 ** STEPS - 1 + FIRST : 2 ** (n - 1), how = n === 0 ? 0 : last ? 2 : 1; gl.useProgram(c.walk); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0);
    if (last) { gl.bindFramebuffer(gl.FRAMEBUFFER, c.of); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, c.out, 0, j.nets[k].layer * NETS.length + k); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, c.open[k]); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(c.at.uOpen, 2); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, c.heights[k]); gl.uniform1i(c.at.uOwn, 3); gl.activeTexture(gl.TEXTURE0); } else gl.bindFramebuffer(gl.FRAMEBUFFER, c.wf[n & 1]);
    gl.viewport(0, 0, N, N); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.colorMask(true, true, true, true); gl.bindTexture(gl.TEXTURE_2D, n === 0 ? c.heights[k] : c.work[(n + 1) & 1]); gl.uniform1i(c.at.uFrom, 0); gl.uniform1i(c.at.uMore, 1); gl.uniform4f(c.at.uGo, ux * q, uy * q, q * step, q * step * tan); gl.uniform1i(c.at.uHow, how);
    if (last) { const more = NETS[k + 1]; if (more === undefined) gl.uniform1i(c.at.uHow, 3); else { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.kept(c, k + 1)); const r = step / more.step, a = j.nets[k], b = j.nets[k + 1], w = N * more.step; gl.uniform3f(c.at.uOn, 0.5 + (a.x - b.x) / w, 0.5 + (a.y - b.y) / w, r); gl.uniform4f(c.at.uGo, ux * q * r, uy * q * r, q * step, q * step * tan); } }
    gl.bindVertexArray(c.none); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null);
    if (last && k > 0) { gl.bindTexture(gl.TEXTURE_2D, this.kept(c, k)); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.kept(c, k)); gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, N, N); }
    for (const u of [gl.TEXTURE3, gl.TEXTURE2, gl.TEXTURE1, gl.TEXTURE0]) { gl.activeTexture(u); gl.bindTexture(gl.TEXTURE_2D, null); } j.step += 1; this.told.passes += 1;
  }
  /** (What a finer net goes on in: a coarser one's whole answer, as a picture of its own.) */
  private rounds: { gl: WebGL2RenderingContext; t: WebGLTexture[] } | null = null;
  private kept(c: Card, k: number): WebGLTexture {
    const { gl } = c; if (this.rounds === null || this.rounds.gl !== gl) this.rounds = { gl, t: NETS.map(() => { const t = gl.createTexture() as WebGLTexture; gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, N, N); for (const q of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, q, gl.LINEAR); for (const q of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, q, gl.CLAMP_TO_EDGE); return t; }) };
    return this.rounds.t[k];
  }

  /** One picture's share. `x`, `y`: over what place the eye is, in the frame; `sun` there. `whole`: if nothing is told yet, all of it now. */
  prepare(gl: WebGL2RenderingContext, x: number, y: number, sun: Three, whole = false): void {
    if (gl.isContextLost()) return; if (!this.awake(gl)) return; const c = this.start(gl); this.told.passes = 0; this.told.squares = 0; if (sun[2] < -0.06) { return; }
    const runs = dot(this.ran, sun) < 0.9999999999; for (let k = 0; k < 3; k += 1) this.ran[k] = sun[k]; /* (While the sun runs the nets are told anew every `RUNS` of it, and glide meanwhile; as soon as it stands, to the last bit.) */
    if (this.moves) { this.loose = 1; this.seen = false; } else if (!this.seen && this.job === null && this.looked < 90) this.looked = 90;
    this.since += 1; const moved: number[] = []; this.looked += 1; const due = this.now === null || this.looked >= 20 || Math.max(Math.abs(x - this.eye[0]), Math.abs(y - this.eye[1])) > NETS[0].step * 8; if (this.job === null && due) { this.looked = 0; this.eye = [x, y]; const until = this.fell || whole ? Infinity : performance.now() + WAIT; /* (What is dug, and who is put down close by, sees it at once.) */ const g = groundAt(this.get, [0, 1, 2].map((v) => this.F[2][v] + (x * this.F[0][v] + y * this.F[1][v]) / RADIUS) as Three, GROUND); if (g !== null && Math.abs(g - this.low) > FAR_OFF) { this.low = Math.round(g); for (const n of this.nets) n.name = ''; } for (let k = 0; k < NETS.length; k += 1) if (this.settle(c, k, x, y, until)) moved.push(k); if (this.nets.some((n) => n.heights === null)) return; if (!this.moves && this.looked < 90) this.seen = true; }
    if (this.job === null && this.nets.every((n) => n.low === this.low) && (moved.length > 0 || this.lows[1] !== this.low || this.now === null || dot(sun, this.sun) < (runs ? RUNS : 0.9999998))) {
      // (Dug by hand: only the finest net has changed, and it is told at once.)
      const some = this.fell && this.now !== null && moved.length === 1 && moved[0] === 0, passes: Pass[] = []; for (let k = NETS.length - 1; k >= 0; k -= 1) { if (some && k > 0) continue; for (let n = moved.includes(k) || this.now === null ? 0 : WAYS; n < WAYS + STEPS + 2; n += 1) passes.push([k, n]); }
      this.job = { sun: some ? this.sun : [...sun], nets: this.nets.map(({ x: a, y: b }, k) => (some && k > 0 ? (this.now as Told[])[k] : { x: a, y: b, layer: [0, 1, 2].find((l) => l !== this.now?.[k].layer && l !== this.was?.[k].layer) ?? 0 })), passes, step: 0 }; }
    // (Three layers: the last told, the new, and the one being made, which nobody reads yet. A sun that runs is followed faster.)
    if (this.job !== null) { const all = this.job.passes.length, once = (whole && this.now === null) || this.fell; const fast = dot(sun, this.sun) < 0.99997 ? 3 : 1; let left = once ? all : Math.round(this.most * fast * Math.min(2.5, Math.max(1, this.dt / 0.04))); while (left > 0 && this.job.step < all) { this.pass(c); left -= 1; } if (this.job.step >= all) { this.was = this.lows[1] === this.low ? this.now : null; this.lows = [this.lows[1], this.low]; this.now = this.job.nets; this.sunWas = this.sun; this.sun = this.job.sun; this.glide = this.was === null || once ? 1 : 0; this.fell = false; this.took = Math.max(1, Math.min(30, this.since)); this.since = 0; this.job = null; this.told.whole += 1; } }
    if (!this.moves && this.seen && this.job === null && this.glide >= 1) this.loose = Math.max(0, this.loose - 1 / 20);
    if (this.glide < 1) this.glide = Math.min(1, this.glide + Math.max(1 / this.took, this.dt / 0.6));
  }
  private readonly out = new Float32Array(NETS.length * 8);
  /** For whoever draws; null: nothing is known yet. */
  tell(): FarTold | null {
    if (this.card === null || this.now === null) return null; const was = this.glide < 1 && this.was !== null ? this.was : this.now; [was, this.now].forEach((t, a) => t.forEach((n, k) => { const o = (a * NETS.length + k) * 4; this.out[o] = n.x; this.out[o + 1] = n.y; this.out[o + 2] = n.layer * NETS.length + k; })); return { texture: this.card.out, nets: this.out, glide: this.glide, base: this.lows[1], loose: this.loose };
  }
}

/**
 * How much of the sun stands over the land, for whoever stands at `w` (metres in the frame, its height told from the base). `level`: how many metres of height a cell may be wrong by.
 * uFar: the edges; uFarNets: their middles and layers, the last told and the new; uFarHow: x how much higher than the frame's own nought the nets' is, z how far the new has come in, w the sun's half width over how high it stands; uFarSun: toward the sun, one metre along the ground and what a ray rises on it.
 */
const M = NETS.length, num = (v: number): string => (Number.isInteger(v) ? `${v}.0` : `${v}`);
export const FAR_WORDS = `uniform highp sampler2DArray uFar; uniform vec4 uFarNets[${M * 2}]; uniform vec4 uFarHow; uniform vec3 uFarSun; const float FAR_STEP[${M}] = float[${M}](${NETS.map((n) => num(n.step)).join(', ')}); float farOpen = 1.0;
/* (Its level told: a plain reading in a loop asks for its neighbours, and a small card then goes through every net for every cell. There is one level, so the number is the same.) */
vec4 farEdge(int a, vec2 at) { vec4 n = uFarNets[a]; return textureLod(uFar, vec3((at - n.xy) / (FAR_STEP[a % ${M}] * ${N}.0) + 0.5, n.z), 0.0); }
/* (Asked a sample or so along the sun's own way: else a steep wall would lie in the shade of its own sample. What is nearer than that the skins and the near square tell.) */
vec2 farLit1(vec3 w, int k) { w.z -= uFarHow.x; w += uFarSun * FAR_STEP[k] * (k == 0 ? 0.5 : 1.25); vec4 e = farEdge(${M} + k, w.xy); if (uFarHow.z < 1.0) ${CROWNS_ON ? '{ vec2 o = abs(w.xy - uFarNets[k].xy); if (max(o.x, o.y) < FAR_STEP[k] * 124.0) e = mix(farEdge(k, w.xy), e, uFarHow.z); } /* (OVER THE CROWNS: only where the last net knew the place: past its rim it would tell the rim\'s own hill, and a great shadow lay over a valley while one fell.) */' : 'e = mix(farEdge(k, w.xy), e, uFarHow.z);'} if (uFarHow.y > 0.0) w.z += uFarHow.y * max(0.0, e.w - w.z); /* (WHILE LAND COMES IN: finer ground lies lower in a valley than the coarser the net was told with, and lay in the black shade of what wasn't there any more. Whoever is under that ground is asked as if he stood on it.) */ float s = FAR_STEP[k], soft = e.y * uFarHow.w + 0.03 * s; return vec2(smoothstep(-soft, soft, w.z - e.x + 0.08 * s), e.z); }
/* (What of the sky the land leaves the place is told along with it: farOpen.) */
float farLit(vec3 w) { if (uFarHow.w <= 0.0) return 1.0;
  for (int k = 0; k < ${M}; k += 1) { vec2 a = abs(w.xy - uFarNets[${M} + k].xy); float x = max(a.x, a.y) / (FAR_STEP[k] * 120.0); if (x >= 1.0) continue; vec2 l = farLit1(w, k); if (x > 0.85) l = mix(l, k + 1 < ${M} ? farLit1(w, k + 1) : vec2(1), (x - 0.85) / 0.15); farOpen = l.y; return l.x; } return 1.0; }
`;
