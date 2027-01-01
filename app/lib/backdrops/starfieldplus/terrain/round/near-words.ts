/**
 * ROUND GROUND: what stands and lies on the land close by, for the card. The shapes are the valley's own (`Temp/valley/page/shaders.cjs`, round three), a stone, a tuft, a branch and a leaf each worked out from its own number;
 * the eye, the depth, the light and the air are the land's (`words.ts`), so nothing here is lit or veiled by another law. Not taken over: moss told from the ground's wetness, light thrown back by bright ground.
 * All places are told in the level frame of the place one landed on: east, north, up.
 */
import { VEIL_FOR_CARD } from '../one-air';
import { ACROSS, LEAN } from './call-up';
import { TURN } from './fell';
import { CROWNS_ON } from './crown-switch';
import { GREAT } from './great-switch';
import { SINK } from './hand';
import { drainedF, drainedV, drownedLeaf, drownedWood } from './lake-words';
import { POOLED, POOL_FACE } from './pool';
import { SHADE_WORDS } from './shade-words';

const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DShadow;
uint hash(int a, int b, int c) { uint h = (uint(a) ^ 0x9e3779b9u) * 0x85ebca6bu; h = (h ^ (h >> 13) ^ uint(b)) * 0xc2b2ae35u; h = (h ^ (h >> 16) ^ (uint(c) * 0x27d4eb2fu)) * 0x165667b1u; return h ^ (h >> 15); }
float rnd(int a, int b, int c) { return float(hash(a, b, c)) / 4294967296.0; }
float smooth1(float t) { t = clamp(t, 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }
float noise(vec2 p, int s) { ivec2 i = ivec2(floor(p)); vec2 f = p - vec2(i); f = f * f * (3.0 - 2.0 * f); return (mix(mix(rnd(i.x, i.y, s), rnd(i.x + 1, i.y, s), f.x), mix(rnd(i.x, i.y + 1, s), rnd(i.x + 1, i.y + 1, s), f.x), f.y) - 0.5) * 1.6; }
uniform vec3 uTile, uRight, uDown, uAhead, uSun, uSU, uSV; uniform vec4 uLens, uS; uniform vec2 uPx; uniform float uLight, uTell, uDeep, uEven;
/* uTile: the frame's own nought from the eye. uLens: as the land's. uS: where the sun's square has its middle, from the eye, and one over half its width. uPx: cells to a radian, and half the cells along the sun's square. uDeep: how far toward the sun that reaches. uEven: into the middle square leaves are taken alike wherever one stands, this share of them. */
`;
/** A small mesh is given one number: which thing it is (its lower 24 bits). The thing's own eight lie in a texture, two texels each. */
const ROWS = `uniform highp sampler2D uRows; vec4 rowOf(int n, int k) { int t = n * 2 + k; return texelFetch(uRows, ivec2(t % ${ACROSS}, t / ${ACROSS}), 0); }
`;
const MINE = `${ROWS}layout(location = 1) in uint iThing; vec4 row(int k) { return rowOf(int(iThing & 0xffffffu), k); }
`;
const SEEN = `/* (The ball bends away: a thing d metres off lies d d / 2 R lower.) */
vec3 from(vec3 a) { vec3 r = uTile + a; r.z -= dot(r.xy, r.xy) / 12742000.0; return r; }
vec4 place(vec3 r) {
  if (uLight > 0.5) return vec4((dot(r, uSU) - uS.x) * uS.w, (dot(r, uSV) - uS.y) * uS.w, -(dot(r, uSun) - uS.z) / uDeep, 1);
  float w = dot(r, uAhead); return vec4(dot(r, uRight) * uLens.x, -dot(r, uDown) * uLens.y, (log2(max(w, 1e-6)) * uLens.z + uLens.w) * w, w);
}
`, EYE = `${MINE}${SEEN}`;
/** The air between a cell and the eye is worked out at the cell (`airTo`), not at every corner of things whose corners are mostly never seen. */
const LIGHT = `${VEIL_FOR_CARD} uniform float uHigh; vec3 veil; float down; void airTo(vec3 r) { float d = length(r); down = r.z / max(d, 0.01); veil = oneVeil(uHigh * 0.001, max(0.0, (uHigh + r.z) * 0.001), d * 0.001); }
uniform vec3 uSunInk, uSkyInk, uThere, uRound, uInk[15]; ${SHADE_WORDS} layout(location = 0) out vec4 oC;
float told(float size, float px) { return smooth1((size / max(px, 1e-5) - 1.6) / 2.0); }
/* One light for all that stands here, the land's own: so much sky by how it is turned (up: 1 upward, -1 down) and how much of it is seen from there, so much sun by how it faces it. */
${GREAT ? `vec3 inked(vec3 ink, float sun, float up, float open) { float day = smoothstep(-0.03, 0.06, uSun.z); vec2 eye = opened(sun); vec3 c = ink * (domeOn(uSkyInk * eye.x, up, open) * (0.05 + 0.95 * smoothstep(-0.2, 0.1, uSun.z)) + min(1.25, sun * 1.22) * eye.y * day * uSunInk); float across = 1.0 - down * down; return mix(c, mix(uRound, uThere, across * across) * (0.04 + 0.96 * smoothstep(-0.15, 0.2, uSun.z)), veil); }` : `vec3 inked(vec3 ink, float sun, float up, float open) { float day = smoothstep(-0.03, 0.06, uSun.z); vec3 c = ink * (domeOn(uSkyInk, up, open) * (0.05 + 0.95 * smoothstep(-0.2, 0.1, uSun.z)) + min(1.25, sun * 1.22) * day * uSunInk); float across = 1.0 - down * down; return mix(c, mix(uRound, uThere, across * across) * (0.04 + 0.96 * smoothstep(-0.15, 0.2, uSun.z)), veil); }`}
`;
const PLAIN = `void main() { }`;

const STONE = `${SINK}uniform vec2 uSpan; uniform float uSoft; /* (over how much a stone grows in: always the same half a cell of its size) */
struct Stone { vec3 r; float over, size, own, cells, round; int h; vec2 n; };
Stone stoneOf() { Stone s; vec4 aS = sunk(row(0)), aH = row(1); s.r = from(aS.xyz); s.round = aS.w < 0.0 ? 1.0 : 0.0; s.size = abs(aS.w); s.h = int(aH.x); s.n = aH.yz; s.over = aH.w; s.own = float((s.h >> 16) & 255) / 255.0; s.cells = s.size * uPx.x / max(0.3, length(s.r)); return s; }
float come(Stone s) { return s.over > 900.0 ? 1.0 :  smooth1((s.cells * uTell - 0.62 - 0.42 * fract(s.own * 7.31)) / (0.55 * uSoft)); }
`;
const stoneV = `${HEAD}${EYE}${STONE}
layout(location = 0) in vec3 aV; flat out float vRound, vOwn; out vec3 vR; out vec3 vNo; out vec3 vL; flat out float vBase; flat out int vH; out float vOver;
/* What became of a stone: broken out of its bed and lying sharp, or rolled round by the river. keen: how much of its breaking is left. */
float shape(int h, vec3 v, float keen) {
  float q = pow(0.80, keen), t = (rnd(h, 1, 21) - 0.5) * 0.5; vec3 bed = normalize(vec3(t, (rnd(h, 2, 21) - 0.5) * 0.4, 1.0)); q += pow(max(0.0, dot(v, bed)) / (0.60 + 0.25 * rnd(h, 3, 21)), keen) + pow(max(0.0, -dot(v, bed)) / 0.72, keen); int sides = 4 + (h & 1);
  for (int n = 0; n < sides; n += 1) { float a = (float(n) + 0.8 * rnd(h, n, 22)) / float(sides) * 6.2831853; q += pow(max(0.0, dot(v, normalize(vec3(cos(a), sin(a), (rnd(h, n, 23) - 0.45) * 0.7)))) / (0.62 + 0.36 * rnd(h, n, 24)), keen); }
  for (int n = 0; n < 4; n += 1) { vec3 c = normalize(vec3(rnd(h, n, 25), rnd(h, n, 26), rnd(h, n, 27)) * 2.0 - 1.0); q += pow(max(0.0, dot(v, c)) / (0.84 + 0.12 * rnd(h, n, 28)), keen * 1.4); }
  return pow(q, -1.0 / keen) * (1.0 + (keen > 5.0 ? 0.055 : 0.03) * noise(v.xy * 2.6 + v.z * 1.7 + float(h & 63), 29));
}
void main() {
  Stone s = stoneOf(); float g = come(s); if (uLight < 0.5 && (s.cells < uSpan.x || s.cells >= uSpan.y)) g = 0.0; if (g <= 0.0) { gl_Position = vec4(0, 0, -9, 1); return; }
  int h = s.h; float nz = sqrt(max(0.0, 1.0 - dot(s.n, s.n))), flat_ = 0.5 + 0.35 * float((h >> 8) & 255) / 255.0, wide = 0.72 + 0.28 * s.own, spin = float(h & 255) / 255.0, cu = 1.0 - 2.0 * spin, su = 2.0 * sqrt(max(0.0, spin * (1.0 - spin))), R = s.size * 0.5 * g, keen = s.round > 0.5 ? 2.6 + 1.6 * fract(s.own * 5.3) : 9.0 + 16.0 * fract(s.own * 9.7);
  vec3 v = aV * shape(h, aV, keen) * 1.12, l = v * R * vec3(1.0, wide, flat_ + (s.round > 0.5 ? 0.0 : 0.12)); vec2 X = vec2(l.x * cu - l.y * su, l.x * su + l.y * cu);
  vec3 r = s.r + vec3(X + l.z * s.n, l.z * nz + R * flat_ * 0.45 - dot(X, s.n) / max(0.5, nz));
  vNo = vec3(aV.x * cu - aV.y * su, aV.x * su + aV.y * cu, aV.z / flat_); vL = l; vR = r; vRound = s.round; vH = h; vOwn = fract(s.own * 3.77 + spin); vBase = R * flat_; vOver = s.over + r.z - s.r.z; gl_Position = place(r);
}`;
const STONEINK = `
float wetOf(float over, float o, float up) { return over > 1.9 ? 0.0 : smooth1((0.05 + 0.10 * o - over - 0.05 * up) / 0.05); }
vec3 raised(vec3 n, vec3 r, float up) { vec3 a = dFdx(r), b = dFdy(r), x = cross(b, n), y = cross(n, a); float d = dot(a, x); vec3 g = sign(d) * (dFdx(up) * x + dFdy(up) * y); return normalize(abs(d) * n - g); }
int beast = 0; /* (ALIVE: a dot of a grazing beast, one ink: a thousand and ten times the ink's number stand in the place of its height over the water; two thousand: a herd's one mark) */
vec3 stoneInk(vec3 n, float o, float round, vec3 r, float wetTo, float hollow, float moss, float over) {
  if (beast > 0) { float nl_ = max(0.0, dot(n, uSun)); return inked(uInk[beast], nl_ * (nl_ > 0.0 ? sunOn(r, n * 0.012 + uSun * 0.02, n * 0.5 + uSun * 0.5) : 0.0), n.z, skyAt(r)); }
  vec3 ink = uInk[round > 0.5 ? 1 : 2] * (0.74 + 0.5 * o); if (o > 0.8) ink.r *= 1.08; if (o < 0.25) ink.b *= 1.08; ink *= 1.0 - 0.5 * hollow; ink = mix(ink, uInk[11] * 0.8, moss); ink *= 1.0 - 0.45 * wetTo;
${GREAT ? `  float nl = max(0.0, dot(n, uSun)), sun = nl * (nl > 0.0 ? sunOn(r, n * 0.012 + uSun * 0.02, n * 0.5 + uSun * 0.5) : farLit(inLand(r))); return inked(ink, sun, n.z, skyAt(r) * over);` : `  float nl = max(0.0, dot(n, uSun)), sun = nl * (nl > 0.0 ? sunOn(r, n * 0.012 + uSun * 0.02, n * 0.5 + uSun * 0.5) : farLit(inFrame(r))); return inked(ink, sun, n.z, skyAt(r) * over);`}
}
`;
const stoneF = `${HEAD}${LIGHT}${STONEINK}
flat in float vRound, vOwn; flat in int vH; in vec3 vR; in vec3 vNo; in vec3 vL; flat in float vBase; in float vOver;
void main() { if (vOver > 900.0) beast = int(mod(vOver, 1000.0) / 10.0 + 0.5); airTo(vR); vec3 f = normalize(cross(dFdx(vR), dFdy(vR))); if (dot(f, vR) > 0.0) f = -f; vec3 n = vRound > 0.5 ? normalize(vNo * 0.75 + f * 0.25) : f; float d = length(vR), px = d / uPx.x, hollow = 0.0;
  /* A broken one shows its beds as fine lines, a crack or two, and the rough of the break; a rolled one is smooth. */
  float off = float(vH & 255); vec2 a = abs(f.z) > 0.7 ? vL.xy : vec2(vL.x + vL.y, vL.z); float up = 0.0, k = told(0.05, px);
  if (k > 0.0) up += k * (vRound > 0.5 ? 0.0012 : 0.005) * noise(a / 0.05 + off, 41); k = told(0.17, px); if (k > 0.0) up += k * (vRound > 0.5 ? 0.002 : 0.014) * noise(a / 0.17 + off, 42);
  if (vRound < 0.5) { k = told(0.035, px); if (k > 0.0) { float t = (vL.z + 0.18 * vL.x) / 0.085 + 0.5 * noise(a / 0.4 + off, 43), i = floor(t), e = t - i, some = step(0.45, rnd(int(i), vH, 44)); hollow += k * some * (1.0 - smooth1(abs(e - 0.5) / 0.12)) * 0.55; up -= k * some * 0.006 * (1.0 - smooth1(abs(e - 0.5) / 0.2)); } }
  if (px < 0.05 && up != 0.0) n = raised(n, vR, up); hollow = clamp(hollow, 0.0, 1.0); float wetTo = wetOf(vOver, vOwn, n.z), moss = wetTo > 0.0 || vRound > 0.5 ? 0.0 : 0.7 * smooth1((n.z + 0.8 * vOwn - 1.15 - 0.4 * dot(n.xy, uSun.xy)) / 0.3);
  oC = vec4(stoneInk(n, vOwn, vRound, vR, wetTo, hollow, moss, smoothstep(-0.55, 0.35, vL.z / max(0.02, vBase) )), 1); }`;
const pebbleV = `${HEAD}${EYE}${STONE}
layout(location = 0) in vec3 aV; flat out float vRound, vOwn, vFlat; flat out int vH; out vec2 vQ; out vec3 vR; flat out float vOver;
void main() {
  Stone s = stoneOf(); float g = come(s); if (s.cells < uSpan.x || s.cells >= uSpan.y) g = 0.0; vec2 aQ = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0; if (g <= 0.0) { gl_Position = vec4(0, 0, -9, 1); return; }
  float fl = 0.5 + 0.35 * float((s.h >> 8) & 255) / 255.0, wide = 0.86 + 0.14 * s.own, R = s.size * 0.5 * g * (s.round > 0.5 ? 1.0 : 0.92); if (s.over > 900.0 && uLight < 0.5) R = max(R, (s.over > 1900.0 ? 1.9 : 0.85) * length(s.r) / uPx.x); /* (A beast is never under some two cells; a whole herd's mark, over 2,000, never under three.) */ vec3 to = uLight > 0.5 ? uSun : normalize(-s.r), side = normalize(vec3(-to.y, to.x, 1e-5)), up = cross(to, side); float tall = sqrt(fl * fl * (1.0 - to.z * to.z) + to.z * to.z * wide * wide);
  vec3 r = s.r + vec3(0, 0, R * fl * 0.45) + side * aQ.x * R * wide + up * aQ.y * R * tall + (uLight > 0.5 ? vec3(0) : to * (s.over > 900.0 ? max(R * 0.6, 0.014 * length(s.r) - 1.0) : R * 0.6)); /* (Far off the ground is drawn coarser than it is and may stand over a beast's back: it is told so much nearer, on the same line of sight.) */ vOver = s.over; vR = r; vQ = aQ; vRound = s.round; vOwn = fract(s.own * 3.77 + float(s.h & 255) / 255.0); vFlat = fl; vH = s.h; gl_Position = place(r);
}`;
const pebbleF = `${HEAD}${LIGHT}${STONEINK}
flat in float vRound, vOwn, vFlat; flat in int vH; in vec2 vQ; in vec3 vR; flat in float vOver;
void main() { if (vOver > 900.0) beast = int(mod(vOver, 1000.0) / 10.0 + 0.5); float q = dot(vQ, vQ); if (vRound < 0.5) { vec2 a = abs(vQ); q = max(q * 0.92, a.x + a.y * 0.72 - 0.12 * float(vH & 3)); } if (q > 1.0) discard; airTo(vR); vec3 to = normalize(-vR), side = normalize(vec3(-to.y, to.x, 1e-5)), up = cross(to, side), n = side * vQ.x + up * vQ.y + to * sqrt(max(0.0, 1.0 - dot(vQ, vQ))); n.z /= vFlat;
  if (vRound < 0.5) n = floor(n * 1.6 + vec3(vH & 7, (vH >> 3) & 7, (vH >> 6) & 7) / 8.0) + 0.5; n = normalize(n); oC = vec4(stoneInk(n, vOwn, vRound, vR, wetOf(vOver, vOwn, n.z), 0.0, 0.0, smoothstep(-0.9, 0.4, vQ.y)), 1); }`;

/** What grows, a tuft at a time: its blades are worked out from its own number. Farther off fewer are left, the same ones always, and those a little broader for those that went. */
const bladeV = `${HEAD}${EYE}${SINK}uniform float uBlades, uTime, uWind; uniform vec2 uFull;
out vec3 vR; flat out int vOn; flat out float vTone; out float vUp; out vec2 vWay; out float vEdge; flat out float vBloom, vShape;
const float WIDE[13] = float[13](0.0, 0.0, 0.0, 0.0, 0.0, 0.020, 0.014, 0.026, 0.020, 0.026, 0.0, 0.0, 0.020), LEAN[13] = float[13](${LEAN.map((v) => v.toFixed(2)).join(', ')}), MANY[13] = float[13](0.0, 0.0, 0.0, 0.0, 0.0, 9.0, 11.0, 13.0, 10.0, 6.0, 0.0, 0.0, 7.0);
void main() {
  vec4 aT = sunk(row(0)), aU = row(1); /* x, y, z, what; rank, tall, number, in flower */
  gl_Position = vec4(0, 0, -9, 1); int id = gl_VertexID, b = id / 5, k = id % 5; vOn = int(aT.w); int h = int(aU.z); vR = vec3(0); vTone = vUp = vEdge = vBloom = vShape = 0.0; vWay = vec2(0);
  float many = max(3.0, floor(MANY[vOn] * uBlades + 0.5)); if (float(b) >= many) return;
  vec3 r0 = from(aT.xyz); float d = length(r0), full = uFull.x * (vOn == 9 ? 1.6 : 1.0), u = min(1.0, full * full / (d * d)) * smooth1((uFull.y - d) / (uFull.y * 0.33)), size = smooth1((u - aU.x) / (0.35 * u + 1e-9)); if (size <= 0.0) return;
  float broad = (1.0 + 1.3 * (1.0 - sqrt(u))) * pow(MANY[vOn] / many, 0.62), tall = aU.y * size, least = 0.8 * d / uPx.x, wide = max(WIDE[vOn] * (0.6 + 0.4 * size) * broad, least * (uLight > 0.5 ? 0.0 : 1.0));
  float a = rnd(h, b, 1), a2 = rnd(h, b, 2), a3 = rnd(h, b, 3), t = a * 4.0; int q = int(t); float f = t - float(q); vec2 c = normalize(q == 0 ? vec2(1.0 - f, f) : q == 1 ? vec2(-f, 1.0 - f) : q == 2 ? vec2(f - 1.0, -f) : vec2(f, f - 1.0));
  float up = tall * (0.55 + 0.45 * a2), lean = LEAN[vOn] * up * (0.25 + 0.75 * a3), base = 0.05 * broad * (0.4 + a3); vec2 P0 = aT.xy;
  float gust = uWind <= 0.0 ? 0.0 : uWind * (0.35 + 0.9 * smooth1(0.5 + 0.9 * noise(vec2(dot(P0, vec2(0.8, 0.6)) / 11.0 - uTime * 0.42, dot(P0, vec2(-0.6, 0.8)) / 26.0), 78))); vec2 sway = vec2(0.8, 0.6) * up * 0.26 * gust;
  vec2 side = uLight > 0.5 ? uSU.xy : normalize(uRight.xy * (dot(uRight.xy, vec2(-c.y, c.x)) < 0.0 ? -1.0 : 1.0) + 0.8 * vec2(-c.y, c.x)); float w = wide * 0.5 * (k < 2 ? 1.0 : 0.85); if (uLight > 0.5) w = max(w, 0.6 / uS.w / uPx.y);
  vec3 r = r0 + vec3(c * base, -0.03); vUp = 0.0; if (k > 1) { r = r0 + vec3(c * (base + lean * 0.35) + sway * 0.35, up * 0.62); vUp = 0.62; } if (k == 4) { r = r0 + vec3(c * (base + lean) + sway, up * (1.0 - 0.18 * a3)); vUp = 1.0; w = 0.0; }
  vShape = smooth1((WIDE[vOn] * uPx.x / max(0.5, d) - 0.18) / 0.95); /* (what is thinner than a cell is no shape any more but a colour) */
  vBloom = -1.0; float hdOf = 0.0; if (aU.w >= 0.0 && b < 2 && vOn != 12) { vBloom = aU.w; float hd = (0.013 + 0.014 * a3) * size * sqrt(broad), top = tall * (1.05 + 0.25 * a2); vec2 at0 = c * (base + 0.12 * top * a3) + sway * 1.1; w = max(hd, least * 0.5); if (k > 1) { r = r0 + vec3(at0, top); vUp = 0.95; } if (k == 4) { r = r0 + vec3(at0, top + hd * 0.45); vUp = 1.0; w = 0.0; } hdOf = hd / top; }
  r.xy += side * ((k & 1) == 0 ? -w : w); vEdge = k == 4 ? 0.0 : (k & 1) == 0 ? -1.0 : 1.0; vTone = float((h >> 9) & 255) / 255.0 * 0.6 + a2 * 0.4; vR = r; vWay = vBloom >= 0.0 ? vec2(hdOf, 0) : c; gl_Position = place(r);
}`;
const bladeF = `${HEAD}${LIGHT}
in vec3 vR; flat in int vOn; flat in float vTone; in float vUp; in vec2 vWay; in float vEdge; flat in float vBloom, vShape;
const vec3 BLOOM[4] = vec3[4](vec3(0.93, 0.80, 0.24), vec3(0.92, 0.91, 0.84), vec3(0.66, 0.42, 0.66), vec3(0.80, 0.36, 0.30));
void main() {
  if (vBloom >= 0.0 && vUp < 0.95) { float from_ = 0.95 - 0.95 * vWay.x * 1.2; if (abs(vEdge) > max(0.16, (vUp - from_) / (0.95 - from_))) discard; }
  airTo(vR); float h = mix(0.64, vUp, 0.22 + 0.78 * vShape), o = mix(0.5, vTone, 0.25 + 0.75 * vShape); vec3 ink = (vOn == 12 ? mix(vec3(0.42, 0.33, 0.24), vec3(0.66, 0.60, 0.50), o) : uInk[vOn]) * (vOn == 12 ? 1.0 : 0.98 + (o - 0.5) * 0.34); if (o > 0.78) ink.r *= 1.12; bool head = vBloom >= 0.0 && vUp > 0.95 - 1.1 * vWay.x; if (head) ink = BLOOM[int(vBloom)] * (0.82 + 0.3 * o);
  /* A blade is thin: the sun lies on the side one sees or comes through it, yellower. At its foot its neighbours stand about it. */
  vec2 way = length(vWay) > 0.1 ? normalize(vWay) : vec2(1, 0), over = roofOver(inFrame(vR)); vec3 n = normalize(vec3(way, 0.25 + 0.7 * vUp)); /* A flower's head keeps its own colour: its petals stand all ways round, half up and half toward one, so some of them always face the sun. */ if (head) n = normalize(vec3(0, 0, 1) - normalize(vR)); float s = dot(n, uSun), through = s * dot(n, vR) > 0.0 ? 1.0 : 0.0, deep = head ? 0.0 : 1.0 - vUp; if (head) s = max(0.7, abs(s)); float open = over.x * exp(-(0.35 + 1.4 * min(1.5, over.y)) * deep);
  float sun = sunOn(vR, uSun * 0.02, uSun * 0.5) * abs(s); oC = vec4(inked(ink * (head ? vec3(0.96) : mix(vec3(0.86), vec3(0.98, 0.9, 0.56), through)), sun, 0.6, open * farOpen), 1);
}`;

const woodV = `${HEAD}${EYE}${TURN}uniform vec2 uSwap; out vec3 vR; out float vAcross; flat out vec3 vSide; flat out vec3 vTo; flat out float vDead; flat out int vKind; out float vAlong;
void main() { vec4 aA = row(0), aB = row(1); { int n = int(iThing >> 24); aA.xyz = felled(aA.xyz, n); aB.xyz = felled(aB.xyz, n); } vKind = int(aB.w / 10.0); float k = float(gl_VertexID >> 1), e = float(gl_VertexID & 1) * 2.0 - 1.0; vec3 a = from(aA.xyz), b = from(aB.xyz), r = mix(a, b, k), to = uLight > 0.5 ? uSun : normalize(-r), side = normalize(cross(b - a + vec3(0, 0, 1e-4), to)); vR = r; vAcross = e; vSide = side; vTo = to; vDead = aA.w < 0.0 ? 1.0 : 0.0; vAlong = mix(aA.z, aB.z, k);
  if ((uSwap.y > 0.5) != (length(a.xy) >= uSwap.x)) { gl_Position = vec4(0, 0, -9, 1); return; } float w = mix(abs(aA.w), aB.w - 10.0 * float(vKind), k), cells = 2.0 * smooth1((length(r) - 0.45) / 0.4) * abs(aA.w) * uPx.x / max(0.5, length(r)); if (uLight < 0.5) w = max(w * smooth1((cells - 0.16) / 0.16), cells > 0.24 ? ${CROWNS_ON ? '(abs(aA.w) > 0.03 ? 0.5 * length(r) / uPx.x /* (a stem is a cell wide at the least: OVER THE CROWNS) */ : 0.3 * length(r) / uPx.x)' : '0.3 * length(r) / uPx.x'} : 0.0); r += side * e * w; vR = r; gl_Position = place(r); }`;
const woodF = `${HEAD}${LIGHT}
in vec3 vR; in float vAcross; flat in vec3 vSide; flat in vec3 vTo; flat in float vDead; flat in int vKind; in float vAlong;
void main() { airTo(vR); vec3 n = normalize(vSide * vAcross + vTo * sqrt(max(0.05, 1.0 - vAcross * vAcross))); float nl = max(0.0, dot(n, uSun)), px = length(vR) / uPx.x, g = told(0.12, px) > 0.0 ? told(0.12, px) * noise(vec2(vAcross * 2.0, vAlong / 0.16), 751) : 0.0;
  const vec3 BARK[4] = vec3[4](vec3(0.36, 0.31, 0.27), vec3(0.44, 0.40, 0.29), vec3(0.47, 0.31, 0.22), vec3(0.42, 0.40, 0.38)); vec3 ink = mix(BARK[vKind], vec3(0.58, 0.55, 0.51), vDead) * (1.0 + 0.25 * g); oC = vec4(inked(ink, nl > 0.0 ? nl * sunOn(vR, n * 0.03 + uSun * 0.03, uSun * 1.0) : 0.0, 0.6 * n.z, roofOver(inFrame(vR)).x), 1); }`;
/** Leaves: far off only the lowest numbers are left, always the same ones, each as much broader as makes up for those that went. */
const leafV = `${HEAD}${EYE}${TURN}uniform float uLeaf, uTime, uWind; uniform vec2 uSwap; uniform int uSingle; out vec3 vR; out float vTip; flat out uint vLeaf;
const vec2 C[4] = vec2[4](vec2(0, -1), vec2(0.56, -0.1), vec2(-0.56, -0.1), vec2(0, 1));
void main() { vec4 aA = row(0), aB = row(1); aA.xyz = felled(aA.xyz, int(iThing >> 24));
  gl_Position = vec4(0, 0, -9, 1); vTip = 0.0; vLeaf = 0u; vec3 r = from(aA.xyz); vR = r; if ((uSwap.y > 0.5) != (length(r.xy) >= uSwap.x)) return; float d = max(0.5, length(r)), one = 0.15 * uPx.x / d, u = uEven > 0.0 ? uEven : min(1.0, one * one / (uLight > 0.5 ? max(6.0, uLeaf) : uLeaf)), size = smooth1((u * 1.3 - aA.w) / (0.35 * u)); if (uLight < 0.5) size *= smooth1((d - 0.62) / 0.6); if (size <= 0.0) return;
  int h = int(aB.w), kind = h >> 21, l = gl_VertexID / 4, k = gl_VertexID % 4; float a = rnd(h, l, 1), b = rnd(h, l, 2) * 2.0 - 1.0;
  float s = 0.082 * size / sqrt(u) * (0.8 + 0.5 * a); if (uSingle > 1) { s *= 0.66; r += vec3(rnd(h, l, 3) - 0.5, rnd(h, l, 4) - 0.5, rnd(h, l, 5) - 0.5) * 0.17; }
  if (uWind > 0.0) { float g = uWind * (0.4 + 0.8 * noise(vec2(dot(aA.xy, vec2(0.8, 0.6)) / 11.0 - uTime * 0.42, dot(aA.xy, vec2(-0.6, 0.8)) / 26.0), 78)); r.xy += vec2(0.8, 0.6) * g * 0.045 * noise(vec2(aA.x * 0.7 + uTime * 0.9, aA.z * 0.7 + b), 79) * min(1.0, 40.0 / d); }
  vec3 to = uLight > 0.5 ? uSun : -r / d, x = normalize(cross(to, vec3(0.02, 0.01, 1))), y = cross(x, to); vec2 w = normalize(vec2(b, a - 0.75)); vec2 q = C[k] * s; if (kind == 1) q *= vec2(0.5, 1.45); else if (kind == 2) { q *= vec2(0.62, 1.35); } else if (kind == 3) q *= vec2(0.95, 0.72); r += x * (q.x * w.y + q.y * w.x) + y * (q.y * w.y - q.x * w.x);
  vLeaf = (iThing & 0xffffffu) | uint(l) << 24 | (iThing >> 24) << 26; vTip = C[k].y; vR = r; gl_Position = place(r);
}`;
/** (A corner says only where it is and whose; what kind of leaf, and how it is turned, its cell asks the row for again: which thing, and in the upper bits which of its leaves.) */
const leafF = `${HEAD}${LIGHT}${ROWS}${TURN}in vec3 vR; in float vTip; flat in uint vLeaf;
void main() { airTo(vR); vec4 aB = rowOf(int(vLeaf & 0xffffffu), 1); int h = int(aB.w), l = int(vLeaf >> 24) & 3, vKind = h >> 21; float a = rnd(h, l, 1), b = rnd(h, l, 2) * 2.0 - 1.0; vec3 vN = normalize(vec3(aB.xy, (aB.z < 0.0 ? -1.0 : 1.0) * sqrt(max(0.0, 1.0 - dot(aB.xy, aB.xy))))), vL = vec3(abs(aB.z), a, float(h & 255) / 255.0);
  if ((vLeaf >> 26) != 0u) vN = turned(vN, uFall[int(vLeaf >> 26) * 2 - 1]); vN = normalize(vN + vec3(a - 0.5, b * 0.5, rnd(h, l, 6) - 0.3) * 0.7); float d = length(vR), o = vL.y, s = dot(vN, uSun), through = s * dot(vN, vR) > 0.0 ? 1.0 : 0.0, open = roofOver(inFrame(vR)).x;
  /* (Close by each kind has its own leaf, told from the world's own grass as the valley's leaves stand to its grass; far off they go over into the wood's ink, as the land has it from afar.) */
  const vec3 L0[4] = vec3[4](vec3(0.76, 0.68, 0.71), vec3(0.98, 0.78, 1.20), vec3(0.38, 0.45, 0.74), vec3(0.89, 0.63, 0.60)), L1[4] = vec3[4](vec3(1.11, 0.86, 0.92), vec3(1.38, 0.98, 1.66), vec3(0.64, 0.62, 0.95), vec3(1.29, 0.81, 0.81)); vec3 ink = uInk[5] * mix(L0[vKind], L1[vKind], o); ink = mix(ink, (vKind == 2 ? mix(uInk[14], uInk[13], 0.6) : uInk[13]) * (1.25 + 0.7 * o), smooth1((d - 80.0) / 420.0)) * (0.86 + 0.22 * vL.z); ink *= mix(vec3(1), vec3(1.25, 1.12, 0.55), through); /* (The sun on the side one sees, or through it, yellower.) */
  oC = vec4(inked(ink * (1.0 + vTip * 0.06), sunOn(vR, uSun * 0.06, uSun * 0.7) * abs(s), 0.5 + 0.5 * abs(vN.z), open), 1); }`;
/** The running water's own face, over what lies under it: the bed bent a little by its waves and lost with depth, the blue last; its skin broken by how fast it runs; the sky in it, the more the flatter one looks. */
const waterV = `${HEAD}${SEEN}
layout(location = 0) in vec4 aW; layout(location = 1) in vec4 aX; layout(location = 2) in vec2 aE; /* x, y, z, along; across, fall, how deep, mud; and how far its true edge lies from here */
out vec3 vR; out vec4 vX; void main() { vec3 r = from(aW.xyz); float d = length(r), far = smooth1((d - 45.0) / 40.0); r.xy += aE * far; vX = vec4(aW.w, aX.xyz); vR = r; gl_Position = place(r); gl_Position.z -= far * 2e-5 * gl_Position.w; }`;
const waterF = (pool: boolean) => `${HEAD}${LIGHT}${pool ? 'const bool RIVER = false; bool notRiver(vec2 p) { return false; }' : `const bool RIVER = true; ${POOLED}`}
in vec3 vR; in vec4 vX; uniform sampler2D uUnder; uniform highp sampler2D uDepth; uniform vec2 uSize; uniform float uTime;
float deepAt(ivec2 at) { return exp2((texelFetch(uDepth, at, 0).r * 2.0 - 1.0 - uLens.w) / uLens.z); }
void main() {
  if (RIVER && notRiver(vR.xy - uTile.xy)) discard; /* (dug: pool.ts says what water is there) */
  airTo(vR); ivec2 at = ivec2(gl_FragCoord.xy); float d = length(vR), wd = dot(vR, uAhead), px = d / uPx.x; vec3 v = vR / d; float s2 = vX.x, n2 = vX.y, fall = max(0.0, vX.z), farK = smooth1((d - 45.0) / 40.0);
  /* (Outside its middle an edge's look is reckoned from beyond the face: a fall of nought may come out under it there.) */ float run = 0.35 + 5.0 * sqrt(fall), ro = 0.05 + 0.6 * fall, a1 = told(0.7, px), a2 = told(0.24, px), q1 = a1 > 0.0 ? a1 * noise(vec2((s2 - uTime * run) / 0.8, n2 / 0.3), 601) : 0.0, q2 = a2 > 0.0 ? a2 * noise(vec2((s2 - uTime * run * 1.25) / 0.27, n2 / 0.1), 602) : 0.0; vec2 m = ro * vec2(q1 + q2, q2 - q1);
  ivec2 bent = clamp(at + ivec2(m * uPx.x / max(1.0, d) * 0.22), ivec2(0), ivec2(uSize) - 1); float deep = deepAt(bent); if (deep < wd) { bent = at; deep = deepAt(at); }
  vec4 below = texelFetch(uUnder, bent, 0), here = texelFetch(uUnder, at, 0); float under = max(0.0, (deep / wd - 1.0) * -vR.z), goes = min((deep - wd) * d / wd, under * 2.6 + 0.02), own = max(0.03, vX.w); under = mix(under, own, farK); goes = max(0.0, mix(goes, min(own * 2.6, own / max(0.05, -v.z)), farK));
${GREAT ? `  float lit = sunOn(vR, uSun * 0.02, uSun * 0.3); vec3 k = exp(-goes * vec3(0.95, 0.42, 0.36)), li = uSkyInk * uOpens * roofOver(inFrame(vR)).x + uSunInk * 0.5 * clamp(uSun.z * 1.4, 0.0, 1.0) * lit, c = below.rgb * k * vec3(0.93, 0.95, 0.96) + uInk[12] * li * (1.0 - k);` : `  float lit = sunOn(vR, uSun * 0.02, uSun * 0.3); vec3 k = exp(-goes * vec3(0.95, 0.42, 0.36)), li = uSkyInk * roofOver(inFrame(vR)).x + uSunInk * 0.5 * clamp(uSun.z * 1.4, 0.0, 1.0) * lit, c = below.rgb * k * vec3(0.93, 0.95, 0.96) + uInk[12] * li * (1.0 - k);`}
  /* (The sky in it: low down toward where one looks, higher up where it is turned up by a wave; the sun's own glint on the waves.) */
  float dt = dot(v.xy, m) + v.z, away = 1.0 + v.z, f0 = clamp(0.02 + 0.98 * away * away * away * away * away * (1.0 - 0.7 * smooth1(fall / 0.5)), 0.0, 0.9); vec3 up = normalize(vec3(v.xy - 2.0 * dt * m, max(0.02, v.z - 2.0 * dt))); c = mix(c, mix(uThere, uRound * 0.62, smoothstep(0.02, 0.7, up.z)), f0); float gl = max(0.0, dot(up, uSun)); gl = pow(gl, 300.0) * 0.5 * lit; c += uSunInk * gl;
  float br = fall > 0.012 ? smooth1((fall - 0.012) / 0.09) * smooth1((0.55 - under) / 0.4) : 0.0;
  if (br > 0.0) { float w0 = noise(vec2(s2 / 3.6, n2 / 1.1), 605) + 0.5 * noise(vec2(s2 / 1.2, n2 / 0.5), 604), w1 = noise(vec2((s2 - uTime * run * 1.1) / 0.34, n2 / 0.10), 603) + 0.7 * noise(vec2((s2 - uTime * run * 1.3) / 0.11, n2 / 0.045), 606) * a2, q = smooth1((w1 - 0.55 + 0.5 * br * smooth1((w0 + 0.1) / 0.5)) / 0.3) * smooth1((w0 - 0.12) / 0.3) * 0.75 * br; c = mix(c, vec3(0.886, 0.925, 0.941) * (uSkyInk + uSunInk * (0.15 + 0.65 * lit)), q * 0.7); }
  float day = 0.04 + 0.96 * smoothstep(-0.15, 0.2, uSun.z), across = 1.0 - down * down; c = mix(c, mix(uRound, uThere, across * across) * day, veil); oC = vec4(mix(here.rgb, c, 1.0 - smoothstep(250.0, 500.0, d)), 1);
}`;
/** The river's face once more, for a river that a rock holds back (`lake-words.ts`): made when the first one is. */
export const drowned = (): Record<string, readonly [string, string]> => ({ leafD: [drownedLeaf(leafV), leafF], leafSD: [drownedLeaf(leafV), `${HEAD}${PLAIN}`], woodD: [drownedWood(woodV), woodF], woodSD: [drownedWood(woodV), `${HEAD}${PLAIN}`] });
export const drained = (): readonly [string, string] => [drainedV(waterV), drainedF(waterF(false))];
const pebbleS = `${HEAD}flat in float vRound; in vec2 vQ; void main() { if (dot(vQ, vQ) > 1.0) discard; }`;
export const NEAR_PROGRAMS = { stone: [stoneV, stoneF], pebble: [pebbleV, pebbleF], blade: [bladeV, bladeF], wood: [woodV, woodF], leaf: [leafV, leafF], water: [waterV, waterF(false)], pool: [`${HEAD}${SEEN}${POOL_FACE}`, waterF(true)], stoneS: [stoneV, `${HEAD}${PLAIN}`], pebbleS: [pebbleV, pebbleS], bladeS: [bladeV, `${HEAD}${PLAIN}`], woodS: [woodV, `${HEAD}${PLAIN}`], leafS: [leafV, `${HEAD}${PLAIN}`] } as const;

/** A ball of 20, 80 or 320 faces, one out of the other: what a stone is shaped from. */
export const BALL = (() => {
  const g = (1 + Math.sqrt(5)) / 2, gl = Math.sqrt(1 + g * g), V = [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]].map((v) => v.map((c) => c / gl)), F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  const mids = new Map<number, number>(), mid = (a: number, b: number): number => { const k = a < b ? a * 999 + b : b * 999 + a; let m = mids.get(k); if (m === undefined) { const v = [0, 1, 2].map((c) => (V[a][c] + V[b][c]) / 2), l = Math.hypot(...v); V.push(v.map((c) => c / l)); m = V.length - 1; mids.set(k, m); } return m; }, cut = (L: number[][]): number[][] => L.flatMap(([a, b, c]) => { const x = mid(a, b), y = mid(b, c), z = mid(c, a); return [[a, x, z], [b, y, x], [c, z, y], [x, y, z]]; });
  const F80 = cut(F), F320 = cut(F80); return { corners: Float32Array.from(V.flat()), index: Uint16Array.from([...F.flat(), ...F80.flat(), ...F320.flat()]), from: [0, 60, 300], faces: [20, 80, 320] };
})();
/** A blade's three faces over its five corners, for thirteen blades; and one face alone, for far off. */
export const BLADES = { index: Uint16Array.from([...Array.from({ length: 13 }, (_, b) => [0, 1, 2, 1, 3, 2, 2, 3, 4].map((v) => b * 5 + v)).flat(), ...Array.from({ length: 13 }, (_, b) => [0, 1, 4].map((v) => b * 5 + v)).flat()]), thin: 117 };
/** A leaf's two faces over its four corners, for three leaves. */
export const LEAF = Uint16Array.from([0, 1, 2].flatMap((l) => [0, 1, 2, 1, 3, 2].map((v) => v + l * 4)));
