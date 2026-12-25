/**
 * THROUGH THE WEATHER: what the card is told of clouds, in its own language. CLOUD_BODY: how deep in a cloud a place is; the clouds' own program asks it step by step along a look, the land's once along the sun's way.
 * Places are told from the eye, in metres as they are drawn, in the clouds' own air (clouds.ts).
 */
import { VEIL_FOR_CARD } from '../one-air';
import { RADIUS } from './squares';

/** Half as wide as each map is (metres): what is near, the country, the horizon from high up, the ball. Samples a side, and how often a map of their tops is halved. */
export const HALVES = [30_000, 300_000, 1_500_000, RADIUS] as const, MAP = 512, COARSER = 5;
/** The largest lump (metres), and after how many of them the lumps' picture comes round again. */
export const HEAP = 4200, ROUND_IN = 8;
/** Samples a side of the lumps' picture. */
export const LUMP = 128;
/** A lump's noise never says more than this: where even that makes no cloud there is none. */
export const MOST = 0.88;
/** How fast lumps grow fewer the higher: so much that no cloud is cut off flat where its thickness ends. */
export const THINS = 0.85;

const R = `${RADIUS}.0`, L = `${HEAP * ROUND_IN}.0`, MAPS = HALVES.length;
export const CLOUD_BODY = `
uniform highp sampler2DArray uCMap, uCRoof; uniform highp sampler3D uCLump; uniform vec3 uCE[${MAPS}], uCN[${MAPS}]; uniform vec2 uCFrom[${MAPS}]; uniform vec4 uCHalf; uniform vec3 uCEye, uCLumpAt; uniform mat3 uCTurn; uniform vec4 uCHow; uniform vec2 uCShell;
/* uCE, uCN, uCFrom, uCHalf: each map's two ways, where the eye lies along them, one over half its width (0: not there). uCHow: the eye over the sea, from the world's middle, how many times too tall, a cell. uCShell: the lowest floor, the highest top. */
/* How high a place lies over the sea (as drawn), and how far from the world's middle. */
vec2 cHigh(vec3 o) { float b = 2.0 * dot(uCEye, o) + dot(o, o), r = sqrt(uCHow.y * uCHow.y + b); return vec2(uCHow.x + b / (r + uCHow.y), r); }
/* The finest map that holds it, and where in it. */
vec3 cWhere(vec3 o, float r) { float k = ${R} / r; for (int l = 0; l < ${MAPS - 1}; l += 1) { vec2 q = (uCFrom[l] + vec2(dot(uCE[l], o), dot(uCN[l], o))) * k * uCHalf[l]; if (uCHalf[l] > 0.0 && max(abs(q.x), abs(q.y)) < 0.96) return vec3(q * 0.5 + 0.5, float(l)); } return vec3((uCFrom[${MAPS - 1}] + vec2(dot(uCE[${MAPS - 1}], o), dot(uCN[${MAPS - 1}], o))) * k * uCHalf[${MAPS - 1}] * 0.5 + 0.5, ${MAPS - 1}.0); }
/* Eight sizes of lump, each half of the one before; one is born where it covers 4 cells and whole at 8. px: metres to a cell there. less: what a lump must pass to be cloud: the four finest are asked only where they may decide. */
float cLumps(vec3 o, float eps, float px, bool fine, float less) {
  const vec4 A = vec4(1.0, 0.64, 0.41, 0.262), S = vec4(${HEAP}.0, ${HEAP / 2}.0, ${HEAP / 4}.0, ${HEAP / 8}.0); const float ALL = 1.8 / 2.77; vec3 p = uCLumpAt + o / ${L} - eps * (uCEye + o) / ${L};
  vec4 w = A * smoothstep(4.0, 8.0, S / px); float v = 0.5 + ALL * dot(textureLod(uCLump, p, max(0.0, log2(px * ${(LUMP / (HEAP * ROUND_IN)).toFixed(6)}))) - 0.5, w); /* (From afar a smaller picture of them, four places to a lump.) */
  if (fine && abs(v - less) < 0.13) { vec4 s = S / 16.0; w = 0.168 * A * smoothstep(4.0, 8.0, s / px); if (w.x > 0.0) v += ALL * dot(textureLod(uCLump, p * 16.0, 0.0) - 0.5, w); }
  return min(${MOST}, v) - less; }
/* HOW DEEP IN A CLOUD a place is: over 0 inside. A level floor, lumps, fewer of them the higher. m: what the map says there (how much, floor, thickness); h: cHigh. */
float cIn(vec3 o, vec2 h, vec3 m, float px, bool fine) {
  float alt = h.x / uCHow.z, u = (alt - m.y) / m.z; if (u <= 0.0 || u >= 1.0 || m.x <= ${(1 - MOST).toFixed(3)}) return -max(0.08, max(-u, u - 1.0) * m.z / ${HEAP * 0.35}.0);
  float grown = 0.25 + 0.75 * min(1.0, m.x * 1.25), high = max(0.0, u / grown - 0.25);
  return cLumps(o, alt * (uCHow.z - 1.0) / h.y, px, fine, 1.0 - m.x + ${THINS} * high * sqrt(high) + 0.5 * smoothstep(0.07, 0.0, u)); }
float cBody(vec3 o, float px, bool fine) { vec2 h = cHigh(o); return cIn(o, h, textureLod(uCMap, cWhere(o, h.y), 0.0).xyz, px, fine); }
`;

const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DArray; precision highp sampler3D;
`;
export const cloudV = `${HEAD}out vec2 vAt; void main() { vAt = vec2(gl_VertexID == 1 ? 3 : -1, gl_VertexID == 2 ? 3 : -1); gl_Position = vec4(vAt, 0, 1); }`;
export const cloudF = `${HEAD}${VEIL_FOR_CARD}${CLOUD_BODY}
in vec2 vAt; out vec4 oC; uniform vec4 uSee; uniform mat3 uWay; uniform vec3 uSun, uCloud[4], uThere, uRound; uniform int uLooks; uniform float uFine; /* uSee: half the picture as slopes, the depth's two numbers */
float eyeUp; /* the look's slope at the eye */
/* Where a look crosses the shell at a height as drawn: near and far; none: x over y. */
vec2 shell(float at) { float c = (at - uCHow.x) * (2.0 * ${R} + at + uCHow.x), b = uCHow.y * eyeUp, d = b * b + c; if (d <= 0.0) return vec2(1.0, -1.0); float s = sqrt(d), q = b < 0.0 ? s - b : -s - b; return b < 0.0 ? vec2(-c / q, q) : vec2(q, -c / q); }
/* Inside a cloud the nearest of it opens: one sees 100 to 300 m. */
float opens(float t) { return 0.7 * (1.0 - smoothstep(60.0, 320.0, t)); }
void main() {
  vec3 look = uWay * vec3(vAt.x * uSee.x, -vAt.y * uSee.y, 1.0); float l = length(look); vec3 d = uCTurn * (look / l); eyeUp = dot(d, uCEye) / uCHow.y;
  /* Only between the lowest floor and the highest top there is, and never behind the ball. */
  vec2 hi = shell(uCShell.y * uCHow.z), lo = shell(uCShell.x * uCHow.z); if (hi.x > hi.y || hi.y <= 0.0) discard; float t = max(hi.x, 1.0), end = hi.y; if (lo.x < lo.y) { if (lo.x > 0.0) end = min(end, lo.x); else if (lo.y > 0.0) { vec2 sea = shell(0.0); if (sea.x < sea.y && sea.x > 0.0) discard; t = max(t, lo.y); } }
  if (end <= t) discard; float was = t, on = -1.0, vWas = -1.0, vOn = 0.0; int looks = 0; vec3 m;
  /* Most of the way there is no cloud: a map of how high and how low any of it reaches, halved five times, says how far a look goes on at once: over a wide square if it passes it by, else its quarters are asked, and in the smallest the cloud itself. */
  int level = ${COARSER}; for (int k = 0; k < uLooks * 4 && looks < uLooks; k += 1) {
    if (t >= end) break; vec3 o = d * t; vec2 h = cHigh(o); vec3 w = cWhere(o, h.y); int l = int(w.z + 0.5), side = ${MAP} >> level; vec2 q = w.xy * float(side), roof = texelFetch(uCRoof, ivec3(clamp(ivec2(q), 0, side - 1), l), level).xy * uCHow.z; float slope = (uCHow.y * eyeUp + t) / h.y;
    vec2 go = vec2(dot(uCE[l], d), dot(uCN[l], d)) * uCHalf[l] * 0.5 * float(side), on_ = (step(0.0, go) - fract(q)) / (go + (step(0.0, go) - 0.5) * 1e-9); float out_ = max(1.0, min(on_.x, on_.y) + 0.01 / max(1e-9, max(abs(go.x), abs(go.y)))), then = h.x + slope * out_;
    if (roof.x <= 0.0 || min(h.x, then) > roof.x || max(h.x, then) < roof.y) { was = t; vWas = -0.2; t += out_; level = min(level + 1, ${COARSER}); continue; }
    if (level > 0 && 1.0 / (uCHalf[l] * 0.5 * float(side)) > uFine * t) { level -= 1; if (h.x > roof.x && slope < 0.0) t += max(0.0, (h.x - roof.x) / -slope); else if (h.x < roof.y && slope > 0.0) t += max(0.0, (roof.y - h.x) / slope); continue; }
    m = textureLod(uCMap, w, 0.0).xyz; float v = cIn(o, h, m, uCHow.w * t, true) - opens(t); looks += 1; if (v > 0.0) { on = t; vOn = v; break; } was = t; vWas = v; t += max(max(uFine * t, uFine * 2500.0) * (1.0 + 3.0 * float(looks) / float(uLooks)), (-v - 0.08) * ${HEAP * 0.35}.0); level = 1;
  }
  if (on < 0.0) discard; /* (The rim itself: four times nearer, by where it should lie between a look outside and one inside. The map goes so evenly that round one place it is asked once.) */
  for (int k = 0; k < 4; k += 1) { float t2 = mix(was, on, clamp(vWas / (vWas - vOn), 0.15, 0.85)); vec3 o2 = d * t2; float v = cIn(o2, cHigh(o2), m, uCHow.w * t2, true) - opens(t2); if (v > 0.0) { on = t2; vOn = v; } else { was = t2; vWas = v; } }
  vec3 o = d * on, up = normalize(uCEye + o), sun = uCTurn * uSun; float px = uCHow.w * on, q = max(px * 2.0, 75.0);
  /* By the side's own turn to the sun, and by how much cloud stands between: six looks, each a longer step. */
  const vec2 T = vec2(1.0, -1.0); vec3 g = -(T.xyy * cIn(o + T.xyy * q, cHigh(o + T.xyy * q), m, px, true) + T.yyx * cIn(o + T.yyx * q, cHigh(o + T.yyx * q), m, px, true) + T.yxy * cIn(o + T.yxy * q, cHigh(o + T.yxy * q), m, px, true) + T.xxx * cIn(o + T.xxx * q, cHigh(o + T.xxx * q), m, px, true)); g = normalize(g + up * 1e-5);
  float dark = 0.0, top = uCShell.y * uCHow.z; for (int k = 1; k <= 6; k += 1) { vec3 o2 = o + sun * (${(HEAP * 0.025).toFixed(1)} * float(k * k)); vec2 h = cHigh(o2); if (h.x > top) break; if (k > 4) m = textureLod(uCMap, cWhere(o2, h.y), 0.0).xyz; dark += clamp(cIn(o2, h, m, max(px, 60.0), false) * 5.0, 0.0, 1.0) / 6.0; }
  float f = 0.62 * max(0.0, dot(g, sun)) + 0.38 * (0.5 + 0.5 * dot(g, up)) - 0.75 * dark, day = dot(up, sun), level_ = 0.38 + 0.62 * max(0.05, day); int li = int(step(0.13 * level_, f) + step(0.48 * level_, f) + step(0.9 * level_, f)); /* (Where one light ends and the next begins, told against what lies level under this sun, so that they share a cloud as they do in the aim under any.) */
  vec3 c = uCloud[li] * (0.05 + 0.95 * smoothstep(-0.12, 0.1, day));
  /* The air between, as it lies over the land (words.ts). */
  float down = dot(d, up), from = max(0.0, uCHow.x * 0.001), way = on * 0.001; if (from > 90.0) { vec2 a = shell(90000.0); way = max(0.0, way - max(0.0, a.x * 0.001)); from = 90.0; } vec3 veil = oneVeil(from, cHigh(o).x / uCHow.z * 0.001, way); float across_ = 1.0 - down * down;
  oC = vec4(mix(c, mix(uRound, uThere, across_ * across_) * (0.04 + 0.96 * smoothstep(-0.15, 0.2, day)), veil), 1.0);
  gl_FragDepth = clamp(0.5 + 0.5 * (log2(max(on / l, 1e-6)) * uSee.z + uSee.w), 0.0, 1.0);
}`;
/** HOW HIGH AND HOW LOW ANY CLOUD REACHES, worked out once for a map: each place's column gone through with its lumps, in twelve steps. Then the picture halved: of four the highest and the lowest. Metres; no cloud: 0 and a height nothing has. */
export const topsF = `${HEAD}uniform highp sampler2DArray uCMap; uniform highp sampler3D uCLump; uniform int uLayer; uniform vec3 uC, uE_, uN; uniform float uHalf; out vec4 oC;
void main() { ivec2 at = ivec2(gl_FragCoord.xy); vec2 q = (gl_FragCoord.xy / ${MAP}.0 * 2.0 - 1.0) * uHalf / ${R}; float z = 1.0 - dot(q, q); oC = vec4(0.0, 60000.0, 0, 0); vec4 m = texelFetch(uCMap, ivec3(at, uLayer), 0);
  for (int k = 0; k < 4; k += 1) m.x = max(m.x, texelFetch(uCMap, ivec3(clamp(at + ivec2((k & 1) * 2 - 1, (k >> 1) * 2 - 1), 0, ${MAP - 1}), uLayer), 0).x); if (z <= 0.0 || m.x <= ${(1 - MOST).toFixed(3)}) return;
  vec3 p = uC * sqrt(z) + uE_ * q.x + uN * q.y; float grown = 0.25 + 0.75 * min(1.0, m.x * 1.25), over = ${MOST} - (1.0 - m.x), reach = min(1.0, (0.25 + pow(over / ${THINS}, 0.6667)) * grown);
  for (int k = 0; k < 14; k += 1) { float u = (float(k) + 0.5) / 14.0 * reach, alt = m.y + u * m.z; vec4 n = textureLod(uCLump, p * ((${R} + alt) / ${L}), 0.0) - 0.5; float a = n.x, b = a + 0.64 * n.y, c = b + 0.41 * n.z, e = c + 0.262 * n.w, v = min(${MOST}, 0.5 + 1.8 / 2.77 * max(max(0.0, a), max(max(b, c), e)) + 0.05), high = max(0.0, u / grown - 0.25);
    if (v - (1.0 - m.x) - ${THINS} * high * sqrt(high) > 0.0) { oC.x = m.y + min(1.0, u + reach / 14.0) * m.z + 8.0; oC.y = min(oC.y, m.y + max(0.0, u - reach / 14.0) * m.z - 8.0); } } }`;
export const coarserF = `${HEAD}uniform highp sampler2DArray uFiner; uniform int uLayer, uLevel; out vec4 oC;
void main() { ivec2 p = ivec2(gl_FragCoord.xy) * 2; vec2 a = texelFetch(uFiner, ivec3(p, uLayer), uLevel).xy, b = texelFetch(uFiner, ivec3(p + ivec2(1, 0), uLayer), uLevel).xy, c = texelFetch(uFiner, ivec3(p + ivec2(0, 1), uLayer), uLevel).xy, d = texelFetch(uFiner, ivec3(p + 1, uLayer), uLevel).xy; oC = vec4(max(max(a.x, b.x), max(c.x, d.x)), min(min(a.y, b.y), min(c.y, d.y)), 0, 0); }`;
/** The land's own question: whether a cloud stands between a place (told from the eye, as drawn, in the world's axes) and the sun. Two looks along the sun's way: low in the cloud and at its waist. */
const CLOUD_SHADE = `${CLOUD_BODY}uniform vec3 uSun;
float cloudLit(vec3 r) { vec3 o = uCTurn * r, sun = uCTurn * uSun; float s = dot(normalize(uCEye + o), sun); if (s < 0.03) return 1.0; float px = max(60.0, uCHow.w * length(r)); vec2 h = cHigh(o); vec4 m = textureLod(uCMap, cWhere(o, h.y), 0.0);
  for (int k = 0; k < 2; k += 1) { float far = ((m.y + m.z * (k == 0 ? 0.12 : 0.3)) * uCHow.z - h.x) / s; if (far > 0.0 && cBody(o + sun * far, px, false) > 0.0) return 0.0; } return 1.0; }
`;
/** The land's own words (words.ts, its cells) with that question in them: where a cloud stands before the sun it is in shade, one shade and not two where a hill's lies already. */
export function underClouds(land: string): string {
  const put = (t: string, before: string, more: string): string => { if (t.split(before).length !== 2) throw new Error(`clouds: not once in the land's words: ${before}`); return t.replace(before, () => more + before); };
  return put(put(land, 'void main() {\n  vSquare', CLOUD_SHADE), '  vec3 c = a.rgb * (sky', '  if (a.a > 0.004 && facing_ > 0.0) a.a = min(a.a, cloudLit(vR));\n');
}
