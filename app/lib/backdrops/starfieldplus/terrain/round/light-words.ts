/**
 * THE LIGHT AT EVERY HOUR, for the card: what the sun's own light and the day's sky leave dark (`light-now.ts` has the numbers). Three programs read it: the land's, the map's, and what stands near. By day none of it is asked for (`uNight.w`, and where the sun
 * stands over some six degrees), and every cell is what it was.
 */
import type { Look } from './round';
import type { Three } from './squares';

/** uNight: the night sky's light on level ground, and 1 where any of this may be in the picture; uLampWay, uLamp: the strongest light of the night; uTwoWay, uTwo: the lesser sun, w how bright a day it makes; uNightAir: the air at night, w how many times lighter the far air is here than its place on the ball says. */
export const LIGHT_UNIFORMS = 'const float SHEEN = 0.55; uniform vec4 uNight, uTwoWay, uNightAir; uniform vec3 uLampWay, uLamp, uTwo; uniform float uSide; uniform vec4 uMoons[4]; uniform vec3 uMoonInks[4];';
/** THE EYE OPENS TO A LOW SUN: how much of its light a face has that is turned to it by `f`, the sun `z` high there. From twenty degrees down level ground keeps what it had, and what faces the sun goes on toward the brightest there is, never past it; so long shades lie beside bright land. */
const FALLS = `float sunFalls(float f, float z) { float y = min(1.25, max(0.0, f) * 1.22); if (uNight.w > 0.0 && z < 0.342) y = mix(y, 1.2 * (1.0 - exp(-max(0.0, f) * 0.5 / max(z, 0.03))), 1.0 - smoothstep(0.2, 0.342, z)); return y; }`;
/** WHERE THE SKY'S LIGHT COMES FROM in the evening: a third of it from where the sun glows, 25 degrees up, so in a hill's shade a thing has a lighter and a darker face. `to`: how a face looks toward that (its cosine), against level ground's. */
const SIDES = `float fromGlow(float to) { return 1.0 + uSide * (clamp(to / 0.4226, 0.0, 2.2) - 1.0); }`;
/** WHAT HANGS IN THE SKY, IN THE WATER, where a mirror would have it, drawn out toward one as waves do. `r`: the way a look goes on from the water; `up` straight up there. */
const MIRROR = `vec3 moonsIn(vec3 r, vec3 up) { vec3 sum = vec3(0); float rz = dot(r, up); vec3 rh = normalize(r - up * rz + 1e-6); for (int k = 0; k < 4; k += 1) { float wide = uMoons[k].w; if (wide <= 0.0) break; vec3 L = uMoons[k].xyz; float z = dot(L, up); vec3 h = normalize(L - up * z + 1e-6); if (dot(h, rh) <= 0.0) continue; float a = length(cross(rh, h)) * sqrt(max(0.0, 1.0 - z * z)), b = rz - z, e = (a * a + b * b * 0.2) / (wide * wide); sum += uMoonInks[k] * (exp(-e) + 0.22 * exp(-e * 0.05)); } return sum; }`;
/** ...for the land and the map. `up`: straight up there; `sun_`: the sun's way there, east-like, north-like and up; `g`: how the ground leans, `level` its own up; `open`: how much of the sky it sees; `flat_`: how level one looks (vDown). */
export const LIGHT_WORDS = `${LIGHT_UNIFORMS}
${FALLS}
${SIDES}
${MIRROR}
/* A far body's way as the sun's is told there: by the sun's own two sides, so that no corner has to hand it on. */
vec3 besides(vec3 way, vec3 up, vec3 sun_) { vec3 S = uSun - up * sun_.z; float l = max(1e-6, dot(sun_.xy, sun_.xy)); return vec3((sun_.xy * dot(way, S) + vec2(-sun_.y, sun_.x) * dot(way, cross(up, S))) / l, dot(way, up)); }
void otherLight(inout vec3 c, inout vec3 far_, vec3 ink, float open, vec2 g, float level, float wet, float flat_, vec3 up, vec3 sun_, vec3 mirror) {
  float s = smoothstep(-0.2, 0.1, sun_.z), dark = 1.0 - s, air = 0.04 + 0.96 * smoothstep(-0.15, 0.2, sun_.z), was = air;
  if (uTwoWay.w > 0.0) { vec3 t = besides(uTwoWay.xyz, up, sun_); float s2 = uTwoWay.w * smoothstep(-0.2, 0.1, t.z); c += ink * (uSkyInk * open * 0.95 * max(0.0, s2 - s) + min(1.25, max(0.0, (t.z - dot(g, t.xy)) * level) * 1.22) * smoothstep(-0.03, 0.06, t.z) * uTwo); dark = min(dark, 1.0 - s2); air = max(air, uTwoWay.w * smoothstep(-0.15, 0.2, t.z)); }
  far_ *= min(1.0, air * uNightAir.w) / was; if (dark <= 0.0) return; far_ = max(far_, uNightAir.rgb * dark);
  /* (In failing light all colours leave together: nightlight.ts.) */
  vec3 m = besides(uLampWay, up, sun_), own = vec3(dot(ink, vec3(0.3, 0.59, 0.11))), dull = mix(ink, own, 0.7 * dark) * (0.8 + 0.4 * own.x); /* (...and what is dark by its own stuff keeps its step from what is light: a wood from a meadow.) */ c += dark * dull * (open * uNight.rgb + max(0.0, (m.z - dot(g, m.xy)) * level) * smoothstep(0.0, 0.1, m.z) * uLamp);
  if (wet > 0.0) c = mix(c, mirror * min(1.0, air * uNightAir.w), dark * wet * 0.75 * pow(1.0 + min(0.0, flat_), 3.0)) + dark * wet * SHEEN * (uNight.rgb + 0.6 * max(0.0, m.z) * uLamp) + dark * wet * 0.6 * moonsIn(reflect(normalize(vR), up), up); /* (By night water is what gives the sky back: lighter and bluer than the ground beside it, from any side.) */
}
`;
/** ...and for what stands near, in the place's own ways: no slopes are known there, only how far a thing is turned up. */
export const LIGHT_WORDS_NEAR = `${LIGHT_UNIFORMS}
${FALLS}
${SIDES}
${MIRROR}
/* (Whoever knows how his face is turned says it before inked; else it is as level ground.) */
float gSide = 1.0; void sided(vec3 n) { if (uSide > 0.0) gSide = fromGlow(dot(n, vec3(normalize(uSun.xy + 1e-5) * 0.9063, 0.4226))); }
float darkHere() { return 1.0 - max(smoothstep(-0.2, 0.1, uSun.z), uTwoWay.w * smoothstep(-0.2, 0.1, uTwoWay.z)); }
vec3 otherNear(vec3 c, vec3 ink, float up, float open) {
  float s = smoothstep(-0.2, 0.1, uSun.z), dark = 1.0 - s; if (uTwoWay.w > 0.0) { float s2 = uTwoWay.w * smoothstep(-0.2, 0.1, uTwoWay.z); c += ink * (domeOn(uSkyInk, up, open) * 0.95 * max(0.0, s2 - s) + (0.35 + 0.35 * up) * max(0.0, uTwoWay.z) * 1.22 * open * uTwo); dark = min(dark, 1.0 - s2); }
  if (dark <= 0.0) return c; vec3 dull = mix(ink, vec3(dot(ink, vec3(0.3, 0.59, 0.11))), 0.7 * dark); return c + dark * dull * mix(0.45, 1.0, open * (0.5 + 0.5 * up)) * (uNight.rgb + (0.35 + 0.45 * max(0.0, up)) * max(0.0, uLampWay.z) * uLamp); }
float farDay(float was) { return min(1.0, max(was, uTwoWay.w * smoothstep(-0.15, 0.2, uTwoWay.z)) * uNightAir.w); }
/* The sky's light where a program has none of the day in it (water): the day's, going over into the night's. */
vec3 skyHere() { if (uNight.w <= 0.0) return uSkyInk; float dark = darkHere(); return dark <= 0.0 ? uSkyInk : uSkyInk * (1.0 - 0.95 * dark) + uNight.rgb * dark; }
`;
const MOON = new Float32Array(28);
/** HOW MUCH OF THE NIGHT'S LIGHT THERE IS from so high up (metres): all of it where one is under it, down to four tenths from out in space, where one's eye has the day side beside it and a world is told by its phase. */
export function nightFrom(up: number): number { const t = Math.min(1, Math.max(0, Math.log(Math.max(1, up) / 4e5) / Math.log(15))); return 1 - 0.6 * t * t * (3 - 2 * t); }
/** `into`: the ball's ways told in the program's own (null: they are the same). A look without a night (a bench's own) is lit as ever. */
export function tellNight(gl: WebGL2RenderingContext, at: Record<string, WebGLUniformLocation | null>, look: Look, into: ((v: Three) => Three) | null, much = 1): void {
  const n = look.night; if (n === undefined) { gl.uniform4f(at.uNight, 0, 0, 0, 0); gl.uniform4f(at.uTwoWay, 0, 0, 1, 0); gl.uniform4f(at.uNightAir, 0, 0, 0, 1); gl.uniform1f(at.uSide, 0); return; }
  const l = into === null ? n.lampWay : into(n.lampWay), t = into === null ? n.twoWay : into(n.twoWay); gl.uniform4f(at.uNight, n.sky[0] * much, n.sky[1] * much, n.sky[2] * much, 1); gl.uniform3f(at.uLampWay, l[0], l[1], l[2]); gl.uniform3f(at.uLamp, n.lamp[0] * much, n.lamp[1] * much, n.lamp[2] * much); gl.uniform4f(at.uTwoWay, t[0], t[1], t[2], n.twoLit); gl.uniform3f(at.uTwo, n.two[0], n.two[1], n.two[2]); gl.uniform4f(at.uNightAir, n.air[0], n.air[1], n.air[2], n.haze); gl.uniform1f(at.uSide, n.side);
  if (at.uMoons) { MOON.fill(0); n.moons.forEach((m, k) => { const w = into === null ? m.way : into(m.way); MOON.set([w[0], w[1], w[2], m.wide], k * 4); MOON.set([m.light[0] * much, m.light[1] * much, m.light[2] * much], 16 + k * 3); }); gl.uniform4fv(at.uMoons, MOON.subarray(0, 16)); gl.uniform3fv(at.uMoonInks, MOON.subarray(16, 28)); }
}
