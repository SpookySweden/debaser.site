"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GROUND_WORDS = void 0;
/**
 * ROUND GROUND: what the ground looks like close by: gravel stone by stone, soil with its roots, rock in its beds, turf. These are the valley's own sums (`Temp/valley/page/shaders.cjs`, `skinOf`), taken over word for word by
 * `Temp/round-ground/take-ground.cjs`; don't change them here. What they asked of the valley's pictures they ask of METRE's layers (`uM`). None of them asks where the sun or the eye is, so a place is worked out once and kept.
 */
exports.GROUND_WORDS = `#define SEED 7
#define LIFE 3
#define LAVAW 0
#define ROCK 0
#define GRAVEL 1
#define SCREE 2
#define SAND 3
#define SOIL 4
#define GRASS 5
#define DRY 6
#define HEATH 7
#define SEDGE 8
#define REED 9
#define SNOW 10
#define ICE 13
#define LAVA 14
#define GLOW 15
#define DUST 16
#define MAT 17
uint hash(int a, int b, int c) { uint h = (uint(a) ^ 0x9e3779b9u) * 0x85ebca6bu; h = (h ^ (h >> 13) ^ uint(b)) * 0xc2b2ae35u; h = (h ^ (h >> 16) ^ (uint(c) * 0x27d4eb2fu)) * 0x165667b1u; return h ^ (h >> 15); }
float rnd(int a, int b, int c) { return float(hash(a, b, c)) / 4294967296.0; }
float smooth1(float t) { t = clamp(t, 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }
const vec2 WAYS[16] = vec2[16](vec2(1.0000000,0.0000000),vec2(0.9230769,0.3846154),vec2(0.8000000,0.6000000),vec2(0.4705882,0.8823529),vec2(0.0000000,1.0000000),vec2(-0.4705882,0.8823529),vec2(-0.8000000,0.6000000),vec2(-0.9230769,0.3846154),vec2(-1.0000000,0.0000000),vec2(-0.9230769,-0.3846154),vec2(-0.8000000,-0.6000000),vec2(-0.4705882,-0.8823529),vec2(0.0000000,-1.0000000),vec2(0.4705882,-0.8823529),vec2(0.8000000,-0.6000000),vec2(0.9230769,-0.3846154));
float noise(vec2 p, int s) {
  vec2 f = floor(p), u = p - f; int i = int(f.x), j = int(f.y);
  vec2 q = u * u * u * (u * (u * 6.0 - 15.0) + 10.0);
  float a = dot(WAYS[hash(i, j, s) & 15u], u), b = dot(WAYS[hash(i + 1, j, s) & 15u], u - vec2(1, 0)), c = dot(WAYS[hash(i, j + 1, s) & 15u], u - vec2(0, 1)), d = dot(WAYS[hash(i + 1, j + 1, s) & 15u], u - vec2(1, 1));
  return mix(mix(a, b, q.x), mix(c, d, q.x), q.y) * 1.5;
}
struct Matter { float soil, sand, gravel, wet, sun, snow, open; bool worn; int stuff; };
Matter uM; Matter matterAt(vec2 p) { return uM; }
float share(vec2 p) { return 1.0; }
int grows(Matter o, vec2 p, float fine) {
  vec2 pj = p + (fine < 0.2 ? 0.26 * vec2(noise(p / 0.23, SEED + 461), noise(p / 0.23 + 4.0, SEED + 462)) : vec2(0)); int i = int(floor(pj.x / 0.31)), j = int(floor(pj.y / 0.31)); float r1 = rnd(i, j, SEED + 237) - 0.5, r2 = rnd(i, j, SEED + 238) - 0.5, e = 0.06 * noise(p / 6.1, SEED + 231) + 0.16 * noise(p / 15.0, SEED + 456); if (fine < 1.0) e += 0.06 * noise(p / 1.6, SEED + 232); if (fine < 0.25) e += 0.07 * noise(p / 0.43, SEED + 233);
  float wt = o.wet + e + 0.3 * r1;
  if (o.soil < 0.035 + 0.1 * e) return SOIL; if (wt > 0.93) return REED; if (wt > 0.74) return SEDGE;
  if (wt < 0.55 && o.soil + e * 0.9 + 0.07 * noise(p / 17.0, SEED + 234) + 0.26 * r2 < 0.2) return HEATH; return wt > 0.36 ? GRASS : DRY;
}
int topOf(Matter o, vec2 p, float cut, float steep, float fine, float loose, float over) {
  if (loose > 0.03) return SOIL;
  if (over < 0.02 && o.worn && cut > 0.05) return steep < 0.35 && noise(p / 2.9, SEED + 239) > 0.42 ? SAND : GRAVEL;
  float thin = o.worn || o.soil > 0.4 ? 1.0 : 1.0 + 0.75 * noise(p / 2.7, SEED + 240) + 0.4 * noise(p / 0.8, SEED + 241);
  float e = fine < 0.5 ? 0.05 * noise(p / 0.9, SEED + 235) : 0.0; if (fine < 0.12) e += 0.035 * noise(p / 0.21, SEED + 236);
  if (LAVAW == 0 && o.snow > 0.3 + 2.0 * e + 0.9 * smooth1((steep - 0.8) / 0.4) && cut < 0.1) return SNOW; bool whole = cut < 0.06 + e * 0.5;
  if (whole && o.soil * thin > (o.worn ? 0.13 : 0.06) + e) return steep > 1.15 + 4.0 * e ? SOIL : grows(o, p, fine);
  bool film = o.worn && o.soil < 0.13 && whole; float c = cut + e; if (!film && o.soil > 0.02 && c < o.soil && (o.worn || o.soil * thin > 0.045)) return SOIL;
  c -= whole ? cut : max(0.0, o.soil); if (o.sand > 0.02 && c < o.sand - 0.05 + 2.0 * e) return SAND;
  c -= max(0.0, o.sand); if (c < o.gravel - 0.03) return o.worn ? GRAVEL : steep > 0.92 + 2.0 * e ? ROCK : SCREE;
  return cut > 0.1 && o.worn ? GRAVEL : ROCK;
}
float told(float wave, float px) { return clamp((wave / px - 3.2) / 4.0, 0.0, 1.0); }
float dots(vec2 p, int no) { vec2 f = floor(p); float a = 9.0, b = 9.0, up = 0.0; uint id = 0u; for (int n = 0; n < 9; n += 1) { vec2 q = f + vec2(n % 3 - 1, n / 3 - 1); uint h = hash(int(q.x), int(q.y), no); vec2 o = q + vec2(h & 1023u, (h >> 10) & 1023u) / 1023.0 - p; float d = dot(o, o); if (d < a) { b = a; a = d; id = h; up = o.y; } else if (d < b) b = d; } return b - a < 0.07 ? -0.6 : (float((id >> 20) & 255u) / 255.0 - 0.45) * 0.7 - up * 0.9; }
float holes(vec2 p) { vec2 f = floor(p / 0.34); for (int n = 0; n < 9; n += 1) { vec2 q = f + vec2(n % 3 - 1, n / 3 - 1); uint h = hash(int(q.x), int(q.y), SEED + 531); if ((h & 255u) > 60u) continue; float r = 0.035 + 0.085 * float((h >> 8) & 255u) / 255.0 * float((h >> 16) & 255u) / 255.0; vec2 o = (q + vec2((h >> 12) & 1023u, (h >> 22) & 1023u) / 1023.0) * 0.34 - p; if (o.x * o.x + o.y * o.y * 1.7 < r * r) return o.y < r * 0.35 ? -2.2 : 0.9; } return 0.0; }
float grain(int on, vec2 p, float z, vec2 n, float px) {
  float s = 0.0, k; bool face = dot(n, n) > 0.42; float across = abs(n.x) > abs(n.y) ? p.y : p.x;
  if (on == GRAVEL && face && px < 0.06) { float pit = holes(vec2(across, z)); if (pit != 0.0) return pit; }
  if (face && on != ROCK) p = vec2(across, z);
  if (on == GRASS || on == SEDGE || on == REED) { k = told(5.0, px); if (k > 0.0) s += k * 0.28 * noise(p / 5.0, SEED + 501); k = told(0.9, px); if (k > 0.0) s += k * 0.5 * noise(p / 0.9, SEED + 502); k = told(0.16, px); if (k > 0.0) s += k * 0.6 * noise(p / 0.16, SEED + 503); }
  else if (on == DRY || on == HEATH) { k = told(3.0, px); if (k > 0.0) s += k * 0.4 * noise(p / 3.0, SEED + 504); k = told(0.7, px); if (k > 0.0) s += k * (noise(p / 0.7, SEED + 505) > 0.15 ? -0.75 : 0.22); }
  else if (on == GRAVEL) { k = told(6.0, px); if (k > 0.0) s += k * 0.2 * noise(p / vec2(6.0, 1.8), SEED + 506); k = told(0.19, px); if (k > 0.0) s += k * dots(p / vec2(0.21, 0.15), 507) * 0.7; k = told(0.08, px); if (k > 0.0) s += k * dots(p / vec2(0.08, 0.062), 508) * 0.8; }
  else if (on == SCREE) { k = told(4.0, px); if (k > 0.0) s += k * 0.35 * noise(p / 4.0, SEED + 509); k = told(0.7, px); if (k > 0.0) s += k * 0.55 * noise(p / 0.7, SEED + 510); k = told(0.2, px); if (k > 0.0) { float v = noise(p / 0.2, SEED + 511); s += k * (v > 0.22 ? 0.5 : v < -0.3 ? -0.8 : 0.0); } }
  else if (on == ROCK) {
    float u = across, pile = z + 0.05 * p.x + 0.5 * noise(vec2(u / 13.0, z / 9.0), SEED + 512);
    for (int m = 0; m < 2; m += 1) {
      float size = m == 0 ? 1.9 : 0.52; k = told(size * 0.8, px); if (k <= 0.0) continue;
      float t = pile / size + 0.9 * noise(vec2(pile / (size * 4.3), 0.5), SEED + 513 + m), i = floor(t), f = t - i, gone = noise(vec2(u / (size * 5.0), i * 7.7), SEED + 515 + m);
      s += k * (rnd(int(i), m, SEED + 517) - 0.5) * (m == 0 ? 0.75 : 0.5); if (f < 0.1 && gone > -0.25) s -= k * (m == 0 ? 1.1 : 0.7); else if (f > 0.9 && gone > -0.25) s += k * 0.45;
      float w = size * (1.1 + 2.6 * rnd(int(i), 9 + m, SEED + 519)), c = u / w + 0.07 * noise(vec2(z / size, i * 3.3), SEED + 520), j = floor(c), at = 0.15 + 0.7 * rnd(int(i), int(j), SEED + 521), d = abs(c - j - at) * w;
      if (d < size * 0.035 + px * 0.35 && rnd(int(i), int(j), SEED + 522) < 0.7) s -= k * 0.9; else s += k * (rnd(int(i), c - j > at ? int(j) : int(j) - 1, SEED + 523) - 0.5) * 0.5;
    }
    k = told(9.0, px); if (k > 0.0) s += k * 0.3 * noise(vec2(u / 9.0, z / 7.0), SEED + 514);
  } else if (on == SAND) { k = told(0.5, px); if (k > 0.0) s += k * 0.22 * noise(vec2(p.x / 0.9 + p.y / 2.6, p.y / 0.22), SEED + 516); k = told(4.0, px); if (k > 0.0) s += k * 0.18 * noise(p / 4.0, SEED + 517); }
  else if (on == SOIL) { k = told(0.35, px); if (k > 0.0) s += k * 0.5 * noise(vec2(p.x / 0.35, p.y / 0.35 + z / 0.2), SEED + 518); k = told(0.045, px); if (k > 0.0) { float v = noise(vec2(p.x / 0.045, p.y / 0.045 + z / 0.04), SEED + 519); s += k * (v > 0.3 ? 0.8 : v < -0.35 ? -0.8 : 0.0); } }
  else if (on == DUST) { k = told(1.7, px); if (k > 0.0) s += k * 0.22 * noise(p / 1.7, SEED + 521); k = told(0.13, px); if (k > 0.0) s += k * 0.4 * noise(p / 0.13, SEED + 522); k = told(0.03, px); if (k > 0.0) s += k * 0.3 * noise(p / 0.03, SEED + 523); k = told(0.009, px); if (k > 0.0) s += k * 0.35 * noise(p / 0.009, SEED + 524); }
  else if (on == ICE) { k = told(2.6, px); if (k > 0.0) s += k * 0.3 * noise(p / vec2(2.6, 0.9), SEED + 524); k = told(0.12, px); if (k > 0.0) s += k * 0.35 * noise(p / 0.12, SEED + 525); }
  else if (on == MAT) { k = told(0.9, px); if (k > 0.0) s += k * 0.35 * noise(p / 0.9, SEED + 526); k = told(0.09, px); if (k > 0.0) s += k * 0.5 * noise(p / 0.09, SEED + 527); }
  else if (on == LAVA || on == GLOW) { k = told(0.5, px); if (k > 0.0) s += k * 0.4 * noise(p / 0.5, SEED + 528); k = told(0.07, px); if (k > 0.0) s += k * 0.45 * noise(p / 0.07, SEED + 529); }
  else if (on == SNOW) { k = told(7.0, px); if (k > 0.0) s += k * 0.2 * noise(p / 7.0, SEED + 520); }
  return s;
}
vec3 bumps(vec2 p, int s) {
  vec2 f = floor(p), u = p - f; int i = int(f.x), j = int(f.y); vec2 q = u * u * u * (u * (u * 6.0 - 15.0) + 10.0), dq = 30.0 * u * u * (u * (u - 2.0) + 1.0);
  vec2 ga = WAYS[hash(i, j, s) & 15u], gb = WAYS[hash(i + 1, j, s) & 15u], gc = WAYS[hash(i, j + 1, s) & 15u], gd = WAYS[hash(i + 1, j + 1, s) & 15u]; float a = dot(ga, u), b = dot(gb, u - vec2(1, 0)), c = dot(gc, u - vec2(0, 1)), d = dot(gd, u - vec2(1, 1));
  return 1.5 * vec3(mix(mix(a, b, q.x), mix(c, d, q.x), q.y), mix(mix(ga, gb, q.x), mix(gc, gd, q.x), q.y) + dq * vec2(mix(b - a, d - c, q.y), mix(c - a, d - b, q.x)));
}
vec3 breaks(float u, float z, float px) {
  vec3 o = vec3(0); float w = z + 1.6 * noise(vec2(u / 23.0, z / 31.0), SEED + 541) + 0.35 * noise(vec2(u / 5.0, z / 9.0), SEED + 542);
  for (int m = 0; m < 4; m += 1) {
    float size = m == 0 ? 13.0 : m == 1 ? 3.7 : m == 2 ? 1.1 : 0.34, k = told(size * 0.9, px); if (k <= 0.0) continue; if (m == 3) k *= 0.7;
    float t = w / size + 1.1 * noise(vec2(w / (size * 3.1), float(m) + 0.5), SEED + 543 + m), i = floor(t), f = t - i, wide = size * (0.7 + 3.4 * rnd(int(i), m, SEED + 547)), lean = (rnd(int(i), m, SEED + 548) - 0.5) * 0.9, c = (u + lean * f * size) / wide + 0.5 * noise(vec2(z / (size * 1.3), i * 3.3), SEED + 549) + rnd(int(i), m, SEED + 550), j = floor(c), g = c - j;
    float r1 = rnd(int(i), int(j) * 5 + m, SEED + 551), r2 = rnd(int(i), int(j) * 5 + m, SEED + 552), some = smooth1((noise(vec2(u / (size * 6.0), w / (size * 4.0)), SEED + 553 + m) + 0.55) / 0.5), edge = min(g, 1.0 - g) * wide / size;
    o.x += k * some * (r1 - 0.5) * (m == 0 ? 0.55 : 0.8); o.y += k * some * ((r2 - 0.5) * 0.6 + (f > 0.86 ? 0.9 : 0.0) - (f < 0.12 ? 0.8 : 0.0));
    float line_ = m == 0 ? 0.12 : m == 1 ? 0.3 : 0.75; o.z += k * some * ((f < 0.09 ? line_ : 0.0) + (edge < 0.04 && r2 < 0.38 ? line_ * 0.7 : 0.0) + (r1 - 0.4) * (m < 2 ? 0.55 : 0.4));
  }
  return o;
}
uniform vec3 INKS[18];
const float UNDER[18] = float[18](1.0, 0.88, 0.84, 1.0, 1.0, 0.84, 0.94, 0.84, 0.74, 0.7, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0);
vec4 plate(vec2 p, int no) { vec2 f = floor(p); float a = 9.0, b = 9.0; uint id = 0u; vec2 o1 = vec2(0); for (int n = 0; n < 9; n += 1) { vec2 q = f + vec2(n % 3 - 1, n / 3 - 1); uint h = hash(int(q.x), int(q.y), no); vec2 o = q + vec2(h & 1023u, (h >> 10) & 1023u) / 1023.0 - p; float d = max(abs(o.x) + 0.35 * abs(o.y), abs(o.y) + 0.35 * abs(o.x)); if (d < a) { b = a; a = d; id = h; o1 = o; } else if (d < b) b = d; } return vec4(float((id >> 8) & 1023u) / 1023.0, b - a, o1); }
vec3 wild(vec2 p, float wet) { float w = noise(p / 19.0, SEED + 451) + 0.55 * noise(p / 6.3, SEED + 452); return vec3(smooth1(0.5 + 0.85 * w + (wet - 0.55) * 1.1), smooth1((noise(p / 11.0, SEED + 453) + 0.45 * noise(p / 3.1, SEED + 454) - 0.02) / 0.42), 0.5 + 1.1 * noise(p / 37.0, SEED + 455)); }
const vec3 BLOOM[4] = vec3[4](vec3(0.93, 0.80, 0.24), vec3(0.92, 0.91, 0.84), vec3(0.66, 0.42, 0.66), vec3(0.80, 0.36, 0.30));
int bloomOf(float which, float own) { return int(clamp(floor((which + 0.35 * (own - 0.5)) * 4.0), 0.0, 3.0)); }
struct Skin { vec3 ink; vec2 n; float s, heat, open; int on; };
Skin skinOf(vec2 p, float z, vec2 n, float cut, float over, float px, float dampDug, float loose) {
  int on;
  float nz = sqrt(max(0.02, 1.0 - dot(n, n))), steep = length(n) / nz; Matter m = matterAt(p); on = topOf(m, p, cut, steep, px, loose, over);
  bool green = on >= GRASS && on <= REED; vec3 mean = vec3(0); float across = abs(n.x) > abs(n.y) ? p.y : p.x, hollow = 0.0; vec3 lichen = vec3(0); float grown_ = 0.0;
  float whole = green ? smooth1((px - 0.10) / 0.22) : 0.0;
  if (whole > 0.0) { float e = 0.06 * noise(p / 6.1, SEED + 231) + 0.16 * noise(p / 15.0, SEED + 456), wt = m.wet + e, so = m.soil + e * 0.9 + 0.07 * noise(p / 17.0, SEED + 234), reed = clamp((wt - 0.93) / 0.3 + 0.5, 0.0, 1.0), sedge = clamp((wt - 0.74) / 0.3 + 0.5, 0.0, 1.0) - reed, dry = 1.0 - clamp((wt - 0.36) / 0.3 + 0.5, 0.0, 1.0), heath = clamp((0.2 - so) / 0.26 + 0.5, 0.0, 1.0) * (1.0 - clamp((wt - 0.55) / 0.3 + 0.5, 0.0, 1.0)), t = clamp((m.wet - 0.3) * 1.6, 0.0, 1.0);
    vec3 grass = INKS[GRASS] * UNDER[GRASS] * vec3(1.12 - 0.2 * t, 1.0, 0.92 + 0.12 * t); mean = mix(mix(grass, INKS[DRY] * UNDER[DRY], dry), INKS[HEATH] * UNDER[HEATH], heath); mean = mix(mean, INKS[SEDGE] * UNDER[SEDGE], sedge); mean = mix(mean, INKS[REED] * UNDER[REED], reed); vec3 wi = wild(p, m.wet); mean *= mix(vec3(1.24, 1.08, 0.96), vec3(0.70, 0.84, 0.78), wi.x) * mix(vec3(1), vec3(0.84, 0.95, 1.06), dry); mean = mix(mean, BLOOM[bloomOf(wi.z, 0.5)] * 0.85, 0.22 * wi.y * (1.0 - reed) * (1.0 - 0.6 * dry)); hollow += 0.10 * (0.5 - wi.x) * -1.0; }
  vec2 dent = vec2(0); float k0;
  if (green) { k0 = told(0.55, px); if (k0 > 0.0) { vec3 b = bumps(p / 0.55, SEED + 561); dent += b.yz * 0.40 * k0; hollow += k0 * smooth1((-b.x - 0.05) / 0.4) * 0.34; b = bumps(p / 0.21, SEED + 560); k0 = told(0.21, px); dent += b.yz * 0.3 * k0; } k0 = told(2.3, px); if (k0 > 0.0) { vec3 b = bumps(p / 2.3, SEED + 562); dent += b.yz * 0.09 * k0; hollow += k0 * smooth1((-b.x - 0.2) / 0.4) * 0.14; } k0 = told(9.0, px); if (k0 > 0.0) { vec3 b = bumps(p / 9.0, SEED + 563); dent += b.yz * 0.07 * k0; }
    float st = smooth1((steep - 0.42) / 0.3) * share(p); k0 = told(1.5, px) * st; if (k0 > 0.0) { vec2 dn = n / max(1e-3, length(n)); float al = dot(p, vec2(-dn.y, dn.x)); vec3 b = bumps(vec2(al / 11.0, z / 0.85 + 0.6 * noise(vec2(al / 5.0, z / 3.0), SEED + 986)), SEED + 987); dent += dn * b.z * 0.20 * k0; hollow += k0 * smooth1((-b.x - 0.1) / 0.4) * 0.16; }
    float sh = share(p); if (sh < 1.0) { vec2 dn = steep > 0.03 ? n / max(1e-3, length(n)) : vec2(1, 0), ac = vec2(-dn.y, dn.x); float al = dot(p, ac), far_ = smooth1((steep - 0.08) / 0.2); dent += ac * (bumps(vec2(al / 46.0 + 0.5 * noise(p / 160.0, SEED + 988), z / 90.0), SEED + 575).y * 0.30 + bumps(vec2(al / 17.0, z / 40.0), SEED + 576).y * 0.18 * told(17.0, px)) * far_ * (1.0 - sh);  float wood = float(LIFE == 3) * (1.0 - sh) * smooth1((noise(p / 160.0, SEED + 577) + 0.7 * noise(p / 47.0, SEED + 578) + (m.wet - 0.5) * 1.6 - 0.22) / 0.12); if (wood > 0.0) { vec3 b = bumps(p / 7.5, SEED + 579) * told(7.5, px); dent += b.yz * 0.6 * wood; hollow += 0.3 * wood * smooth1((-b.x) / 0.4); mean = mix(mean, vec3(0.25, 0.35, 0.16), wood); } }
    float w = 0.0 * noise(vec2(dot(p, vec2(0.8, 0.6)) / 11.0 - 0.0 * 0.42, dot(p, vec2(-0.6, 0.8)) / 26.0), 78); dent += vec2(0.8, 0.6) * w * 0.16 * smooth1((px - 0.03) / 0.1); }
  else if (on == SCREE || on == GRAVEL) { float a = on == SCREE ? 1.0 : 0.45; k0 = told(1.9, px); if (k0 > 0.0) { vec3 b = bumps(p / 1.9, SEED + 564); dent += b.yz * 0.2 * k0 * a; hollow += a * k0 * smooth1((-b.x - 0.2) / 0.4) * 0.16; } k0 = told(6.5, px); if (k0 > 0.0) dent += bumps(p / 6.5, SEED + 565).yz * 0.07 * k0 * a; if (on == SCREE && steep > 0.05) { vec2 dn = n / max(1e-3, length(n)); hollow += 0.22 * told(1.2, px) * noise(vec2(dot(p, vec2(-dn.y, dn.x)) / 1.6, dot(p, dn) / 21.0), SEED + 574); } }
  else if (on == LAVA || on == GLOW) { float a = on == GLOW ? 1.0 - 0.9 * smooth1((m.snow - 0.80) / 0.2) : 1.0; vec2 w = 0.22 * vec2(noise(p / 0.9, SEED + 951), noise(p / 0.9 + 5.0, SEED + 952)); for (int mm = 0; mm < 2; mm += 1) { float size = mm == 0 ? 4.6 : 1.5; k0 = told(size * 0.8, px); if (k0 <= 0.0) continue; vec4 pl = plate((p + w) / size, SEED + 957 + mm); dent += k0 * a * 0.55 * (vec2(pl.x, fract(pl.x * 17.3)) - 0.5); hollow += k0 * a * (0.42 * (1.0 - smooth1(pl.y / 0.07)) + 0.16 * (fract(pl.x * 7.7) - 0.5)); } k0 = told(0.8, px); if (k0 > 0.0) { vec3 b = bumps(p / 0.8, SEED + 961); dent += b.yz * 0.55 * k0 * a; hollow += a * k0 * smooth1((-b.x - 0.1) / 0.4) * 0.35; } k0 = told(0.25, px); if (k0 > 0.0) dent += bumps(p / 0.25, SEED + 962).yz * 0.4 * k0 * a; k0 = told(4.5, px); if (k0 > 0.0) { vec3 b = bumps(p / 4.5, SEED + 963); dent += b.yz * 0.3 * k0 * a; hollow += a * k0 * smooth1((-b.x - 0.2) / 0.4) * 0.2; } }
  else if (on == ICE) { k0 = told(1.1, px); if (k0 > 0.0) dent += bumps(p / vec2(1.6, 0.9), SEED + 964).yz * 0.16 * k0; k0 = told(5.0, px); if (k0 > 0.0) dent += bumps(p / 5.0, SEED + 965).yz * 0.16 * k0; k0 = told(23.0, px); if (k0 > 0.0) dent += bumps(p / 23.0, SEED + 966).yz * 0.10 * k0; }
  else if (on == SNOW) { k0 = told(0.7, px); if (k0 > 0.0) dent += bumps(vec2(p.x * 0.8 + p.y * 0.6, (p.y * 0.8 - p.x * 0.6) * 0.3) / 0.5, SEED + 967).yz * 0.10 * k0; k0 = told(3.4, px); if (k0 > 0.0) dent += bumps(vec2(p.x * 0.8 + p.y * 0.6, (p.y * 0.8 - p.x * 0.6) * 0.4) / 3.4, SEED + 968).yz * 0.12 * k0; }
  else if (on == DUST) { for (int mm = 0; mm < 5; mm += 1) { float net = mm == 0 ? 9.0 : mm == 1 ? 3.6 : mm == 2 ? 1.4 : mm == 3 ? 0.5 : 0.18; if (mm < 2 && px < net * 0.03) continue; k0 = told(net * 0.4, px); if (k0 <= 0.0) continue; vec2 f = floor(p / net); for (int q = 0; q < 9; q += 1) { vec2 c = f + vec2(q % 3 - 1, q / 3 - 1); int ci = int(c.x), cj = int(c.y); float h = rnd(ci, cj, SEED + 901 + mm); if (h > 0.8) continue; float rr = net * (0.12 + 0.3 * rnd(ci, cj, SEED + 911 + mm)); vec2 o = p - (c + vec2(rnd(ci, cj, SEED + 921 + mm), rnd(ci, cj, SEED + 931 + mm))) * net; float t = length(o) / rr; if (t < 1.6) { float f2 = 0.2 + 0.8 * h * h * 1.56; dent += (o / max(1e-3, length(o))) * k0 * f2 * (t < 1.0 ? 0.85 * t : -0.35 * smooth1((1.6 - t) / 0.6)); } } }
    k0 = told(0.35, px); if (k0 > 0.0) dent += bumps(p / 0.35, SEED + 969).yz * 0.12 * k0; k0 = told(6.0, px); if (k0 > 0.0) dent += bumps(p / 6.0, SEED + 970).yz * 0.06 * k0; }
  else if (on == MAT) { k0 = told(0.35, px); if (k0 > 0.0) { vec3 b = bumps(p / 0.35, SEED + 971); dent += b.yz * 0.24 * k0; hollow += k0 * smooth1((-b.x - 0.1) / 0.3) * 0.12; } k0 = told(0.11, px); if (k0 > 0.0) dent += bumps(p / 0.11, SEED + 972).yz * 0.2 * k0; }
  else if (on == SOIL && LIFE < 2) { k0 = told(1.6, px); if (k0 > 0.0) dent += bumps(p / 1.6, SEED + 973).yz * 0.16 * k0; k0 = told(0.4, px); if (k0 > 0.0) dent += bumps(p / 0.4, SEED + 974).yz * 0.14 * k0; }
  else if (on == SAND) { k0 = told(0.3, px); if (k0 > 0.0) dent += bumps(vec2(p.x * 0.6 + p.y * 0.8, (p.y * 0.6 - p.x * 0.8) * 0.28) / 0.13 + 0.7 * noise(p / 0.9, SEED + 566), SEED + 567).yz.xx * vec2(0.6, 0.8) * 0.13 * k0; }
  else if (on == ROCK) { vec3 b = breaks(across, z, px); vec2 out_ = steep > 0.05 ? n / max(1e-3, length(n)) : vec2(0); float much = smooth1((steep - 0.25) / 0.5); vec2 al = vec2(-out_.y, out_.x); n += (al * b.x * 0.55 - out_ * b.y * 0.34) * much; hollow += b.z * 0.55 * much; k0 = told(1.3, px); if (k0 > 0.0) dent += bumps(p / 1.3, SEED + 568).yz * 0.25 * k0 * (1.0 - much);
    float run = smooth1((noise(vec2(across / 1.7, z / 27.0), SEED + 569) + 0.4 * noise(vec2(across / 0.5, z / 14.0), SEED + 570) - 0.22) / 0.35) * much; hollow += run * 0.13; float l1 = noise(vec2(across / 3.1, z / 2.2), SEED + 571) + 0.6 * noise(vec2(across / 0.8, z / 0.7), SEED + 572) * told(0.8, px); lichen = m.sun > 0.45 ? vec3(0.60, 0.55, 0.36) : vec3(0.40, 0.46, 0.27); grown_ = float(LIFE > 1) * 0.42 * smooth1((l1 - 0.3 + 0.5 * (0.5 - abs(m.sun - 0.45))) / 0.3); }
  if (green) { k0 = smooth1((px - 0.012) / 0.05); dent *= 0.25 + 0.75 * k0; hollow *= 0.4 + 0.6 * k0; }
  if (dent != vec2(0)) { vec3 q = normalize(vec3(n - dent * nz * nz, nz)); n = q.xy; nz = q.z; } else if (on == ROCK) { float l = length(n); if (l > 0.985) n *= 0.985 / l; nz = sqrt(max(0.02, 1.0 - dot(n, n))); }
  float s = on == ROCK ? 0.35 * noise(vec2(across / 0.7, z / 0.5), SEED + 573) * told(0.6, px) + 0.3 * noise(vec2(across / 9.0, z / 7.0), SEED + 514) : grain(on, p, z, n, px) * (green ? 0.6 : 1.0), damp = over > 1.9 ? 0.0 : smooth1((0.16 + 0.07 * noise(p / 0.5, SEED + 530) - over) / 0.07); damp = max(damp, dampDug);
  if (on == SOIL || on == ROCK || on == SCREE) damp = max(damp, 0.5 * smooth1((m.wet - 0.6) / 0.3));
  vec3 ink = INKS[on] * UNDER[on] * (1.0 - 0.42 * damp);
  if (on == ICE) { ink = mix(ink, vec3(0.16, 0.42, 0.60), 0.75 * smooth1((steep - 0.7) / 1.4)); ink *= 1.0 + 0.10 * noise(p / vec2(31.0, 7.0), SEED + 975); }
  if (on == DUST) ink *= 0.84 + 0.62 * m.wet;
  if (on == MAT) { float w = m.wet + 0.10 * noise(p / 2.1, SEED + 976) + 0.05 * noise(p / 0.4, SEED + 977); ink = mix(vec3(0.62, 0.40, 0.20), mix(vec3(0.42, 0.44, 0.20), vec3(0.17, 0.33, 0.25), smooth1((w - 0.72) / 0.16)), smooth1((w - 0.52) / 0.14)); }
  if (on == GRASS || on == SEDGE) { float t = clamp((m.wet - 0.3) * 1.6, 0.0, 1.0); ink.r *= 1.12 - 0.2 * t; ink.b *= 0.92 + 0.12 * t; }
  if (whole > 0.0) ink = mix(ink, mean * (1.0 - 0.42 * damp), whole); if (grown_ > 0.0) ink = mix(ink, lichen, grown_); ink *= 1.0 - clamp(hollow, -0.18, 0.7);
  if (on == SOIL && cut > 0.06 && cut < 0.3 + 0.1 * s) ink *= vec3(0.66, 0.66, 0.68);
  if (on == SOIL && cut > 0.05 && cut < 0.75 && loose < 0.03 && m.soil > 0.2) { float a = across / 0.17 + 0.9 * noise(vec2(across / 0.4, z / 0.23), SEED + 583), i = floor(a), k = told(0.05, px); if (k > 0.0 && rnd(int(i), 3, SEED + 584) > 0.35 && cut < 0.12 + 0.6 * rnd(int(i), 4, SEED + 585) && abs(a - i - 0.5) < 0.07) ink = mix(ink, vec3(0.56, 0.46, 0.33), k); }
  return Skin(ink, n, s, m.snow, m.open, on);
}`;
