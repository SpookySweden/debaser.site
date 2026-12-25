/**
 * THROUGH THE WEATHER: what the card is told of clouds, in its own language. CLOUD_BODY: how deep in a cloud a place is; the clouds' own program asks it step by step along a look, the land's once along the sun's way.
 * Places are told from the eye, in metres as they are drawn, in the clouds' own air (clouds.ts).
 */
import { VEIL_FOR_CARD } from '../one-air';
import { RADIUS } from './squares';

/** Half as wide as each map is (metres): what is near, the country, the horizon from high up, the ball. Samples a side, and how often a map of their tops is halved. */
export const HALVES = [30_000, 300_000, 1_500_000, RADIUS] as const, MAP = 512, COARSER = 5;
/** Cells a side that share one walk to where cloud may begin. Samples a side of a map's shade, and the height over the sea its places are told at (metres). */
export const BLOCK = 4, SHADE = 1024, SHADE_AT = 2000;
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
uniform highp sampler2DArray uCMap, uCRoof; uniform highp sampler3D uCLump; uniform vec3 uCE[${MAPS}], uCN[${MAPS}]; uniform vec2 uCFrom[${MAPS}]; uniform vec4 uCHalf; uniform vec3 uCEye, uCLumpAt; uniform mat3 uCTurn; uniform vec4 uCHow, uCLay; uniform vec2 uCShell; float cWide = 0.0;
/* uCE, uCN, uCFrom, uCHalf: each map's two ways, where the eye lies along them, one over half its width (0: not there). uCHow: the eye over the sea, from the world's middle, how many times too tall, a cell. uCShell: the lowest floor, the highest top. uCLay: on which layer of the card each map lies. cWide: how much ground a cell covers along the look, metres. */
/* How high a place lies over the sea (as drawn), and how far from the world's middle. */
vec2 cHigh(vec3 o) { float b = 2.0 * dot(uCEye, o) + dot(o, o), r = sqrt(uCHow.y * uCHow.y + b); return vec2(uCHow.x + b / (r + uCHow.y), r); }
/* The finest map that holds it, and where in it. */
vec3 cWhere(vec3 o, float r) { float k = ${R} / r; for (int l = cWide > 3500.0 ? 1 : 0; l < ${MAPS - 1}; l += 1) { vec2 q = (uCFrom[l] + vec2(dot(uCE[l], o), dot(uCN[l], o))) * k * uCHalf[l]; if (uCHalf[l] > 0.0 && max(abs(q.x), abs(q.y)) < 0.96) return vec3(q * 0.5 + 0.5, float(l)); } return vec3((uCFrom[${MAPS - 1}] + vec2(dot(uCE[${MAPS - 1}], o), dot(uCN[${MAPS - 1}], o))) * k * uCHalf[${MAPS - 1}] * 0.5 + 0.5, ${MAPS - 1}.0); }
/* Eight sizes of lump, each half of the one before; one is born where it covers 4 cells and whole at 8. px: metres to a cell there. less: what a lump must pass to be cloud: the four finest are asked only where they may decide. crown: how much of these there is, less toward a cloud's foot. */
float cLumps(vec3 o, float eps, float px, bool fine, float less, float crown) {
  const vec4 A = vec4(1.0, 0.64, 0.41, 0.262), S = vec4(${HEAP}.0, ${HEAP / 2}.0, ${HEAP / 4}.0, ${HEAP / 8}.0); const float ALL = 1.8 / 2.77; vec3 p = uCLumpAt + o / ${L} - eps * (uCEye + o) / ${L};
  vec4 w = A * smoothstep(4.0, 8.0, S / px), n = textureLod(uCLump, p, max(0.0, log2(px * ${(LUMP / (HEAP * ROUND_IN)).toFixed(6)}))) - 0.5; /* (From afar a smaller picture of them, four places to a lump.) */
  /* THE GREAT ONES CARRY THE SMALLER: these carve a cloud and swell it a little, but where the great ones make none they never make one of their own, or shreds of it hang in the air. */
  float v = 0.5 + ALL * dot(n.xy, w.xy), more = ALL * dot(n.zw, w.zw); v += min(more, max(0.0, 1.5 * (v - less) + 0.18));
  if (fine && abs(v - less) < 0.16) { vec4 s = S / 16.0; w = 0.2 * A * smoothstep(4.0, 8.0, s / px); if (w.x > 0.0) { more = ALL * dot(textureLod(uCLump, p * 16.0, 0.0) - 0.5, w) * crown; v += min(more, max(0.0, v - less + 0.06)); } }
  return min(${MOST}, v) - less; }
/* What the map says at a place: how much, floor, thickness. The gaps between a field's groups are torn into it apart (the fourth number), and close again where they would be a few cells wide. */
vec3 cMap(vec3 at, float px) { vec4 m = textureLod(uCMap, vec3(at.xy, uCLay[int(at.z + 0.5)]), 0.0); m.x = max(0.0, m.x + m.w * (at.z < 0.5 ? 1.0 : 1.0 - smoothstep(1200.0, 3500.0, max(px, cWide)))); return m.xyz; }
/* HOW DEEP IN A CLOUD a place is: over 0 inside. A level floor, lumps, fewer of them the higher. m: what the map says there (how much, floor, thickness); h: cHigh. */
float cIn(vec3 o, vec2 h, vec3 m, float px, bool fine) {
  float alt = h.x / uCHow.z, u = (alt - m.y) / m.z; if (u <= 0.0 || u >= 1.0 || m.x <= ${(1 - MOST).toFixed(3)}) return u <= 0.0 ? -0.6 : -0.3;
  float grown = 0.25 + 0.75 * min(1.0, m.x * 1.25), high = max(0.0, u / grown - 0.25);
  return cLumps(o, alt * (uCHow.z - 1.0) / h.y, px, fine, 1.0 - m.x + ${THINS} * high * sqrt(high) + 0.5 * smoothstep(0.07, 0.0, u), 0.45 + 1.1 * min(1.0, u / grown)); }
float cBody(vec3 o, float px, bool fine) { vec2 h = cHigh(o); return cIn(o, h, cMap(cWhere(o, h.y), px), px, fine); }
`;

const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DArray; precision highp sampler3D;
`;
const SHELL = `/* Where a look crosses the shell at a height as drawn: near and far; none: x over y. */
vec2 shell(float at) { float c = (at - uCHow.x) * (2.0 * ${R} + at + uCHow.x), b = uCHow.y * eyeUp, d = b * b + c; if (d <= 0.0) return vec2(1.0, -1.0); float s = sqrt(d), q = b < 0.0 ? s - b : -s - b; return b < 0.0 ? vec2(-c / q, q) : vec2(q, -c / q); }`;
export const cloudV = `${HEAD}out vec2 vAt; void main() { vAt = vec2(gl_VertexID == 1 ? 3 : -1, gl_VertexID == 2 ? 3 : -1); gl_Position = vec4(vAt, 0, 1); }`;
export const cloudF = `${HEAD}${VEIL_FOR_CARD}${CLOUD_BODY}
in vec2 vAt; out vec4 oC; uniform vec4 uSee; uniform mat3 uWay; uniform vec3 uSun, uCloud[4], uThere, uRound; uniform int uLooks; uniform float uFine; /* uSee: half the picture as slopes, the depth's two numbers */
float eyeUp; /* the look's slope at the eye */
${SHELL}
/* INSIDE A CLOUD the nearest of it opens: one sees 100 to 300 m, to the nearest lumps, which stand out there as sheets one behind the other. How much of it is taken away at a place some metres off. */
float opens(vec3 o, float eps) { float t = length(o); if (t > 600.0) return 0.0; float near = 1.0 - smoothstep(250.0, 600.0, t); vec4 n = textureLod(uCLump, (uCLumpAt + o / ${L} - eps * (uCEye + o) / ${L}) * 16.0, 0.0) - 0.5; return max(0.0, 0.75 * (1.0 - smoothstep(40.0, 330.0, t)) - near * (1.1 * n.x + 0.5 * n.y + 0.2 * n.z) * smoothstep(20.0, 90.0, t)); } /* (It only ever takes away: what it added would end where the map of tops does.) */
float inOn(vec3 o, vec3 m, float px) { vec2 h = cHigh(o); return cIn(o, h, m, px, true) - opens(o, h.x / uCHow.z * (uCHow.z - 1.0) / h.y); }
uniform highp sampler2D uAhead;
void main() {
  vec3 look = uWay * vec3(vAt.x * uSee.x, -vAt.y * uSee.y, 1.0); float l = length(look); vec3 d = uCTurn * (look / l); eyeUp = dot(d, uCEye) / uCHow.y;
  /* From where on there may be cloud, and from where on none any more: told for its block (aheadF). */
  vec2 span = texelFetch(uAhead, ivec2(gl_FragCoord.xy) / ${BLOCK}, 0).xy; float t = span.x, end = span.y; if (end <= t) discard;
  float whole = (end - t) / 14.0, was = t, on = -1.0, vWas = -1.0, vOn = 0.0; int looks = 0; vec3 m;
  /* Most of the way there is no cloud: a map of how high and how low any of it reaches, halved five times, says how far a look goes on at once: over a wide square if it passes it by, else its quarters are asked, and in the smallest the cloud itself. */
  int level = 1; for (int k = 0; k < uLooks * 2 && looks < uLooks; k += 1) {
    if (t >= end) break; vec3 o = d * t; vec2 h = cHigh(o); float slope = (uCHow.y * eyeUp + t) / h.y; cWide = uCHow.w * t / max(0.02, abs(slope)); vec3 w = cWhere(o, h.y); int l = int(w.z + 0.5), side = ${MAP} >> level; vec2 q = w.xy * float(side), roof = texelFetch(uCRoof, ivec3(clamp(ivec2(q), 0, side - 1), int(uCLay[l])), level).xy * uCHow.z;
    vec2 go = vec2(dot(uCE[l], d), dot(uCN[l], d)) * uCHalf[l] * 0.5 * float(side), on_ = (abs(step(0.0, go) - fract(q)) + min(0.01, 20.0 * uCHalf[l] * float(side))) / max(abs(go), vec2(1e-12)); /* (To a square's side and some metres past it (no more: a steep look would come out under the cloud), each way by itself: a look along a side would else go on by nothing.) */ float out_ = max(1.0, min(on_.x, on_.y)), then = h.x + slope * out_;
    if (roof.x <= 0.0 || min(h.x, then) > roof.x || max(h.x, then) < roof.y) { was = max(t, t + out_ - whole); vWas = -0.2; t += out_; level = min(level + 1, ${COARSER}); continue; }
    if (h.x > roof.x && slope < 0.0) { t += (h.x - roof.x) / -slope + 1.0; was = max(was, t - whole); vWas = -0.2; continue; } if (h.x < roof.y && slope > 0.0) { t += (roof.y - h.x) / slope + 1.0; was = max(was, t - whole); vWas = -0.2; continue; }
    if (level > 0 && 1.0 / (uCHalf[l] * 0.5 * float(side)) > uFine * t) { level -= 1; continue; }
    m = cMap(w, uCHow.w * t); float v = inOn(o, m, uCHow.w * t); looks += 1; if (v > 0.0) { on = t; vOn = v; break; } was = t; vWas = v; t += min(max(max(uFine * t, uFine * 2500.0) * mix(1.0, 10.0, pow(float(looks) / float(uLooks), 3.0)) * clamp(-v * 10.0, 0.4, 1.5), min(-v - 0.08, 0.2) * ${HEAP * 0.35}.0), 500.0 * uCHow.z / max(1e-4, abs(slope))); level = 1;
  }
  /* (Where the looks end while it brushes along a cloud, there is cloud: a hole there would be a crumb of land in the middle of it.) */
  if (on < 0.0 && looks == uLooks && vWas > -0.16 && t < 40000.0) { on = t; vOn = 1e-3; }
  if (on < 0.0) discard; /* (The rim itself: four times nearer, by where it should lie between a look outside and one inside. The map goes so evenly that round one place it is asked once.) */
  for (int k = 0; k < 4; k += 1) { float t2 = mix(was, on, clamp(vWas / (vWas - vOn), 0.15, 0.85)); vec3 o2 = d * t2; float v = inOn(o2, m, uCHow.w * t2); if (v > 0.0) { on = t2; vOn = v; } else { was = t2; vWas = v; } }
  vec3 o = d * on, up = normalize(uCEye + o), sun = uCTurn * uSun; float px = uCHow.w * on, q = min(300.0 * uCHow.z, max(px * 2.0, 75.0 - 50.0 * (1.0 - smoothstep(200.0, 900.0, on)))); /* (Never so far that it comes out over and under the whole cloud.) */
  /* By the side's own turn to the sun, and by how much cloud stands between: six looks, each a longer step. */
  const vec2 T = vec2(1.0, -1.0); vec3 g = -(T.xyy * inOn(o + T.xyy * q, m, px) + T.yyx * inOn(o + T.yyx * q, m, px) + T.yxy * inOn(o + T.yxy * q, m, px) + T.xxx * inOn(o + T.xxx * q, m, px)); g = normalize(g + up * 1e-5);
  float much = m.x, floor_ = m.y, dark = 0.0, top = uCShell.y * uCHow.z; for (int k = 1; k <= 6; k += 1) { vec3 o2 = o + sun * (${(HEAP * 0.025).toFixed(1)} * float(k * k) * uCHow.z); vec2 h = cHigh(o2); if (h.x > top) break; if (k > 4) m = cMap(cWhere(o2, h.y), px); dark += clamp(cIn(o2, h, m, max(px, 60.0), false) * 5.0, 0.0, 1.0) / 6.0; }
  /* A floor lets the sun through where little cloud stands over it, and hangs unevenly: lower where the great lumps are heavy. */
  float under = 0.0; if (dot(g, up) < 0.0 && cHigh(o).x / uCHow.z - floor_ < 440.0) { vec4 n = textureLod(uCLump, uCLumpAt + o / ${L}, 0.0); under = 0.34 * (1.0 - dark) + 0.8 * max(0.0, 0.47 - 0.6 * n.x - 0.4 * n.y); }
  float f = 0.62 * max(0.0, dot(g, sun)) + 0.38 * (0.5 + 0.5 * dot(g, up)) - 0.75 * dark * mix(0.45, 1.0, smoothstep(150.0, 900.0, on)) - 1.6 * smoothstep(500.0, 2500.0, px) * max(0.0, 0.61 - much) + under, /* (From where no lump is told any more the thin rim of a field is a light darker than its middle.) */ day = dot(up, sun), level_ = 0.38 + 0.62 * max(0.05, day); int li = int(step(0.13 * level_, f) + step(0.48 * level_, f) + step(0.9 * level_, f)); /* (Where one light ends and the next begins, told against what lies level under this sun, so that they share a cloud as they do in the aim under any.) */
  vec3 c = uCloud[li] * (0.05 + 0.95 * smoothstep(-0.12, 0.1, day));
  /* The air between, as it lies over the land (words.ts). */
  float down = dot(d, up), from = max(0.0, uCHow.x * 0.001), way = on * 0.001; if (from > 90.0) { vec2 a = shell(90000.0); way = max(0.0, way - max(0.0, a.x * 0.001)); from = 90.0; } vec3 veil = oneVeil(from, cHigh(o).x / uCHow.z * 0.001, way); float across_ = 1.0 - down * down;
  oC = vec4(mix(c, mix(uRound, uThere, across_ * across_) * (0.04 + 0.96 * smoothstep(-0.15, 0.2, day)), veil), 1.0);
  /* (From high up a little nearer than it is: the land's skirts would show through it by a quarter of a cell.) */
  gl_FragDepth = clamp(0.5 + 0.5 * (log2(max(on * (1.0 - 0.03 * smoothstep(1.5e5, 4e5, on)) / l, 1e-6)) * uSee.z + uSee.w), 0.0, 1.0);
}`;
/** ONE WALK FOR A BLOCK OF CELLS: from where on any of its looks may meet a cloud, and from where on none does any more (metres; no cloud on the way: the first past the second). It goes along the block's middle as wide as the block is, over squares of the map of tops no
 * narrower than that, four of them at once: so nothing is passed that a cell of it could meet. */
export const aheadF = `${HEAD}${CLOUD_BODY}
in vec2 vAt; out vec4 oC; uniform vec4 uSee; uniform mat3 uWay; uniform vec2 uGrown; /* what part of the last block lies past the picture's edge, as a stretch of it */
float eyeUp; ${SHELL}
void main() {
  vec2 at = (vAt + 1.0) * uGrown - 1.0; vec3 look = uWay * vec3(at.x * uSee.x, -at.y * uSee.y, 1.0); vec3 d = uCTurn * normalize(look); eyeUp = dot(d, uCEye) / uCHow.y; float wide = uCHow.w * ${(BLOCK * 0.7072 + 0.8).toFixed(2)};
  oC = vec4(2e9, 1e9, 0, 0); float far = sqrt(max(0.0, 2.0 * ${R} * uCHow.x + uCHow.x * uCHow.x)) + sqrt(2.0 * ${R} * uCShell.y * uCHow.z), more = wide * far; vec2 hi = shell(uCShell.y * uCHow.z + more); if (hi.x > hi.y || hi.y <= 0.0) return;
  float t = max(hi.x, 1.0), end = hi.y; vec2 lo = shell(uCShell.x * uCHow.z - more); if (lo.x < lo.y && lo.x > 0.0) end = min(end, lo.x); vec2 sea = shell(-more); if (sea.x < sea.y && sea.x > 0.0) end = min(end, sea.x);
  float first = -1.0, last = 0.0; int level = ${COARSER}, k = 0; for (; k < 90 && t < end; k += 1) {
    vec3 o = d * t; vec2 h = cHigh(o); float slope = (uCHow.y * eyeUp + t) / h.y, r = wide * t; cWide = uCHow.w * t / max(0.02, abs(slope)); vec3 w = cWhere(o, h.y); int l = int(w.z + 0.5); float one = 2.0 / (uCHalf[l] * ${MAP}.0), least = ceil(log2(max(1.0, 3.0 * r / one))); level = clamp(level, int(min(least, ${COARSER}.0)), ${COARSER});
    int side = ${MAP} >> level; float size = one * float(1 << level); ivec2 q = ivec2(floor(w.xy * float(side) - 0.5)); vec2 roof = vec2(0.0, 1e9); for (int n = 0; n < 4; n += 1) { vec2 v = texelFetch(uCRoof, ivec3(clamp(q + ivec2(n & 1, n >> 1), 0, side - 1), int(uCLay[l])), level).xy; roof = vec2(max(roof.x, v.x), min(roof.y, v.y)); } roof *= uCHow.z;
    float along = sqrt(max(1e-6, 1.0 - slope * slope)), out_ = max(4.0, max(0.12 * size, 0.5 * size - r) / along), then = h.x + slope * out_, r2 = wide * (t + out_);
    if (roof.x <= 0.0 || min(h.x, then) - r2 > roof.x || max(h.x, then) + r2 < roof.y) { t += out_; level += 1; continue; }
    /* (Into the height where there is any it goes at once.) */
    if (slope < 0.0 && h.x - r2 > roof.x) { t += max(4.0, (h.x - r2 - roof.x) / -slope); continue; } if (slope > 0.0 && h.x + r2 < roof.y) { t += max(4.0, (roof.y - h.x - r2) / slope); continue; }
    if (float(level) > least && level > 0 && size > 0.02 * t) { level -= 1; continue; }
    if (first < 0.0) first = t; t += out_; last = t; level += 1; }
  if (k >= 90 && t < end) { if (first < 0.0) first = t; last = end; } if (first >= 0.0) oC = vec4(first, min(last, end), 0, 0);
}`;
/** THE SHADE OF A MAP, made once for it and for a sun: each place stands for one way to the sun, by where that crosses the height SHADE_AT. x: how deep in cloud the way comes at the most (a half at a cloud's rim, so the rim is found between samples too), y: up to which height that is so. */
export const shadeF = `${HEAD}${CLOUD_BODY}
out vec4 oC; uniform vec3 uC, uE_, uN, uSun; uniform float uHalf;
void main() { vec2 q = (gl_FragCoord.xy / ${SHADE}.0 * 2.0 - 1.0) * uHalf / ${R}; float z = 1.0 - dot(q, q); oC = vec4(0); if (z <= 0.0) return; vec3 p = uC * sqrt(z) + uE_ * q.x + uN * q.y, sun = uSun; float s = dot(p, sun); if (s < 0.03) return; vec3 at = p * ${R} + p * ${SHADE_AT}.0 - uCEye; float px = uHalf / ${SHADE / 2}.0, most = -1.0, top = 0.0; vec3 m = cMap(cWhere(at, ${R} + ${SHADE_AT}.0), px);
  for (int k = 0; k < 9; k += 1) { float alt = m.y + m.z * (0.045 + 0.075 * float(k)); vec3 o = at + sun * ((alt - ${SHADE_AT}.0) / s); vec2 h = cHigh(o); vec3 n = cMap(cWhere(o, h.y), px); float v = cIn(o, h, n, px * 0.5, true); most = max(most, v); if (v > 0.0) top = h.x; }
  oC = vec4(clamp(0.5 + 2.5 * most, 0.0, 1.0), top / 20000.0, 0, 0); }`;
/** HOW HIGH AND HOW LOW ANY CLOUD REACHES, worked out once for a map: each place's column gone through with its lumps, in twelve steps. Then the picture halved: of four the highest and the lowest. Metres; no cloud: 0 and a height nothing has. */
export const topsF = `${HEAD}uniform highp sampler2DArray uCMap; uniform highp sampler3D uCLump; uniform int uLayer, uKind; uniform vec3 uC, uE_, uN; uniform float uHalf; out vec4 oC;
void main() { ivec2 at = ivec2(gl_FragCoord.xy); vec2 q = (gl_FragCoord.xy / ${MAP}.0 * 2.0 - 1.0) * uHalf / ${R}; float z = 1.0 - dot(q, q); oC = vec4(0.0, 60000.0, 0, 0); vec4 m = texelFetch(uCMap, ivec3(at, uLayer), 0); float gaps = uKind == 0 ? 1.0 : 0.0; m.x += max(gaps, m.w > 0.0 ? 1.0 : 0.0) * m.w; /* (Only the nearest map is never read where the gaps are closed.) */
  for (int k = 0; k < 4; k += 1) { vec4 n = texelFetch(uCMap, ivec3(clamp(at + ivec2((k & 1) * 2 - 1, (k >> 1) * 2 - 1), 0, ${MAP - 1}), uLayer), 0); m.x = max(m.x, n.x + max(gaps, n.w > 0.0 ? 1.0 : 0.0) * n.w); } if (z <= 0.0 || m.x <= ${(1 - MOST).toFixed(3)}) return;
  vec3 p = uC * sqrt(z) + uE_ * q.x + uN * q.y; float grown = 0.25 + 0.75 * min(1.0, m.x * 1.25), over = ${MOST} - (1.0 - m.x), reach = min(1.0, (0.25 + pow(over / ${THINS}, 0.6667)) * grown);
  for (int k = 0; k < 14; k += 1) { float u = (float(k) + 0.5) / 14.0 * reach, alt = m.y + u * m.z; vec4 n = textureLod(uCLump, p * ((${R} + alt) / ${L}), 0.0) - 0.5; float a = n.x, b = a + 0.64 * n.y, v = min(${MOST}, 0.5 + 1.8 / 2.77 * max(max(0.0, a), b) + 0.13), high = max(0.0, u / grown - 0.25);
    if (v - (1.0 - m.x) - ${THINS} * high * sqrt(high) > 0.0) { oC.x = m.y + min(1.0, u + reach / 14.0) * m.z + 8.0; oC.y = min(oC.y, m.y + max(0.0, u - reach / 14.0) * m.z - 8.0); } } }`;
export const coarserF = `${HEAD}uniform highp sampler2DArray uFiner; uniform int uLayer, uLevel; out vec4 oC;
void main() { ivec2 p = ivec2(gl_FragCoord.xy) * 2; vec2 a = texelFetch(uFiner, ivec3(p, uLayer), uLevel).xy, b = texelFetch(uFiner, ivec3(p + ivec2(1, 0), uLayer), uLevel).xy, c = texelFetch(uFiner, ivec3(p + ivec2(0, 1), uLayer), uLevel).xy, d = texelFetch(uFiner, ivec3(p + 1, uLayer), uLevel).xy; oC = vec4(max(max(a.x, b.x), max(c.x, d.x)), min(min(a.y, b.y), min(c.y, d.y)), 0, 0); }`;
/** The land's own question: whether a cloud stands between a place (told from the eye, as drawn, in the world's axes) and the sun: one look into the shade's maps. The shade falls by the TRUE heights, however tall land and clouds are drawn. */
const CLOUD_SHADE = `uniform highp sampler2DArray uCShade; uniform vec3 uSE[${MAPS}], uSN[${MAPS}], uSEye; uniform vec4 uSHalf, uSLay, uSHow; uniform vec3 uSun; /* each map's two ways in the world's axes, one over half its width, its layer; the eye from the world's middle, uSHow: its height, its distance from there, how many times too tall */
float cloudLit(vec3 r) { float b = 2.0 * dot(uSEye, r) + dot(r, r), l = sqrt(uSHow.y * uSHow.y + b), h = (uSHow.x + b / (l + uSHow.y)) / uSHow.z; vec3 p = (uSEye + r) / l; float s = dot(p, uSun); if (s < 0.03) return 1.0; vec3 at = p * ${R} + uSun * ((${SHADE_AT}.0 - h) / s); at *= ${R} / length(at);
  for (int k = 0; k < ${MAPS}; k += 1) { vec2 q = vec2(dot(uSE[k], at), dot(uSN[k], at)) * uSHalf[k]; if (uSHalf[k] <= 0.0 || max(abs(q.x), abs(q.y)) > 0.9 && k < ${MAPS - 1}) continue; vec2 v = textureLod(uCShade, vec3(q * 0.5 + 0.5, uSLay[k]), 0.0).xy; return v.x > 0.5 && h < v.y * 20000.0 ? 0.0 : 1.0; } return 1.0; }
`;
/** THE SHADE IS AN INK, the paper's own (docs/lanes/country/BRIEF.md): deep blue over the ground's, whatever it runs across, so river and slope are still read in it; water only darker. It dims with the hour as lit level ground does. */
const SHADED = `  if (cloudLit(vR) < 0.5) { vec3 now = (uSkyInk + uSunInk * 1.22 * max(0.0, vSun.z)) / vec3(1.066, 1.064, 1.059); c = mix((0.52 * vec3(0.173, 0.235, 0.478) + a.rgb * (0.24 + 0.2 * max(0.0, facing_))) * (0.85 + 0.15 * up), a.rgb * vec3(0.66, 0.68, 0.8), wetNow) * now; }
`;
/** The land's own words (words.ts, its cells) with that question in them: where a cloud stands before the sun it is in shade, one shade and not two where a hill's lies already. */
export function underClouds(land: string): string {
  const put = (t: string, before: string, more: string): string => { if (t.split(before).length !== 2) throw new Error(`clouds: not once in the land's words: ${before}`); return t.replace(before, () => more + before); };
  return put(put(land, 'void main() {\n  vSquare', CLOUD_SHADE), '  float across = 1.0 - vDown', SHADED);
}
