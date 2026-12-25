/**
 * GROUND SHADOWS, the far reach (docs/lanes/ground-shadows/BRIEF.md): hills and walls of rock shade the land, one another and all that stands on it, with no limit but the horizon.
 *
 * Over every place lies the shadow's upper edge: so high one must stand there to see the middle of the sun over the land. It is told by walking the land's own heights toward the sun, twice as far with every step (seven steps are 128 samples), in five nets
 * laid one round the other; where a finer one ends it goes on in the coarser. So a cell asks once, at any distance, on the ground or in a tree's top. All of it in the level frame of a place near the eye, where the ball bends away under it and
 * the sun's rays are straight and all alike.
 *
 * THE FRAME (docs/lanes/great-shadow/BRIEF.md, 1) stands on the middle of the ladder's square of some 12 km that the eye is over, so it is the same for everybody there; close to a landing made ready it is that landing's own. Who goes on into another
 * square keeps the frame until he is well past its edge; then all is told anew in the next one, and the old is shown, turned into it, until the new is whole.
 *
 * WOODS (point 3) stand on the land with their crowns' height, told once as a net is laid: so a wood on a ridge gives the shade's edge its teeth. Ground in a wood is asked from the crowns' height, not from under them, for from afar one sees the crowns. Round
 * the prepared landing every tree throws its own shadow (`shade.ts`), and there the land stays bare.
 *
 * While the sun stands and nobody goes far it costs nothing. When it runs, some steps are made each picture, and the edge glides from the last told to the new.
 */
import { Opening, squareAt } from './air-lit';
import { CORE, EDGE, RADIUS, SIDE, dot, facePoint, type Square, type Three } from './squares';

/** Samples along a net; metres from one to the next; the ladder's levels its heights are read from, the coarser ones first, for where the finest isn't there yet. */
const N = 512, NETS = [{ step: 0.375, levels: [8, 9] }, { step: 1.5, levels: [6, 7, 8] }, { step: 12, levels: [5, 6] }, { step: 96, levels: [3, 4, 5] }, { step: 768, levels: [3, 4] }] as const, STEPS = 7, FIRST = 0.8;
/** A place is asked so many samples toward the sun of itself: the finest net, the others. */
const ASIDE = [0.5, 1.25] as const;
/** How far from a net's middle it may be asked; toward the sun it is walked 128 samples: together they never leave it. */
export const HOLDS = NETS.map((n) => n.step * 120);
/** How tall a closed wood stands, of leaves and of needles (metres); from what share of wood on it comes in and is whole; how much taller or lower one sample's crowns are than another's (a share), and a whole wood's skyline seen from the side. */
export const CROWN = { leaves: 12, needles: 16, from: 0.3, whole: 0.6, teeth: 0.35, skyline: 0.7 } as const;
/** ...by a square's own `cover`, without the teeth. */
export const crownOf = (cover: number): number => { const needles = cover >= 128, t = Math.min(1, Math.max(0, ((needles ? cover - 128 : cover) / 127 - CROWN.from) / (CROWN.whole - CROWN.from))); return t * t * (3 - 2 * t) * (needles ? CROWN.needles : CROWN.leaves); };
/** Round a prepared landing trees stand one by one: from how far off it the crowns' height comes in, and is whole. */
const SINGLE = [420, 480] as const;
const num = (v: number): string => (Number.isInteger(v) ? `${v}.0` : `${v}`);
/** HIGHER UP (point 4): all of it stands whole up to the first height over the ground and is gone at the second, by the height's logarithm; and from what height on the finest net, and the next, is no longer kept, for nobody sees so little. */
const WHOLE = 9_000, OUT = 40_000, SPARED = [900, 4000] as const;
export const farStrength = (up: number): number => { const t = Math.min(1, Math.max(0, Math.log(OUT / Math.max(1, up)) / Math.log(OUT / WHOLE))); return t * t * (3 - 2 * t); };
const HIGH = '#version 300 es\nprecision highp float; precision highp sampler2D;\n';
const PUTV = `${HIGH}layout(location = 0) in vec4 aP; out vec2 vS; out vec2 vP; uniform vec3 uNet; void main() { vS = aP.zw; vP = aP.xy; gl_Position = vec4((aP.xy - uNet.xy) * uNet.z, 0, 1); }`;
const PUTF = `${HIGH}in vec2 vS; in vec2 vP; uniform sampler2D uH; uniform highp usampler2D uC; uniform ivec3 uWhere; uniform vec2 uBare; uniform float uBase; out vec4 oC;
/* uC: how much wood stands there; uWhere: the square's first sample on the whole face, and how much the crowns differ, in 100; uBare: from how far off the frame's middle there are crowns. */
float crown(ivec2 i) { int c = int(texelFetch(uC, i, 0).r); bool needles = c >= 128; float all = smoothstep(${num(CROWN.from)}, ${num(CROWN.whole)}, float(c & 127) / 127.0) * (needles ? ${num(CROWN.needles)} : ${num(CROWN.leaves)}); if (all <= 0.0) return 0.0; ivec2 g = i + uWhere.xy; uint h = (uint(g.x) ^ 0x9e3779b9u) * 0x85ebca6bu; h = (h ^ (h >> 13) ^ uint(g.y)) * 0xc2b2ae35u; h ^= h >> 16; return all * (1.0 + float(uWhere.z) * 0.01 * (float(h & 1023u) / 511.5 - 1.0)); }
void main() { vec2 p = vS + ${EDGE}.0, f = floor(p), t = p - f; ivec2 i = clamp(ivec2(f), ivec2(0), ivec2(${SIDE - 2})); vec4 h = vec4(texelFetch(uH, i, 0).r, texelFetch(uH, i + ivec2(1, 0), 0).r, texelFetch(uH, i + ivec2(0, 1), 0).r, texelFetch(uH, i + ivec2(1, 1), 0).r); vec4 k = vec4(crown(i), crown(i + ivec2(1, 0)), crown(i + ivec2(0, 1)), crown(i + ivec2(1, 1))); float wood = mix(mix(k.x, k.y, t.x), mix(k.z, k.w, t.x), t.y) * (uBare.y > 0.0 ? smoothstep(uBare.x, uBare.y, length(vP)) : 1.0); oC = vec4(mix(mix(h.x, h.y, t.x), mix(h.z, h.w, t.x), t.y) + wood - uBase - dot(vP, vP) / ${2 * RADIUS}.0, wood, 0, 1); }`;
/** x: the edge's height over the frame's own nought; y: how far off what throws it stands; z: how much of the sky the land leaves the place; w: how high the crowns stand over the ground there. */
const FULLV = `${HIGH}void main() { gl_Position = vec4(gl_VertexID == 1 ? 3 : -1, gl_VertexID == 2 ? 3 : -1, 0, 1); }`;
const WALKF = `${HIGH}uniform sampler2D uFrom, uMore, uOpen, uWood, uWoods; uniform vec2 uAside, uMet; uniform vec4 uTeeth; uniform vec4 uGo; uniform vec3 uOn; uniform int uHow; out vec4 oC;
/* uGo: samples to go, metres that is, how far a ray falls on it. uHow: 0 begin from the heights, 1 twice as far, 2 go on in the net round this one: uOn, a place of ours there; 3 there is none round it. uAside: a place is asked so far toward the sun of itself (farLit1), but in its own wood. uWoods: the crowns in the net round this one; uMet: toward the sun, a metre in that net; uTeeth: across the sun's way, from a place here to metres. */
/* THE TEETH a wood gives the edge it throws: the crowns that stand side by side across the sun's way, up and down by turns. (That net has a sample to a hundred metres, so it knows how high the wood stands and not its single trees.) */
float chance(float i, uint s) { uint h = (uint(int(i)) ^ s) * 0x85ebca6bu; h = (h ^ (h >> 13)) * 0xc2b2ae35u; h ^= h >> 16; return float(h & 1023u) / 511.5 - 1.0; }
float row(float x, uint s) { float i = floor(x), t = x - i; t = t * t * (3.0 - 2.0 * t); return mix(chance(i, s), chance(i + 1.0, s), t); }
void main() { vec2 p = gl_FragCoord.xy / ${N}.0, q = p + uGo.xy / ${N}.0; if (uHow == 0) { oC = vec4(texture(uFrom, q).r - uGo.w, uGo.z, 1, 1); return; } if (uHow == 3) { oC = vec4(texture(uFrom, p).rg, texture(uOpen, p).r, texture(uWood, p - uAside).g); return; }
  vec2 a = texture(uFrom, p).rg, b = uHow == 1 ? texture(uFrom, q).rg : texture(uMore, (p - 0.5) * uOn.z + uOn.xy + uGo.xy / ${N}.0).rg; b += vec2(-uGo.w, uGo.z); if (uHow == 2) { float k = texture(uWoods, (p - 0.5) * uOn.z + uOn.xy + uMet * b.y).g; if (k > 0.5) { float x = dot(p - 0.5, uTeeth.xy) + uTeeth.z; b.x += k * uTeeth.w * (0.6 * row(x / 27.0, 7u) + 0.4 * row(x / 61.0, 11u)); } } oC = vec4(b.x > a.x ? b : a, uHow == 2 ? min(texture(uOpen, p).r, texture(uMore, (p - 0.5) * uOn.z + uOn.xy).b) : 1.0, uHow == 2 ? texture(uWood, p - uAside).g : 0.0); }`;
/** THE SKY a place is left by the land: the steepest rise in eight ways out to 64 samples, a way a time, an eighth each. */
const OPENF = `${HIGH}uniform sampler2D uFrom; uniform vec3 uWay; out vec4 oC; void main() { vec2 p = gl_FragCoord.xy / ${N}.0; float h = texture(uFrom, p).r, s = 0.0, d = 1.0; for (int k = 0; k < 7; k += 1) { s = max(s, (texture(uFrom, p + uWay.xy * d / ${N}.0).r - h) / (d * uWay.z)); d *= 2.0; } oC = vec4(0.125 / (1.0 + s * s)); }`;

/** A level place all is told in: its middle on the ball, its east, north and up, and a height near the ground there from which all heights are small numbers. */
export type Frame = { at: Three; base: number; F: readonly [Three, Three, Three] };
export function frameOf(at: Three, base: number): Frame { const l = Math.hypot(at[0], at[2]) || 1e-9, e: Three = [at[2] / l, 0, -at[0] / l]; return { at, base, F: [e, [at[1] * e[2], at[2] * e[0] - at[0] * e[2], -at[1] * e[0]], at] }; }
/** The level whose squares the frames stand on; from how far off its middle one is given up (metres; a square's corner is 8.8 km off); and the same for a landing's own: taken up, given up. */
const STANDS = 5, LEAVE = 11_000, HOME = [8_000, 12_000] as const;

/** WHERE COLD AIR LIES (point 5, `air-mist.ts`): the lowest ground within some 1.5 km, evened out over as much; told out of the net of 96 m, four of its samples to one, whenever that is laid. A place without land counts for nothing. */
const POOL = { net: 3, size: 128, reach: 4 } as const;
const POOLF = `${HIGH}uniform sampler2D uFrom; uniform int uHow; out vec4 oC;
void main() { ivec2 p = ivec2(gl_FragCoord.xy); float low = 1e5, sum = 0.0, n = 0.0; if (uHow == 0) { for (int k = 0; k < 16; k += 1) { vec2 v = texelFetch(uFrom, p * 4 + ivec2(k & 3, k >> 2), 0).rg; if (v.x > -20000.0) low = min(low, v.x - v.y); } oC = vec4(low, 0, 0, 1); return; }
  for (int y = -${POOL.reach}; y <= ${POOL.reach}; y += 1) for (int x = -${POOL.reach}; x <= ${POOL.reach}; x += 1) { float v = texelFetch(uFrom, clamp(p + ivec2(x, y), ivec2(0), ivec2(${POOL.size - 1})), 0).r; low = min(low, v); if (v < 6e4) { sum += v; n += 1.0; } } oC = vec4(uHow == 1 ? low : n > 0.0 ? sum / n : 6.5e4, 0, 0, 1); }`;
/** The floor's picture, its middle in the frame that is shown, how wide it is. */
export type Floor = { texture: WebGLTexture; x: number; y: number; wide: number };

type Net = { /** Its middle, metres in the frame. */ x: number; y: number; heights: WebGLTexture | null; name: string; asked: boolean };
type Told = { x: number; y: number; layer: number; frame: Frame };
/** One pass: of which net, and which (`WAYS` of the sky, then the walk). */
type Pass = readonly [number, number]; const WAYS = 8;
type Card = { gl: WebGL2RenderingContext; put: WebGLProgram; walk: WebGLProgram; sky: WebGLProgram; at: Record<string, WebGLUniformLocation | null>; h: WebGLTexture; /** ...and its wood. */ c: WebGLTexture; quad: WebGLVertexArrayObject; corners: WebGLBuffer; none: WebGLVertexArrayObject; heights: WebGLTexture[]; hf: WebGLFramebuffer[]; open: WebGLTexture[]; ff: WebGLFramebuffer[]; work: WebGLTexture[]; wf: WebGLFramebuffer[]; out: WebGLTexture; of: WebGLFramebuffer; pool: WebGLProgram; pt: WebGLTexture[]; pf: WebGLFramebuffer[]; pa: [WebGLUniformLocation | null, WebGLUniformLocation | null] };

/** What a drawer's program is told: `nets` two nets' worth of middles, `glide` 0 the last told, 1 the new; the new one's frame, and three rows from it into the last one's. */
export type FarTold = { texture: WebGLTexture; nets: Float32Array; glide: number; /** The nets lie where they lay: only the sun has gone on. */ still: boolean; frame: Frame; was: Float32Array };

export class Far {
  /** Steps a picture may take (one is a net's 262,000 samples read three times); more of them while the sun runs. */
  most = 2;
  readonly told = { passes: 0, squares: 0, whole: 0 };
  private card: Card | null = null;
  private nets: Net[] = [];
  private now: Told[] | null = null; private was: Told[] | null = null; private glide = 1; private took = 1; private since = 0;
  /** What is being made: which sun, and the next step of it. */
  private job: { sun: Three; nets: Told[]; passes: Pass[]; step: number } | null = null;
  /** The sun it was told for, in its frame's ways, as low as the land is tall. */
  private lit: Three = [0, 0, 1];
  /** The sun of this picture and the eye, in the ball's ways. */
  private light: Three = [0, 0, 1]; private tall = 1; private from: Three = [0, 0, 0];
  /** Which land lies under the nets is asked anew when one has gone some metres, and three times a second. */
  private looked = 0; private eye: [number, number] = [0, 0];
  /** Where it stands now, and the landing made ready, if there is one (`Shade` says it). */
  frame: Frame | null = null; home: Frame | null = null;
  /** How far the eye opens to the shade (`air-lit.ts`), and seconds since the last picture. */
  readonly opening = new Opening(); dt = 1 / 60;
  /** How much there is of the land's shade, so high up as the eye was last. */
  strength = 0;
  /** The finest net that is kept just now. */
  private least = 0;
  /** Nothing has been shown whole yet (the first pictures, a card given back): a finer net whose land comes a little later is told at once then, too. */
  private fresh = true;
  constructor(readonly get: (l: number, f: number, i: number, j: number) => Square | null, readonly ask: (names: readonly string[]) => void) {}
  /** The frame for an eye there; null: its land hasn't come yet and there was none before. */
  private stand(at: Three): Frame | null {
    const r = Math.sqrt(dot(at, at)), p: Three = [at[0] / r, at[1] / r, at[2] / r], off = (q: Three): number => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) * RADIUS, now = this.frame, { home } = this;
    if (home !== null && off(home.at) < HOME[now === home ? 1 : 0]) return home; if (now !== null && now !== home && off(now.at) < LEAVE) return now;
    const { f, i, j, name } = squareAt(STANDS, p), l = STANDS, s = this.get(l, f, i, j); if (s === null) { this.ask([name]); return now; }
    const t = 4 ** l; return frameOf(facePoint(f, -1 + (2 * i + 1) / t, -1 + (2 * j + 1) / t, [0, 0, 0]), Math.round(s.h[(EDGE + CORE / 2) * SIDE + EDGE + CORE / 2]));
  }
  /** Somebody dug or heaped close by: the finest net is read anew, and told in the next picture. */
  dug(): void { this.fell = true; this.job = null; if (this.nets.length > 0) this.nets[0].name = ''; this.looked = 99; }
  private fell = false;
  lost(): void { this.card = null; this.rounds = null; this.nets = []; this.now = this.was = null; this.job = null; this.glide = 1; this.lies = this.told_ = this.lay_ = null; this.sinks = 1; this.fresh = true; }

  private start(gl: WebGL2RenderingContext): Card {
    if (this.card !== null && this.card.gl === gl) return this.card; if (this.card !== null) this.lost(); gl.getExtension('EXT_color_buffer_float');
    const program = (v: string, f: string): WebGLProgram => { const p = gl.createProgram() as WebGLProgram; for (const [k, t] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) { const s = gl.createShader(k) as WebGLShader; gl.shaderSource(s, t); gl.compileShader(s); gl.attachShader(p, s); } gl.linkProgram(p); if (gl.getProgramParameter(p, gl.LINK_STATUS) !== true && !gl.isContextLost()) throw new Error(`far: ${gl.getProgramInfoLog(p)} ${(gl.getAttachedShaders(p) ?? []).map((s) => gl.getShaderInfoLog(s)).join(' ')}`); return p; };
    const T2 = gl.TEXTURE_2D, TA = gl.TEXTURE_2D_ARRAY, tex = (target: number, format: number, size: number, layers: number, filter: number): WebGLTexture => { const t = gl.createTexture() as WebGLTexture; gl.bindTexture(target, t); if (layers > 0) gl.texStorage3D(target, 1, format, size, size, layers); else gl.texStorage2D(target, 1, format, size, size); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(target, k, filter); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(target, k, gl.CLAMP_TO_EDGE); return t; }, frame = (t: WebGLTexture): WebGLFramebuffer => { const f = gl.createFramebuffer() as WebGLFramebuffer; gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T2, t, 0); return f; };
    gl.activeTexture(gl.TEXTURE0); const put = program(PUTV, PUTF), walk = program(FULLV, WALKF), sky = program(FULLV, OPENF), pool = program(FULLV, POOLF), at: Card['at'] = {}; for (const [p, names] of [[put, ['uNet', 'uH', 'uBase', 'uC', 'uWhere', 'uBare']], [walk, ['uFrom', 'uMore', 'uOpen', 'uGo', 'uOn', 'uHow', 'uWood', 'uAside', 'uWoods', 'uMet', 'uTeeth']], [sky, ['uWay']]] as const) for (const n of names) at[n] = gl.getUniformLocation(p, n);
    const quad = gl.createVertexArray() as WebGLVertexArrayObject, corners = gl.createBuffer() as WebGLBuffer; gl.bindVertexArray(quad); gl.bindBuffer(gl.ARRAY_BUFFER, corners); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
    const heights = NETS.map(() => tex(T2, gl.RG16F, N, 0, gl.LINEAR)), open = NETS.map(() => tex(T2, gl.R8, N, 0, gl.LINEAR)), work = [0, 1].map(() => tex(T2, gl.RG16F, N, 0, gl.LINEAR)), out = tex(TA, gl.RGBA16F, N, NETS.length * 3, gl.LINEAR), h = tex(T2, gl.R32F, SIDE, 0, gl.NEAREST), wood = tex(T2, gl.R8UI, SIDE, 0, gl.NEAREST);
    const pt = [0, 1, 2, 3, 4].map(() => tex(T2, gl.R16F, POOL.size, 0, gl.LINEAR));
    this.nets = NETS.map(() => ({ x: 0, y: 0, heights: null, name: '', asked: false })); return (this.card = { gl, put, walk, sky, at, h, c: wood, quad, corners, none: gl.createVertexArray() as WebGLVertexArrayObject, heights, hf: heights.map(frame), open, ff: open.map(frame), work, wf: work.map(frame), out, of: gl.createFramebuffer() as WebGLFramebuffer, pool, pt, pf: pt.map(frame), pa: [gl.getUniformLocation(pool, 'uFrom'), gl.getUniformLocation(pool, 'uHow')] });
  }

  /** The squares of a level that a net lies over, by its rim and by every few samples within it. */
  private over(F: Frame['F'], l: number, x: number, y: number, half: number): string[] {
    const names = new Set<string>(), t = 4 ** l, wide = (2 / t) * RADIUS, n = Math.max(2, Math.ceil((half * 2) / (wide * 0.45)));
    for (let b = 0; b <= n; b += 1) for (let a = 0; a <= n; a += 1) {
      const u = x - half + (2 * half * a) / n, v = y - half + (2 * half * b) / n, p = [0, 1, 2].map((c) => F[2][c] + (u * F[0][c] + v * F[1][c]) / RADIUS) as Three; names.add(squareAt(l, p).name);
    }
    return [...names];
  }
  /** One square's heights into a net: a small sheet of 8 by 8, bent as the ball is. */
  private lay(c: Card, S: Square, F: Frame['F']): void {
    const { gl } = c, n = 8, side = 2 / 4 ** S.l, P: Three = [0, 0, 0], at = (a: number, b: number): number[] => { facePoint(S.f, -1 + (S.i + a / n) * side, -1 + (S.j + b / n) * side, P); const up = dot(P, F[2]); return [(dot(P, F[0]) / up) * RADIUS, (dot(P, F[1]) / up) * RADIUS, (a / n) * CORE, (b / n) * CORE]; }, V: number[] = [];
    for (let b = 0; b < n; b += 1) for (let a = 0; a < n; a += 1) V.push(...at(a, b), ...at(a + 1, b), ...at(a, b + 1), ...at(a + 1, b), ...at(a + 1, b + 1), ...at(a, b + 1));
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, c.c); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, SIDE, SIDE, gl.RED_INTEGER, gl.UNSIGNED_BYTE, S.cover); gl.uniform3i(c.at.uWhere, (S.i * CORE) % 1048576, (S.j * CORE) % 1048576, S.l < 5 ? 0 : S.l === 5 ? CROWN.teeth * 50 : CROWN.teeth * 100); gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, c.h); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, SIDE, SIDE, gl.RED, gl.FLOAT, S.h); gl.bindBuffer(gl.ARRAY_BUFFER, c.corners); gl.bufferData(gl.ARRAY_BUFFER, Float32Array.from(V), gl.STREAM_DRAW); gl.drawArrays(gl.TRIANGLES, 0, n * n * 6); this.told.squares += 1;
  }
  /** A net's heights, where one has gone too far from its middle or more of its land has come. True: they were made anew. */
  private settle(c: Card, g: Frame, k: number, x: number, y: number): boolean {
    const net = this.nets[k], { step, levels } = NETS[k], every = step * 32, far = Math.max(Math.abs(x - net.x), Math.abs(y - net.y)); let nx = net.x, ny = net.y; if (net.heights === null || far > step * 40) { nx = Math.round(x / every) * every; ny = Math.round(y / every) * every; }
    const there: Square[] = [], lack: string[] = []; for (const l of levels) for (const name of this.over(g.F, l, nx, ny, (N / 2) * step)) { const [a, f, i, j] = name.split('/').map(Number), s = this.get(a, f, i, j); if (s !== null) there.push(s); else if (l === levels[levels.length - 1] || l === levels[0]) lack.push(name); }
    if (lack.length > 0) this.ask(lack); const name = `${nx},${ny},${there.map((s) => `${s.l}/${s.f}/${s.i}/${s.j}`).join()}`; if (name === net.name || there.length === 0) return false;
    const { gl } = c; gl.bindFramebuffer(gl.FRAMEBUFFER, c.hf[k]); gl.viewport(0, 0, N, N); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.colorMask(true, true, true, true); gl.clearColor(-30000, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(c.put); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(c.at.uH, 0); gl.uniform1i(c.at.uC, 1); gl.uniform2f(c.at.uBare, g === this.home ? SINGLE[0] : 0, g === this.home ? SINGLE[1] : 0); gl.uniform3f(c.at.uNet, nx, ny, 2 / (N * step)); gl.uniform1f(c.at.uBase, g.base); gl.bindVertexArray(c.quad); for (const s of there) this.lay(c, s, g.F); gl.bindVertexArray(null);
    net.x = nx; net.y = ny; net.name = name; net.heights = c.heights[k]; if (k === POOL.net) this.pools(c, nx, ny); return true;
  }

  /** The cold air's floor: shown (in the frame that is shown), and the one just told, which waits for its nets. */
  private lies: (Floor & { n: number }) | null = null; private told_: (Floor & { n: number }) | null = null; private lay_: (Floor & { n: number }) | null = null; private sinks = 1;
  floor(): Floor | null { return this.lies; }
  /** For `FLOOR_WORDS`: the floor and the one before it (which stands in the last told frame, `uFarWas`), on two units from `unit` on. After `put`. */
  putFloor(gl: WebGL2RenderingContext, at: Record<string, WebGLUniformLocation | null>, unit: number): void {
    const f = this.lies, w = this.lay_ ?? f; [f, w].forEach((v, k) => { gl.activeTexture(gl.TEXTURE0 + unit + k); gl.bindTexture(gl.TEXTURE_2D, v?.texture ?? null); }); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(at.uFloor, unit); gl.uniform1i(at.uFloorWas, unit + 1); gl.uniform4f(at.uFloorAt, f?.x ?? 0, f?.y ?? 0, 1 / (f?.wide ?? 1), this.sinks); gl.uniform2f(at.uFloorWasAt, w?.x ?? 0, w?.y ?? 0);
  }
  private pools(c: Card, x: number, y: number): void {
    const { gl } = c, n = [0, 1, 2].find((v) => v !== this.lies?.n && v !== this.lay_?.n) ?? 0, step = (from: WebGLTexture, to: number, how: number): void => { gl.bindFramebuffer(gl.FRAMEBUFFER, c.pf[to]); gl.bindTexture(gl.TEXTURE_2D, from); gl.uniform1i(c.pa[1], how); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    gl.useProgram(c.pool); gl.uniform1i(c.pa[0], 0); gl.activeTexture(gl.TEXTURE0); gl.viewport(0, 0, POOL.size, POOL.size); gl.bindVertexArray(c.none); step(c.heights[POOL.net], 3, 0); step(c.pt[3], 4, 1); step(c.pt[4], 3, 2); step(c.pt[3], n, 2); gl.bindVertexArray(null); gl.bindTexture(gl.TEXTURE_2D, null); this.told_ = { texture: c.pt[n], x, y, wide: N * NETS[POOL.net].step, n };
  }

  /** One step of the job. The coarsest net first; each ends by going on in the one round it. */
  private pass(c: Card): void {
    const j = this.job as NonNullable<Far['job']>, { gl } = c, [k, n0] = j.passes[j.step], n = n0 - WAYS, { step } = NETS[k];
    if (n < 0) { gl.bindFramebuffer(gl.FRAMEBUFFER, c.ff[k]); gl.viewport(0, 0, N, N); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.colorMask(true, true, true, true); if (n0 === 0) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); } gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(c.sky); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, c.heights[k]); const a = ((n0 + 0.5) / WAYS) * 2 * Math.PI; gl.uniform3f(c.at.uWay, Math.cos(a), Math.sin(a), step); gl.bindVertexArray(c.none); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null); gl.disable(gl.BLEND); gl.bindTexture(gl.TEXTURE_2D, null); j.step += 1; this.told.passes += 1; return; }
    const flat = Math.max(1e-6, Math.hypot(j.sun[0], j.sun[1])), tan = j.sun[2] / flat, ux = j.sun[0] / flat, uy = j.sun[1] / flat;
    // (0: begin most of a sample off, so that no slope shades itself; 1 to 7: twice as far; last: on in the net round it, and kept.)
    const last = n === STEPS + 1, q = n === 0 ? FIRST : last ? 2 ** STEPS - 1 + FIRST : 2 ** (n - 1), how = n === 0 ? 0 : last ? 2 : 1; gl.useProgram(c.walk); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0);
    if (last) { gl.bindFramebuffer(gl.FRAMEBUFFER, c.of); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, c.out, 0, j.nets[k].layer * NETS.length + k); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, c.open[k]); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(c.at.uOpen, 2); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, c.heights[k]); gl.activeTexture(gl.TEXTURE0); const aside = (k === 0 ? ASIDE[0] : ASIDE[1]) / N; gl.uniform1i(c.at.uWood, 3); gl.uniform2f(c.at.uAside, ux * aside, uy * aside); } else gl.bindFramebuffer(gl.FRAMEBUFFER, c.wf[n & 1]);
    gl.viewport(0, 0, N, N); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.colorMask(true, true, true, true); gl.bindTexture(gl.TEXTURE_2D, n === 0 ? c.heights[k] : c.work[(n + 1) & 1]); gl.uniform1i(c.at.uFrom, 0); gl.uniform1i(c.at.uMore, 1); gl.uniform4f(c.at.uGo, ux * q, uy * q, q * step, q * step * tan); gl.uniform1i(c.at.uHow, how);
    if (last) { const more = NETS[k + 1]; if (more === undefined) gl.uniform1i(c.at.uHow, 3); else { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.kept(c, k + 1)); const r = step / more.step, a = j.nets[k], b = j.nets[k + 1], w = N * more.step; gl.uniform3f(c.at.uOn, 0.5 + (a.x - b.x) / w, 0.5 + (a.y - b.y) / w, r); gl.uniform4f(c.at.uGo, ux * q * r, uy * q * r, q * step, q * step * tan);
      gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, c.heights[k + 1]); gl.uniform1i(c.at.uWoods, 4); gl.uniform2f(c.at.uMet, ux / w, uy / w); gl.uniform4f(c.at.uTeeth, -uy * N * step, ux * N * step, ux * a.y - uy * a.x, CROWN.skyline); } }
    gl.bindVertexArray(c.none); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null);
    if (last && k > 0) { gl.bindTexture(gl.TEXTURE_2D, this.kept(c, k)); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.kept(c, k)); gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, N, N); }
    for (const u of [gl.TEXTURE4, gl.TEXTURE3, gl.TEXTURE2, gl.TEXTURE1, gl.TEXTURE0]) { gl.activeTexture(u); gl.bindTexture(gl.TEXTURE_2D, null); } j.step += 1; this.told.passes += 1;
  }
  /** (What a finer net goes on in: a coarser one's whole answer, as a picture of its own.) */
  private rounds: { gl: WebGL2RenderingContext; t: WebGLTexture[] } | null = null;
  private kept(c: Card, k: number): WebGLTexture {
    const { gl } = c; if (this.rounds === null || this.rounds.gl !== gl) this.rounds = { gl, t: NETS.map(() => { const t = gl.createTexture() as WebGLTexture; gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, N, N); for (const q of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, q, gl.LINEAR); for (const q of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, q, gl.CLAMP_TO_EDGE); return t; }) };
    return this.rounds.t[k];
  }

  /** One picture's share. `at`: the eye, metres from the world's middle; `light`: toward the sun, in the ball's ways. `up`: metres over the ground; `tall`: how many times too tall the land is drawn. `whole`: if nothing is told yet, all of it now.
   * (From high up the land is drawn too tall, and its shade is that of tall land: so the sun is told lower by as much, and the heights stay the true ones.) */
  prepare(gl: WebGL2RenderingContext, at: Three, light: Three, up: number, tall: number, whole = false): void {
    this.strength = farStrength(up); this.tall = tall; this.light = [light[0], light[1], light[2]]; if (this.strength <= 0) return; this.from = [at[0], at[1], at[2]]; this.told.passes = 0; this.told.squares = 0; if (gl.isContextLost()) return; const c = this.start(gl), g = this.stand(at); if (g === null) return;
    if (g !== this.frame) { this.frame = g; this.job = null; this.told_ = null; this.looked = 99; for (const n of this.nets) { n.heights = null; n.name = ''; } }
    const x = dot(at, g.F[0]), y = dot(at, g.F[1]), sun = lower([dot(light, g.F[0]), dot(light, g.F[1]), dot(light, g.F[2])], tall); this.opening.step(this.get, at, light, this.dt, up, tall); if (sun[2] < -0.06) return;
    // (`anew`: what is shown stands in another frame, or nothing is shown: all of it is told. A finer net whose land hasn't come is left out until it has.)
    this.since += 1; const moved: number[] = [], kept_ = up > SPARED[1] ? 2 : up > SPARED[0] ? 1 : 0, anew = this.now === null || this.now[0].frame !== g || (this.job === null && kept_ < this.least); this.looked += 1; const due = this.now === null || this.looked >= 20 || Math.max(Math.abs(x - this.eye[0]), Math.abs(y - this.eye[1])) > NETS[0].step * 8; if (this.job === null && due) { this.looked = 0; this.eye = [x, y]; for (let k = kept_; k < NETS.length; k += 1) if (this.settle(c, g, k, x, y)) moved.push(k); }
    let first = NETS.length; while (first > kept_ && this.nets[first - 1].heights !== null) first -= 1; if (first === NETS.length) return;
    if (this.job === null && (moved.length > 0 || anew || kept_ > this.least || dot(sun, this.lit) < 0.9999998)) {
      this.least = kept_;
      // (Dug by hand: only the finest net has changed, and it is told at once.)
      const some = this.fell && !anew && moved.length === 1 && moved[0] === 0 && first === 0, passes: Pass[] = []; for (let k = NETS.length - 1; k >= first; k -= 1) { if (some && k > 0) continue; for (let n = moved.includes(k) || anew ? 0 : WAYS; n < WAYS + STEPS + 2; n += 1) passes.push([k, n]); }
      this.job = { sun: some ? this.lit : sun, nets: this.nets.map(({ x: a, y: b }, k) => (some && k > 0 ? (this.now as Told[])[k] : { x: k < first ? NOWHERE : a, y: b, layer: [0, 1, 2].find((l) => l !== this.now?.[k].layer && l !== this.was?.[k].layer) ?? 0, frame: g })), passes, step: 0 }; }
    // (Three layers: the last told, the new, and the one being made, which nobody reads yet. A sun that runs is followed faster, and the first of all is made fastest.)
    if (this.job !== null) { const all = this.job.passes.length, once = (whole && (this.now === null || this.fresh)) || this.fell; const fast = this.now === null ? 4 : !anew && dot(sun, this.lit) < 0.99997 ? 3 : 1; let left = once ? all : this.most * fast; while (left > 0 && this.job.step < all) { this.pass(c); left -= 1; } if (this.job.step >= all) { this.was = this.now; this.now = this.job.nets; this.lit = this.job.sun; this.glide = this.was === null || once ? 1 : 0; if (this.told_ !== null) { this.lay_ = this.lies; this.lies = this.told_; this.told_ = null; this.sinks = this.lay_ === null || this.glide >= 1 ? 1 : 0; } else this.sinks = 1; this.fell = false; this.took = Math.max(1, Math.min(30, this.since)); this.since = 0; this.job = null; this.told.whole += 1; if (first === kept_) this.fresh = false; } }
    if (this.glide < 1) { this.glide = Math.min(1, this.glide + 1 / this.took); if (this.sinks < 1) this.sinks = this.glide; }
  }
  private readonly out = new Float32Array(NETS.length * 8); private readonly rows = new Float32Array(12);
  /** For whoever draws; null: nothing is known yet. */
  tell(): FarTold | null {
    if (this.card === null || this.now === null) return null; const was = this.glide < 1 && this.was !== null ? this.was : this.now; [was, this.now].forEach((t, a) => t.forEach((n, k) => { const o = (a * NETS.length + k) * 4; this.out[o] = n.x; this.out[o + 1] = n.y; this.out[o + 2] = n.layer * NETS.length + k; }));
    const A = this.now[0].frame, B = was[0].frame; for (let i = 0; i < 3; i += 1) { for (let j = 0; j < 3; j += 1) this.rows[i * 4 + j] = A === B ? Number(i === j) : dot(B.F[i], A.F[j]); this.rows[i * 4 + 3] = A === B ? 0 : dot(B.F[i], A.F[2]) * (RADIUS + A.base) - (i === 2 ? RADIUS + B.base : 0); }
    return { texture: this.card.out, nets: this.out, glide: this.glide, still: A === B && was.every((n, k) => n.x === (this.now as Told[])[k].x && n.y === (this.now as Told[])[k].y), frame: A, was: this.rows };
  }
  /** All that `FAR_WORDS` asks, for a program in use. `into`: from the ball's ways into the program's own (null: they are the ball's); `disc`: half the sun's width as a slope. False: nothing is known yet, and it says so. */
  put(gl: WebGL2RenderingContext, at: Record<string, WebGLUniformLocation | null>, into: ((v: Three) => Three) | null, disc: number, unit: number): boolean {
    gl.uniform1f(at.uOpens, 1 + (this.opening.now - 1) * this.strength); gl.uniform1f(at.uFarTall, this.tall);
    const t = this.tell(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t?.texture ?? null); gl.activeTexture(gl.TEXTURE0); if (t === null) { gl.uniform4f(at.uFarHow, 0, 0, 1, 0); return false; }
    const { F, base } = t.frame, s = lower([dot(this.light, F[0]), dot(this.light, F[1]), dot(this.light, F[2])], this.tall), l = Math.max(1e-3, Math.hypot(s[0], s[1])), tan = s[2] / l; F.forEach((v, k) => { const a = into === null ? v : into(v), n = (['uGx', 'uGy', 'uGz'] as const)[k]; if (at[n]) gl.uniform4f(at[n] as WebGLUniformLocation, a[0], a[1], a[2], dot(this.from, v) - (k === 2 ? RADIUS + base : 0)); }); gl.uniform1f(at.uFarBase, base);
    gl.uniform4fv(at.uFarNets, t.nets); gl.uniform4fv(at.uFarWas, t.was); gl.uniform4f(at.uFarHow, t.still ? 1 : 0, 0, t.glide, disc * (1 + tan * tan)); gl.uniform3f(at.uFarSun, s[0] / l, s[1] / l, tan); return true;
  }
}
/** A sun as low over the true land as it stands over the tall one. */
const lower = (s: Three, tall: number): Three => { const z = s[2] / tall, l = Math.sqrt(s[0] * s[0] + s[1] * s[1] + z * z); return [s[0] / l, s[1] / l, z / l]; };
/** Where a net lies whose land hasn't come: nobody asks there. */
const NOWHERE = 1e9;
/**
 * How much of the sun stands over the land, for whoever stands at `w` (metres in the frame, its height told from the base; `inLand` gives it).
 * uFar: the edges; uFarNets: their middles and layers, the last told and the new; uFarHow: x whether the nets lie where they lay, z how far the new has come in, w the sun's half width over how high it stands; uFarSun: toward the sun, one metre along the ground and what a ray rises on it. uFarWas: from the new one's frame into the last one's. uGx, uGy, uGz: from the eye into the new one's.
 */
const M = NETS.length;
export const FAR_WORDS = `uniform highp sampler2DArray uFar; uniform vec4 uFarNets[${M * 2}]; uniform vec4 uFarHow, uFarWas[3], uGx, uGy, uGz; uniform vec3 uFarSun; uniform float uFarTall, uFarBase; const float FAR_STEP[${M}] = float[${M}](${NETS.map((n) => num(n.step)).join(', ')}); float farOpen = 1.0;
vec4 farEdge(int a, vec2 at) { vec4 n = uFarNets[a]; return texture(uFar, vec3((at - n.xy) / (FAR_STEP[a % ${M}] * ${N}.0) + 0.5, n.z)); }
/* (A place on land drawn uFarTall times too tall stands at its true height here.) */
vec3 inLand(vec3 r) { vec3 w = vec3(dot(uGx.xyz, r) + uGx.w, dot(uGy.xyz, r) + uGy.w, dot(uGz.xyz, r) + uGz.w); if (uFarTall > 1.0) { float sea = -uFarBase - dot(w.xy, w.xy) / ${2 * RADIUS}.0; w.z = sea + (w.z - sea) / uFarTall; } return w; }
/* (Asked a sample or so along the sun's own way: else a steep wall would lie in the shade of its own sample. What is nearer than that the skins and the near square tell.) */
/* (Where only the sun has gone on, the edge itself glides from the last told to the new: uFarHow.x. Where the nets have moved, or stand in another frame, each is asked as it was shown, and the one fades into the other: their edges lie in the same place.) */
vec2 farLit1(vec3 w, int from, int k) { w += uFarSun * FAR_STEP[k] * (k == 0 ? ${num(ASIDE[0])} : ${num(ASIDE[1])}); vec4 e = farEdge(from + k, w.xy); if (from > 0 && uFarHow.x > 0.5 && uFarHow.z < 1.0) e = mix(farEdge(k, w.xy), e, uFarHow.z); float s = FAR_STEP[k], soft = min(e.y, 320.0 + 0.2 * e.y) * uFarHow.w + 0.03 * s; /* (From 400 m on the half-shade widens five times more slowly than the sun makes it: a choice for the eye, for one great edge has to stay an edge, and a wood's crowns be seen in it.) */ return vec2(smoothstep(-soft, soft, w.z + e.w - e.x + min(0.08 * s, 20.0)), e.z); }
vec2 farAll(vec3 w, int from) { for (int k = 0; k < ${M}; k += 1) { vec2 a = abs(w.xy - uFarNets[from + k].xy); float x = max(a.x, a.y) / (FAR_STEP[k] * 120.0); if (x >= 1.0) continue; vec2 l = farLit1(w, from, k); if (x > 0.85) l = mix(l, k + 1 < ${M} ? farLit1(w, from, k + 1) : vec2(1), (x - 0.85) / 0.15); return l; } return vec2(1); }
/* (What of the sky the land leaves the place is told along with it: farOpen.) */
float farLit(vec3 w) { if (uFarHow.w <= 0.0) return 1.0; vec2 l = farAll(w, ${M}); if (uFarHow.z < 1.0 && uFarHow.x < 0.5) l = mix(farAll(vec3(dot(uFarWas[0].xyz, w) + uFarWas[0].w, dot(uFarWas[1].xyz, w) + uFarWas[1].w, dot(uFarWas[2].xyz, w) + uFarWas[2].w), 0), l, uFarHow.z); farOpen = l.y; return l.x; }
`;
/** How high a place (`inLand`'s answer) stands over the cold air's floor: `Far.putFloor`. The last told floor sinks into the new one along with the shade. Past the picture's rim there is none. */
export const FLOOR_WORDS = `uniform sampler2D uFloor, uFloorWas; uniform vec4 uFloorAt; uniform vec2 uFloorWasAt;
float overFloor(vec3 w) { vec2 u = (w.xy - uFloorAt.xy) * uFloorAt.z, e = abs(u); float a = w.z - texture(uFloor, u + 0.5).r + 200.0 * smoothstep(0.42, 0.49, max(e.x, e.y)); if (uFloorAt.w < 1.0) { vec3 o = vec3(dot(uFarWas[0].xyz, w) + uFarWas[0].w, dot(uFarWas[1].xyz, w) + uFarWas[1].w, dot(uFarWas[2].xyz, w) + uFarWas[2].w); u = (o.xy - uFloorWasAt) * uFloorAt.z; e = abs(u); a = mix(o.z - texture(uFloorWas, u + 0.5).r + 200.0 * smoothstep(0.42, 0.49, max(e.x, e.y)), a, uFloorAt.w); } return a; }
`;
