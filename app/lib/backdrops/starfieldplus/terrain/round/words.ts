/**
 * ROUND GROUND: what the card is told, in its own language. Three programs: a square's rivers (`river`), its skin (`skin`, then `half` for the skin made smaller), and the land (`land`), which only reads the skins.
 */
import { VEIL_FOR_CARD } from '../one-air';
import { CALM_INK, CALM_RULE, calmed } from './calm-words';
import { GROUND_WORDS } from './ground-words';
import { COUNTRY_ON } from './country-switch';
import { NUMBER, PAPER, broadF, paperF, sheetF, wayF, wayV } from './paper';
import { DENSE, SHADE_OVER, WOOD_OVER, calmedF, landF as countryF } from './paper-country';
import { DUGF, DUGS, DUGV } from './hand';
import { lakedF, lakedPaper, lakedV } from './lake-words';
import { CROWN_SUN } from './crown-sun';
import { CROWNS_ON } from './crown-switch';
import { LIVING_ON } from '../living/living-switch';
import { CLEAR, SILT, WATER_ON, WATER_WORDS } from './water-law';
import { GREAT } from './great-switch';
import { SHADE_WORDS } from './shade-words';
import { CORE, CORNERS, EDGE, SIDE, STAND, WANT } from './squares';

/** Texels along a skin: the square's samples from one before its first to one after its last. */
export const SKIN = CORE + 4;
export const INKS = 22;
/** Squares a hill's shadow is looked for in: the square itself and so many above it. */
export const ABOVE = 4;
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DArray; precision highp sampler2D;
`;
/** A slope kept in one of eight bits: finer where it is small. */
const SLOPES = `
vec2 packed(vec2 g) { vec2 s = sqrt(min(abs(g), 4.0) * 0.25); return (sign(g) * s * 127.0 + 128.0) / 255.0; }
vec2 slopeOf(vec2 p) { vec2 x = (p * 255.0 - 128.0) / 127.0; return x * abs(x) * 4.0; }
`;

const FULL = `${HEAD}void main() { gl_Position = vec4(gl_VertexID == 1 ? 3 : -1, gl_VertexID == 2 ? 3 : -1, 0, 1); }`;

/** RIVERS: how far a texel lies from the nearest river's edge (0.5 at the edge, more within; a texel a fourth), half how wide that river is (in half texels) and how plainly it is drawn. The edge itself is found at every look, so it is sharp from any height. */
const riverV = `${HEAD}
layout(location = 0) in vec4 aLine; layout(location = 1) in vec2 aWide; // (x0, y0, x1, y1 in samples; half as wide as it is, and how plain)
out vec2 vP; flat out vec4 vLine; flat out vec2 vWide;
void main() { vec2 a = aLine.xy, b = aLine.zw, d = b - a; float l = length(d); d = l > 1e-5 ? d / l : vec2(1, 0); float r = aWide.x + 2.5; vec2 s = vec2(-d.y, d.x), p = (gl_VertexID & 1) == 0 ? a - d * r : b + d * r; p += s * r * ((gl_VertexID & 2) == 0 ? -1.0 : 1.0);
  vP = p; vLine = aLine; vWide = aWide; gl_Position = vec4((p + 1.5) / ${SKIN}.0 * 2.0 - 1.0, 0, 1); }`;
const riverF = `${HEAD}
in vec2 vP; flat in vec4 vLine; flat in vec2 vWide; out vec4 oC;
void main() { vec2 d = vLine.zw - vLine.xy, q = vP - vLine.xy; float t = clamp(dot(q, d) / max(1e-6, dot(d, d)), 0.0, 1.0), in_ = vWide.x - length(q - d * t); if (in_ < -2.0) discard; oC = vec4(0.5 + in_ * 0.25, min(1.0, vWide.x * 0.5), vWide.y, 1); }`;

/** THE LAND'S RECORD: THE CUT a river lies in, while it is narrower than a sample (no height can show it): on which side of the river a texel lies, seen along the sun's way (a half: neither; more: the wall there faces the sun), and half how wide the cut is, in half samples. */
const cutF = `${HEAD}
in vec2 vP; flat in vec4 vLine; flat in vec2 vWide; uniform vec2 uWay; uniform float uDeep; out vec4 oC; /* (vWide.y: the cut, in half samples; uWay: toward the sun, on the skin; uDeep: metres of depth to one of vWide.y. Shown a cell wide at the least, a shallow cut leans the less) */
void main() { vec2 d = vLine.zw - vLine.xy, q = vP - vLine.xy; float t = clamp(dot(q, d) / max(1e-6, dot(d, d)), 0.0, 1.0); vec2 n = q - d * t; float l = length(n); if (l > vWide.x + 2.0) discard; oC = vec4(0.5 - 0.5 * min(1.0, vWide.y * uDeep / 40.0) * dot(n / max(l, 0.25), uWay), vWide.y, 0, 1); }`;

/** THE SKIN, drawn once: the ink, how much sun the hills leave it, its slope and its parent's. */
const skinF = (close: boolean) => `${HEAD}${SLOPES}${CALM_RULE}${close ? calmed(GROUND_WORDS) : ''}
${close ? 'uniform highp sampler2D uLay0, uLay1; uniform vec4 uPlaceIn; /* METRE\'s layers: soil, sand, gravel, how deep a bed is cut; sun, wetness, whether a river made it, how high over the water. uPlaceIn: where sample 0 lies in the ground\'s own net, metres; a step of it */' : ''}
uniform sampler2DArray uH; uniform sampler2D uKind, uRiver; uniform sampler2DArray uB; // (heights; what lies there and how wet; how much river; the parent's slopes)
uniform int uMany; uniform float uLayer[${ABOVE + 1}]; uniform vec3 uPlace[${ABOVE + 1}]; // (the square and those above it: their layer; where sample (0, 0) of this one lies there, and how long one step of it is there)
${LIVING_ON ? 'uniform int uAlive; ' : ''}uniform float uStep; uniform vec3 uAt; uniform vec4 uParent; uniform vec4 uSun; uniform vec3 uInk[${INKS}]; uniform vec3 uGrown[5]; uniform vec2 uLattice[4]; uniform float uFrom[4], uEvery[4]; uniform ivec2 uBase; uniform float uGrain; /* from METRE down: 1 */ uniform vec4 uRight, uUp, uOut;
layout(location = 0) out highp uvec4 oU; vec4 oA, oB, oD, oK; /* (Four pictures' worth in one of whole numbers, taken apart by apartF: written as four, the card translated all of this twice, the second time with everything standing still. programs.ts) */
uint p8(vec4 v) { uvec4 q = uvec4(clamp(v, 0.0, 1.0) * 255.0 + 0.5); return q.x | q.y << 8 | q.z << 16 | q.w << 24; }
${DUGS(ABOVE + 1)}float high(int n, vec2 s) { return texture(uH, vec3((s + ${EDGE}.5) / ${SIDE}.0, uLayer[n])).r; }
float own(ivec2 s) { return texelFetch(uH, ivec3(s + ${EDGE}, int(uLayer[0])), 0).r; }
uint hash(ivec2 p, int s) { uint h = (uint(p.x) ^ 0x9e3779b9u) * 0x85ebca6bu; h = (h ^ (h >> 13) ^ uint(p.y)) * 0xc2b2ae35u; h = (h ^ (h >> 16) ^ (uint(s) * 0x27d4eb2fu)) * 0x165667b1u; return h ^ (h >> 15); }
float even(ivec2 p, int s) { return float(hash(p, s)) / 4294967296.0; }
${close ? '' : `float noise(vec2 p, int s) { ivec2 i = ivec2(floor(p)); vec2 f = p - vec2(i); f = f * f * (3.0 - 2.0 * f); return mix(mix(even(i, s), even(i + ivec2(1, 0), s), f.x), mix(even(i + ivec2(0, 1), s), even(i + ivec2(1, 1), s), f.x), f.y); }`}
${CALM_INK}
/* What grows at a sample as seen from above, no patch smaller than the rule allows: whoever made the square has found it (calm-kinds.ts). */
int calmPatch(ivec2 s) { return int(texelFetch(uKind, s + ${EDGE}, 0).a * 255.0 + 0.5)${LIVING_ON ? ' & 15' : ''}; }
/* What grows in a meadow by its wetness: straw where it is dry, sedge in the hollows (one-ink.ts, measured there). Close by each place is one of them, and far off the mean of them. */
vec3 meadow(float wet, ivec2 s) {
  float dry = 0.8 * (1.0 - smoothstep(0.15, 0.42, wet)) + 0.05, sedge = 0.4 * smoothstep(0.66, 0.95, wet) + 0.03, heath = 0.02, grass = max(0.0, 1.0 - dry - sedge - heath);
  vec3 mean = uGrown[0] * grass + uGrown[1] * dry + uGrown[2] * heath + uGrown[3] * sedge;
  if (uFrom[0] <= 0.0 || uGrain <= 0.0) return mean; /* (THE LAND'S RECORD: the patches of a meadow come with METRE, which knows their cause; before it a meadow is its mean.) */
  float n = 0.0, all = 0.0, amp = 1.0; for (int o = 0; o < 4; o += 1) { if (uFrom[o] <= 0.0) break; n += amp * uFrom[o] * noise(uLattice[o] + vec2(s) * uEvery[o], 90 + o); all += amp * uFrom[o]; amp *= 0.62; }
  n = clamp((n / all - 0.5) * 1.75 + 0.5, 0.0, 0.9999);
  vec3 one = n < dry ? uGrown[1] : n < dry + heath ? uGrown[2] : n < 1.0 - sedge ? uGrown[0] : uGrown[3];
  return mix(mean, one, clamp(uFrom[0], 0.0, 1.0) * 0.55);
}
void main() {
  ivec2 s = ivec2(gl_FragCoord.xy) - 1; vec4 k = texelFetch(uKind, s + ${EDGE}, 0); int kind = int(k.r * 255.0 + 0.5); float wet = k.g, river = smoothstep(0.45, 0.55, texelFetch(uRiver, ivec2(gl_FragCoord.xy), 0).r), z = own(s);
  /* Its slope in metres to a metre, east-like and north-like: along the face's right (made level) and what stands square to that. */
  vec2 ab = uAt.xy + vec2(s) * uAt.z; float m = 1.0 + dot(ab, ab), w = sqrt(m);
  float da = (own(s + ivec2(1, 0)) - own(s - ivec2(1, 0))) * 0.5 / uStep, db = (own(s + ivec2(0, 1)) - own(s - ivec2(0, 1))) * 0.5 / uStep;
  /* d(place)/da has length sqrt(1 + b b) / m of a step, and leans on d(place)/db by -a b / (m m). */
  float la = sqrt(1.0 + ab.y * ab.y) / m, lean = -ab.x * ab.y / (m * m) / la, lb = sqrt(max(1e-6, (1.0 + ab.x * ab.x) / (m * m) - lean * lean));
  vec2 g; g.x = da / la; g.y = (db - g.x * lean) / lb;
  /* CLOSE BY each ground has its grain: gravel and broken stone a stone at a time, soil and sand hardly any, grass its tufts' feet. A texel at a time and three and eight at once, fixed to the ground. */
  float grain = 1.0; if (uGrain > 0.0) { const float ROUGH[22] = float[22](0.16, 0.18, 0.14, 0.14, 0.12, 0.12, 0.2, 0.26, 0.24, 0.1, 0.03, 0.05, 0.03, 0.0, 0.0, 0.0, 0.0, 0.5, 0.55, 0.18, 0.14, 0.14); ivec2 at_ = s + uBase; float n3 = noise(vec2(at_) / 3.0, 51) - 0.5, n8 = noise(vec2(at_) / 8.0, 52) - 0.5; grain = 1.0 + uGrain * ROUGH[min(kind, 21)] * ((even(at_, 53) - 0.5) * 0.7 + n3 * 1.1 + n8 * 0.8); }
  bool water = kind >= 13 && kind <= 16; if (water) g = vec2(0);
  int on_ = 5; vec3 ink = kind == 0 ? meadow(wet, s) : uInk[kind];${close ? '' : ' if (kind == 0 && uCalm > 0.0) ink = mix(ink, calmInk(calmPatch(s)), calmAt(uStep));'}
  float wood = floor(k.b * 255.0 + 0.5); int which = 4; if (wood >= 128.0) { wood -= 128.0; which = 5; } if (water) wood = 0.0; /* (THE LAND'S RECORD: wood is a share here, never a mixture of inks; the look decides.) */
  if (kind == 15) ink = mix(uInk[14], uInk[15], max(0.25 + 0.75 * smoothstep(-2.0, -45.0, z), 0.92 * smoothstep(150.0, 1200.0, uStep))); if (kind == 15 || kind == 16) ink = mix(ink, uInk[16], smoothstep(-900.0, -3200.0, z));
  ink *= grain; if (kind == 8 && uGrain <= 0.0) ink *= 0.94 + 0.12 * even(s + ivec2(uLattice[3]), 5);
  /* BEDS OF ROCK: rock lies in beds, level all over a hillside, hard ones pale and standing out, soft ones dark; on a steep slope they come through the turf, and what breaks off them lies below. Told by height alone, so every square says the same; where a bed is narrower than two texels only their mean is left. */
  if (!water && uGrain <= 0.0 && kind != 10 && kind != 11) { float steep = length(g), bare = kind == 8 ? 1.0 : 0.0; /* (THE LAND'S RECORD: where rock comes through the turf the shares say, not the ink.) */
    if (bare > 0.0) { float sum = 0.0, all = 0.0; for (int o = 0; o < 2; o += 1) { float thick = o == 0 ? 34.0 : 11.0, seen = smoothstep(1.2, 3.0, thick / max(0.05, steep) / uStep); if (seen <= 0.0) break; float t = z / thick + 0.35 * sin(z * 0.013 + float(o)), i = floor(t), f = t - i, a_ = even(ivec2(int(i), o), 61), b_ = even(ivec2(int(i) + 1, o), 61); sum += seen * (mix(a_, b_, smoothstep(0.82, 1.0, f)) - 0.5) * (o == 0 ? 1.0 : 0.7); all = max(all, seen); }
      if (kind == 8) ink *= 1.0 + 0.62 * sum; else { float out_ = bare * all * smoothstep(0.10, 0.26, sum); ink = mix(ink, uInk[8] * (0.95 + 0.5 * sum), out_); ink = mix(ink, uInk[18], 0.45 * bare * all * (1.0 - out_) * smoothstep(-0.05, -0.3, sum)); } } }
${close ? `
  /* CLOSE BY the valley's own sums say what lies there, stone by stone, and how it is turned. */
  { vec4 a = texelFetch(uLay0, s + ${EDGE}, 0), b = texelFetch(uLay1, s + ${EDGE}, 0); uM = Matter(a.x, a.y, a.z, b.y, b.x, 0.0, 1.0, b.z > 0.5, 0); vec3 n = normalize(vec3(-g, 1.0));
    Skin k_ = skinOf(uPlaceIn.xy + vec2(s) * uPlaceIn.zw, z, n.xy, a.w, b.w, uStep * 0.9, 0.0, 0.0); on_ = k_.on; ink = k_.ink * clamp(1.0 + 0.30 * k_.s, 0.45, 1.5); if (k_.on >= 5 && k_.on <= 9) ink = mix(ink, (uGrown[0] * 0.6 + uGrown[1] * 0.25 + uGrown[3] * 0.15) * 0.92, 0.5 * smoothstep(0.08, 0.4, uStep)); /* (From above the patches of a meadow lie closer to each other than to one who stands in them; the grain comes at the look.) */ { float calm = calmAt(uStep * 0.9); if (calm > 0.0 && k_.on >= 5 && k_.on <= 9) ink = mix(ink, calmInk(k_.on != 7 ? calmPatch(s) : k_.on) * clamp(1.0 + 0.30 * k_.s, 0.45, 1.5), calm); } g = -k_.n / sqrt(max(0.03, 1.0 - dot(k_.n, k_.n))); river = 0.0; }` : ''}
${LIVING_ON ? `  /* ALIVE: what grazing beasts have done to a meadow, a sample at a time (alive/ask.ts, MARK): half grown again, short, pressed, bare soil. Inks the land has already. */
  bool trod = false; if (uAlive > 0 && !water && kind != 8 && kind != 9 && kind < 17) { int live = int(k.a * 255.0 + 0.5) >> 4; trod = live == 4; if (trod) ink = uInk[7]; else if (live > 0 && kind != 10 && kind != 11) if (live == 7) g *= 0.08; ink = live == 11 ? vec3(1.9, 0.62, 0.10) : live == 10 ? mix(ink, uInk[1], 0.82) : live == 7 ? vec3(uInk[13].b * 0.72, uInk[13].g * 0.84, uInk[13].r * 1.15) : live == 8 ? uInk[17] * 1.75 : live == 12 ? uInk[17] * 1.05 : live == 9 ? uInk[8] * 0.95 + 0.03 : live == 5 ? uInk[8] * 0.34 + uInk[7] * 0.06 : live == 6 ? mix(ink, uInk[7] * 0.5, 0.7) : live == 2 ? mix(ink, uGrown[1] * 1.2, 0.5) : live == 1 ? mix(ink, uGrown[0] * 1.05, 0.5) : ink * 0.82; }
` : ''}  /* The sun behind a hill: along the way to it, in the square itself and, farther on, in those above it. */
  vec3 up = normalize(uOut.xyz + ab.x * uRight.xyz + ab.y * uUp.xyz), ea = normalize(uRight.xyz - up * dot(uRight.xyz, up)), eb = cross(up, ea); if (dot(eb, uUp.xyz) < 0.0) eb = -eb;
  float sup = dot(uSun.xyz, up), shade = 1.0; vec2 to = vec2(dot(uSun.xyz, ea), dot(uSun.xyz, eb));
  float flatly = length(to);
  if (sup > 0.004 && flatly > 1e-3) {
    to /= flatly; vec2 dir; dir.y = to.y / lb; dir.x = (to.x - dir.y * lean) / la; float rise = sup / flatly * uStep / uSun.w, q = 1.5; int n = 0; /* (samples for a metre's worth of a step; the land stands uSun.w times too tall) */
    for (int t = 0; t < 26; t += 1) {
      vec2 p; for (int e = 0; e < ${ABOVE + 1}; e += 1) { p = uPlace[n].xy + (vec2(s) + dir * q) * uPlace[n].z; if (n + 1 < uMany && (q * uPlace[n].z > 40.0 || min(p.x, p.y) < -3.0 || max(p.x, p.y) > 130.0)) n += 1; else break; }
      if (min(p.x, p.y) < -3.0 || max(p.x, p.y) > 130.0) break;
      float over = z + river * 0.5 * uStep + q * rise + q * q * uStep * uStep / 12742000.0 - high(n, p) + dugOver(n, vec2(s) + dir * q); if (over > 26000.0 - z) break;
      shade = min(shade, 0.5 + over / max(0.04 * q * uStep / uSun.w, 1e-4)); if (shade <= 0.0) { shade = 0.0; break; }
      q *= 1.34;
    }
  }
  vec2 theirs = g;
  if (uParent.w >= 0.0) { vec3 at = vec3((uParent.xy + vec2(s) * 0.25 + 1.5) / ${SKIN}.0, uParent.w); theirs = slopeOf(textureLod(uB, at, 0.0).xy) + dugLean(1, vec2(s), ea, eb); }
  /* THE SHORE is a line too: how many samples from it, by height and slope, told in the rivers' fourth number; on the land's side of it the ground's ink, on the sea's the shallows', and the look decides which. */
  float d = 9.0; { bool sea = false, land = false; for (int b = -1; b <= 1; b += 1) for (int a = -1; a <= 1; a += 1) { int o = int(texelFetch(uKind, s + ivec2(a, b) + ${EDGE}, 0).r * 255.0 + 0.5); if (o == 15) sea = true; else land = true; } if (sea) d = land ? z / max(length(vec2(da, db)) * uStep, 0.02 * uStep) : -2.0; } /* (A shore has land beside it: over a flat sea floor height by slope says nothing.) */
  vec4 run = texelFetch(uRiver, ivec2(gl_FragCoord.xy), 0); ${LIVING_ON ? `if (uAlive > 0 && int(k.a * 255.0 + 0.5) >> 4 == 7) run = vec4(1.0); /* (A flood is the river itself, wide and brown: it gives the sky back as that does.) */ ` : ''}if (uGrain > 0.0) run.z *= 0.5 + 0.5 * smoothstep(0.02, 0.5, wet); /* (Close by one sees the bed through it, where it is shallow.) */
  oD = vec4(run.rgb, clamp(0.5 + (kind == 15 && d > 8.0 ? -2.0 : d) * 0.25, 0.0, 1.0));
  if (kind == 15 && d > -1.6 && d < 9.0) { ink = uInk[9]; for (int a = 0; a < 8; a += 1) { ivec2 q = s + ivec2(a < 4 ? (a & 1) * 2 - 1 : 0, a < 2 || a > 5 ? 0 : (a & 1) * 2 - 1); vec4 kk = texelFetch(uKind, q + ${EDGE}, 0); int o = int(kk.r * 255.0 + 0.5); if (o < 13) { float w2 = floor(kk.b * 255.0 + 0.5); ink = mix(uInk[o], uInk[w2 >= 128.0 ? 5 : 4], (w2 >= 128.0 ? w2 - 128.0 : w2) / 127.0); break; } } }
  /* THE LAND'S RECORD: WHAT LIES THERE AS SHARES, for the look to choose one from: wood, bare ground (rock, stones, soil, snow), dry ground (straw, sand, crust), standing water; what is left is meadow. The ink is told beside it, against the common ink of its own group (grass, broadleaf, rock, straw, fresh water: uKinds in round.ts; snow is some two times as bright as rock, so there is room for two and a half): so an edge between two groups can be sharp at any look and no ink is ever half of two. */
  float tree = wood / 127.0; int of_ = kind >= 13 && kind <= 16 ? 4 : kind == 7 || kind == 8 || kind == 10 || kind == 11 || kind == 17 || kind == 18 ? 2 : kind == 1 || kind == 6 || kind == 9 || kind == 12 ? 3 : 0;
${close ? '  if (of_ != 4) { of_ = on_ == 0 || on_ == 1 || on_ == 2 || on_ == 4 ? 2 : on_ == 3 ? 3 : 0; if (kind == 10 || kind == 11) { ink = uInk[kind]; of_ = 2; } else if (kind == 2) ink *= uInk[2] / uInk[0]; } tree *= smoothstep(0.2, 1.0, uStep); /* (Nearer than that a wood is its trees.) */' : ''}
${LIVING_ON ? '  if (trod) { of_ = 2; tree = 0.0; }\n' : ''}  vec3 own_ = ink / max(vec3(0.02), of_ == 4 ? uInk[13] : of_ == 2 ? uInk[8] : of_ == 3 ? uInk[1] : uInk[0]); own_ = mix(own_, uInk[which] / uInk[4], tree);
  oK = vec4(tree, vec3(of_ == 2, of_ == 3, of_ == 4) * (1.0 - tree));
  oA = vec4(own_ * 0.4, clamp(shade, 0.0, 1.0)); oB = vec4(packed(g), packed(theirs));
  oU = uvec4(p8(oA), p8(oB), p8(oD), p8(oK));
}`;
const apartF = `${HEAD}uniform highp usampler2D uU; layout(location = 0) out vec4 oA; layout(location = 1) out vec4 oB; layout(location = 2) out vec4 oD; layout(location = 3) out vec4 oK;
vec4 u8(uint u) { return vec4(uvec4(u, u >> 8, u >> 16, u >> 24) & 255u) / 255.0; }
void main() { uvec4 u = texelFetch(uU, ivec2(gl_FragCoord.xy), 0); oA = u8(u.x); oB = u8(u.y); oD = u8(u.z); oK = u8(u.w); }`;
/* Made smaller, out of the packed sheet as well: once (uM 1), and twice (uM 2), rounded in between as a store of its own would have it. */
const halfF = `${HEAD}uniform highp usampler2D uU; uniform int uM; layout(location = 0) out vec4 oA; layout(location = 1) out vec4 oB; layout(location = 2) out vec4 oK;
vec4 u8(uint u) { return vec4(uvec4(u, u >> 8, u >> 16, u >> 24) & 255u) / 255.0; }
void four(ivec2 p, out vec4 a, out vec4 b, out vec4 k) { uvec4 t[4] = uvec4[4](texelFetch(uU, p, 0), texelFetch(uU, p + ivec2(1, 0), 0), texelFetch(uU, p + ivec2(0, 1), 0), texelFetch(uU, p + ivec2(1, 1), 0)); a = b = k = vec4(0); for (int i = 0; i < 4; i += 1) { a += u8(t[i].x); b += u8(t[i].y); k += u8(t[i].w); } a *= 0.25; b *= 0.25; k *= 0.25; }
vec4 stored(vec4 v) { return roundEven(v * 255.0) / 255.0; }
void main() { ivec2 p = ivec2(gl_FragCoord.xy); if (uM == 1) { four(p * 2, oA, oB, oK); return; } oA = oB = oK = vec4(0); for (int i = 0; i < 4; i += 1) { vec4 a, b, k; four(p * 4 + ivec2(i & 1, i >> 1) * 2, a, b, k); oA += stored(a); oB += stored(b); oK += stored(k); } oA *= 0.25; oB *= 0.25; oK *= 0.25; }`;

/** THE LAND. Everything told from the eye: a node's middle worked out in doubles, its corners from there. */
/** How tall a place so far off stands (squares.ts `standAt`). */
const STANDS = !COUNTRY_ON ? '' : `float standAt(float d) { return d <= ${STAND.from}.0 ? 1.0 : min(${STAND.most}.0, pow(1.0 + (d - ${STAND.from}.0) / ${STAND.per}.0, ${STAND.bend})); }`;
/* THE DIG'S WORDS ONLY WHERE SOMEBODY HAS DUG (`dug`): what a corner hands on is the dearest thing there is on a small card, five bundles of it 2 to 4 ms a picture. So there are two of each, and round.ts takes the light one for every piece no stroke still has to be told to. */
const landV = (dug: boolean) => `${HEAD}${VEIL_FOR_CARD}${COUNTRY_ON ? `${STANDS}` : ''}
layout(location = 0) in vec4 iMid; layout(location = 1) in vec4 iUp; layout(location = 2) in vec4 iSkin; layout(location = 3) in vec4 iHow; layout(location = 4) in vec4 iFrom; /* (iFrom: its height over the sea; its parent's layer, and where its square begins there) */
#define aBase iFrom.x
/* (iMid.w, iSkin.x and iFrom.y carry more than one whole number each, up to 2^24, so nothing is added before they are cut apart: how many strokes each has, hand.ts.) */
/* iMid: from the eye to its middle (metres), its slot. iUp: the middle's own up; from how far on it is its parent's shape. iSkin: layer, first corner's sample, a step in samples. iHow: how far risen, how ${COUNTRY_ON ? `tall its middle stands` : `much of its own skin at the most`}, its face and 8 times its square's level, 1: its square's farther nodes, 0: its nearer ones, -1: the whole ball's, which have no parent. */
uniform sampler2D uCorners; uniform mat3 uLook; uniform vec4 uLens; uniform vec4 uEye; uniform vec3 uSun; uniform vec3 uFrom; /* the eye from the world's middle, km */ uniform vec3 uRights[6]; uniform vec3 uFaceUps[6];
/* uLens: 2 / (cells across times a cell), the same down, the logarithm's two numbers. uEye: the eye's height (km), ${COUNTRY_ON ? `the broad height of the land round it` : `how many times too tall`}, metres one skirt hangs down for each of its width. */
out vec3 vUV; out vec3 vWas; out vec3 vR; out vec3 vHow; out vec3 vSun; out vec3 vVeil; out float vDown;
${dug ? DUGV : ''}void main() {
  int slot = int(iMid.w) & 4095, skin_ = int(iSkin.x), parent_ = int(iFrom.y), put_ = int(iHow.z + 0.5); vec4 a = texelFetch(uCorners, ivec2(gl_VertexID * 2, slot), 0), b = texelFetch(uCorners, ivec2(gl_VertexID * 2 + 1, slot), 0);
  vec3 up = normalize(iUp.xyz + a.xyz / 6371000.0); ${COUNTRY_ON ? `float mid = uEye.y + (aBase - uEye.y) * iHow.y; a.xyz *= 1.0 + mid` : `a.xyz *= 1.0 + aBase * uEye.y`} / 6371000.0; /* (so high up the ball is that much wider) */ float ${COUNTRY_ON ? `tall = standAt(length(iMid.xyz + a.xyz + up * (uEye.y - mid))), lift = (aBase - uEye.y) * (tall - iHow.y); /* (each corner by its own way to the eye, so all nodes that meet there say the same) */ float ` : ''}far = length(iMid.xyz + a.xyz + up * ${COUNTRY_ON ? `(b.x * tall + lift)` : `b.x * uEye.y`});
  float rise = min(iHow.x, 1.0 - smoothstep(iHow.z < 31.5 ? ${WANT.mapShape} : ${WANT.shape}, 1.0, far / iUp.w)), h = mix(b.x, a.w, rise);
  vec3 r = iMid.xyz + a.xyz + up * (h * ${COUNTRY_ON ? `tall + lift` : `uEye.y`}); ${dug ? 'r -= up * dugAt(r, int(iMid.w) >> 12); ' : ''}float d = length(r); r -= up * b.y * uEye.z * min(iUp.w, 1e8); /* (the skirt; a whole face has no parent and so no distance: its skirt hung out past the ball) */
  vR = r; vec3 v = uLook * r; gl_Position = vec4(v.x * uLens.x, -v.y * uLens.y, (log2(max(v.z, 1e-6)) * uLens.z + uLens.w) * v.z, v.z);
  vUV = vec3((iSkin.yz + b.zw * iSkin.w + 1.5) / ${SKIN}.0, float(skin_ & 511)); vWas = vec3((iFrom.zw + (iSkin.yz + b.zw * iSkin.w) * 0.25 + 1.5) / ${SKIN}.0, float(parent_ & 511));
  float whole_ = iHow.z < 31.5 ? ${WANT.mapSkin} : ${WANT.skin}; /* (levels 0 to 3: the map's) */
  vHow = vec3(iHow.w > 0.5 ? min(iHow.${COUNTRY_ON ? `x` : `y`}, 1.0 - smoothstep(whole_, 1.0, far / iUp.w)) : iHow.w < -0.5 ? 1.0 : 1.0 - smoothstep(whole_, 1.0, far / iUp.w * 0.5), smoothstep(3e4, 2e5, d), fract(iMid.w)); /* (third: how far the sun has gone on since its skin was made; second: how far off, for the shallows, which are some hundred metres wide and no more) */ /* (Its nearer nodes go by the square's own reach, twice theirs.) */
  int f = put_ & 7; vec3 R = uRights[f], ea = normalize(R - up * dot(R, up)), eb = cross(up, ea); if (dot(eb, uFaceUps[f]) < 0.0) eb = -eb;
  vSun = vec3(dot(uSun, ea), dot(uSun, eb), dot(uSun, up));
${dug ? '  dugTell(skin_ >> 9, put_ >> 3, parent_, up, ea, eb, R, uFaceUps[f]);\n' : ''}  float down = dot(r, up) / max(d, 1e-3); vDown = down;
  /* (The air reads true heights: what stands too tall stands in no thinner air.) */
  /* (Its sums hold for ways that are short beside the world: from high up the way begins where the air does, 90 km over the ground.) */
  float from = uEye.x, way = d * 0.001; if (from > 90.0) { vec3 u = r / max(d, 1e-3); float b = dot(u, uFrom), c = (from - 90.0) * (from + 90.0 + 2.0 * 6371.0), t = -b - sqrt(max(0.0, b * b - c)); way = max(0.0, way - max(0.0, t)); from = 90.0; }
  vVeil = oneVeil(from, max(0.0, (aBase + h) * 0.001), way);
}`;
/** The grain's chance numbers: a picture CHANCE wide and high, a byte each, every byte as often as every other, shuffled always alike, so it is the same ground for everybody. */
export const CHANCE = 256;
export function chances(): Uint8Array {
  const out = new Uint8Array(CHANCE * CHANCE).map((_, k) => k & 255); let h = 0x9e3779b9;
  for (let k = out.length - 1; k > 0; k -= 1) { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; const o = (h >>> 0) % (k + 1), v = out[k]; out[k] = out[o]; out[o] = v; }
  return out;
}
/** ...and the same picture once more beside itself, begun elsewhere: two chance numbers in one reading (the line's words read only the first, which is as it was). */
export function chancePairs(): Uint8Array { const one = chances(), out = new Uint8Array(one.length * 2); for (let k = 0; k < one.length; k += 1) { out[k * 2] = one[k]; out[k * 2 + 1] = one[((((k / CHANCE) | 0) + 101) % CHANCE) * CHANCE + ((k + 57) % CHANCE)]; } return out; }
const PATCHES = `float patches(vec2 local, int j, int n, vec2 aside) { float size = exp2(float(j)); ivec2 base = j >= 0 ? (vSquare.xy * ${CORE}) >> j : (vSquare.xy * ${CORE}) << -j; vec2 p = (local + (j > 7 ? vec2((vSquare.xy * ${CORE}) & ((1 << j) - 1)) : vec2(0))) / size + aside, f = floor(p), t = p - f; ivec2 i = base + ivec2(f); t = t * t * (3.0 - 2.0 * t); return textureLod(uChances, (vec2((i + ivec2(n * 37, n * 101)) & ${CHANCE - 1}) + t + 0.5) / ${CHANCE}.0, 0.0).r; }`; /* (Also read by paper.ts.) */
/** ...and both chance numbers out of one reading. */
const PAIR = PATCHES.replace('float patches(', 'vec2 pair(').replace(', 0.0).r; }', ', 0.0).rg; }');
const landF = (counts: boolean, dug: boolean) => `${HEAD}${SLOPES}
in vec3 vUV; in vec3 vWas; in vec3 vR; ${SHADE_WORDS} in vec3 vHow; in vec3 vSun; in vec3 vVeil; in float vDown; uniform sampler2DArray uA, uB, uW, uK, uCut; uniform vec3 uKinds[5]; /* (THE LAND'S RECORD: the inks of meadow, wood, bare, dry, water) */ uniform vec3 uWater, uShallow, uSea; uniform vec4 uFace; /* where water has a face of its own (near.ts): the middle, from the eye, and how far round it */ uniform float ${COUNTRY_ON ? `uCell, uAirs; uniform vec3 uWoodBy,` : `uTall; uniform vec3`} uSunInk, uSkyInk, uThere, uRound; out vec4 oC; uniform highp usampler2D uPlaces; ivec3 vSquare; /* Its square's place on the face (of 1,024) and level, looked up by its skin's number: handed on by every corner it cost more than all the rest of a corner. */
${CROWNS_ON ? `${CROWN_SUN}uniform vec3 uWoodFloor; ` : ''}${dug ? DUGF : ''}/* THE GROUND'S GRAIN, looked up at every look: a skin has a sample to every two or three cells, so by itself it is a smear. Patches of every size, each half of the one before, fixed to the ground (their places counted across squares and levels alike); of these the three that are just wide enough to be told, each coming in by its size alone. x: how high the growth stands, y: how much of it is turned to the sun. */
/* Its chance numbers stand in a small picture (chances, below), four of them blended by the card in one reading, the place bent beforehand; each size begins elsewhere in it. */
uniform highp sampler2D uChances; uniform float uGrain; /* how much of the grain there is: 0 from some 160 m up */ uniform float uCalm; /* (calm-words.ts) */
${PATCHES}
${PAIR}
${COUNTRY_ON ? `${STANDS}
` : ''}vec2 grainAt(vec2 local, float px, vec2 sun) { float want = log2(max(px, 1e-3) * 1.7), first = ceil(want), come = first - want; vec2 sum = vec2(0); vec2 way = sun * 0.45;
  for (int o = 0; o < 3; o += 1) { int j = clamp(int(first) + o, -9, 7), n = 2 * vSquare.z - j; float k = o == 0 ? come : o == 1 ? 1.0 - 0.45 * come : 0.55 * (1.0 - come), a = patches(local, j, n, vec2(0)), b = patches(local, j, n, way); sum += k * vec2(a - 0.5, a - b); } return sum; }
/* THE LAND'S RECORD: A CELL IS ONE KIND, the one that leads there. k: the shares as they are here (of the one skin this cell reads). Patches fixed to the ground fray an edge, never finer than some four cells; where a kind has all or nothing there is nothing to fray, so no patch comes of it. */
vec2 tornBy = vec2(0); /* (The one pair of chances a cell on an edge asks for: it is torn aside by it, and frayed by it.) */
${COUNTRY_ON || CROWNS_ON ? `vec3 woodBy = vec3(1); /* (THE COUNTRY: how the wood's ink goes over to its own) */
` : ''}vec3 kindInk(vec4 k, vec2 local, float px, float trees) {
  float left = clamp(1.0 - k.x - k.y - k.z - k.w, 0.0, 1.0), top = max(max(k.x, k.y), max(k.z, max(k.w, left))); int one = top == k.x ? 1 : top == k.y ? 2 : top == k.z ? 3 : top == k.w ? 4 : 0;
  if (top < 0.8) { vec2 f = tornBy;
    vec4 e = k * (1.0 - k) * 1.6; float a = k.x + 0.5 * e.x * f.x, b = k.y + 0.5 * e.y * f.y, c = k.z - 0.5 * e.z * f.y, d = k.w, m = left - 0.25 * (e.x * f.x + (e.y - e.z) * f.y); one = 0; top = m; if (a > top) { one = 1; top = a; } if (b > top) { one = 2; top = b; } if (c > top) { one = 3; top = c; } if (d > top) one = 4; }
  return one == 1 ? mix(uKinds[1]${COUNTRY_ON || CROWNS_ON ? ` * woodBy` : ''}, uKinds[0] * vec3(0.62, 0.68, 0.62), trees) : uKinds[one]; }
/* THE LAND'S RECORD: A RIVER'S CUT, from the map on: a wall to both sides, as wide as the cut and never under a cell while its river is drawn; how its ground leans against the sun's way. */
float cutHere(vec3 at, float px) { vec4 c = textureLod(uCut, at, 0.0); if (c.g <= 0.0) return 0.0; vec4 r = textureLod(uW, at, 0.0); float off = (0.5 - r.x) * 4.0, wide = max(c.g * 2.0, 1.6 * px); return r.x <= 0.01 ? 0.0 : (c.r - 0.5) * 2.0 * r.z * clamp((wide - off) / px + 0.5, 0.0, 1.0); }
/* How much of this look is river: its edge found here, never thinner than a cell; and how much is sea. px: samples to a cell. */
${WATER_ON ? WATER_WORDS : ''}${LIVING_ON ? 'uniform vec3 uKeyed; float muddy = 0.0; const vec3 MUDDY = vec3(0.76, 0.50, 0.31); /* (Water full of earth: pale, as milk in coffee.) */\n' : ''}vec2 waterAt(vec3 at, float px) { px = min(px, 3.8); /* (Two samples to either side is all the line knows.) */ vec4 r = texture(uW, at); float in_ = (r.x - 0.5) * 4.0, half_ = r.y * 2.0; ${LIVING_ON ? 'if (r.z > 0.5) { muddy = 1.0; r.z = (r.z - 0.55) / 0.45; } else r.z /= 0.45; r.z = clamp(r.z, 0.0, 1.0); ' : ''}return vec2(r.z * clamp((in_ + max(0.0, 0.55 * px - half_)) / px + 0.5, 0.0, 1.0) * step(0.01, r.x), clamp((0.5 - r.w) * 4.0 / px + 0.5, 0.0, 1.0) * smoothstep(0.02, 0.12, r.w)); }
void main() {
  vSquare = ivec3(texelFetch(uPlaces, ivec2(int(vUV.z + 0.5), 0), 0).xyz);
  float px = max(1e-4, length(fwidth(vUV.xy)) * ${SKIN}.0 * 0.7071); vec2 was_ = waterAt(vWas, px * 0.25), own_ = waterAt(vUV, px); if (uFace.w > 0.0) { float bare = max(smoothstep(0.85, 1.0, length(vR - uFace.xyz) / uFace.w), smoothstep(250.0, 500.0, length(vR))); if (vSquare.z > 7) own_.x *= bare; if (vSquare.z > 8) was_.x *= bare; } /* (Only a square with its bed cut leaves its river to the water's own face: coarser ones lie over it.) */ vec2 wets = mix(was_, own_, vHow.x); float wetNow = max(wets.x, wets.y);
  /* THE LAND'S RECORD: while a finer square comes in, a cell reads ONE of the two skins, its own or the parent's, never half of both: which, a patch some four to eight cells wide says, fixed to the ground, against how far the square has come. */
  vec2 local = vUV.xy * ${SKIN}.0 - 1.5; bool mine = vHow.x >= 1.0; if (!mine && vHow.x > 0.0) { int j = clamp(int(ceil(log2(px * 4.0))), -9, 6); mine = clamp((patches(local, j, 2 * vSquare.z - j + 31, vec2(5.0)) - 0.5) * 1.5 + 0.5, 0.01, 0.99) < vHow.x; }
  float lod = max(0.0, log2(px * 1.2)); vec3 from_ = mine ? vUV : vWas; if (!mine) lod = max(0.0, lod - 2.0); vec4 a = textureLod(uA, from_, lod);
  /* (An edge is torn down to a single cell: what lies there is looked up a little aside, by patches of two cells and of four, fixed to the ground. So an edge frays and nothing is strewn beside it.) */
  vec4 k_ = textureLod(uK, from_, lod); if (max(max(k_.x, k_.y), max(max(k_.z, k_.w), 1.0 - k_.x - k_.y - k_.z - k_.w)) < 0.9) { int j = clamp(int(ceil(log2(px * 1.6))), -9, 6), n = 2 * vSquare.z - j + 47; tornBy = pair(local, j, n, vec2(1.0)) - 0.5; vec2 aside = 3.0 * tornBy; vec3 there = vec3(from_.xy + aside * px * (mine ? 1.0 : 0.25) / ${SKIN}.0, from_.z); k_ = textureLod(uK, there, lod); a.rgb = textureLod(uA, there, lod).rgb; /* (The ink with its kind: a skin holds it as so many times that kind's own.) */ }
  /* (Where single trees are told, round where one stands, the ground under them is the wood's floor and not its ink.) */
  float told_ = uFace.w > 0.0 && vSquare.z > 6 ? smoothstep(1.0, 0.85, length(vR - uFace.xyz) / uFace.w) * smoothstep(320.0, 160.0, length(vR)) : 0.0;
  ${COUNTRY_ON ? `${WOOD_OVER} ` : ''}${CROWNS_ON && !COUNTRY_ON ? `woodBy = vec3(1); ` : ''}${CROWNS_ON ? `if (uCrownOn > 0.0) woodBy = mix(woodBy, mix(uWoodFloor, woodBy, ${DENSE} * k_.x), knownAt(vR)); ` : ''}a.rgb *= 2.5 * kindInk(k_, local, px, told_); vec4 b = texture(uB, vUV); ${COUNTRY_ON ? `float tall = standAt(length(vR)); ` : ''}vec2 g = mix(slopeOf(b.zw), slopeOf(b.xy), vHow.x) * ${COUNTRY_ON ? `tall` : `uTall`} * (1.0 - wetNow); ${WATER_ON ? `a.a = mix(a.a, max(a.a, 0.75), wetNow);` : `a = mix(a, vec4(wets.x > wets.y ? ${LIVING_ON ? 'mix(uWater, MUDDY, muddy)' : 'uWater'} : mix(uShallow, uSea, 0.92 * vHow.y), max(a.a, 0.75)), wetNow);`}
  if (vSquare.z < (mine ? 5 : 6) && wetNow < 1.0) { float w = cutHere(from_, mine ? px : px * 0.25); /* (of the one skin this cell reads) */ if (w != 0.0) g -= normalize(vSun.xy + 1e-5) * w * 0.62 * ${COUNTRY_ON ? `tall` : `uTall`} * (1.0 - wetNow); }
${dug ? `  if (uStrokes > 0) { vec3 k = dugLook(vUV.xy * ${SKIN}.0 - 1.5, slopeOf(b.xy), px); g += k.xy * ${COUNTRY_ON ? `tall` : `uTall`} * (1.0 - wetNow); a.a = clamp(a.a + k.z, 0.0, 1.0); a.rgb = mix(a.rgb, uSoil, dugBare * smoothstep(1.02, 1.12, a.g / max(0.01, a.r)) * (1.0 - wetNow)); }
` : ''}  if (uGrain > 0.0) { vec2 dx = dFdx(vUV.xy) * ${SKIN}.0, dy = dFdy(vUV.xy) * ${SKIN}.0; float wide = max(length(dx), length(dy)), thin = abs(dx.x * dy.y - dx.y * dy.x) / max(1e-6, wide), cell = max(wide * 0.3, pow(max(thin, 1e-5), 0.8) * pow(wide, 0.2)), metres = 1.52 * exp2(2.0 * float(8 - vSquare.z)) * cell; /* (What grows stands up: looked at from the side it is told by how wide it is, not by how far its ground runs away.) */
    float green = smoothstep(1.02, 1.25, a.g / max(0.01, a.r)), much = (0.35 + 0.65 * green) * (1.0 - 0.8 * smoothstep(0.55, 0.8, min(a.r, a.b))) * (1.0 - wetNow) * mix(0.85, 0.07, smoothstep(0.7, 9.0, metres)) * smoothstep(0.008, 0.05, metres) * (1.0 - 0.85 * uCalm * green) * uGrain; /* (Over a calm meadow a breath of it: at full strength it drew the whole floor out into streaks from 17 m.) */
    if (much > 0.01) { vec2 k = grainAt(vUV.xy * ${SKIN}.0 - 1.5, cell, normalize(vSun.xy + 1e-5)); a.rgb *= clamp(1.0 + much * (0.42 * k.x + 0.85 * k.y), 0.45, 1.6); a.rgb = mix(a.rgb, a.rgb * vec3(1.16, 1.02, 0.80), clamp(much * green * k.x * 0.9, 0.0, 1.0)); } }
  float up = 1.0 / sqrt(1.0 + dot(g, g)), facing_ = (vSun.z - dot(g, vSun.xy)) * up, day = smoothstep(-0.03, 0.06, vSun.z);
  /* What stands on the land and the land itself take the sun from it (shade-words.ts); its skin's own shade is finer close by, but as old as the skin. */
${GREAT ? `  vec3 sky = (0.55 + 0.45 * up) * uSkyInk; vec2 eye = vec2(1); if (uShadeOn.x > 0.0) { vec3 out_ = normalize(uGz.xyz), w = inFrame(vR); float own = mix(mix(a.a, min(1.0, a.a * 2.0), uShadeOn.x * (1.0 - smoothstep(6e4, 9e4, length(vR)))), 1.0, vHow.z * uShadeOn.x); /* (A skin's edge is as wide as a sun eight times ours would make it; from its middle on up the far reach, which knows better, speaks alone. It reaches some 90 km.) */ float s = own > 0.004 && facing_ > 0.0 ? sunOn(vR, out_ * 0.02, out_ * 0.35) : farLit(inLand(vR)); a.a = min(s, own); eye = opened(max(0.0, facing_) * a.a); vec2 over = roofOver(w); /* (Grass darkens its floor as far as its tufts are told there; from farther off the ground's own ink holds it.) */ vec3 back = mix(vec3(dot(uBack, vec3(0.3, 0.6, 0.1))), uBack, smoothstep(1.0, 1.2, a.g / max(0.01, a.r))); /* (By green ground green is thrown back, by rock grey.) */ sky = mix(sky, domeOver(uSkyInk * eye.x, up, over.x * min(1.0, farOpen / (0.5 + 0.5 * up)) * exp(-0.9 * min(2.0, over.y) * min(1.0, 81.0 / dot(vR, vR))), back), uShadeOn.x * (1.0 - wetNow)); }` : `  vec3 sky = (0.55 + 0.45 * up) * uSkyInk; if (uShadeOn.x > 0.0) { vec3 out_ = normalize(uFz.xyz), w = inFrame(vR); float own = mix(a.a, 1.0, vHow.z * uShadeOn.x); float s = own > 0.004 && facing_ > 0.0 ? sunOn(vR, out_ * 0.02, out_ * 0.35) : farLit(w); a.a = min(s, own); vec2 over = roofOver(w); /* (Grass darkens its floor as far as its tufts are told there; from farther off the ground's own ink holds it.) */ sky = mix(sky, domeOn(uSkyInk, up, over.x * min(1.0, farOpen / (0.5 + 0.5 * up)) * exp(-0.9 * min(2.0, over.y) * min(1.0, 81.0 / dot(vR, vR)))), uShadeOn.x * (1.0 - wetNow)); }`}
${CROWNS_ON ? `  /* (OVER THE CROWNS: farther off than the grown trees stand, uCrownOn metres, the crowns' own shadows.) */
  if (uCrownOn > 0.0 && facing_ > 0.0) a.a = min(a.a, mix(1.0, max(crownSun(vR), 0.36 * smoothstep(130.0, 420.0, length(vR))), smoothstep(0.85, 1.0, length(vR) / uCrownOn))); /* (Farther off as light as the country's shade, or there would be a seam where its drawing begins.) */
` : ''}  /* (Water gives the sky back, the more the flatter one looks at it.) */
${WATER_ON ? '' : `  if (wetNow > 0.0) a.rgb = mix(a.rgb, uThere * 0.85, wetNow * 0.75 * pow(1.0 + min(0.0, vDown), 5.0));`}
${GREAT ? `  vec3 c = a.rgb * (sky * (0.05 + 0.95 * smoothstep(-0.2, 0.1, vSun.z)) + min(1.25, max(0.0, facing_) * 1.22) * a.a * eye.y * day * uSunInk);` : `  vec3 c = a.rgb * (sky * (0.05 + 0.95 * smoothstep(-0.2, 0.1, vSun.z)) + min(1.25, max(0.0, facing_) * 1.22) * a.a * day * uSunInk);`}
${COUNTRY_ON ? `  ${SHADE_OVER}
` : ''}${WATER_ON ? `  /* THE WATER (water-law.ts): over what the cell was else, by how much of it is water. */
  if (wetNow > 0.0) { int j = clamp(int(ceil(log2(px * 1.3))), -9, 6); vec3 own = wets.x > wets.y ? ${LIVING_ON ? `mix(${CLEAR}, ${SILT}, muddy)` : CLEAR} : mix(mix(uShallow, uSea, 0.92 * vHow.y), ${CLEAR}, 0.35); c = mix(c, waterInk(clamp(-vDown, 0.0, 1.0), own, a.a, vSun.z, patches(local * vec2(0.3, 1.0), j, 2 * vSquare.z - j + 77, vec2(4.0)) * 2.0 - 1.0), wetNow); }
` : ''}  float across = 1.0 - vDown * vDown; oC = vec4(mix(c, mix(uRound, uThere, across * across) * (0.04 + 0.96 * smoothstep(-0.15, 0.2, vSun.z)), vVeil), 1);${LIVING_ON && !WATER_ON ? '\n  oC.rgb = mix(oC.rgb, uKeyed, wetNow); /* (LIVING, a bench: all water is left as one pure colour, and gets its light after: Temp/living/water-look.cjs.) */' : ''}
  ${counts ? 'oC = vec4(1.0 / 255.0, 0, 0, 1);' : ''}
}`;
/** THE LAND INTO THE SUN'S SQUARE, as it is drawn close by (`shade.ts`): so a cut bank shades the stones at its foot. It lies `uAway` deeper than it is, for it mustn't shade itself: its skins and heights do that. */
const castV = (dug: boolean) => `${landV(dug).slice(0, landV(dug).indexOf('  vR = r; vec3 v = uLook * r;')).replace('uniform sampler2D uCorners;', 'uniform vec4 uSqU, uSqV, uSqW; uniform sampler2D uCorners;')}  gl_Position = vec4(dot(uSqU.xyz, r) + uSqU.w, dot(uSqV.xyz, r) + uSqV.w, dot(uSqW.xyz, r) + uSqW.w, 1); }`;
/** THE LAST STEP: the land's own picture laid on what is there, by how much of a cell it covers (its colours hold that share already). While the eye is still no cell goes more than `uMost` toward what it is to be, so a ridge that rises by a cell comes softly. */
const layF = `${HEAD}uniform sampler2D uNow, uWas; uniform float uMost; out vec4 oC;
void main() { ivec2 p = ivec2(gl_FragCoord.xy); vec4 a = texelFetch(uNow, p, 0); if (uMost < 1.0) { vec4 b = texelFetch(uWas, p, 0); a = b + clamp(a - b, -uMost, uMost); } oC = a; }`;
/** (The map's corners tell besides how a cell lies from the eye.) */
const lying = (corners: string): string => corners.replace('out float vDown;', 'out float vDown; out vec2 vLie;').replace('vDown = down;', 'vDown = down; vLie = vec2(dot(r, ea), dot(r, eb));');
export const PROGRAMS = { lay: [FULL, layF], river: [riverV, riverF], cut: [riverV, cutF], skin: [FULL, skinF(false)], close: [FULL, skinF(true)], apart: [FULL, apartF], half: [FULL, halfF], sheet: [FULL, sheetF(HEAD)], ways: [wayV(HEAD, SKIN), wayF(HEAD)], broad: [FULL, broadF(HEAD)], ...(COUNTRY_ON ? { country: [FULL, countryF(HEAD)], calmed: [FULL, calmedF(HEAD, SKIN)] } as const : {}), paper: [lying(landV(false)), paperF(HEAD, `${COUNTRY_ON ? `${STANDS} ${SHADE_WORDS} ` : ''}uniform highp sampler2D uChances;
${PATCHES.replace('float patches(', 'vec2 patches(').replace(', 0.0).r; }', ', 0.0).rg; }')}`, SKIN)], land: [landV(false), landF(false, false)], dug: [landV(true), landF(false, true)], cast: [castV(false), `${HEAD}void main() { }`], castDug: [castV(true), `${HEAD}void main() { }`], count: [landV(true), landF(true, true)] } as const;
/** The land's programs once more, with rocks and lakes in them (`lake-words.ts`): asked for when the first rock rises, and never before. */
export const lakePrograms = () => ({ land: [lakedV(landV(true)), lakedF(landF(false, true))], cast: [lakedV(castV(true)), `${HEAD}void main() { }`], count: [lakedV(landV(true)), lakedF(landF(true, true))], /* (With the country on the map's corners carry rock and lake too, for it is drawn from close by.) */ paper: [COUNTRY_ON ? lying(lakedV(landV(true))) : PROGRAMS.paper[0], lakedPaper(PROGRAMS.paper[1], { fresh: NUMBER.FRESH, shallows: NUMBER.SHALLOWS, rock: NUMBER.ROCK, sand: NUMBER.SAND, snow: NUMBER.SNOW, marsh: NUMBER.MARSH, many: PAPER.length })] }) as const;
export const CORNER_TEXELS = CORNERS * CORNERS * 2;
