/**
 * THE GREAT SHADOW (docs/lanes/great-shadow/BRIEF.md, 5): the air between the eye and the land knows the shade.
 *
 * MIST lies where cold air runs together in a clear, still night: over the lowest ground round about, a lake's level, sixty metres deep, in three thin sheets with gaps, and under it all a lid of haze. It is there in the first hours after sunrise and over wet
 * land only. Where it stands over the shade's edge it glows, the more the nearer one looks to the sun; below that it has the sky's blue and no more. THE PLAIN VEIL of far things is told the same way: as much of the way as lies in shade is blue.
 *
 * It is told after the land is drawn, from how far off each cell is, at a quarter of the cells, and laid on the picture by whose depth is like whose. A thin sheet isn't searched for by many looks along the way: where the way crosses it is worked out, and there one
 * looks for its gaps and its light. So a cell costs four looks along the way (shade, floor) and one for each sheet; without mist four, and only where the way is over a kilometre long.
 */
import { VEIL_FOR_CARD } from '../one-air';
import { FAR_WORDS, type Far } from './far';
import type { Look } from './round';
import { FACES, RADIUS, dot, type Eye, type Square, type Three } from './squares';
import { squareAt } from './air-lit';

/** How much light a metre of mist takes, how deep it is; the same for the lid of haze, and how high that reaches over the floor; from how far off all of it counts (what is near keeps its colours: a choice for the eye), and how far it is told. */
const MIST = { thick: 0.009, deep: 60, lid: 0.00012, lidAt: 350, from: 270, to: 16_000 } as const;
/** The chance numbers' picture is so many wide (`words.ts`). */
const CHANCES = 256;
const f1 = (v: number): string => (Number.isInteger(v) ? `${v}.0` : `${v}`);
const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

const HEAD = '#version 300 es\nprecision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray;\n', FULL = `${HEAD}void main() { gl_Position = vec4(gl_VertexID == 1 ? 3 : -1, gl_VertexID == 2 ? 3 : -1, 0, 1); }`;
const AIRF = `${HEAD}${VEIL_FOR_CARD}${FAR_WORDS}
uniform sampler2D uDepth, uFloor, uChances; uniform vec3 uFloorAt, uRight, uDown, uAhead, uSun, uSunInk, uSkyInk, uThere, uRound, uFaceA, uFaceB, uFaceO, uEye; uniform vec4 uLens; uniform vec2 uHalf, uSize; uniform float uMuch; out vec4 oC;
/* uFloorAt: the middle of the floor's picture in the frame, and one over how wide it is. uHalf: half the picture's width and height as slopes. uLens: how the depth is told (words.ts). uFaceA, B, O: a cube's face, to tell places on the ground by, whatever the frame. uMuch: how much mist there is. */
float floorAt(vec2 w) { vec2 u = (w - uFloorAt.xy) * uFloorAt.z + 0.5; vec2 e = abs(u - 0.5); return texture(uFloor, u).r - 200.0 * smoothstep(0.42, 0.49, max(e.x, e.y)); } /* (Past the picture's rim there is none.) */
float chance(vec2 p) { vec2 i = floor(p), t = p - i; t = t * t * (3.0 - 2.0 * t); return textureLod(uChances, (i + t + 0.5) / ${f1(CHANCES)}, 0.0).r; }
/* How much of a bell so narrow a way meets that goes evenly from a to b over its middle, as a share of its length; and where on the way the most of it lies. */
float bell(float x) { float a = abs(x), t = 1.0 / (1.0 + 0.47047 * a); return sign(x) * (1.0 - t * (0.3480242 + t * (-0.0958798 + t * 0.7478556)) * exp(-a * a)); }
float met(float a, float b, float wide) { float d = (b - a) / wide; return abs(d) < 0.02 ? exp(-a * a / (wide * wide)) : 0.8862269 * (bell(b / wide) - bell(a / wide)) / d; }
float lobe(float g, float c) { return (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * c, 1.5); }
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy) * 2; float depth = texelFetch(uDepth, c, 0).r; vec2 n = (vec2(c) + 0.5) / uSize * 2.0 - 1.0; vec3 way = uAhead + uRight * n.x * uHalf.x - uDown * n.y * uHalf.y; float l = length(way); way /= l;
  bool sky = depth >= 0.99999; float off = sky ? 1e9 : exp2((2.0 * depth - 1.0 - uLens.w) / uLens.z) * l, end = min(off, ${f1(MIST.to)}); oC = vec4(0); if (off < (uMuch > 0.0 ? ${f1(MIST.from)} : 1000.0) || (sky && uMuch <= 0.0)) return;
  /* FOUR LOOKS along the way: how high over the cold air's floor, and whether in the sun. */
  float at_[5], over[5], lit[5]; at_[0] = min(${f1(MIST.from)}, end); lit[0] = 1.0; over[0] = 0.0; vec3 w = inLand(way * at_[0]); if (uMuch > 0.0) over[0] = w.z - floorAt(w.xy);
  float dark = 0.0; for (int k = 1; k < 5; k += 1) { at_[k] = mix(at_[0], end, pow(float(k) * 0.25, 1.6)); w = inLand(way * at_[k]); if (uMuch > 0.0) over[k] = w.z - floorAt(w.xy); w = inLand(way * (at_[k] + at_[k - 1]) * 0.5); lit[k] = farLit(w); dark += (1.0 - lit[k]) * (at_[k] - at_[k - 1]); } dark /= max(1.0, end - at_[0]);
  float to = dot(way, uSun), glow = 0.25 * (0.55 * lobe(0.72, to) + 0.45 * lobe(0.05, to)); vec3 sun = pow(uSunInk, vec3(2.2)) * min(1.1, glow) * 1.7, blue = pow(uSkyInk, vec3(2.2)) * vec3(1.25, 1.4, 1.6), light = vec3(0); float all = 0.0;
  if (uMuch > 0.0) {
    for (int k = 1; k < 5; k += 1) { float o = (at_[k] - at_[k - 1]) * ${MIST.lid} * uMuch * (1.0 - smoothstep(${f1(MIST.lidAt * 0.7)}, ${f1(MIST.lidAt * 1.25)}, 0.5 * (over[k] + over[k - 1]))); all += o; light += o * (blue + sun * lit[k]); }
    /* THE SHEETS, the lowest the thickest: where the way crosses each, how much of it, and there its gaps and its light. */
    for (int s = 0; s < 3; s += 1) { float mid = ${f1(MIST.deep)} * (0.12 + 0.38 * float(s)), wide = ${f1(MIST.deep)} * (0.15 - 0.03 * float(s)), sum = 0.0, where = 0.0;
      for (int k = 1; k < 5; k += 1) { float a = over[k - 1] - mid, b = over[k] - mid, o = (at_[k] - at_[k - 1]) * met(a, b, wide); sum += o; where += o * mix(at_[k - 1], at_[k], abs(b - a) < 1e-3 ? 0.5 : clamp(-a / (b - a), 0.0, 1.0)); }
      if (sum < 0.5) continue; vec3 r = way * where / sum, p = uEye + r; p.xy = vec2(dot(p, uFaceA), dot(p, uFaceB)) / dot(p, uFaceO) * ${f1(RADIUS)}; float f = float(s), gaps = 0.6 * chance(p.xy / vec2(640.0, 420.0) + vec2(31.0, 7.0) * f) + 0.4 * chance(p.xy / vec2(170.0, 130.0) + vec2(5.0, -9.0) * f), o = sum * ${MIST.thick} * uMuch * (1.0 - 0.25 * f) * smoothstep(0.3 + 0.12 * f, 0.62 + 0.08 * f, gaps); if (o < 0.002) continue; w = inLand(r); all += o; light += o * (blue + sun * farLit(w)); }
  }
  float much = 1.0 - exp(-all); vec3 ink = all > 0.0 ? pow(light / all, vec3(1.0 / 2.2)) : vec3(0); oC = vec4(ink * much, much);
  /* THE PLAIN VEIL: so much of it as hangs in shade has the sky's blue alone. */
  if (!sky && off > 1000.0 && dark > 0.0) { w = inLand(way * end); float sea = -uFarBase - dot(w.xy, w.xy) / ${f1(2 * RADIUS)}; vec3 e = inLand(vec3(0)), v = oneVeil(max(0.0, e.z + uFarBase) * 0.001, max(0.0, w.z - sea) * 0.001, off * 0.001), up = normalize(uGz.xyz); float across = 1.0 - dot(way, up) * dot(way, up), a = dot(v, vec3(0.3333)) * dark * min(1.0, end / off) * smoothstep(1000.0, 1800.0, off) * uShadeOn_; oC = oC + (1.0 - oC.a) * a * vec4(mix(uRound, uThere, across * across) * vec3(0.5, 0.58, 0.72), 1); }
}`.replace('uniform float uMuch;', 'uniform float uMuch, uShadeOn_;');
/** Laid on the picture: of the four told round a cell those count that are as far off as it is, so no mist lies over a near slope's edge. */
const LAYF = `${HEAD}uniform sampler2D uAir, uDepth; out vec4 oC;
void main() { ivec2 p = ivec2(gl_FragCoord.xy), most = textureSize(uAir, 0) - 1; float d = texelFetch(uDepth, p, 0).r, sum = 0.0; vec2 q = (vec2(p) - 0.0) * 0.5, t = fract(q); ivec2 i = ivec2(floor(q)); vec4 all = vec4(0);
  for (int k = 0; k < 4; k += 1) { ivec2 o = ivec2(k & 1, k >> 1), h = min(i + o, most); float s = (o.x == 1 ? t.x : 1.0 - t.x) * (o.y == 1 ? t.y : 1.0 - t.y) * (0.0005 + exp(-400.0 * abs(texelFetch(uDepth, h * 2, 0).r - d))); all += s * texelFetch(uAir, h, 0); sum += s; } oC = sum > 0.0 ? all / sum : vec4(0); }`;

type Card = { gl: WebGL2RenderingContext; air: WebGLProgram; lay: WebGLProgram; at: Record<string, WebGLUniformLocation | null>; put: Record<string, WebGLUniformLocation | null>; none: WebGLVertexArrayObject; t: WebGLTexture; f: WebGLFramebuffer; w: number; h: number };
export class Air {
  /** Is any of it told? (To measure without.) */
  on = true;
  /** How much mist there was in the last picture, 0 to 1. */
  much = 0;
  private card: Card | null = null;
  private wet = { name: '', much: 0 };
  lost(): void { this.card = null; }

  /** HOW MUCH MIST the hour, the land and the height leave: the first hours after sunrise, wet land, no higher than some kilometres. (What the night was like nobody tells yet: `Look.still`, 0 to 1; not told, it was still and clear.) */
  mistFor(eye: Eye, look: Look, get: (l: number, f: number, i: number, j: number) => Square | null): number {
    const r = Math.sqrt(dot(eye.at, eye.at)), u: Three = [eye.at[0] / r, eye.at[1] / r, eye.at[2] / r], l = Math.hypot(u[0], u[2]) || 1e-9, high = dot(look.sun, u), east = (look.sun[0] * u[2] - look.sun[2] * u[0]) / l / Math.sqrt(Math.max(1e-6, 1 - high * high)), up = eye.up ?? 0;
    const much = (look.still ?? 1) * smooth(-0.1, 0.05, high) * (1 - smooth(0.34, 0.53, high)) * smooth(0, 0.25, east) * (1 - smooth(2500, 6000, up)); if (much <= 0) return 0;
    const q = squareAt(5, u); if (q.name !== this.wet.name) { const S = get(5, q.f, q.i, q.j); if (S !== null) { let n = 0, wet = 0; for (let k = 0; k < S.wet.length; k += 37) { n += 1; const what = S.kind[k]; if (what === 6 || (what >= 9 && what <= 12)) continue; wet += what >= 13 ? 1 : smooth(0.25, 0.45, S.wet[k] / 255); } this.wet = { name: q.name, much: smooth(0.3, 0.7, wet / n) }; } } /* (Crust, sand, snow, ice and salt have none.) */
    return much * this.wet.much;
  }
  private start(gl: WebGL2RenderingContext, w: number, h: number): Card {
    let c = this.card; if (c === null || c.gl !== gl) {
      gl.getExtension('EXT_color_buffer_float'); const program = (f: string): WebGLProgram => { const p = gl.createProgram() as WebGLProgram; for (const [k, t] of [[gl.VERTEX_SHADER, FULL], [gl.FRAGMENT_SHADER, f]] as const) { const s = gl.createShader(k) as WebGLShader; gl.shaderSource(s, t); gl.compileShader(s); gl.attachShader(p, s); } gl.linkProgram(p); if (gl.getProgramParameter(p, gl.LINK_STATUS) !== true && !gl.isContextLost()) throw new Error(`air: ${gl.getProgramInfoLog(p)} ${(gl.getAttachedShaders(p) ?? []).map((s) => gl.getShaderInfoLog(s)).join(' ')}`); return p; };
      const air = program(AIRF), lay = program(LAYF), of = (p: WebGLProgram): Card['at'] => { const at: Card['at'] = {}; for (let k = 0, n = (gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) as number) || 0; k < n; k += 1) { const u = gl.getActiveUniform(p, k); if (u !== null) at[u.name.replace('[0]', '')] = gl.getUniformLocation(p, u.name); } return at; };
      c = this.card = { gl, air, lay, at: of(air), put: of(lay), none: gl.createVertexArray() as WebGLVertexArrayObject, t: gl.createTexture() as WebGLTexture, f: gl.createFramebuffer() as WebGLFramebuffer, w: 0, h: 0 };
    }
    if (c.w !== w || c.h !== h) { gl.deleteTexture(c.t); c.t = gl.createTexture() as WebGLTexture; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, c.t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, w, h); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, c.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, c.t, 0); c.w = w; c.h = h; }
    return c;
  }
  /** Is there anything to tell for this eye? */
  wanted(eye: Eye, look: Look, far: Far): boolean { this.much = 0; if (!this.on || far.strength <= 0 || far.tell() === null) return false; this.much = far.floor() === null ? 0 : this.mistFor(eye, look, far.get); return this.much > 0.004 || dot(look.sun, eye.at) > 0; }
  /** Over the picture in `into`, whose depth is `depth`; `lens`: how that is told; `chances`: the chance numbers' picture. */
  draw(gl: WebGL2RenderingContext, eye: Eye, look: Look, far: Far, depth: WebGLTexture, chances: WebGLTexture, lens: readonly [number, number, number, number], disc: number, into: WebGLFramebuffer): void {
    const c = this.start(gl, (eye.w + 1) >> 1, (eye.h + 1) >> 1), { at } = c, f3 = (n: string, v: ArrayLike<number>): void => { gl.uniform3f(at[n], v[0], v[1], v[2]); }, floor = far.floor(), much = this.much > 0.004 && floor !== null ? this.much : 0; let face = 0, top = -1e99; FACES.forEach((F, k) => { const d = dot(eye.at, F); if (d > top) { top = d; face = k; } }); const F = FACES[face];
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.useProgram(c.air); gl.bindFramebuffer(gl.FRAMEBUFFER, c.f); gl.viewport(0, 0, c.w, c.h); far.put(gl, at, null, disc, 12); gl.uniform1i(at.uFar, 12);
    ([[depth, 'uDepth'], [floor?.texture ?? null, 'uFloor'], [chances, 'uChances']] as const).forEach(([t, n], k) => { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(at[n], k); });
    gl.uniform3f(at.uFloorAt, floor?.x ?? 0, floor?.y ?? 0, 1 / (floor?.wide ?? 1)); f3('uRight', eye.right); f3('uDown', eye.down); f3('uAhead', eye.ahead); f3('uSun', look.sun); f3('uSunInk', look.sunInk); f3('uSkyInk', look.skyInk); f3('uThere', look.there); f3('uRound', look.round); f3('uEye', eye.at); f3('uFaceO', F.slice(0, 3)); f3('uFaceA', F.slice(3, 6)); f3('uFaceB', F.slice(6, 9));
    gl.uniform4f(at.uLens, lens[0], lens[1], lens[2], lens[3]); gl.uniform2f(at.uHalf, (eye.w * eye.cell) / 2, (eye.h * eye.cell) / 2); gl.uniform2f(at.uSize, eye.w, eye.h); gl.uniform1f(at.uMuch, much); gl.uniform1f(at.uShadeOn_, far.strength); gl.uniform4fv(at.uAirClean, look.air.uAirClean); gl.uniform4fv(at.uAirLow, look.air.uAirLow); gl.uniform2fv(at.uAirBend, look.air.uAirBend);
    gl.bindVertexArray(c.none); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.useProgram(c.lay); gl.bindFramebuffer(gl.FRAMEBUFFER, into); gl.viewport(0, 0, eye.w, eye.h); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, c.t); gl.uniform1i(c.put.uAir, 1); gl.uniform1i(c.put.uDepth, 0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND); gl.bindVertexArray(null);
    for (const k of [12, 2, 1, 0]) { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(k === 12 ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D, null); }
  }
}

