/**
 * WHAT THE CARD IS TOLD OF ROCKS AND LAKES (docs/lanes/hand-on-the-land/BRIEF.md): the land's own two programs once more, with these words put in. They are made and used only once somebody has raised a rock, and only for the pieces of land that a
 * rock, a lake or the river below it touches; everything else goes on with the program it had, so whoever never raises one pays nothing for it.
 *
 * A LAKE IS A LEVEL. Three small maps, one in the other (`lakes.ts`), say from which level on each place is under water and how far down the river below the rock it lies; the level itself is one number a picture. So water that rises costs no skin and no corner.
 */
import { MOST } from './hand';
import { CELLS, MAPS } from './lake';
import { RISE } from './raise';
import { CORE, RADIUS } from './squares';

/** Corners of the stream over a sill, at the most. */
export const POINTS = 64;
/** Lakes awake at once. */
export const AWAKE = 8;
const ROCKS = `${RISE}uniform vec4 uRock[${MOST}]; uniform int uSeed[${MOST}]; uniform vec4 uLive; uniform int uLiveSeed; float rocksAt(vec2 p, int had, float one) { float z = uLive.w > 0.0 ? rockAt(p - uLive.xy, uLive.zw, uLiveSeed, one) : 0.0; for (int k = had; k < uStrokes; k += 1) if (uRock[k].w > 0.0) z += rockAt(p - uRock[k].xy, uRock[k].zw, uSeed[k], one); return z; }
`;
/** The maps. x: from which level on a place is under water; y: which lake, and 8 times which hollow of it (lake.ts: a hollow fills by itself, those after it are still dry; there x is its ground); z: how far down the river below the rock it lies (metres; -1: it doesn't; from -2 on, down: by which stretch of the stream over the sill); w: how much of the water there the rock holds back, and 8 times which lake. */
const MAP = `uniform highp sampler2DArray uLakes; uniform vec3 uLakeAt[${MAPS.length}]; uniform float uLevel[${AWAKE}]; uniform vec4 uFlow[${AWAKE}]; uniform vec2 uHollow[${AWAKE}];
vec4 lakeOf(vec2 p) { for (int m = 0; m < ${MAPS.length}; m += 1) { vec2 s = (p - uLakeAt[m].xy) / uLakeAt[m].z; if (min(s.x, s.y) >= 0.0 && max(s.x, s.y) < ${CELLS}.0) return texelFetch(uLakes, ivec3(ivec2(s), m), 0); } return vec4(1e9, 0, -1, 0); }
float standsAt(vec4 m) { if (m.x > 1e8) return -1e9; int h = int(m.y) / 8, k = int(m.y) - 8 * h; float l = h > 0 && float(h) == uHollow[k].x ? uHollow[k].y : h > 0 && float(h) > uHollow[k].x ? -1e9 : uLevel[k]; return m.x < l ? l : -1e9; }
/* How much of its water runs there. uFlow: seconds since the way was shut, and since the lake ran over (under nought: not yet); both go down the river at a metre a second. Then where on the river the stream from the sill comes out, and how long that is: between the rock and there the bed stays dry. */
float runsAt(vec4 m) { if (m.z < 0.0) return 1.0; int k = int(m.w / 8.0); float held = m.w - 8.0 * float(k); vec4 f = uFlow[k]; vec2 t = vec2(f.x - m.z, m.z < f.z || f.y < 0.0 ? -1.0 : f.y - f.w - (m.z - f.z)); return 1.0 - held * (1.0 - max(1.0 - smoothstep(0.0, 900.0, t.x), smoothstep(0.0, 600.0, t.y))); }
`;
const ONE = `${((2 * RADIUS) / CORE).toFixed(3)} * exp2(-2.0 * float(LEVEL))`;
function put(text: string, places: readonly (readonly [string, string])[]): string { let out = text; for (const [from, to] of places) { if (out.split(from).length !== 2) throw new Error(`lake-words: not there once: ${from}`); out = out.replace(from, () => to); } return out; }

/** The land's corners: rock that isn't in them yet stands on them, and where a lake lies over them they are its face. */
export const lakedV = (text: string): string => put(text, [
  ['void main() {\n  int slot', `${ROCKS}${MAP}void main() {\n  int slot`],
  ['r -= up * dugAt(r, int(iMid.w) >> 12);', `r -= up * dugAt(r, int(iMid.w) >> 12); { vec2 p = vec2(dot(r, uEast), dot(r, uNorth)); float rock = rocksAt(p, int(iMid.w) >> 12, ${ONE.replace('LEVEL', 'put_ >> 3')}), high = aBase + h + rock, l = standsAt(lakeOf(p)); r += up * (rock + max(0.0, l - high)) * uEye.y; }`],
]);
/** ...and each look: is it under a lake's level, and how far from its shore; and how much of the river's water runs there. */
export const lakedF = (text: string): string => put(text, [
  ['void main() {\n  vSquare', `${ROCKS}${MAP}uniform vec3 uGravel, uStone, uPale, uReed; uniform float uGrownBy[${AWAKE}]; /* (how far reed has come to a shore that has stood still) */ uniform float uBrook[${AWAKE}];
/* THE STREAM OVER THE SILL: how much of a look it is, and (y) how steeply it falls there. Its corners a row in the maps' last layer, from the first map's own corner: x, y, how steep, metres along; uBrook: half as wide as it is on level ground. */
vec2 brookIn(vec4 m, vec2 p, float cell) { if (m.z > -1.5) return vec2(0); int id = int(m.w / 8.0), k = int(-m.z - 0.5); vec2 q = (p - uLakeAt[0].xy) / uLakeAt[0].z * ${MAPS[0].one.toFixed(1)}, o = vec2(0); float ran = uFlow[id].y; if (ran <= 0.0) return o;
  for (int j = max(1, k - 1); j <= min(${POINTS - 1}, k + 1); j += 1) { vec4 a = texelFetch(uLakes, ivec3(j - 1, id, ${MAPS.length}), 0), b = texelFetch(uLakes, ivec3(j, id, ${MAPS.length}), 0); if (b.w <= 0.0) break; vec2 d = b.xy - a.xy; float t = clamp(dot(q - a.xy, d) / max(1e-4, dot(d, d)), 0.0, 1.0), fall = mix(a.z, b.z, t), half_ = uBrook[id] * (1.0 - 0.45 * smoothstep(0.1, 0.6, fall)); if (ran < mix(a.w, b.w, t)) continue; float c = clamp((max(half_, 0.55 * cell) - length(q - a.xy - d * t)) / cell + 0.5, 0.0, 1.0); if (c > o.x) o = vec2(c, fall); } return o; }
/* How much of a look is water, and (y) how many cells it lies from the shore, on the land's side under nought; z: how deep. A square whose samples are as fine as the map tells it by its own height, so the shore is the land's own line; a coarser one counts the map's places in the look. */
vec3 lakeIn(vec2 p, float one, float z, float slope, float px, vec2 dx, vec2 dy) {
  if (one < 9.0) { vec4 m = lakeOf(p); if (m.x > 1e8) return vec3(0, -99, 0); float at = standsAt(m);
    /* (The shore may run through a place that is dry in its middle; but one with no water beside it is a hollow the lake hasn't reached.) */ if (at < -1e8) { float e = uLakeAt[0].z; at = max(max(standsAt(lakeOf(p + vec2(e, 0))), standsAt(lakeOf(p - vec2(e, 0)))), max(standsAt(lakeOf(p + vec2(0, e))), standsAt(lakeOf(p - vec2(0, e))))); if (at < -1e8) return vec3(0, -99, 0); } float over = at - z, l = over / (max(slope, 0.03) * one * px); return vec3(clamp(l + 0.5, 0.0, 1.0), l, over); }
  float n = 0.0, deep = 0.0; for (int j = 0; j < 4; j += 1) for (int i = 0; i < 4; i += 1) { vec4 m = lakeOf(p + dx * ((float(i) - 1.5) * 0.25) + dy * ((float(j) - 1.5) * 0.25)); float l = standsAt(m) - m.x; if (l > 0.0) { n += 1.0; deep += l; } }
  n *= 0.0625; n = mix(n, sqrt(n), smoothstep(200.0, 600.0, one * px)); n *= 16.0; /* (...and is seen, though it fills but a part of its cell.) */ return vec3(n / 16.0, n >= 15.5 ? 9.0 : n > 0.0 ? 0.0 : -99.0, n > 0.0 ? deep / n : 0.0); }
void main() {\n  vSquare`],
  ['vec2 wets = mix(was_, own_, vHow.x);', `vec2 wets = mix(was_, own_, vHow.x), here_ = vec2(dot(vR, uEast), dot(vR, uNorth)), hx_ = dFdx(here_), hy_ = dFdy(here_); vec4 lake_ = lakeOf(here_); float ran_ = wets.x, runs_ = runsAt(lake_); wets.x *= smoothstep(0.02, 0.35, runs_); ran_ -= wets.x;`],
  ['  if (uStrokes > 0) { vec3 k = dugLook(', `  { /* (Where the river has gone its gravel lies bare.) */ if (vSquare.z < 8) a.rgb = mix(a.rgb, uGravel, clamp(ran_, 0.0, 1.0) * (1.0 - wetNow));
    float one = ${ONE.replace('LEVEL', 'vSquare.z')}, over = one * 4.0; vec2 s_ = vUV.xy * float(${CORE + 4}) - 1.5; int had = vHow.x > 0.5 ? vAge.x : vAge.y;
    if (uStrokes > had || uLive.w > 0.0) { float e = max(one * px, 0.05), rock = rocksAt(here_, had, one); if (rock > 0.0) { vec2 gr = vec2(rocksAt(here_ + vec2(e, 0), had, one), rocksAt(here_ + vec2(0, e), had, one)) - rock; gr /= e; g -= vec2(0); g += vec2(dot(gr, vTurn.xy), dot(gr, vTurn.zw)) * uTall; a.rgb = mix(a.rgb, uStone, smoothstep(0.25, 0.45, rock)); wetNow *= 1.0 - smoothstep(0.25, 0.45, rock); } }
    vec2 brook = brookIn(lake_, here_, one * px); if (brook.x > 0.0) { /* (White where it falls, in streaks down its way.) */ float white = smoothstep(0.10, 0.45, brook.y) * (one * px < 1.5 ? smoothstep(-0.25, 0.05, rkN(here_ * 1.3, 77)) : 0.8); a = mix(a, vec4(mix(uWater, vec3(0.86, 0.91, 0.94), white), max(a.a, 0.7)), brook.x); g *= 1.0 - brook.x; wetNow = max(wetNow, brook.x * (1.0 - white)); }
    if (lake_.x < 1e8 || one > 9.0) { float fresh = uStrokes > had || uLive.w > 0.0 ? rocksAt(here_, had, one) : 0.0, slope = length(g) / uTall; vec3 own = lakeIn(here_, one, dugHigh(s_, int(vUV.z + 0.5)) + fresh, slope, px, hx_, hy_), l = own; if (vHow.x < 0.999) { vec3 was = lakeIn(here_, over, dugHigh(vOver + s_ * 0.25, int(vWas.z + 0.5)) + fresh, slope, px * 0.25, hx_, hy_); l = mix(was, own, vHow.x); }
      /* (A pale rim: what the waves wash clean, half a metre high, and never thinner than a cell.) */ float rim = l.y > -90.0 && l.y < 0.5 ? max(1.0 - smoothstep(1.0, 1.7, -l.y), 1.0 - smoothstep(0.2, 0.35, -l.z)) * (1.0 - smoothstep(0.5, 0.9, slope)) : 0.0; rim *= 1.0 - smoothstep(30.0, 110.0, one * px); /* (On the map a cell is wider than any shore: there a lake is a dot of blue.) */ a.rgb = mix(a.rgb, uPale, rim * 0.85 * (1.0 - wetNow));
      { /* (WHAT COMES LATER, the shore: ground within half a metre over the water is wet, and in time reed and sedge stand there; behind the washed rim, and in the shallows.) */ float by = lake_.x < 1e8 ? uGrownBy[int(lake_.y) % ${AWAKE}] : 0.0; if (by > 0.0 && l.y > -90.0 && one * px < 30.0) { float h = l.z, there = smoothstep(-0.55, -0.4, h) * (1.0 - smoothstep(0.25, 0.4, h)) * (1.0 - smoothstep(0.35, 0.6, slope)); there *= step(1.0 - by * 0.85, rkN(here_ * 0.45, 91) + 0.5 + 0.25 * rkN(here_ * 1.7, 92)); a.rgb = mix(a.rgb, uReed, there * (l.x > 0.5 ? 0.85 : 1.0)); if (there > 0.5) l.x = min(l.x, 0.35); } }
      if (l.x > 0.0) { float deep = max(0.0, l.z), blue = 1.0 - exp(-deep * 0.8); vec3 ink = mix(mix(a.rgb, uShallow, 0.35), uWater, blue); a = mix(a, vec4(ink, mix(max(a.a, 0.75), 1.0, blue)), l.x); g *= 1.0 - l.x; wetNow = max(wetNow, l.x * (0.3 + 0.7 * blue)); } } }
  if (uStrokes > 0) { vec3 k = dugLook(`],
]);
/** WHAT COMES LATER, trees: whoever has stood in more than half a metre of water for a season is dead, its leaves gone, its wood grey. (The levels are told as they were a season ago, less that half metre; the trees' own rows stay as they are.) */
const DROWNED = `${MAP}bool drowned(vec2 p) { return standsAt(lakeOf(p)) > -1e8; }
`;
export const drownedLeaf = (text: string): string => put(text, [['void main() { vec4 aA = row(0), aB = row(1); aA.xyz = felled(aA.xyz, int(iThing >> 24));', `${DROWNED}void main() { vec4 aA = row(0), aB = row(1); if (drowned(aA.xy)) { gl_Position = vec4(0, 0, -9, 1); vTip = 0.0; vLeaf = 0u; vR = vec3(0); return; } aA.xyz = felled(aA.xyz, int(iThing >> 24));`]]);
export const drownedWood = (text: string): string => put(text, [['void main() { vec4 aA = row(0), aB = row(1);', `${DROWNED}void main() { vec4 aA = row(0), aB = row(1); bool under_ = drowned(aA.xy);`], ['vDead = aA.w < 0.0 ? 1.0 : 0.0;', 'vDead = under_ || aA.w < 0.0 ? 1.0 : 0.0;']]);
/** THE PAPER MAP (paper.ts): a lake is water there, in the map's own ink, wherever it fills an eighth of a cell; and where a river has fallen dry the land's ink stays. `fresh`: the ink's number, `many`: how many inks there are. */
export const lakedPaper = (text: string, fresh: number, many: number): string => put(text, [
  ['void main() {\n  float own_', `uniform vec3 uEast, uNorth; ${MAP}void main() {\n  float own_`],
  ['  float turn = ', `  { vec2 p = vec2(dot(vR, uEast), dot(vR, uNorth)), dx = dFdx(p), dy = dFdy(p); int n = 0; for (int j = 0; j < 4; j += 1) for (int i = 0; i < 4; i += 1) if (standsAt(lakeOf(p + dx * ((float(i) - 1.5) * 0.25) + dy * ((float(j) - 1.5) * 0.25))) > -1e8) n += 1; if (n > 1) { ink = ${fresh}.0; a_ = uInks[${many} + ${fresh}]; } }\n  float turn = `],
]);
/** THE RIVER'S OWN FACE (near-words.ts) where a rock holds it back: it sinks in its bed as less of it runs and is gone where none does, and under a lake there is only the lake. */
export const drainedV = (text: string): string => put(text, [['out vec3 vR; out vec4 vX; void main() { vec3 r = from(aW.xyz);', `${MAP}out vec3 vR; out vec4 vX; void main() { vec3 r = from(aW.xyz - vec3(0, 0, (1.0 - runsAt(lakeOf(aW.xy))) * max(0.0, aX.z) * 0.95));`]]);
export const drainedF = (text: string): string => put(text, [['void main() {\n  if (RIVER', `${MAP}void main() {\n  { vec2 p_ = vR.xy - uTile.xy; vec4 m_ = lakeOf(p_); if (runsAt(m_) < 0.05 || standsAt(m_) > vR.z - uTile.z + dot(vR.xy, vR.xy) / 12742000.0 - 0.02) discard; }\n  if (RIVER`]]);
