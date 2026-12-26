/**
 * THROUGH THE WEATHER: what the card is told of clouds, in its own language. CLOUD_BODY: how deep in a cloud a place is; the clouds' own program asks it step by step along a look, the land's once along the sun's way.
 * Places are told from the eye, in metres as they are drawn, in the clouds' own air (clouds.ts).
 */
import { VEIL_FOR_CARD } from '../one-air';
import { COUNTRY_ON } from './country-switch';
import { RADIUS, STAND } from './squares';

/** Half as wide as each map is (metres): what is near, the country, the horizon from high up, the ball. Samples a side. */
export const HALVES = [30_000, 300_000, 1_500_000, RADIUS] as const, MAP = 512;
/** THE FREE AIR of a map: for each place how far off the nearest cloud is. So many places a side and up; how many metres one step of its 255 is for each map. */
export const FREE = 256, HIGH = 24, FREE_STEP = [60, 250, 1000, 4000] as const;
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

/** How far a look may go on for each whole of depth it is outside a cloud (metres): lumps change by some 0.0002 to 0.0004 a metre, so farther than this small ones that stand in front are passed. Only for a look that goes down: a floor begins within some 200 m, and from below a long stride goes past its edge. */
const STRIDE = 2500;
/** From so many metres a cell on the great lumps begin to go (they are whole at an eighth of HEAP), and a cloud's top is reckoned. */
const LUMPLESS = 520;
const R = `${RADIUS}.0`, L = `${HEAP * ROUND_IN}.0`, MAPS = HALVES.length;
/**
 * HOW TALL A CLOUD STANDS: as the land under it does, or far ranges would stand out through a deck they lie under. With the country (squares.ts `standAt`) that goes by how far off the place under it lies, told from the broad height of the land round one; without it by the eye's height, one number for a picture.
 * `true_`: what is asked is told in true heights already (the shade's map). cTrue: how high a place truly lies, and how many times too tall it is drawn there. cMore: by how much a look changes its true height besides, a metre on, because what lies farther off stands taller.
 */
const TRUE = (true_: boolean): string => COUNTRY_ON && !true_ ? `uniform float uCRest;
float cStands(float d) { return d <= ${STAND.from}.0 ? 1.0 : min(${STAND.most}.0, pow(1.0 + (d - ${STAND.from}.0) / ${STAND.per}.0, ${STAND.bend})); }
vec2 cTrue(vec3 o, vec2 h) { float H = h.x - uCRest, s = cStands(sqrt(max(0.0, dot(o, o) - 2.0 * H * dot(o, uCEye + o) / h.y + H * H))); return vec2(uCRest + H / s, s); }
float cMore(float alt, float d) { return d < ${STAND.from}.0 ? 0.0 : abs(alt - uCRest) * ${STAND.bend} / (d + ${STAND.per - STAND.from}.0); }
float cDrawn(float alt, float s) { return uCRest + (alt - uCRest) * s; }
` : `float cStands(float d) { return uCHow.z; }
vec2 cTrue(vec3 o, vec2 h) { return vec2(h.x / uCHow.z, uCHow.z); }
float cMore(float alt, float d) { return 0.0; }
float cDrawn(float alt, float s) { return alt * s; }
`;
const body = (true_: boolean): string => `
uniform highp sampler2DArray uCMap; uniform highp sampler3D uCFree; uniform vec3 uCSlab[${MAPS}]; uniform highp sampler3D uCLump; uniform vec3 uCE[${MAPS}], uCN[${MAPS}]; uniform vec2 uCFrom[${MAPS}]; uniform vec4 uCHalf; uniform vec3 uCEye, uCLumpAt; uniform mat3 uCTurn; uniform vec4 uCHow, uCLay; uniform vec2 uCShell; float cWide = 0.0;
/* uCE, uCN, uCFrom, uCHalf: each map's two ways, where the eye lies along them, one over half its width (0: not there). uCHow: the eye over the sea, from the world's middle, how many times too tall, a cell. uCShell: the lowest floor, the highest top. uCLay: on which layer of the card each map lies. uCSlab: between which heights a map has clouds, and the farthest its free air tells. cWide: how much ground a cell covers along the look, metres. */
/* How high a place lies over the sea (as drawn), and how far from the world's middle. */
vec2 cHigh(vec3 o) { float b = 2.0 * dot(uCEye, o) + dot(o, o), r = sqrt(uCHow.y * uCHow.y + b); return vec2(uCHow.x + b / (r + uCHow.y), r); }
${TRUE(true_)}/* Where one map ends and the next begins: along a bowed line, never a ruled one. */
float cRim(vec2 q) { return 0.88 + 0.07 * sin(q.x * 13.0 + 2.1 * sin(q.y * 9.0 + 1.0)) * sin(q.y * 11.0 + 1.7 * sin(q.x * 7.0)); }
/* The finest map that holds it, and where in it. */
vec3 cWhere(vec3 o, float r) { float k = ${R} / r; for (int l = cWide > 3500.0 ? 1 : 0; l < ${MAPS - 1}; l += 1) { vec2 q = (uCFrom[l] + vec2(dot(uCE[l], o), dot(uCN[l], o))) * k * uCHalf[l]; if (uCHalf[l] > 0.0 && max(abs(q.x), abs(q.y)) < cRim(q)) return vec3(q * 0.5 + 0.5, float(l)); } return vec3((uCFrom[${MAPS - 1}] + vec2(dot(uCE[${MAPS - 1}], o), dot(uCN[${MAPS - 1}], o))) * k * uCHalf[${MAPS - 1}] * 0.5 + 0.5, ${MAPS - 1}.0); }
/* Eight sizes of lump, each half of the one before; one is born where it covers 4 cells and whole at 8. px: metres to a cell there. less: what a lump must pass to be cloud: the four finest are asked only where they may decide. crown: how much of these there is, less toward a cloud's foot. */
float cLumps(vec3 o, float eps, float px, bool fine, float less, float crown) {
  const vec4 A = vec4(1.0, 0.64, 0.41, 0.262), S = vec4(${HEAP}.0, ${HEAP / 2}.0, ${HEAP / 4}.0, ${HEAP / 8}.0); const float ALL = 1.8 / 2.77; vec3 p = uCLumpAt + o / ${L} - eps * (uCEye + o) / ${L};
  vec4 w = A * smoothstep(4.0, 8.0, S / px), n = textureLod(uCLump, p, max(0.0, log2(px * ${(LUMP / (HEAP * ROUND_IN)).toFixed(6)}))) - 0.5; /* (From afar a smaller picture of them, four places to a lump.) */
  /* THE GREAT ONES CARRY THE SMALLER: these carve a cloud and swell it a little, but where the great ones make none they never make one of their own, or shreds of it hang in the air. */
  float v = 0.5 + ALL * dot(n.xy, w.xy), more = ALL * dot(n.zw, w.zw); v += min(more, max(0.0, 1.5 * (v - less) + 0.18));
  if (fine && v - less > -0.1 && v - less < 0.16) { vec4 s = S / 16.0; w = 0.2 * A * smoothstep(4.0, 8.0, s / px); if (w.x > 0.0) { more = ALL * dot(textureLod(uCLump, p * 16.0, 0.0) - 0.5, w) * crown; v += min(more, max(0.0, v - less + 0.06)); } }
  return min(${MOST}, v) - less; }
/* How far off the nearest cloud is at the least, in true metres. */
float cFree(vec3 w, float alt) { int l = int(w.z + 0.5); vec3 s = uCSlab[l]; float v = clamp((alt - s.x) / (s.y - s.x), 0.0, 1.0) * ${HIGH - 1}.0 + 0.5; return max(textureLod(uCFree, vec3(w.xy, (uCLay[l] * ${HIGH}.0 + v) / ${HIGH * MAPS * 2}.0), 0.0).r * s.z, max(s.x - alt, alt - s.y)); }
/* What the map says at a place: how much, floor, thickness. The gaps between a field's groups are torn into it apart (the fourth number), and close again where they would be a few cells wide: first in a field's middle, where they would be crumbs, last at its edge, which stays torn. */
vec3 cMap(vec3 at, float px) { vec4 m = textureLod(uCMap, vec3(at.xy, uCLay[int(at.z + 0.5)]), 0.0); float inner = smoothstep(0.525, 0.575, m.x); m.x = max(0.0, m.x + m.w * (at.z < 0.5 ? 1.0 : 1.0 - smoothstep(mix(2200.0, 700.0, inner), mix(7000.0, 2200.0, inner), max(px, 0.4 * cWide)))); return m.xyz; }
/* HOW DEEP IN A CLOUD a place is: over 0 inside. A level floor, lumps, fewer of them the higher. m: what the map says there (how much, floor, thickness); h: cHigh. */
float cIn(vec3 o, vec2 h, vec3 m, float px, bool fine) {
  float alt = cTrue(o, h).x, u = (alt - m.y) / m.z; if (u <= 0.0 || u >= 1.0 || m.x <= ${(1 - MOST).toFixed(3)}) return u <= 0.0 ? -0.6 : -0.3;
  float grown = 0.25 + 0.75 * min(1.0, m.x * 1.25), high = max(0.0, u / grown - 0.25);
  float less = 1.0 - m.x + ${THINS} * high * sqrt(high) + 0.5 * smoothstep(0.07, 0.0, u); if (!fine && less >= ${MOST}) return ${MOST} - less; /* (No lump passes that: none is asked.) */
  return cLumps(o, (h.x - alt) / h.y, px, fine, less, 0.45 + 1.1 * min(1.0, u / grown)); }
float cBody(vec3 o, float px, bool fine) { vec2 h = cHigh(o); return cIn(o, h, cMap(cWhere(o, h.y), px), px, fine); }
`;
/** ...for whoever draws. */
export const CLOUD_BODY = body(false);

/** THE SKY KEPT BY DIRECTION, for who stands on the ground: a square of so many cells for all that is over the skyline (and a little under it, the sine of it), each cell the same piece of sky; and so many tiles a side it is made anew by. */
export const DOME = 1024, DOME_LOW = 0.05, TILES = 16;
/** Square to disc by rings (Shirley and Chiu 1997), disc to sky by equal pieces (Lambert). uDome: east, north and up of the place it was begun at, in the world's axes. */
const DOME_WORDS = `uniform mat3 uDome; const float SKY_ = ${(1 + DOME_LOW).toFixed(3)};
vec3 domeWay(vec2 t) { vec2 p = t * 2.0 - 1.0; vec2 q = vec2(0); if (abs(p.x) > abs(p.y)) { float f = 0.78539816 * p.y / p.x; q = p.x * vec2(cos(f), sin(f)); } else if (p.y != 0.0) { float f = 1.57079633 - 0.78539816 * p.x / p.y; q = p.y * vec2(cos(f), sin(f)); } float z = 1.0 - dot(q, q) * SKY_, s = sqrt(max(0.0, (1.0 + z) * SKY_)); return uDome * vec3(q * s, z); }
vec2 domeAt(vec3 way) { vec3 v = way * uDome; if (v.z < ${(-DOME_LOW).toFixed(3)}) return vec2(-1.0); vec2 q = v.xy / sqrt(max(1e-6, (1.0 + v.z) * SKY_)); float r = length(q); vec2 a = abs(q); float hi = max(a.x, a.y), lo = min(a.x, a.y), f = r * (hi > 0.0 ? atan(lo, hi) / 0.78539816 : 0.0); return (a.x > a.y ? vec2(r, f) : vec2(f, r)) * sign(q + 1e-12) * 0.5 + 0.5; }
`;
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DArray; precision highp sampler3D;
`;
const SHELL = `/* Where a look crosses the shell at a height as drawn: near and far; none: x over y. */
vec2 shell(float at) { float c = (at - uCHow.x) * (2.0 * ${R} + at + uCHow.x), b = uCHow.y * eyeUp, d = b * b + c; if (d <= 0.0) return vec2(1.0, -1.0); float s = sqrt(d), q = b < 0.0 ? s - b : -s - b; return b < 0.0 ? vec2(-c / q, q) : vec2(q, -c / q); }`;
export const cloudV = `${HEAD}out vec2 vAt; void main() { vAt = vec2(gl_VertexID == 1 ? 3 : -1, gl_VertexID == 2 ? 3 : -1); gl_Position = vec4(vAt, 0, 1); }`;
/**
 * A CLOUD'S CELL. `cell`: found and lit by itself; `dome`: the same for the sky kept by direction. From high up, where nearly every cell is cloud, in two goes: `first` finds and lights one cell in four and says how far off it is and which of the four lights it has;
 * `rest` takes those as they are, and lets a cell between begin a step before what the ones round it found, and only look whether that holds. Where they don't agree, at a rim, it finds its own from the beginning; and where they have another light each, its own light. So no edge is coarser than a cell.
 */
export type Kind = 'cell' | 'dome' | 'first' | 'rest';
/** The ones round a cell agree where the farthest is this share farther off than the nearest; and how far before and past them it looks, as a share of the way. */
const AGREE = 0.035, ASIDE = 0.004;
export const cloudF = (kind: Kind): string => { const dome = kind === 'dome'; return `${HEAD}${VEIL_FOR_CARD}${CLOUD_BODY}${dome ? DOME_WORDS : ''}
in vec2 vAt; layout(location = 0) out vec4 oC;${dome ? ' layout(location = 1) out vec4 oFar;' : ''}${kind === 'rest' ? ' uniform highp sampler2D uFirst;' : ''} uniform vec4 uSee; uniform mat3 uWay; uniform vec3 uSun, uCloud[4], uThere, uRound; uniform int uLooks; uniform float uFine; uniform vec2 uWide; /* uSee: half the picture as slopes, the depth's two numbers */
float eyeUp; /* the look's slope at the eye */
${SHELL}
/* INSIDE A CLOUD the nearest of it opens: one sees 100 to 300 m, to the nearest lumps, which stand out there as sheets one behind the other. How much of it is taken away at a place some metres off. */
float opens(vec3 o, float eps) { float t = length(o); if (t > 600.0) return 0.0; float near = 1.0 - smoothstep(250.0, 600.0, t); vec4 n = textureLod(uCLump, (uCLumpAt + o / ${L} - eps * (uCEye + o) / ${L}) * 16.0, 0.0) - 0.5; return max(0.0, 0.75 * (1.0 - smoothstep(40.0, 330.0, t)) - near * (1.1 * n.x + 0.5 * n.y + 0.2 * n.z) * smoothstep(20.0, 90.0, t)); } /* (It only ever takes away: what it added would end where the map of tops does.) */
float inOn(vec3 o, vec3 m, float px) { vec2 h = cHigh(o); return cIn(o, h, m, px, true) - opens(o, (h.x - cTrue(o, h).x) / h.y); }
uniform highp sampler2D uAhead;
/* How high a cloud reaches, as a share of its thickness, by how much the lumps that are told at so many metres a cell can add; a little under its top. */
float reachAt(float much, float px) { float over = 0.5 + min(${(MOST - 0.5).toFixed(3)}, 0.325 * dot(vec4(1.0, 0.64, 0.41, 0.262), smoothstep(4.0, 8.0, vec4(${HEAP}.0, ${HEAP / 2}.0, ${HEAP / 4}.0, ${HEAP / 8}.0) / px))) - 1.0 + much; return over <= 0.0 ? 0.0 : min(1.0, (0.25 + pow(over / ${THINS}, 0.66667)) * (0.25 + 0.75 * min(1.0, much * 1.25))) - 0.01; }
/* THE RIM ITSELF: nearer and nearer, by where it should lie between a look outside and one inside, until the two are three cells apart, and then there. The map goes so evenly that round one place it is asked once. */
float rim(vec3 d, float was, float vWas, float on, float vOn, vec3 m) { for (int k = 0; k < 9; k += 1) { if (on - was < 3.0 * uCHow.w * on) return mix(was, on, vWas / (vWas - vOn)); float t2 = mix(was, on, clamp(vWas / (vWas - vOn), 0.15, 0.85)); vec3 o2 = d * t2; float v = inOn(o2, m, uCHow.w * t2); if (v > 0.0) { on = t2; vOn = v; } else { was = t2; vWas = v; } } return on; }
/* THE WALK: how far off the first cloud on a look is (under nought: none); m: what the map says there. */
float find(vec3 d, float t, float end, out vec3 m) {
  float was = t, on = -1.0, vWas = -1.0, vOn = 0.0; int looks = 0; m = vec3(0);
  /* Most of the way there is no cloud: a look leaps as far as the nearest one is off, whichever way that lies; close to one it goes step by step, each a share of how far off the eye is. All of a turn is told along the look by sums of its length: its height, its slope, its place in the map (the finest that holds it, chosen anew only where the look leaves it). */
  float up2 = 2.0 * uCHow.y * eyeUp, far2 = uCHow.y * uCHow.y, r = 1.0; vec2 h = cHigh(d * t); cWide = uCHow.w * t / max(0.02, abs(uCHow.y * eyeUp + t) / h.y); int on_map = int(cWhere(d * t, h.y).z + 0.5); vec2 mA = uCFrom[on_map] * uCHalf[on_map], mB = vec2(dot(uCE[on_map], d), dot(uCN[on_map], d)) * uCHalf[on_map]; vec3 w = vec3(0, 0, on_map); bool beside = false;
  for (int k = 0; k < uLooks * 2 + 24 && looks < uLooks && t < end; k += 1) {
    float b = (up2 + t) * t; r = sqrt(far2 + b); h = vec2(uCHow.x + b / (r + uCHow.y), r); vec3 o = d * t; vec2 high_ = cTrue(o, h); float alt = high_.x, low = 1.0 / high_.y, px = uCHow.w * t, slope = (0.5 * up2 + t) / r, more = cMore(alt, t), least = min(max(60.0, 0.4 * uFine * t), 300.0 * high_.y);
    vec2 at = (mA + mB * t) * (${R} / r); if (on_map < ${MAPS - 1} && max(abs(at.x), abs(at.y)) > cRim(at)) { on_map += 1; mA = uCFrom[on_map] * uCHalf[on_map]; mB = vec2(dot(uCE[on_map], d), dot(uCN[on_map], d)) * uCHalf[on_map]; at = (mA + mB * t) * (${R} / r); } w = vec3(at * 0.5 + 0.5, on_map);
    if (!beside) { float free = cFree(w, alt); if (free > least) { float rises = abs(slope) * low + more; t += free * inversesqrt(1.0 - slope * slope + rises * rises); was = max(was, t - 150.0); vWas = -0.2; continue; } } /* (The land and its clouds are drawn too tall: a step's height counts so much less; and what lies farther off stands taller.) */
    cWide = px / max(0.02, abs(slope)); m = cMap(w, px); float u = (alt - m.y) / m.z, reach = px > ${LUMPLESS}.0 ? reachAt(m.x, px) : min(1.0, m.x * 1.6 - 0.095); /* (No cloud reaches higher than that: a line over clouds.ts reachOf. From far off, where few lumps are told or none, a cloud's top is known outright, and a thin deck isn't passed by for want of looks.) */ if (px > ${LUMPLESS}.0) least = min(least, 60.0 * high_.y);
    if (slope < -0.05 && u > reach) { float next = min((u - reach) * m.z / (more - slope * low), 2.0 / (uCHalf[on_map] * ${MAP}.0)); if (next > least) { t += next; was = max(was, t - 150.0); vWas = -0.2; continue; } }
    if (slope > 0.05 && u < 0.0) { t += min(-u * m.z / (slope * low) + 5.0, 16.0 / (uCHalf[on_map] * ${MAP}.0)); was = max(was, t - 60.0); vWas = -0.2; continue; } /* (And from below up to its floor.) */
    float v = cIn(o, h, m, px, true); if (t < 600.0) v -= opens(o, (h.x - alt) / r); looks += 1; if (v > 0.0) { on = t; vOn = v; break; } was = t; vWas = v; beside = v > -0.29; /* (Then the free air is too short to be worth asking.) */ float late = float(looks) / float(uLooks);
    t += min(max(max(uFine * t, uFine * 2500.0) * mix(1.0, 10.0, late * late * late) * clamp(-v * 10.0, 0.4, 1.5), min(mix(min(-v, 0.6) * ${STRIDE}.0, min(-v - 0.06, 0.6) * ${HEAP * 0.35}.0, smoothstep(-0.02, 0.05, slope)), max(250.0, 0.25 * t))), 500.0 / max(1e-4 * low, abs(slope) * low + more));
  }
  /* (Where the looks end while it brushes along a cloud, there is cloud: a hole there would be a crumb of land in the middle of it.) */
  if (on < 0.0 && looks == uLooks && vWas > -0.16 && t < 40000.0) { on = t; vOn = 1e-3; }
  return on < 0.0 ? on : rim(d, was, vWas, on, vOn, m);
}
/* WHICH OF THE FOUR LIGHTS a place of a cloud has. */
int lightOf(vec3 d, float on, vec3 m) {
  vec3 o = d * on, up = normalize(uCEye + o), sun = uCTurn * uSun; vec2 there_ = cTrue(o, cHigh(o)); float tall_ = there_.y, px = uCHow.w * on, q = min(300.0 * tall_, max(px * 2.0, 75.0 - 50.0 * (1.0 - smoothstep(200.0, 900.0, on)))); /* (Never so far that it comes out over and under the whole cloud.) */
  /* By the side's own turn to the sun, and by how much cloud stands between: six looks, each a longer step, and no more of them once the light is the same whatever the rest say. */
  const vec2 T = vec2(1.0, -1.0); vec3 g = -(T.xyy * inOn(o + T.xyy * q, m, px) + T.yyx * inOn(o + T.yyx * q, m, px) + T.yxy * inOn(o + T.yxy * q, m, px) + T.xxx * inOn(o + T.xxx * q, m, px)); g = normalize(g + up * 1e-5);
  float dark = 0.0, top = cDrawn(uCShell.y, tall_ * 1.06), high = there_.x, day = dot(up, sun), level_ = 0.38 + 0.62 * max(0.05, day), sink = 0.125 * mix(0.45, 1.0, smoothstep(150.0, 900.0, on)); vec3 ends = vec3(0.13, 0.48, 0.9) * level_; /* (Where one light ends and the next begins, told against what lies level under this sun, so that they share a cloud as they do in the aim under any.) */
  float f = 0.62 * max(0.0, dot(g, sun)) + 0.38 * (0.5 + 0.5 * dot(g, up)) - 1.6 * smoothstep(500.0, 2500.0, px) * max(0.0, 0.61 - m.x); /* (From where no lump is told any more the thin rim of a field is a light darker than its middle.) */
  if (px > 300.0) { vec3 w = cWhere(o, cHigh(o).y); f -= smoothstep(300.0, 900.0, px) * 2.4 * max(0.0, -textureLod(uCMap, vec3(w.xy, uCLay[int(w.z + 0.5)]), 0.0).w); } /* (And where the climate's groups are thin its middle has a form, though no gap is opened there.) */
  /* To who looks up at it a floor lets the sun through where little cloud stands over it, and hangs unevenly: lower where the great lumps are heavy. */
  float floor_ = smoothstep(0.0, 0.12, dot(d, up)) * smoothstep(0.05, -0.35, dot(g, up)) * smoothstep(440.0, 300.0, high - m.y); if (floor_ > 0.0) { /* A FLOOR'S LIGHT is what comes down through the cloud over it: bright where little lies there (at a field's edge, under a hollow between two lumps), dark under much; what hangs down has a lighter rim; and where a look is through the cloud again soon, at a gap's edge, one sees the sun in it. */
    vec4 n = textureLod(uCLump, uCLumpAt + o / ${L}, 0.0) - 0.5; float thin = 1.0 - smoothstep(0.5, 0.635, m.x), much = 1.1 * n.x + 0.75 * n.y + 0.45 * n.z, side = 1.0 + dot(g, up), out_ = 0.0; for (int k = 1; k <= 3; k += 1) { vec3 o3 = o + d * (float(k * k) * max(45.0, 7.0 * px)); if (cIn(o3, cHigh(o3), m, max(px, 30.0), false) <= 0.0) { out_ = 1.0 - 0.27 * float(k - 1); break; } }
    f = mix(f, (0.17 + 0.62 * thin - 0.95 * much + 0.42 * side + 0.62 * out_) * level_, floor_); sink *= 1.0 - 0.8 * floor_; } /* (It comes evenly, by how far one looks up and how far the place looks down: at the eye's own level there would be a line across the cloud.) */
  for (int k = 1; k <= 6; k += 1) { if (step(ends, vec3(f - sink * dark)) == step(ends, vec3(f - sink * (dark + float(7 - k))))) break; vec3 o2 = o + sun * (${(HEAP * 0.025).toFixed(1)} * float(k * k) * tall_); vec2 h = cHigh(o2); if (h.x > top) break; if (k > 4) m = cMap(cWhere(o2, h.y), px); dark += clamp(cIn(o2, h, m, max(px, 60.0), false) * 5.0, 0.0, 1.0); }
  vec3 lit = step(ends, vec3(f - sink * dark)); return int(lit.x + lit.y + lit.z);
}
void inked(vec3 d, float on, int li, float l) {
  vec3 up = normalize(uCEye + d * on); float day = dot(up, uCTurn * uSun), high = cTrue(d * on, cHigh(d * on)).x;
  vec3 c = uCloud[li] * (0.05 + 0.95 * smoothstep(-0.12, 0.1, day));
  /* The air between, as it lies over the land (words.ts). */
  float down = dot(d, up), from = max(0.0, uCHow.x * 0.001), way = on * 0.001; if (from > 90.0) { vec2 a = shell(90000.0); way = max(0.0, way - max(0.0, a.x * 0.001)); from = 90.0; } vec3 veil = oneVeil(from, high * 0.001, way); float across_ = 1.0 - down * down;
  oC = vec4(mix(c, mix(uRound, uThere, across_ * across_) * (0.04 + 0.96 * smoothstep(-0.15, 0.2, day)), veil), 1.0);
  /* (From high up a little nearer than it is: the land's skirts would show through it by a quarter of a cell.) */
  ${kind === 'first' ? '' : dome ? 'oFar = vec4(on);' : 'gl_FragDepth = clamp(0.5 + 0.5 * (log2(max(on * (1.0 - 0.03 * smoothstep(1.5e5, 4e5, on)) / l, 1e-6)) * uSee.z + uSee.w), 0.0, 1.0);'}
}
void main() {
  vec3 look = ${dome ? `domeWay(gl_FragCoord.xy / ${DOME}.0)` : kind === 'first' ? 'uWay * vec3(((floor(gl_FragCoord.xy) * 2.0 + 0.5) / uWide * 2.0 - 1.0) * uSee.xy * vec2(1, -1), 1.0)' : 'uWay * vec3(vAt.x * uSee.x, -vAt.y * uSee.y, 1.0)'}; float l = length(look); vec3 d = uCTurn * (look / l); eyeUp = dot(d, uCEye) / uCHow.y;
  /* From where on there may be cloud, and from where on none any more: told for its block (aheadF). */
  vec2 span = texelFetch(uAhead, ivec2(gl_FragCoord.xy) / ${kind === 'first' ? BLOCK / 2 : BLOCK}, 0).xy; if (span.y <= span.x) discard;
  vec3 m; float on = -1.0; int li = -1;
${kind === 'rest' ? `  ivec2 c = ivec2(gl_FragCoord.xy), g = c / 2, odd = c & 1, last = textureSize(uFirst, 0) - 1; vec4 A = texelFetch(uFirst, g, 0); if (odd == ivec2(0)) { if (A.x < 0.0) discard; inked(d, A.x, int(A.y), l); return; }
  vec4 B = texelFetch(uFirst, min(g + ivec2(odd.x, 0), last), 0), C = texelFetch(uFirst, min(g + ivec2(0, odd.y), last), 0), D = texelFetch(uFirst, min(g + odd, last), 0); float near = min(min(A.x, B.x), min(C.x, D.x)), far = max(max(A.x, B.x), max(C.x, D.x)); if (far < 0.0) discard;
  if (near > 0.0 && far - near < ${AGREE} * near) { float a = max(span.x, near - ${ASIDE} * near), b = far + ${ASIDE} * far; vec3 o = d * a; m = cMap(cWhere(o, cHigh(o).y), uCHow.w * a); float v = inOn(o, m, uCHow.w * a); if (v <= 0.0) { float w = inOn(d * b, m, uCHow.w * b); if (w > 0.0) on = rim(d, a, v, b, w, m); } if (on > 0.0 && A.y == B.y && A.y == C.y && A.y == D.y) li = int(A.y); }
  if (on < 0.0)` : ' '} on = find(d, span.x, span.y, m); if (on < 0.0) discard;
  if (li < 0) li = lightOf(d, on, m); ${kind === 'first' ? 'oC = vec4(on, li, 0, 1);' : 'inked(d, on, li, l);'}
}`; };
/** ONE WALK FOR A BLOCK OF CELLS: from where on any of its looks may meet a cloud, and from where on none does any more (metres; no cloud on the way: the first past the second). It goes along the block's middle, as wide as the block is, by how far off the nearest cloud lies: so nothing is
 * passed that a cell of it could meet. */
export const aheadF = (dome: boolean): string => `${HEAD}${CLOUD_BODY}${dome ? DOME_WORDS : ''}
in vec2 vAt; out vec4 oC; uniform vec4 uSee; uniform mat3 uWay; uniform vec2 uGrown; /* what part of the last block lies past the picture's edge, as a stretch of it */
float eyeUp; ${SHELL}
void main() {
  vec2 at = (vAt + 1.0) * uGrown - 1.0; vec3 look = ${dome ? `domeWay(gl_FragCoord.xy * ${BLOCK}.0 / ${DOME}.0)` : 'uWay * vec3(at.x * uSee.x, -at.y * uSee.y, 1.0)'}; vec3 d = uCTurn * normalize(look); eyeUp = dot(d, uCEye) / uCHow.y; float wide = uCHow.w * ${(BLOCK * 0.7072 + 0.8).toFixed(2)}, own = ${dome ? 'wide' : 'uCHow.w * 2.2'}; /* (own: as far as a block's outermost look is off its middle, and no more.) */
  oC = vec4(2e9, 1e9, 0, 0); float over_ = sqrt(max(0.0, 2.0 * ${R} * uCHow.x + uCHow.x * uCHow.x)), far = over_ + sqrt(2.0 * ${R} * cDrawn(uCShell.y, cStands(over_ + 1e6))), wider = wide * far;
  /* How tall the tops can stand on this look: as where it meets the ball, or as far off as any do; who looks up out of the clouds' air leaves it nearer, so there it is told once more. */
  vec2 ball = shell(0.0); bool meets = ball.x < ball.y && ball.x > 0.0; float s = 1.02 * cStands(meets ? ball.x : far); vec2 hi = shell(cDrawn(uCShell.y, s) + wider); if (!meets && hi.x <= 0.0 && hi.y > 0.0) { s = min(s, 1.02 * cStands(hi.y)); hi = shell(cDrawn(uCShell.y, s) + wider); } if (hi.x > hi.y || hi.y <= 0.0) return;
  float t = max(hi.x, 1.0), end = hi.y; vec2 lo = shell(cDrawn(uCShell.x, 0.98 * cStands(max(0.0, hi.x))) - wider); if (lo.x < lo.y && lo.x > 0.0) end = min(end, lo.x); vec2 sea = shell(min(0.0, cDrawn(0.0, s)) - wider); if (sea.x < sea.y && sea.x > 0.0) end = min(end, sea.x);
  /* NEAR THE DECK'S FLOOR a look nearly along it brushes in and out of it: there a block finds nothing sure, and every cell walks by itself from where it stands. */
  { vec2 h0 = cHigh(vec3(0)), a0 = cTrue(vec3(0), h0); vec3 m0 = cMap(cWhere(vec3(0), h0.y), 1.0); float off = abs(a0.x - m0.y); if (m0.x > 0.35 && off < 420.0 && abs(eyeUp) < 0.06 + off / 6000.0) { oC = vec4(t, end, 0, 0); return; } }
  float first = -1.0, last = 0.0, run = -1.0; int k = 0; for (; k < 64 && t < end; k += 1) {
    vec3 o = d * t; vec2 h = cHigh(o), high_ = cTrue(o, h); float alt = high_.x, more = cMore(alt, t), slope = (uCHow.y * eyeUp + t) / h.y, r = wide * t * (1.0 + more), rises = abs(slope) / high_.y + more, q = sqrt(1.0 - slope * slope + rises * rises); cWide = uCHow.w * t / max(0.02, abs(slope)); vec3 w = cWhere(o, h.y); float free = cFree(w, alt) - r;
    if (free > max(40.0, 0.004 * t)) { t += free / (q + wide); run = -1.0; continue; } if (run < 0.0) run = t;
    /* CLOSE BY, where the free air is too coarse, the two greatest lumps are asked: the smaller ones make cloud only where these are over -0.084 (cLumps), and they change by some 0.0002 a metre at the most (twice that is told), and as much as a look comes down to where lumps are fewer. */
    vec3 m = cMap(w, uCHow.w * t); float tall = m.z * (0.25 + 0.75 * min(1.0, m.x * 1.25)), high = sqrt(max(0.0, (alt - m.y) / tall - 0.25)); vec2 n = textureLod(uCLump, uCLumpAt + o / ${L} - (h.x - alt) / h.y * (uCEye + o) / ${L}, max(0.0, log2(uCHow.w * t * ${(LUMP / (HEAP * ROUND_IN)).toFixed(6)}))).xy - 0.5;
    float deep = 0.5 + 1.8 / 2.77 * dot(n, vec2(1.0, 0.64) * smoothstep(4.0, 8.0, vec2(${HEAP}.0, ${HEAP / 2}.0) / (uCHow.w * t))) - (1.0 - m.x + ${THINS} * high * high * high); free = ((-0.084 - deep) / (0.0004 + ${1.5 * THINS} * high * (max(0.0, -slope) / high_.y + more) / tall) - own * t) / (1.0 + own);
    if (free > max(25.0, 0.01 * t)) { t += free; continue; }
    /* (A cell that begins elsewhere looks at other places, and finds the same edge a little beside: so only where that saves some eighteen looks, and from afar more.) */
    if (first < 0.0) first = t - run > max(600.0, max(0.36, 3e-5 * t) * t) ? t : run; if (deep > 0.0) { last = end; break; } t += max(400.0, 0.03 * t); last = t + 0.03 * t; }
  if (k >= 64 && t < end) { if (first < 0.0) first = run < 0.0 ? t : run; last = end; } if (first >= 0.0) oC = vec4(first, min(last, end), 0, 0);
}`;
/** The kept sky into the picture: each cell takes the one of the sky's it looks at, whole, with how far off it lies. */
export const domeF = `${HEAD}${DOME_WORDS}in vec2 vAt; out vec4 oC; uniform vec4 uSee; uniform mat3 uWay; uniform sampler2D uSky; uniform highp sampler2D uFar;
void main() { vec3 look = uWay * vec3(vAt.x * uSee.x, -vAt.y * uSee.y, 1.0); float l = length(look); vec2 at = domeAt(look / l); if (at.x < 0.0) discard; ivec2 k = min(ivec2(at * ${DOME}.0), ivec2(${DOME - 1})); oC = texelFetch(uSky, k, 0); if (oC.a < 0.5) discard; gl_FragDepth = clamp(0.5 + 0.5 * (log2(max(texelFetch(uFar, k, 0).x / l, 1e-6)) * uSee.z + uSee.w), 0.0, 1.0); }`;
/** THE SHADE OF A MAP, made once for it and for a sun: each place stands for one way to the sun, by where that crosses the height SHADE_AT. x: how deep in cloud the way comes at the most (a half at a cloud's rim, so the rim is found between samples too), y: up to which height that is so. */
export const shadeF = `${HEAD}${body(true)}
out vec4 oC; uniform vec3 uC, uE_, uN, uSun; uniform float uHalf;
void main() { vec2 q = (gl_FragCoord.xy / ${SHADE}.0 * 2.0 - 1.0) * uHalf / ${R}; float z = 1.0 - dot(q, q); oC = vec4(0); if (z <= 0.0) return; vec3 p = uC * sqrt(z) + uE_ * q.x + uN * q.y, sun = uSun; float s = dot(p, sun); if (s < 0.03) return; vec3 at = p * ${R} + p * ${SHADE_AT}.0 - uCEye; float px = uHalf / ${SHADE / 2}.0, most = -1.0, top = 0.0; vec3 m = cMap(cWhere(at, ${R} + ${SHADE_AT}.0), px);
  for (int k = 0; k < 9; k += 1) { float alt = m.y + m.z * (0.045 + 0.075 * float(k)); vec3 o = at + sun * ((alt - ${SHADE_AT}.0) / s); vec2 h = cHigh(o); vec3 n = cMap(cWhere(o, h.y), px); float v = cIn(o, h, n, px * 0.5, true); most = max(most, v); if (v > 0.0) top = h.x; }
  oC = vec4(clamp(0.5 + 2.5 * most, 0.0, 1.0), top / 20000.0, 0, 0); }`;
/** (paper.ts, and the country's `SHADE.ink`.) */
const SHADE_INK = 'vec3(0.173, 0.235, 0.478)';
/** How much of that ink, and how much of a thing's own, at the least and more as it faces the sun: close by as the country has it there (paper-country.ts FORM: 0.4 and 0.44 in the middle), so that no edge shows where one drawing takes over from the other. */
/**
 * SHADE UNDER A CLOUD, one law for ground, grass, trees, stones: half of it the thing's own ink, darker, half the deep blue, and that only as strong as the thing is light by itself: so darks stay dark and nothing goes milky. Under a cloud the light comes from the whole sky: what is turned up, or has much of it
 * over it, is lighter. `sun`: how a face would stand to the sun; `up`: how it is turned (1 upward); `open`: how much of the sky it sees.
 */
const SHADE_LAW = `vec3 cloudShade(vec3 own, float sun, float up, float open) { float light = dot(own, vec3(0.3, 0.59, 0.11)); return (own * (0.30 + 0.12 * sun) + ${SHADE_INK} * (0.10 + 0.72 * light)) * (0.74 + 0.26 * up) * (0.42 + 0.58 * open); }
`;
/** The land's own question: whether a cloud stands between a place (told from the eye, as drawn, in the world's axes) and the sun: one look into the shade's maps. The shade falls by the TRUE heights, however tall land and clouds are drawn. */
const CLOUD_SHADE = `${SHADE_LAW}uniform float uCLit; uniform highp sampler2DArray uCShade; uniform vec3 uSE[${MAPS}], uSN[${MAPS}], uSEye; uniform vec4 uSHalf, uSLay, uSHow; /* each map's two ways in the world's axes, one over half its width, its layer; the eye from the world's middle, uSHow: its height, its distance from there, how many times too tall, the broad height of the land round one */
${COUNTRY_ON ? `float cStands(float d) { return d <= ${STAND.from}.0 ? 1.0 : min(${STAND.most}.0, pow(1.0 + (d - ${STAND.from}.0) / ${STAND.per}.0, ${STAND.bend})); }
` : ''}float cloudLit(vec3 r) { float b = 2.0 * dot(uSEye, r) + dot(r, r), l = sqrt(uSHow.y * uSHow.y + b), h = uSHow.x + b / (l + uSHow.y); ${COUNTRY_ON ? 'h -= uSHow.w; h = uSHow.w + h / cStands(sqrt(max(0.0, dot(r, r) - 2.0 * h * dot(r, uSEye + r) / l + h * h)));' : 'h /= uSHow.z;'} vec3 p = (uSEye + r) / l; float s = dot(p, uSun); if (s < 0.03) return 1.0; vec3 at = p * ${R} + uSun * ((${SHADE_AT}.0 - h) / s); at *= ${R} / length(at);
  for (int k = 0; k < ${MAPS}; k += 1) { vec2 q = vec2(dot(uSE[k], at), dot(uSN[k], at)) * uSHalf[k]; if (uSHalf[k] <= 0.0 || max(abs(q.x), abs(q.y)) > 0.9 && k < ${MAPS - 1}) continue; vec2 v = textureLod(uCShade, vec3(q * 0.5 + 0.5, uSLay[k]), 0.0).xy; return v.x > 0.5 && h < v.y * 20000.0 ? 0.0 : 1.0; } return 1.0; }
`;
/** THE SHADE IS AN INK, the paper's own (docs/lanes/country/BRIEF.md): deep blue over the ground's, whatever it runs across, so river and slope are still read in it; water only darker. It dims with the hour as lit level ground does. */
const SHADED = `  if (cloudLit(vR) < 0.5) { vec3 now = (uSkyInk + uSunInk * 1.22 * max(0.0, vSun.z)) / vec3(1.066, 1.064, 1.059); c = mix(cloudShade(a.rgb, max(0.0, facing_), up, 1.0) * 1.12, a.rgb * vec3(0.62, 0.65, 0.78), wetNow) * now; } else c *= uCLit;
`;
/** The land's own words (words.ts, its cells) with that question in them: where a cloud stands before the sun it is in shade, one shade and not two where a hill's lies already. */
/** (The sun is told only where those words don't know it already.) */
const asks = (land: string): string => (/uniform [^;]*\buSun\b/.test(land) ? '' : 'uniform vec3 uSun; ') + CLOUD_SHADE;
const put = (t: string, before: string, more: string): string => { if (t.split(before).length !== 2) throw new Error(`clouds: not once in the land's words: ${before}`); return t.replace(before, () => more + before); };
export const underClouds = (land: string): string => put(put(land, 'void main() {\n  vSquare', asks(land)), '  float across = 1.0 - vDown', SHADED);
/** The map's own words (paper.ts): there a cloud's shade is the darkest of its three lights, on land and sea; in the country (paper-country.ts) it is that shade, the hills' own: one shade, whoever throws it. */
export const mapUnderClouds = (map: string): string => { const own = put(put(map, COUNTRY_ON ? 'float lightOf(vec2 g' : 'void main() {\n  float own_', asks(map)), '  int one = light * ', '  float litBy = 1.0; if (light > 0 && cloudLit(vR) < 0.5) light = 0; if (light > 0) litBy = uCLit;\n').replace('vec3 a_ = uInks[one];', 'vec3 a_ = uInks[one] * litBy;'); return COUNTRY_ON ? put(own, '  bool lee = !dark', '  if (!dark && cloudLit(vR) < 0.5) dark = true; float litBy = dark ? 1.0 : uCLit;\n').replace('return airOver(c * dayOf(vSun.z), vR, vVeil);', 'return airOver(c * litBy * dayOf(vSun.z), vR, vVeil);') : own; };

/**
 * WHAT STANDS CLOSE BY (near-words.ts), each cell of it asking for itself: one look into the nearest map of the shade, whose places go evenly with one's own so near (uCNear: where the eye's foot lies in it, and how that goes with a metre east, north and up in the near things' own level frame; its layer; uCNearH: the eye's
 * true height, the share of up in that frame). In shade a thing takes the ground's own shade ink, deep blue over its own, so a tuft and the earth it stands on are one tone; the less the deeper it stands among others.
 */
const NEAR_SHADE = `${SHADE_LAW}uniform float uCLit; uniform highp sampler2DArray uCShade; uniform vec2 uCNear[4]; uniform vec2 uCNearH; float inCloud = 0.0;
void cloudNear(vec3 r) { vec2 v = textureLod(uCShade, vec3(uCNear[0] + r.x * uCNear[1] + r.y * uCNear[2] + r.z * uCNear[3], uCNearH.y), 0.0).xy; inCloud = v.x > 0.5 && uCNearH.x + r.z < v.y * 20000.0 ? 1.0 : 0.0; }
`;
export const nearUnderClouds = (f: string): string => { const of = (t: string, a: string, b: string): string => { if (t.split(a).length !== 2) throw new Error(`clouds: not once in the near things' words: ${a}`); return t.replace(a, () => b); };
  let t = of(f, 'vec3 veil; float down; void airTo(vec3 r) {', `${NEAR_SHADE}vec3 veil; float down; void airTo(vec3 r) { cloudNear(r);`); const from = t.indexOf('vec3 inked('), at = t.indexOf('float across = 1.0 - down * down', from); if (from < 0 || at < 0) throw new Error('clouds: no light in the near things\' words');
  t = `${t.slice(0, at)}if (inCloud > 0.5) { vec3 now_ = (uSkyInk + uSunInk * 1.22 * max(0.0, uSun.z)) / vec3(1.066, 1.064, 1.059); c = cloudShade(ink, min(1.0, sun), up, open) * 1.12 * now_; } else c *= uCLit; ${t.slice(at)}`;
  return t.includes('float lit = sunOn(vR, uSun * 0.02, uSun * 0.3);') ? of(t, 'float lit = sunOn(vR, uSun * 0.02, uSun * 0.3);', 'float lit = sunOn(vR, uSun * 0.02, uSun * 0.3) * (1.0 - inCloud);') : t; };
/** The crowns over the woods (crown-words.ts): a cloud's shade is the shade they have already, whoever throws it. */
export const crownUnderClouds = (f: string): string => { const a = 'bool dark = sun < 0.5 || s < 0.05;', b = 'c *= day;'; if (f.split(a).length !== 2 || f.split(b).length !== 2) throw new Error('clouds: no light in the crowns\' words'); return put(f, 'void main() {\n  float d = length(vR)', asks(f)).replace(a, () => 'bool dark = sun < 0.5 || s < 0.05 || cloudLit(vR) < 0.5;').replace(b, () => 'c *= day * (dark ? 1.0 : uCLit);'); };
