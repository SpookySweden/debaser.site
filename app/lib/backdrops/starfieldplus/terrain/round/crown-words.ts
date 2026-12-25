/**
 * OVER THE CROWNS, for the card: a tree between some 100 m and 2.4 km off. It comes in by a weight all trees share (`crown-sun.ts`, FADE); its form goes by how many cells its crown covers: first twelve faces, then clumps of leaves
 * over a stem. The inks and the shade are the country's (`paper-country.ts`), its shadows come from the sun's own look at the crowns (`crowns.ts`) and from the land (`shade-words.ts`).
 */
import { VEIL_FOR_CARD } from '../one-air';
import { COMES, CROWN_SUN } from './crown-sun';
import { AIR, FORM, SHADE } from './paper-country';
import { SHADE_WORDS } from './shade-words';

/** Cells across a crown: under `half` it has no underside, only its upper six faces, drawn down to where the crown begins; where its clumps take over, and how far (a share) trees differ in it. */
export const CELLS = { clumps: 6, own: 0.2, over: 1.3, half: 3 } as const;
/** The coarse crown: a ring of so many corners, a top and a foot. The clumped one: so many clumps of eight faces, and a stem of so many pieces. */
export const RING = 6, CLUMPS = 9, STEMS = 3;
export const FACES_COARSE = RING * 2, FACES_FINE = CLUMPS * 8 + STEMS * 2;
const v3 = (c: readonly number[], by = 255): string => `vec3(${c.map((v) => (v / by).toFixed(4)).join(', ')})`;
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DShadow;
`;
const TREE = `layout(location = 0) in vec4 aA; layout(location = 1) in vec4 aB; /* east, north, foot, high; half its width, kind, its number, where its crown begins */
uniform vec3 uE, uN, uU, uFrom; uniform float uPx;
uint hash(int a, int b, int c) { uint h = (uint(a) ^ 0x9e3779b9u) * 0x85ebca6bu; h = (h ^ (h >> 13) ^ uint(b)) * 0xc2b2ae35u; h = (h ^ (h >> 16) ^ (uint(c) * 0x27d4eb2fu)) * 0x165667b1u; return h ^ (h >> 15); }
float rnd(int a, int b, int c) { return float(hash(a, b, c)) / 4294967296.0; }
/* Its foot from the eye, in the eye's own east, north and up; the ball bends away under it. */
vec3 foot() { vec3 r = vec3(aA.xy - uFrom.xy, aA.z - uFrom.z); r.z -= dot(r.xy, r.xy) / 12742000.0; return r; }
vec3 outOf(vec3 r) { return uE * r.x + uN * r.y + uU * r.z; }
/* The coarse crown's corners about its foot: a ring of ${RING}, each as far out as its number says (three to five lobes), then its top and its foot. Kind 2 stands narrow with a point. */
vec3 coarse(int k, int no, int kind, float whole) { float base = aB.w * aA.w, tall = aA.w - base; bool needle = kind == 2;
  if (k == ${RING}) return vec3((rnd(no, 1, 811) - 0.5) * aB.x * 0.5, (rnd(no, 2, 811) - 0.5) * aB.x * 0.5, aA.w * (needle ? 1.04 : 0.97)); if (k == ${RING + 1}) return vec3(0, 0, base * 0.9);
  float a = (float(k) + 0.5 * rnd(no, k, 812) + rnd(no, 3, 812)) / ${RING}.0 * 6.2831853, r = aB.x * (needle ? 0.86 + 0.16 * rnd(no, k, 813) : 0.78 + 0.34 * rnd(no, k, 813)); return vec3(cos(a) * r, sin(a) * r, base + tall * (((needle ? 0.36 : 0.44) + 0.2 * (rnd(no, k, 814) - 0.5)) * whole + 0.08 * (1.0 - whole))); }
`;
const LENS = `uniform vec3 uRight, uDown, uAhead; uniform vec4 uLens; vec4 place(vec3 r) { float w = dot(r, uAhead); return vec4(dot(r, uRight) * uLens.x, -dot(r, uDown) * uLens.y, (log2(max(w, 1e-6)) * uLens.z + uLens.w) * w, w); }
`;
/** One vertex of the coarse crown: which corner (by gl_VertexID, three a face). */
const CORNER = `int cornerOf(int id) { int f = id / 3, k = id % 3, s = f % ${RING}; bool up = f < ${RING}; return k == 2 ? (up ? ${RING} : ${RING + 1}) : (k == 0) == up ? s : (s + 1) % ${RING}; }
`;
/** How many cells its crown covers, and from where on it is clumps. */
const SIZE = `float cellsOf(vec3 r) { return 2.0 * aB.x * uPx / max(1.0, length(r)); }
float clumpsAt(int no) { return ${CELLS.clumps.toFixed(1)} * (1.0 + ${CELLS.own.toFixed(2)} * (2.0 * rnd(no, 9, 815) - 1.0)); }
`;
const OUT = `out vec3 vR; flat out vec3 vNo; flat out float vWeight; flat out int vKind; flat out float vTone; flat out vec3 vMid; flat out float vWide; out float vUp; out vec3 vBall; flat out int vNo_, vWood;
`;
const crownV = `${HEAD}${COMES}${TREE}${LENS}${CORNER}${SIZE}${OUT}uniform float uWhole; /* 0: only its upper faces */ uniform vec2 uSwap; /* nearer than this the grown tree stands there */
void main() { gl_Position = vec4(0, 0, -9, 1); vec3 r0 = foot(); float cells = cellsOf(r0); int no = int(aB.z), kind = int(aB.y) & 7; vR = vNo = vMid = vec3(0); vWeight = vTone = vWide = vUp = 0.0; vKind = kind; vBall = vec3(0); vNo_ = no; vWood = int(aB.y) >> 3;
  vWeight = comes(length(r0) / uPx); if (vWeight <= 0.0 || cells >= clumpsAt(no) || length(r0.xy) < uSwap.x || kind > 3) return; int f = gl_VertexID / 3 * 3;
  vec3 a = coarse(cornerOf(f), no, kind, uWhole), b = coarse(cornerOf(f + 1), no, kind, uWhole), c = coarse(cornerOf(f + 2), no, kind, uWhole), p = coarse(cornerOf(gl_VertexID), no, kind, uWhole), n = normalize(cross(b - a, c - a)), mid = vec3(0, 0, mix(aB.w, 1.0, 0.45) * aA.w); if (dot(n, a - mid) < 0.0) n = -n;
  vNo = outOf(n); vTone = rnd(no, 5, 816); vMid = outOf(r0 + mid); vWide = aB.x; vUp = p.z / aA.w; vR = outOf(r0 + p); gl_Position = place(vR); }`;
/** The clumped crown: lumps of leaves about a stem, the outer ones as far out as the coarse crown was and never farther. They begin drawn together, as that one was, and open as one comes nearer. */
const clumpV = `${HEAD}${TREE}${LENS}${SIZE}${OUT}uniform vec2 uSwap;
const vec3 OCT[6] = vec3[6](vec3(1, 0, 0), vec3(0, 1, 0), vec3(-1, 0, 0), vec3(0, -1, 0), vec3(0, 0, 1), vec3(0, 0, -1));
vec3 lump(int id, int no, int m) { int f = id / 3, k = id % 3, s = f & 3; vec3 v = OCT[k == 2 ? (f < 4 ? 4 : 5) : (k == 0 ? s : (s + 1) & 3)]; float t = rnd(no, m, 821) * 6.2831853; float l = (rnd(no, m, 826) - 0.5) * 1.5; v.yz = vec2(v.y * cos(l) - v.z * sin(l), v.y * sin(l) + v.z * cos(l)); v.xy = vec2(v.x * cos(t) - v.y * sin(t), v.x * sin(t) + v.y * cos(t)); return v; } /* (tilted, each its own way: upright they would all be the same diamond) */
void main() { gl_Position = vec4(0, 0, -9, 1); vec3 r0 = foot(); float cells = cellsOf(r0); int no = int(aB.z), kind = int(aB.y) & 3; bool dead = (int(aB.y) & 4) != 0; vR = vNo = vMid = vec3(0); vWeight = vTone = vWide = vUp = 0.0; vKind = kind; vBall = vec3(0); vNo_ = no; vWood = int(aB.y) >> 3;
  float begins = clumpsAt(no); if (cells < begins || length(r0.xy) < uSwap.x) return; float open = smoothstep(begins, begins * ${CELLS.over.toFixed(2)}, cells), base = aB.w * aA.w, tall = aA.w - base; vWeight = 1.0; vWide = aB.x; vec3 p, n;
  if (gl_VertexID >= ${CLUMPS * 24}) { /* THE STEM and two boughs: never thinner than a cell while a leaf stands on them */
    int id = gl_VertexID - ${CLUMPS * 24}, s = id / 6, q = id % 6; q = q > 2 ? q - 2 : q; float up = q >= 2 ? 1.0 : 0.0, side = (q & 1) == 0 ? -1.0 : 1.0; float t = rnd(no, s, 831) * 6.2831853, thick = aA.w * (s == 0 ? 0.011 : 0.006); vec3 a = s == 0 ? vec3(0, 0, -0.4) : vec3(0, 0, base * (0.8 + 0.5 * rnd(no, s, 832))), b = s == 0 ? vec3(0, 0, base + tall * 0.6) : vec3(cos(t) * aB.x * 0.55, sin(t) * aB.x * 0.55, base + tall * (0.34 + 0.4 * rnd(no, s, 833)));
    vec3 to = normalize(-r0), x = normalize(cross(b - a, to)); p = mix(a, b, up) + x * side * max(thick * (1.0 - 0.5 * up), 0.55 * length(r0) / uPx); n = normalize(x * side + to); vKind = dead ? 9 : 8; vTone = rnd(no, 6, 816); }
  else { if (dead) return; int m = gl_VertexID / 24, id = gl_VertexID % 24; float z = (float(m) + 0.5) / ${CLUMPS}.0, a = float(m) * 2.399963 + rnd(no, 4, 822) * 6.2831853; bool needle = kind == 2;
    /* How wide the crown is at that height: the grown trees' own (shape.cjs): a broadleaf fullest under its middle, a needle tree nearly even with a point. */
    float env = needle ? 0.50 * sqrt(max(0.0, 1.0 - pow(z, 5.0))) + 0.08 : 0.58 * sqrt(max(0.0, 1.0 - pow(abs(z - 0.38) / 0.72, 2.0))); float far = env * mix(0.55, 1.0, open) * (0.72 + 0.4 * rnd(no, m, 823)); if (m == ${CLUMPS - 1}) far *= 0.2;
    vec3 c = vec3(cos(a) * aB.x * far, sin(a) * aB.x * far, base + tall * (0.12 + 0.76 * z)), R = vec3(aB.x, aB.x, tall * 0.5) * mix(0.74, 0.46, open) * (0.82 + 0.36 * rnd(no, m, 824)); R.z = max(R.z * 0.62, aB.x * 0.28); int f = id / 3 * 3;
    vec3 A = lump(f, no, m), B = lump(f + 1, no, m), D = lump(f + 2, no, m); p = c + lump(id, no, m) * R; n = normalize((A + B + D) / R); vTone = fract(rnd(no, 5, 816) + 0.35 * rnd(no, m, 825)); vBall = outOf(lump(id, no, m)) * mix(1.0, 2.0, open); vNo_ = no * 16 + m; }
  vMid = outOf(r0 + vec3(0, 0, mix(aB.w, 1.0, 0.45) * aA.w)); vNo = outOf(n); vUp = p.z / aA.w; vR = outOf(r0 + p); gl_Position = place(vR); }`;
/** THREE LIGHTS, as the country has them: a face toward the sun, a plain one, and shade, which is an ink of its own. */
const crownF = `${HEAD}${VEIL_FOR_CARD}${SHADE_WORDS}${CROWN_SUN}
in vec3 vR; flat in vec3 vNo; flat in float vWeight; flat in int vKind; flat in float vTone; flat in vec3 vMid; flat in float vWide; in float vUp; in vec3 vBall; flat in int vNo_, vWood; layout(location = 0) out vec4 oC;
uniform vec3 uSunTo, uUp, uGrass, uWoods[2], uSunInk, uSkyInk, uThere, uRound; uniform float uHigh, uAirWay, uAirs, uCell, uUnder; /* uUnder: how far the eye is under the crowns */
uint hash(int a, int b, int c) { uint h = (uint(a) ^ 0x9e3779b9u) * 0x85ebca6bu; h = (h ^ (h >> 13) ^ uint(b)) * 0xc2b2ae35u; h = (h ^ (h >> 16) ^ (uint(c) * 0x27d4eb2fu)) * 0x165667b1u; return h ^ (h >> 15); }
/* From afar a crown wears the ink of the wood it stands in, so nothing changes its kind on the way down; close by it has its own kind's leaves, the mean of what the grown tree has (near-words.ts, leafF), by the world's own grass. */
const vec3 LEAFY[4] = vec3[4](vec3(0.935, 0.77, 0.815), vec3(1.18, 0.88, 1.43), vec3(0.51, 0.535, 0.845), vec3(1.09, 0.72, 0.705));
void main() {
  float d = length(vR), leafy = 0.5, open = length(vBall); if (open > 0.0) { ivec3 q = ivec3(floor(vBall / max(1.0, open) * 3.5 + 32.0)); leafy = float(hash(q.x + q.y * 64, q.z, vNo_)) / 4294967296.0; if (dot(vBall, vR) > -(0.05 + 0.5 * leafy) * d * open * min(1.0, open - 0.6)) discard; } /* (A clump's rim is leaves with sky between.) */
  float high = dot(uUp, uSunTo), metres = d * uCell, near = 1.0 - smoothstep(${Math.log2(FORM.whole).toFixed(3)}, ${Math.log2(FORM.from).toFixed(3)}, log2(metres)), s = dot(vNo, uSunTo);
  vec3 ink = vKind == 8 ? vec3(0.36, 0.31, 0.27) : vKind == 9 ? vec3(0.42, 0.39, 0.36) : uWoods[1 - vWood] * (vWood == 1 ? ${v3([42 / 40, 92 / 82, 76 / 68], 1)} : ${v3([66 / 62, 116 / 102, 1], 1)}); bool leaf = vKind < 8; if (leaf) ink *= 0.93 + 0.14 * vTone; float close = leaf ? 1.0 - smoothstep(-1.4, 1.5, log2(metres)) : 0.0; ink = mix(ink, uGrass * LEAFY[vKind & 3] * (0.86 + 0.2 * vTone + 0.16 * leafy), close);
  /* (Asked half a crown toward the sun, and a sample of the sheet: its own far side it knows by itself.) */
  float land = high > 0.0 ? farLit(inFrame(vMid + uUp * vWide)) : 0.0, sun = min(land, crownSun(vR + uSunTo * (leaf ? vWide * 0.9 + (d > 560.0 ? 3.2 : 0.6) : 0.4))); bool dark = sun < 0.5 || s < 0.05;
  vec3 c = dark ? mix(${SHADE.much.toFixed(2)}, ${FORM.much.toFixed(2)}, near) * mix(1.0, 0.3, close) * ${v3(SHADE.ink)} + mix(mix(${SHADE.own.toFixed(2)}, ${FORM.own.toFixed(2)}, near), 0.36, close) * ink : s > 0.42 ? ink * mix(vec3(1.44, 1.38, 1.30), vec3(1.03), close) : ink * mix(vec3(0.86, 0.82, 0.88), vec3(0.68), close);
  vec3 day = mix(uSkyInk * (0.05 + 0.95 * smoothstep(-0.2, 0.1, high)) + min(0.6822, max(0.0, high) * 1.22) * smoothstep(-0.03, 0.06, high) * uSunInk, mix(vec3(0.05, 0.06, 0.09), vec3(1), smoothstep(-0.12, 0.1, high)), uAirs); c *= day;
  float down = dot(vR, uUp) / max(d, 0.01), across = 1.0 - down * down; vec3 veil = oneVeil(uHigh * 0.001, max(0.0, (uHigh + dot(vR, uUp)) * 0.001), d * 0.001);
  c = mix(mix(c, mix(uRound, uThere, across * across) * (0.04 + 0.96 * smoothstep(-0.15, 0.2, high)), veil), mix(c, ${v3(AIR.ink)} * (0.06 + 0.94 * smoothstep(-0.12, 0.1, high)), ${AIR.most} * (1.0 - exp(-pow(d * 0.001 / uAirWay, ${AIR.bend})))), uAirs);
  /* UNDER THE CROWNS each row of trees is paler than the one before it, or a wood from within is one dark wall. */
  c = mix(c, ${v3(AIR.ink)} * 0.82 * (0.06 + 0.94 * smoothstep(-0.12, 0.1, high)), uUnder * 0.34 * smoothstep(100.0, 420.0, d));
  oC = vec4(c * vWeight, vWeight); }`;
/** The crowns as the sun sees them: the coarse form of each, whole, wherever one stands. */
const sunV = `${HEAD}${TREE}${CORNER}uniform vec4 uSu, uSv, uSw;
void main() { int no = int(aB.z), kind = int(aB.y) & 7; gl_Position = vec4(0, 0, -9, 1); if (kind > 3) return; vec3 r = foot() + coarse(cornerOf(gl_VertexID), no, kind, 1.0); gl_Position = vec4(dot(uSu.xyz, r) + uSu.w, dot(uSv.xyz, r) + uSv.w, dot(uSw.xyz, r) + uSw.w, 1); }`;
export const CROWN_PROGRAMS = { crown: [crownV, crownF], clump: [clumpV, crownF], sun: [sunV, `${HEAD}void main() { }`] } as const;
