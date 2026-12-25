"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SHADE_WORDS = void 0;
/**
 * GROUND SHADOWS, for the card: how much of the sun and of the sky reaches a cell. The land's program and the near things' ask the same; only the ways their places are told in differ (`uFx`, `uFy`, `uFz`: the frame's east, north and up).
 */
const air_lit_1 = require("./air-lit");
const far_1 = require("./far");
const great_switch_1 = require("./great-switch");
const roof_1 = require("./roof");
const shade_words_first_1 = require("./shade-words-first");
const GREAT_SHADE_WORDS = `precision highp sampler2DArrayShadow; uniform sampler2DArrayShadow uShadeN, uShadeM; uniform highp sampler2DArray uShadeNz, uShadeMz; uniform vec4 uShadeOn, uSq[12], uSqLayer, uSqWide, uSqDeep, uFx, uFy, uFz; uniform vec2 uSqGlide; uniform vec3 uBack; uniform float uOpens;
/* uShadeOn: how much of all this there is (from high up: none), whether the sun is up, its half width as a slope, and how much there is of what stands near and round about (it goes out lower down than the land's own shade). uSq: four squares (near: the last, the new; middle: the same), three rows each: from a place to its sample and depth. uBack: what the lit ground throws back. uOpens: how far the eye has opened to the shade (air-lit.ts): the sky's light is taken times this. */
${far_1.FAR_WORDS}${roof_1.ROOF_WORDS}
vec3 inFrame(vec3 r) { return vec3(dot(uFx.xyz, r) + uFx.w, dot(uFy.xyz, r) + uFy.w, dot(uFz.xyz, r) + uFz.w); }
vec3 inSquare(int k, vec3 r) { k *= 3; return vec3(dot(uSq[k].xyz, r) + uSq[k].w, dot(uSq[k + 1].xyz, r) + uSq[k + 1].w, min(1.0, dot(uSq[k + 2].xyz, r) + uSq[k + 2].w)); } /* (What lies farther from the sun than the square is deep still lies in what is thrown there, and in nothing else: not every card holds the depth to its end by itself.) */
/* CRISP WHERE IT TOUCHES, softer with distance from what throws it: four looks say how far off that stands, five more are spread as wide as the sun's disc is from there. */
float nearSun(int k, vec3 p) {
  const float T = 1.0 / 2048.0; float layer = uSqLayer[k], off = 2.0 * uSqDeep[k], one = 0.5 / uSqWide[k]; vec4 z = vec4(texture(uShadeNz, vec3(p.xy + vec2(1.5, 3.5) * T, layer)).r, texture(uShadeNz, vec3(p.xy + vec2(-3.5, 1.5) * T, layer)).r, texture(uShadeNz, vec3(p.xy + vec2(-1.5, -3.5) * T, layer)).r, texture(uShadeNz, vec3(p.xy + vec2(3.5, -1.5) * T, layer)).r), in_ = step(z, vec4(p.z));
  float n = dot(in_, vec4(1)); if (n <= 0.0) return texture(uShadeN, vec4(p.xy, layer, p.z)); /* (Nothing stands over it: most of a meadow.) */ float far = (p.z - dot(z, in_) / n) * off, wide = clamp(far * uShadeOn.z * one * 1.2, 0.6 * T, 14.0 * T);
  return (texture(uShadeN, vec4(p.xy, layer, p.z)) + texture(uShadeN, vec4(p.xy + vec2(0.38, 0.92) * wide, layer, p.z)) + texture(uShadeN, vec4(p.xy + vec2(-0.92, 0.38) * wide, layer, p.z)) + texture(uShadeN, vec4(p.xy + vec2(-0.38, -0.92) * wide, layer, p.z)) + texture(uShadeN, vec4(p.xy + vec2(0.92, -0.38) * wide, layer, p.z))) * 0.2;
}
float midSun(int k, vec3 p) { const float T = 1.0 / 2048.0; float layer = uSqLayer[k]; return (texture(uShadeM, vec4(p.xy + vec2(0.3, 0.8) * T, layer, p.z)) + texture(uShadeM, vec4(p.xy + vec2(-0.8, 0.3) * T, layer, p.z)) + texture(uShadeM, vec4(p.xy + vec2(-0.3, -0.8) * T, layer, p.z)) + texture(uShadeM, vec4(p.xy + vec2(0.8, -0.3) * T, layer, p.z))) * 0.25; }
float rim(vec3 p) { vec2 e = abs(p.xy - 0.5); return 1.0 - smoothstep(0.43, 0.495, max(e.x, e.y)); }
/* How much of the sun's disc is seen from r: past what stands near, what stands round about, and the land. toward: r moved a little toward the sun, where a thing mustn't shade itself; toward far: for the middle, whose leaves are large. */
float sunOn(vec3 r, vec3 near_, vec3 mid_) {
  if (uShadeOn.x <= 0.0) return 1.0; float land = farLit(inLand(r)), s = 1.0; if (uShadeOn.y <= 0.0) return 0.0; if (land <= 0.0) return 1.0 - uShadeOn.x; /* (In a hill's shade nothing else is asked.) */
  if (uShadeOn.w <= 0.0) return mix(1.0, land, uShadeOn.x);
  vec3 p = inSquare(1, r + near_); float in_ = rim(p); if (in_ > 0.0) { s = nearSun(1, p); if (uSqGlide.x < 1.0) { vec3 q = inSquare(0, r + near_); float was = rim(q); s = mix(mix(s, nearSun(0, q), was), s, uSqGlide.x); } }
  if (in_ < 1.0) { vec3 m = inSquare(3, r + mid_); float e = rim(m), t = 1.0; if (e > 0.0) { t = midSun(3, m); if (uSqGlide.y < 1.0) t = mix(midSun(2, inSquare(2, r + mid_)), t, uSqGlide.y); t = mix(1.0, t, e); } s = mix(t, s, in_); }
  return mix(1.0, mix(1.0, s, uShadeOn.w) * land, uShadeOn.x);
}
/* What of the sky is left a place past the leaves over it and the land about it (asked after sunOn, which finds the second). */
float skyAt(vec3 r) { return roofOver(inFrame(r)).x * farOpen; }
/* How far the eye has opened to the sky's light (against uOpens) and to the sun's, on a face that has so much of the sun: to the light that rules there. */
vec2 opened(float sun) { float sky = mix(uOpens, min(uOpens, ${air_lit_1.LIT.toFixed(3)}), smoothstep(0.0, 0.25, sun)); return vec2(sky / uOpens, 1.0 + ${air_lit_1.GOLD.toFixed(3)} * (uOpens - sky)); }
/* The light of the sky for a face turned so far up (1 up, -1 down) that sees so much of it past what stands about; where it sees none, the lit ground's own. */
vec3 domeOver(vec3 sky, float up, float open, vec3 back) { float e = open * (0.5 + 0.5 * up); return sky * uOpens * e + back * (1.0 - e); }
vec3 domeOn(vec3 sky, float up, float open) { return domeOver(sky, up, open, uBack); }
`;
exports.SHADE_WORDS = great_switch_1.GREAT ? GREAT_SHADE_WORDS : shade_words_first_1.FIRST_SHADE_WORDS;
