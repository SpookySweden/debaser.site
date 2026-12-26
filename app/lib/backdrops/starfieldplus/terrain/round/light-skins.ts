/**
 * THE HILLS' SHADE AS THE SUN GOES ON (docs/lanes/land-for-all/BRIEF.md, THE LIGHT AT EVERY HOUR). A skin holds the shade its hills throw, as the sun stood when it was made. To make all of it anew is dear, and it waits for its square to come from a helper; but only
 * that one number of a skin knows the sun, and all it is told from lies on the card already: the heights of the square and of those it lies in, and its rivers. So the shade alone is told anew, by the same words (`words.ts`, LEANS and HILLS: the very numbers a
 * new skin has).
 *
 * (LAND WITHOUT WATER brought this file over from claude/land-for-all for its own worlds alone, `Round.light`: their shade is hard and blue, and a new skin beside an old one, each with its own sun's shade, stood there in patches. Left out is what a river's cut
 * needs, for here nothing flows. On the day that lane is on main its own file takes this one's place.)
 *
 * SOME A PICTURE, never all: as many as keep what one sees within `GOAL` of the sun and what lies ready beside the picture within `BESIDE`, the near ones first; no more than `MOST`, nor longer than `SPEND` on this thread.
 */
import { Programs } from './programs';
import { CORE, EDGE, FACES, RADIUS, SIDE, dot, nameOf, splitAt, type Eye, type Skin, type Square, type Three } from './squares';
import { PAPER_FROM, PAPER_LEVELS } from './paper';
import { ABOVE, HILLS, LEANS, SKIN } from './words';
import type { Round } from './round';

/** Degrees of sun a skin may be behind before it is told anew, in sight and beside it; under the least none is. */
export const GOAL = 0.8, BESIDE = 2.4, LEAST = 0.25;
/** (A square that lies in the night has no shade to tell: from three degrees and a half before its sunrise on it is told again.) */
const NIGHT = -0.06;
/** Skins in a picture at the most; milliseconds of this thread they may take (one is always done). */
const MOST = 6, SPEND = 1.2;
const HEAD = '#version 300 es\nprecision highp float; precision highp int; precision highp sampler2DArray; precision highp sampler2D;\n', FULL = `${HEAD}void main() { gl_Position = vec4(gl_VertexID == 1 ? 3 : -1, gl_VertexID == 2 ? 3 : -1, 0, 1); }`;
/** (Kept as a skin's own bytes are: rounded once, the same way.) */
const RELIT = `${HEAD}uniform sampler2DArray uH, uW; uniform int uMany; uniform float uLayer[${ABOVE + 1}]; uniform vec3 uPlace[${ABOVE + 1}]; uniform float uStep, uClose; uniform vec3 uAt; uniform vec4 uSun, uRight, uUp, uOut; out vec4 oC;
float high(int n, vec2 s) { return texture(uH, vec3((s + ${EDGE}.5) / ${SIDE}.0, uLayer[n])).r; }
float own(ivec2 s) { return texelFetch(uH, ivec3(s + ${EDGE}, int(uLayer[0])), 0).r; }
float dugOver(int n, vec2 s) { return 0.0; }
void main() { ivec2 s = ivec2(gl_FragCoord.xy) - 1; float z = own(s), river = uClose > 0.5 ? 0.0 : smoothstep(0.45, 0.55, texelFetch(uW, ivec3(ivec2(gl_FragCoord.xy), int(uLayer[0])), 0).r);
${LEANS}${HILLS}  oC = vec4(floor(clamp(shade, 0.0, 1.0) * 255.0 + 0.5) / 255.0); }`;
const HALF = `${HEAD}uniform sampler2D uP; out vec4 oC; void main() { ivec2 p = ivec2(gl_FragCoord.xy) * 2; oC = vec4((texelFetch(uP, p, 0).a + texelFetch(uP, p + ivec2(1, 0), 0).a + texelFetch(uP, p + ivec2(0, 1), 0).a + texelFetch(uP, p + ivec2(1, 1), 0).a) * 0.25); }`;
const PUT = `${HEAD}uniform sampler2D uP; out vec4 oC; void main() { oC = texelFetch(uP, ivec2(gl_FragCoord.xy), 0); }`;
type Its = NonNullable<Round['card']>;
/** Degrees between two ways that lie close by one another. */
export const between = (a: Three, b: Three): number => Math.sqrt(Math.max(0, 2 - 2 * dot(a, b))) * (180 / Math.PI);

export class SkinLight {
  /** What the last picture did: skins told anew, how far behind the oldest in sight is (degrees), and the oldest that lies ready; this thread's milliseconds. */
  readonly told = { relit: 0, behind: 0, beside: 0, ms: 0, skins: 0 };
  /** Off: a skin's shade comes only with a whole new skin, as before (`choose.ts`, sunGone). */
  on = true;
  private card: { gl: WebGL2RenderingContext; programs: Programs; work: WebGLTexture[]; frames: WebGLFramebuffer[]; into: WebGLFramebuffer } | null = null;
  private readonly was: Three = [0, 0, 0]; private step = 0;
  /** Is the shade told here? (Where somebody has dug a whole new skin is, for only that knows the strokes.) */
  tells(R: Round): boolean { return this.on && (R.hand === null || R.hand.strokes.length === 0); }
  made(s: Skin | undefined, S: Square, cuts: readonly number[]): void { if (s !== undefined) s.lit = { l: S.l, f: S.f, i: S.i, j: S.j, close: S.layers !== undefined, cuts: cuts.length > 0 ? Float32Array.from(cuts) : null }; }
  private start(gl: WebGL2RenderingContext): NonNullable<SkinLight['card']> {
    if (this.card !== null && this.card.gl === gl) return this.card; gl.activeTexture(gl.TEXTURE0);
    const work = [0, 1, 2].map((m) => { const t = gl.createTexture() as WebGLTexture; gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, SKIN >> m, SKIN >> m); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); return t; });
    const frames = work.map((t) => { const f = gl.createFramebuffer() as WebGLFramebuffer; gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return f; });
    return (this.card = { gl, programs: new Programs(gl, 'light', [['relit', [FULL, RELIT]], ['half', [FULL, HALF]], ['put', [FULL, PUT]]]), work, frames, into: gl.createFramebuffer() as WebGLFramebuffer });
  }
  private readonly seen = new Map<Skin, number>();
  /** One picture's share, after its land is chosen and made ready. `whole`: a still, which waits for all. */
  prepare(gl: WebGL2RenderingContext, R: Round, c: Its, eye: Eye, dt = 0, whole = false): void {
    const { sun } = R.look, { told, was, seen } = this, first = was[0] === 0 && was[1] === 0 && was[2] === 0, step = first ? 0 : between(was, sun); was[0] = sun[0]; was[1] = sun[1]; was[2] = sun[2]; told.relit = 0; told.ms = 0;
    // (How fast it goes, a picture; a leap is no pace.)
    this.step = step > 5 ? this.step : this.step + (step - this.step) * (step > this.step ? 0.5 : 0.1); const card = this.start(gl); if (!this.tells(R) || !card.programs.look() || gl.isContextLost()) return; const began = performance.now(); seen.clear();
    // What of it is in the picture, by how near: a piece's own skin and the one it lies on. (What is drawn as a map has no shade.)
    for (const { node: n, far } of R.drawn) { if (far > 1e8 || (n.l <= PAPER_LEVELS && (n.l < 2 || far * eye.cell >= PAPER_FROM))) continue; for (const s of [R.choice.skinOf(n), R.choice.skinOver(n)]) if (s !== null && s.lit !== undefined && !seen.has(s)) seen.set(s, far); }
    const todo: { s: Skin; due: number }[] = []; let old = 0, oldest = 0, ready = 0, worst = 0; const near = Math.max(400, (eye.up ?? 0) * 4);
    for (const s of R.skins.values()) { if (s.lit === undefined || dot(s.mid, sun) < NIGHT) continue; ready += 1; const a = between(s.sun, sun), far = seen.get(s); worst = Math.max(worst, a); if (dot(s.mid, sun) < 0) { /* (no sun there yet: nobody sees how old it is) */ } else if (far !== undefined) old = Math.max(old, a); else oldest = Math.max(oldest, a); if (a > LEAST) todo.push({ s, due: far === undefined ? a / BESIDE : (a / GOAL) * (far < near ? 1.3 : 1) }); }
    told.behind = old; told.beside = oldest; told.skins = ready; if (todo.length === 0) return;
    const pace = 1.25 * this.step * (seen.size / GOAL + (ready - seen.size) / BESIDE), slow = Math.min(2.5, Math.max(1, dt / 0.04)) /* (Where pictures are few the sun goes on by more in each.) */, many = whole ? todo.length : Math.min(Math.round(MOST * slow), old > 2 || worst > 3 ? 99 : Math.max(1, Math.ceil(pace))); todo.sort((p, q) => q.due - p.due);
    // (Those not yet due wait: with a slow sun most pictures have none to do.)
    for (let k = 0; k < Math.min(many, todo.length); k += 1) { if (!whole && ((k > 0 && performance.now() - began > SPEND * slow) || (todo[k].due < 0.6 && k >= Math.ceil(pace) && old <= GOAL))) break; this.relight(gl, R, c, card, todo[k].s); told.relit += 1; }
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D_ARRAY, null); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, null); gl.bindVertexArray(null);
    // (How far behind it is now, for whoever holds it to a bound.)
    old = oldest = 0; for (const s of R.skins.values()) if (s.lit !== undefined && dot(s.mid, sun) >= 0) { const a = between(s.sun, sun); if (seen.has(s)) old = Math.max(old, a); else oldest = Math.max(oldest, a); } told.behind = old; told.beside = oldest; told.ms = performance.now() - began;
  }
  private readonly layers = new Float32Array(ABOVE + 1); private readonly places = new Float32Array((ABOVE + 1) * 3);
  private relight(gl: WebGL2RenderingContext, R: Round, c: Its, { programs: { done: P }, work, frames, into }: NonNullable<SkinLight['card']>, s: Skin): void {
    const { l, f, i, j, close } = s.lit as NonNullable<Skin['lit']>, { sun } = R.look, side = 2 / 4 ** l, step = (side * RADIUS) / CORE, F = FACES[f], { p, at } = P.relit; let many = 0;
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.colorMask(true, true, true, true); gl.useProgram(p); gl.bindVertexArray(c.none);
    for (let e = 0; e <= ABOVE && e <= l; e += 1) { const k = 4 ** e, a = Math.floor(i / k), b = Math.floor(j / k), u = e === 0 ? s.layer : R.skins.get(nameOf(l - e, f, a, b))?.layer; if (u === undefined) break; this.layers[e] = u; this.places[e * 3] = ((i - a * k) * CORE) / k; this.places[e * 3 + 1] = ((j - b * k) * CORE) / k; this.places[e * 3 + 2] = 1 / k; many += 1; }
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D_ARRAY, c.rivers); gl.uniform1i(at.uW, 1); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, c.h); gl.uniform1i(at.uH, 0);
    gl.uniform1i(at.uMany, many); gl.uniform1fv(at.uLayer, this.layers); gl.uniform3fv(at.uPlace, this.places); gl.uniform1f(at.uStep, step); gl.uniform1f(at.uClose, close ? 1 : 0); gl.uniform3f(at.uAt, -1 + i * side, -1 + j * side, side / CORE); gl.uniform4f(at.uSun, sun[0], sun[1], sun[2], R.tallOf(splitAt(side * RADIUS, 0.0025, R.knobs.stepCells) * 0.5)); gl.uniform4f(at.uOut, F[0], F[1], F[2], 0); gl.uniform4f(at.uRight, F[3], F[4], F[5], 0); gl.uniform4f(at.uUp, F[6], F[7], F[8], 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frames[0]); gl.viewport(0, 0, SKIN, SKIN); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindTexture(gl.TEXTURE_2D_ARRAY, null);
    gl.useProgram(P.half.p); gl.uniform1i(P.half.at.uP, 0); for (let m = 1; m < 3; m += 1) { gl.bindTexture(gl.TEXTURE_2D, work[m - 1]); gl.bindFramebuffer(gl.FRAMEBUFFER, frames[m]); gl.viewport(0, 0, SKIN >> m, SKIN >> m); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    // (Into the skin, of its four numbers the last alone.)
    gl.useProgram(P.put.p); gl.uniform1i(P.put.at.uP, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, into); gl.colorMask(false, false, false, true);
    for (let m = 0; m < 3; m += 1) { gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, c.skin[0], m, s.layer); gl.bindTexture(gl.TEXTURE_2D, work[m]); gl.viewport(0, 0, SKIN >> m, SKIN >> m); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    gl.colorMask(true, true, true, true); s.sun = [sun[0], sun[1], sun[2]];
  }
}
