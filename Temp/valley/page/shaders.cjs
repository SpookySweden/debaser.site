// THE VALLEY'S PAGE: what the card does. It gets places, and gives them light. The sums that tell grass from gravel along an edge are land.cjs' own, said again for the card (whole numbers stirred alike, so an edge runs where
// the processor has it to within a millimetre); nothing it works out ever goes back.
const { ON } = require('../land.cjs'), { inksOf } = require('./fields.cjs'), { stuffOf } = require('../land.cjs');
const v3 = (c) => `vec3(${c.map((v) => (v / 255).toFixed(5)).join()})`;

const SUMS = (seed, W) => `#version 300 es
precision highp float; precision highp int; precision highp sampler2DShadow;
#define SEED ${seed}
#define AXIS vec2(${(W.axis ?? [1, 0]).map((v) => v.toFixed(5)).join()})
#define LIFE ${W.life}
#define STUFF1 ${stuffOf(W)[1]}
#define STUFF2 ${stuffOf(W)[2]}
${['struck', 'frozen', 'lava', 'sand', 'flows'].map((k) => `#define ${k.toUpperCase()}W ${W[k] ? 1 : 0}`).join('\n')}
${Object.entries(ON).map(([k, v]) => `#define ${k} ${v}`).join('\n')}
uint hash(int a, int b, int c) { uint h = (uint(a) ^ 0x9e3779b9u) * 0x85ebca6bu; h = (h ^ (h >> 13) ^ uint(b)) * 0xc2b2ae35u; h = (h ^ (h >> 16) ^ (uint(c) * 0x27d4eb2fu)) * 0x165667b1u; return h ^ (h >> 15); }
float rnd(int a, int b, int c) { return float(hash(a, b, c)) / 4294967296.0; }
float smooth1(float t) { t = clamp(t, 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }
const vec2 WAYS[16] = vec2[16](${Array.from({ length: 16 }, (_, k) => { const X = [1, 12 / 13, 4 / 5, 8 / 17, 0, -8 / 17, -4 / 5, -12 / 13, -1, -12 / 13, -4 / 5, -8 / 17, 0, 8 / 17, 4 / 5, 12 / 13], Y = [0, 5 / 13, 3 / 5, 15 / 17, 1, 15 / 17, 3 / 5, 5 / 13, 0, -5 / 13, -3 / 5, -15 / 17, -1, -15 / 17, -3 / 5, -5 / 13]; return `vec2(${X[k].toFixed(7)},${Y[k].toFixed(7)})`; }).join()});
${W.count ? 'float SUMS_ = 0.0;' : ''}
float noise(vec2 p, int s) { ${W.count ? 'SUMS_ += 1.0;' : ''}
  vec2 f = floor(p), u = p - f; int i = int(f.x), j = int(f.y);
  vec2 q = u * u * u * (u * (u * 6.0 - 15.0) + 10.0);
  float a = dot(WAYS[hash(i, j, s) & 15u], u), b = dot(WAYS[hash(i + 1, j, s) & 15u], u - vec2(1, 0)), c = dot(WAYS[hash(i, j + 1, s) & 15u], u - vec2(0, 1)), d = dot(WAYS[hash(i + 1, j + 1, s) & 15u], u - vec2(1, 1));
  return mix(mix(a, b, q.x), mix(c, d, q.x), q.y) * 1.5;
}
`;

/** The eye, and the sun's own two looks at the land. */
const EYE = `
uniform vec3 uEye, uRight, uDown, uAhead, uSun; uniform vec4 uLens; /* foc in looks / half the picture's width in looks, / half its height, the near edge, foc in looks */ uniform float uTime, uCell; /* uCell: looks a cell */
uniform float uWind, uHalf; /* half the cells along the sun's square */ uniform int uMode; uniform vec4 uS0, uS1; /* each square of the sun's: where its middle lies from the eye (across, up, along the sun), and how many of its halves a metre is */
uniform vec3 uSU, uSV; uniform float uLight; /* 0: the eye's picture; 1, 2: the sun's squares */
vec4 seenAt(vec3 r) { float w = dot(r, uAhead); float n = uLens.z; return vec4(dot(r, uRight) * uLens.x, -dot(r, uDown) * uLens.y, w - 2.0 * n, w); }
vec4 fromSun(vec3 r) { vec4 s = uLight < 1.5 ? uS0 : uS1; return vec4((dot(r, uSU) - s.x) * s.w, (dot(r, uSV) - s.y) * s.w, -(dot(r, uSun) - s.z) / 220.0, 1); }
vec4 place(vec3 r) { return uLight > 0.5 ? fromSun(r) : seenAt(r); }
`;

/** What light does, on anything. */
const LIGHT = `
uniform sampler2DShadow uSh0, uSh1; uniform sampler2D uFarN, uFarW, uBounce, uHazeInk; uniform vec4 uLand; /* half the valley, ox, oy, the wide land's length */
uniform vec3 uSunInk, uSkyInk; uniform vec4 uGlow; /* the sun's strength, the sky's, how far one sees, the day */
float share(vec2 p) { return smooth1((uLand.x - 12.0 - max(abs(p.x), abs(p.y))) / 110.0); }
/** The land's own shadow, over kilometres. up: how high over the land. */
float farLit(vec2 p, float up) { float s = share(p), v = 0.0; if (s > 0.0) { vec2 h = texture(uFarN, (p + uLand.x + 0.5) / (2.0 * uLand.x)).rg; float k = smooth1((length(p - uEye.xy) - 48.0) / 24.0); v += s * mix(smooth1((up + 0.35 - h.r) / 0.7), 0.25 * smooth1((up + 0.35 - h.r) / 0.7) + 0.75 * smooth1((up + 0.35 - h.g) / 0.7), k); } if (s < 1.0) v += (1.0 - s) * smooth1((up + 6.0 - texture(uFarW, (p + uLand.yz + 6.0) / uLand.w).r) / 9.0); return v; }
/** ...without the trees': for the trees. */
float landLit(vec2 p, float up) { float s = share(p), v = 0.0; if (s > 0.0) v += s * smooth1((up + 0.35 - texture(uFarN, (p + uLand.x + 0.5) / (2.0 * uLand.x)).r) / 0.7); if (s < 1.0) v += 1.0 - s; return v; }
float square(sampler2DShadow m, vec4 s, vec3 r, float more, out float edge) {
  vec3 q = vec3((dot(r, uSU) - s.x) * s.w, (dot(r, uSV) - s.y) * s.w, -(dot(r, uSun) - s.z + more / s.w) / 220.0); edge = smooth1((1.0 - max(abs(q.x), abs(q.y))) / 0.12); if (edge <= 0.0) return 1.0;
  vec3 t = q * 0.5 + 0.5; return texture(m, t);
}
/** ...and that of things near by. r: from the eye. */
float nearLit(vec3 r, float nl) { float e, v = 1.0, a = square(uSh1, uS1, r, (1.2 + 2.2 * (1.0 - nl)) / uHalf, e); if (LIFE < 3) e *= 1.0 - smooth1((length(r) - 34.0) / 40.0); /* (where no trees stand, the land's own shadow takes over long before the square ends) */ v = mix(v, a, e); a = square(uSh0, uS0, r, (1.2 + 2.2 * (1.0 - nl)) / uHalf, e); return mix(v, a, e); }
/** An ink with so much of the sun on it, so much of the sky, its grain s. The light goes in clear steps. */
vec3 inked(vec3 ink, float on, float open, float s, float steps, vec3 back) {
  float at = (clamp(on, 0.0, 1.25) + s * 0.17) * steps, st = (floor(at) + smooth1((fract(at) - 0.3) / 0.4)) / steps, sh = floor(s * 2.4 + 0.5) / 2.4;
  return ink * (uGlow.y * open * (1.0 + 0.16 * sh) * uSkyInk + uGlow.x * max(0.0, st) * (1.0 + 0.1 * sh) * uSunInk + back);
}
/** What the bright ground round about throws into it. */
vec3 bounced(vec2 p, float nz, float low) { return share(p) * texture(uBounce, (p + uLand.x) / (2.0 * uLand.x)).rgb * uGlow.x * uSunInk * (0.10 + 0.22 * low) * (1.15 - 0.6 * nz); }
/** The air between: what is far goes over into the sky's low ink there, the blue of it first. */
vec3 hazed(vec3 c, float d, vec2 way) { vec3 h = 1.0 - exp(-d / (uGlow.z * vec3(1.18, 1.0, 0.80))); float a = atan(way.y, way.x) / 6.2831853; return mix(c, texture(uHazeInk, vec2(a, 0.5)).rgb, h); }
const vec3 LEVEL[5] = vec3[5](vec3(0.93, 0.33, 0.24), vec3(0.96, 0.72, 0.20), vec3(0.35, 0.74, 0.36), vec3(0.22, 0.55, 0.88), vec3(0.62, 0.40, 0.80));
/** Which of the five levels a thing at such a distance is told by, by its own number: it goes over somewhere in a third of the way. */
int levelOf(float d, float own) { float k = d * (0.85 + 0.33 * own); return k < 6.0 ? 0 : k < 40.0 ? 1 : k < 250.0 ? 2 : k < 3000.0 ? 3 : 4; }
`;

const SKY = `
uniform vec3 uSunInk2;
#define uSunInk_ uSunInk2
uniform sampler2D uGlowMap; uniform vec4 uSkyK; /* strong, lit, pale, twilight */ uniform vec3 uTopInk, uLowInk, uDusk, uNightInk; uniform vec4 uCore; /* its place in slopes, its strength, how fast it falls */ uniform vec3 uRamp[15];
vec3 way(vec2 slope) { return uAhead + slope.x * uRight + slope.y * uDown; }
/** The site's own sky toward a unit way, and its cell's dither. */
uniform vec4 uPlanet; /* the way to the world this one goes round, and how wide it stands */
vec3 skyAt(vec3 v, float dither, vec2 slope, bool core) {
#if STRUCKW
  { float c = dot(v, uPlanet.xyz), e = cos(uPlanet.w); if (dot(v, uSun) > 0.99998) return vec3(1);
    if (c > e) { vec3 X = normalize(cross(vec3(0.3, 0.2, 1), uPlanet.xyz)), Y = cross(uPlanet.xyz, X); vec2 q = vec2(dot(v, X), dot(v, Y)) / sin(uPlanet.w); vec3 n = normalize(X * q.x + Y * q.y - uPlanet.xyz * sqrt(max(0.0, 1.0 - dot(q, q)))); float l = max(0.0, dot(n, uSun)), y = q.y * 0.97 + q.x * 0.24 + 0.02 * noise(vec2(q.x * 3.0, q.y * 11.0), SEED + 981), b = noise(vec2(0.5, y * 5.5), SEED + 982) + 0.5 * noise(vec2(0.5, y * 14.0), SEED + 983); vec3 k = mix(vec3(0.62, 0.50, 0.38), vec3(0.86, 0.78, 0.64), smooth1(0.5 + b)); l = floor(l * 7.0 + dither) / 7.0; return k * l * uSunInk_; }
    if (!core) return vec3(0); vec3 a = abs(v); vec2 f = a.x > a.y && a.x > a.z ? v.yz / v.x + (v.x > 0.0 ? 7.0 : 11.0) : a.y > a.z ? v.xz / v.y + (v.y > 0.0 ? 17.0 : 23.0) : v.xy / v.z + 31.0; f *= 170.0; ivec2 i = ivec2(floor(f)); float h = rnd(i.x, i.y, 991); if (h > 0.991) { vec2 o = f - floor(f) - 0.5; if (dot(o, o) < 0.13) return vec3(0.25 + 0.6 * rnd(i.x, i.y, 992) * rnd(i.x, i.y, 993)) * mix(vec3(1.0, 0.86, 0.72), vec3(0.8, 0.9, 1.0), rnd(i.x, i.y, 994)); } return vec3(0); }
#endif
  float a = max(v.z, 0.0), low = (1.0 - a) * (1.0 - a) * (1.0 - a), sd = dot(v, uSun), to = sd > 0.0 ? sd * sd * low : 0.0, k = uSkyK.x * (uSkyK.y * (0.55 + 0.45 * low) + uSkyK.z * low + uSkyK.w * to * 1.2), f = min(5.0, floor(k * 5.0 + dither));
  vec3 c = mix(uTopInk, uLowInk, low); float warm = min(1.0, uSkyK.w * to * 1.6); if (warm > 0.02) c = mix(c, uDusk, warm); c *= f / 5.0;
  float g = texture(uGlowMap, vec2(atan(v.y, v.x) / 6.2831853, sqrt(max(v.z, 0.0)))).r; if (core) { vec2 o = slope - uCore.xy; g = 1.0 - (1.0 - g) * (1.0 - uCore.z * exp(-dot(o, o) * uCore.w)); }
  int p = int(min(14.0, floor(g * 14.0 + 0.5 + (dither - 0.47) * 0.6))); return c * (1.0 - float(p) / 14.0) + uRamp[p];
}
float bayer(ivec2 p) { int k = (p.x & 3) + ((p.y & 3) << 2); const float B[16] = float[16](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0); return (B[k] + 0.5) / 16.0; }
`;

/** What lies on top at a place, and its grain: land.cjs' `matter`, `grows` and `top`, draw.cjs' `grain`, for the card. */
const GROUND = (W) => `
uniform sampler2D uCols, uSkin, uWide;
struct Matter { float soil, sand, gravel, wet, sun, snow, open; bool worn; int stuff; };
Matter matterAt(vec2 p) {
  Matter m; float s = share(p); m.soil = m.sand = m.gravel = m.wet = m.sun = m.snow = 0.0; m.open = 1.0; m.worn = false; m.stuff = 0;
  if (s > 0.0) { vec2 t = (p + uLand.x + 0.5) / (2.0 * uLand.x); vec4 a = texture(uCols, t), b = texture(uSkin, t); m.soil = a.r * 2.0; m.sand = a.g * 2.0; m.gravel = a.b * 6.0; m.worn = texelFetch(uCols, clamp(ivec2(floor(p + 0.85 * vec2(noise(p / 2.3, SEED + 942), noise(p / 2.3 + vec2(3, 9), SEED + 943)) + 0.35 * vec2(noise(p / 0.7, SEED + 944), noise(p / 0.7 + 5.0, SEED + 945)) + uLand.x)), ivec2(0), ivec2(int(2.0 * uLand.x) - 1)), 0).a > 0.8;
#if STUFF1 > 0
    if (s > 0.5) { vec2 e = 0.55 * vec2(noise(p / 1.3, SEED + 940), noise(p / 1.3 + vec2(7, -3), SEED + 941)); int st = int(texelFetch(uCols, clamp(ivec2(floor(p + e + uLand.x + 0.5)), ivec2(0), ivec2(int(2.0 * uLand.x) - 1)), 0).a * 3.0 + 0.5); m.stuff = st == 3 ? 0 : st; }
#endif
    m.wet = b.r; m.sun = b.g; m.snow = b.b * 1.5; m.open = b.a; }
  if (s < 1.0) { vec4 c = texture(uWide, (p + uLand.yz + 6.0) / uLand.w); m.soil = m.soil * s + c.r * (1.0 - s); m.wet = m.wet * s + c.g * (1.0 - s); m.sun = m.sun * s + c.b * (1.0 - s); m.snow = m.snow * s + c.a * 1.5 * (1.0 - s); m.gravel *= s; m.sand *= s; m.open = mix(1.0, m.open, s); }
  return m;
}
int grows(Matter o, vec2 p, float fine) {
  vec2 pj = p + (fine < 0.2 ? 0.26 * vec2(noise(p / 0.23, SEED + 461), noise(p / 0.23 + 4.0, SEED + 462)) : vec2(0)); int i = int(floor(pj.x / 0.31)), j = int(floor(pj.y / 0.31)); float r1 = rnd(i, j, SEED + 237) - 0.5, r2 = rnd(i, j, SEED + 238) - 0.5, e = 0.06 * noise(p / 6.1, SEED + 231) + 0.16 * noise(p / 15.0, SEED + 456); if (fine < 1.0) e += 0.06 * noise(p / 1.6, SEED + 232); if (fine < 0.25) e += 0.07 * noise(p / 0.43, SEED + 233);
#if STRUCKW
  return DUST;
#endif
  float wt = o.wet + e + 0.3 * r1;
#if LIFE < 2
  return LIFE == 1 && o.wet + 1.6 * e + 0.1 * r1 > 0.5 ? MAT : SOIL;
#endif
#if SANDW
  if (wt < 0.33) return SOIL;
#endif
  if (o.soil < 0.035 + 0.1 * e) return SOIL; if (wt > 0.93) return REED; if (wt > 0.74) return SEDGE;
  if (wt < 0.55 && o.soil + e * 0.9 + 0.07 * noise(p / 17.0, SEED + 234) + 0.26 * r2 < 0.2) return HEATH; return wt > 0.36 ? GRASS : DRY;
}
int topOf(Matter o, vec2 p, float cut, float steep, float fine, float loose, float over) {
  if (loose > 0.03) return SOIL;
#if STRUCKW
  return o.soil + 0.12 * noise(p / 0.9, SEED + 235) > 0.16 ? DUST : SCREE;
#endif
#if FROZENW
  if (steep > 1.1 && o.stuff != 1) { if (o.stuff == 2) return ICE; for (int n = 0; n < 4; n += 1) { vec2 q = p + vec2(n > 1 ? 0.0 : n == 1 ? 1.6 : -1.6, n < 2 ? 0.0 : n == 2 ? 1.6 : -1.6) + uLand.x + 0.5; if (int(texelFetch(uCols, clamp(ivec2(floor(q)), ivec2(0), ivec2(int(2.0 * uLand.x) - 1)), 0).a * 3.0 + 0.5) == 1) return ICE; } }
#endif
#if STUFF1 > 0
  if (o.stuff > 0 && !(FROZENW == 1 && o.stuff == 1 && o.snow > 0.3)) return o.stuff == 1 ? STUFF1 : STUFF2;
#endif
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
/** Round stones side by side, each its own tone, light above and dark below, dark between them. */
float dots(vec2 p, int no) { vec2 f = floor(p); float a = 9.0, b = 9.0, up = 0.0; uint id = 0u; for (int n = 0; n < 9; n += 1) { vec2 q = f + vec2(n % 3 - 1, n / 3 - 1); uint h = hash(int(q.x), int(q.y), no); vec2 o = q + vec2(h & 1023u, (h >> 10) & 1023u) / 1023.0 - p; float d = dot(o, o); if (d < a) { b = a; a = d; id = h; up = o.y; } else if (d < b) b = d; } return b - a < 0.07 ? -0.6 : (float((id >> 20) & 255u) / 255.0 - 0.45) * 0.7 - up * 0.9; }
/** In a bank of gravel: the hollows its fallen stones have left. */
float holes(vec2 p) { vec2 f = floor(p / 0.34); for (int n = 0; n < 9; n += 1) { vec2 q = f + vec2(n % 3 - 1, n / 3 - 1); uint h = hash(int(q.x), int(q.y), SEED + 531); if ((h & 255u) > 60u) continue; float r = 0.035 + 0.085 * float((h >> 8) & 255u) / 255.0 * float((h >> 16) & 255u) / 255.0; vec2 o = (q + vec2((h >> 12) & 1023u, (h >> 22) & 1023u) / 1023.0) * 0.34 - p; if (o.x * o.x + o.y * o.y * 1.7 < r * r) return o.y < r * 0.35 ? -2.2 : 0.9; } return 0.0; }
/** Each ground's own grain, -1 to 1: by it alone one can be told from the others, in grey. */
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
/** A noise and its slope: what is rough is lit as what it is, one side of every lump in the sun and the other not. */
vec3 bumps(vec2 p, int s) { ${W.count ? 'SUMS_ += 1.0;' : ''}
  vec2 f = floor(p), u = p - f; int i = int(f.x), j = int(f.y); vec2 q = u * u * u * (u * (u * 6.0 - 15.0) + 10.0), dq = 30.0 * u * u * (u * (u - 2.0) + 1.0);
  vec2 ga = WAYS[hash(i, j, s) & 15u], gb = WAYS[hash(i + 1, j, s) & 15u], gc = WAYS[hash(i, j + 1, s) & 15u], gd = WAYS[hash(i + 1, j + 1, s) & 15u]; float a = dot(ga, u), b = dot(gb, u - vec2(1, 0)), c = dot(gc, u - vec2(0, 1)), d = dot(gd, u - vec2(1, 1));
  return 1.5 * vec3(mix(mix(a, b, q.x), mix(c, d, q.x), q.y), mix(mix(ga, gb, q.x), mix(gc, gd, q.x), q.y) + dq * vec2(mix(b - a, d - c, q.y), mix(c - a, d - b, q.x)));
}
/** The breaks of a face of rock: beds of many sizes, none as thick as the last, each broken along its own cracks into blocks that lean a little this way or that. Gives how the light falls on it (across, up), and how dark its gaps are. */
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
const vec3 INKS[18] = vec3[18](${inksOf(W).map(v3).join()});
const float UNDER[18] = float[18](1.0, 0.88, 0.84, 1.0, 1.0, 0.84, 0.94, 0.84, 0.74, 0.7, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0);
/** Which of the plates a place is on (its own number), how far it is to the crack beside it (in its own width), and where on it. */
vec4 plate(vec2 p, int no) { vec2 f = floor(p); float a = 9.0, b = 9.0; uint id = 0u; vec2 o1 = vec2(0); for (int n = 0; n < 9; n += 1) { vec2 q = f + vec2(n % 3 - 1, n / 3 - 1); uint h = hash(int(q.x), int(q.y), no); vec2 o = q + vec2(h & 1023u, (h >> 10) & 1023u) / 1023.0 - p; float d = max(abs(o.x) + 0.35 * abs(o.y), abs(o.y) + 0.35 * abs(o.x)); if (d < a) { b = a; a = d; id = h; o1 = o; } else if (d < b) b = d; } return vec4(float((id >> 8) & 1023u) / 1023.0, b - a, o1); }
/** The heat that looks out of cooling lava: where its skin is torn, and wholly where it still runs. */
vec3 glowing(vec2 p, float heat, float px) {
  if (heat < 0.1) return vec3(0); vec2 q = vec2(dot(p, AXIS), dot(p, vec2(-AXIS.y, AXIS.x))); float run = smooth1((heat - 0.80) / 0.2), l = 0.0;
  /* Cooled: its crust broke into plates of three sizes; the cracks between them are dark but where the crust has lately been torn apart, and there one sees down into it. */
  float torn = smooth1((noise(p / 13.0, SEED + 953) + 0.45 * noise(p / 4.3, SEED + 954) + 1.5 * heat - 0.86) / 0.45); if (torn > 0.0 && run < 1.0) { vec2 w = 0.22 * vec2(noise(p / 0.9, SEED + 951), noise(p / 0.9 + 5.0, SEED + 952)); for (int m = 0; m < 3; m += 1) { float size = m == 0 ? 4.6 : m == 1 ? 1.5 : 0.45, k = told(size * 0.8, px); if (k <= 0.0) { l = max(l, torn * 0.10); continue; } vec4 a = plate((p + w) / size, SEED + 957 + m); l = max(l, k * torn * (m == 0 ? 1.0 : m == 1 ? 0.85 : 0.5) * (1.0 - smooth1(a.y / (0.05 + 0.16 * torn * heat)))); } }
  /* Running: one stream with a skin on it, pushed into folds across its way, that tears along its middle and against its banks; rafts of older crust go down with it. */
  if (run > 0.0) { vec2 g = vec2(q.x - uTime * 0.35, q.y); vec4 raft = plate(g / vec2(9.0, 5.0), SEED + 959); g += 1.5 * vec2(noise(g / 6.5, SEED + 955), noise(g / 6.5 + 7.0, SEED + 960)) + 0.35 * vec2(noise(g / 1.7, SEED + 963), noise(g / 1.7 + 3.0, SEED + 964));
    /* (Its skin is no one cloth: it is torn into pieces, each pushed together its own way, thick here and just new there; between two of them one sees the heat.) */
    vec4 piece = plate(g / vec2(5.2, 3.1), SEED + 965); float turn = (piece.x - 0.5) * 2.1, own = fract(piece.x * 13.7), cu = cos(turn), su = sin(turn); vec2 h = vec2(g.x * cu - g.y * su, g.x * su + g.y * cu) + piece.x * 31.0; float gap = 0.75 + 1.5 * fract(piece.x * 5.3), fold = abs(noise(vec2(h.x / gap + 0.7 * noise(h / 2.6, SEED + 966), h.y / (3.5 * gap)), SEED + 956)) + 0.35 * abs(noise(vec2(h.x / gap * 2.9, h.y / 1.9), SEED + 958)) * told(0.4, px);
    float skin = smooth1((fold - 0.02) / (0.10 + 0.20 * own)), r = 0.95 - (0.50 + 0.32 * own) * skin, tear = (1.0 - smooth1(piece.y / (0.05 + 0.13 * own))) * smooth1((fract(piece.x * 9.1) - 0.3) / 0.2); r = max(r, 1.05 * tear); r *= 0.86 + 0.28 * noise(g / 11.0, SEED + 967);
    if (raft.x < 0.33) r = mix(max(r, 0.9 * (1.0 - smooth1((raft.y - 0.02) / 0.08))), 0.06, smooth1((raft.y - 0.10) / 0.06)); l = mix(l, r, run); }
  l = floor(clamp(l, 0.0, 1.2) * 7.0 + 0.5) / 7.0; return vec3(1.0, 0.36, 0.07) * l + vec3(0.12, 0.30, 0.10) * max(0.0, l - 0.6);
}
/** The ground's colour in its light. over: how high over the water beside it (2 and more: none there). */
/** THE MEADOW'S OWN WILDNESS (lists.cjs, said again): x how rank it stands (a damp or a rich spot stands high, a dry hump and where the last floods ran short), y how many herbs stand in it, z which of them. */
vec3 wild(vec2 p, float wet) { float w = noise(p / 19.0, SEED + 451) + 0.55 * noise(p / 6.3, SEED + 452); return vec3(smooth1(0.5 + 0.85 * w + (wet - 0.55) * 1.1), smooth1((noise(p / 11.0, SEED + 453) + 0.45 * noise(p / 3.1, SEED + 454) - 0.02) / 0.42), 0.5 + 1.1 * noise(p / 37.0, SEED + 455)); }
const vec3 BLOOM[4] = vec3[4](vec3(0.93, 0.80, 0.24), vec3(0.92, 0.91, 0.84), vec3(0.66, 0.42, 0.66), vec3(0.80, 0.36, 0.30));
int bloomOf(float which, float own) { return int(clamp(floor((which + 0.35 * (own - 0.5)) * 4.0), 0.0, 3.0)); }
struct Skin { vec3 ink; vec2 n; float s, heat, open; int on; };
/** What lies there and how it is turned and toned: all that does not ask where the sun or the eye is, so it can be worked out once for a place and kept (card.cjs, bake). */
Skin skinOf(vec2 p, float z, vec2 n, float cut, float over, float px, float dampDug, float loose) {
  int on;
  float nz = sqrt(max(0.02, 1.0 - dot(n, n))), steep = length(n) / nz; Matter m = matterAt(p); on = topOf(m, p, cut, steep, px, loose, over);
  bool green = on >= GRASS && on <= REED; vec3 mean = vec3(0); float across = abs(n.x) > abs(n.y) ? p.y : p.x, hollow = 0.0; vec3 lichen = vec3(0); float grown_ = 0.0;
  // WHAT GROWS, from farther off: the mean of the kinds that stand there mixed.
  float whole = green ? smooth1((px - 0.10) / 0.22) : 0.0;
  if (whole > 0.0) { float e = 0.06 * noise(p / 6.1, SEED + 231) + 0.16 * noise(p / 15.0, SEED + 456), wt = m.wet + e, so = m.soil + e * 0.9 + 0.07 * noise(p / 17.0, SEED + 234), reed = clamp((wt - 0.93) / 0.3 + 0.5, 0.0, 1.0), sedge = clamp((wt - 0.74) / 0.3 + 0.5, 0.0, 1.0) - reed, dry = 1.0 - clamp((wt - 0.36) / 0.3 + 0.5, 0.0, 1.0), heath = clamp((0.2 - so) / 0.26 + 0.5, 0.0, 1.0) * (1.0 - clamp((wt - 0.55) / 0.3 + 0.5, 0.0, 1.0)), t = clamp((m.wet - 0.3) * 1.6, 0.0, 1.0);
    vec3 grass = INKS[GRASS] * UNDER[GRASS] * vec3(1.12 - 0.2 * t, 1.0, 0.92 + 0.12 * t); mean = mix(mix(grass, INKS[DRY] * UNDER[DRY], dry), INKS[HEATH] * UNDER[HEATH], heath); mean = mix(mean, INKS[SEDGE] * UNDER[SEDGE], sedge); mean = mix(mean, INKS[REED] * UNDER[REED], reed); vec3 wi = wild(p, m.wet); mean *= mix(vec3(1.24, 1.08, 0.96), vec3(0.70, 0.84, 0.78), wi.x) * mix(vec3(1), vec3(0.84, 0.95, 1.06), dry); mean = mix(mean, BLOOM[bloomOf(wi.z, 0.5)] * 0.85, 0.22 * wi.y * (1.0 - reed) * (1.0 - 0.6 * dry)); hollow += 0.10 * (0.5 - wi.x) * -1.0; }
  // ITS SHAPE where the mesh is too coarse for it: tufts with gaps between them, stones, broken beds. It is lit like any other shape.
  vec2 dent = vec2(0); float k0;
  if (green) { k0 = told(0.55, px); if (k0 > 0.0) { vec3 b = bumps(p / 0.55, SEED + 561); dent += b.yz * 0.40 * k0; hollow += k0 * smooth1((-b.x - 0.05) / 0.4) * 0.34; b = bumps(p / 0.21, SEED + 560); k0 = told(0.21, px); dent += b.yz * 0.3 * k0; } k0 = told(2.3, px); if (k0 > 0.0) { vec3 b = bumps(p / 2.3, SEED + 562); dent += b.yz * 0.09 * k0; hollow += k0 * smooth1((-b.x - 0.2) / 0.4) * 0.14; } k0 = told(9.0, px); if (k0 > 0.0) { vec3 b = bumps(p / 9.0, SEED + 563); dent += b.yz * 0.07 * k0; }
    /* (A steep slope creeps, and its turf goes down it in steps, a hand high each.) */
    float st = smooth1((steep - 0.42) / 0.3) * share(p); k0 = told(1.5, px) * st; if (k0 > 0.0) { vec2 dn = n / max(1e-3, length(n)); float al = dot(p, vec2(-dn.y, dn.x)); vec3 b = bumps(vec2(al / 11.0, z / 0.85 + 0.6 * noise(vec2(al / 5.0, z / 3.0), SEED + 986)), SEED + 987); dent += dn * b.z * 0.20 * k0; hollow += k0 * smooth1((-b.x - 0.1) / 0.4) * 0.16; }
    float sh = share(p); if (sh < 1.0) { vec2 dn = steep > 0.03 ? n / max(1e-3, length(n)) : vec2(1, 0), ac = vec2(-dn.y, dn.x); float al = dot(p, ac), far_ = smooth1((steep - 0.08) / 0.2); dent += ac * (bumps(vec2(al / 46.0 + 0.5 * noise(p / 160.0, SEED + 988), z / 90.0), SEED + 575).y * 0.30 + bumps(vec2(al / 17.0, z / 40.0), SEED + 576).y * 0.18 * told(17.0, px)) * far_ * (1.0 - sh); /* (Water has made them: they go down the slope, not across it.) */ float wood = float(LIFE == 3) * (1.0 - sh) * smooth1((noise(p / 160.0, SEED + 577) + 0.7 * noise(p / 47.0, SEED + 578) + (m.wet - 0.5) * 1.6 - 0.22) / 0.12); if (wood > 0.0) { vec3 b = bumps(p / 7.5, SEED + 579) * told(7.5, px); dent += b.yz * 0.6 * wood; hollow += 0.3 * wood * smooth1((-b.x) / 0.4); mean = mix(mean, vec3(0.25, 0.35, 0.16), wood); } }
    float w = uWind * noise(vec2(dot(p, vec2(0.8, 0.6)) / 11.0 - uTime * 0.42, dot(p, vec2(-0.6, 0.8)) / 26.0), 78); dent += vec2(0.8, 0.6) * w * 0.16 * smooth1((px - 0.03) / 0.1); }
  else if (on == SCREE || on == GRAVEL) { float a = on == SCREE ? 1.0 : 0.45; k0 = told(1.9, px); if (k0 > 0.0) { vec3 b = bumps(p / 1.9, SEED + 564); dent += b.yz * 0.2 * k0 * a; hollow += a * k0 * smooth1((-b.x - 0.2) / 0.4) * 0.16; } k0 = told(6.5, px); if (k0 > 0.0) dent += bumps(p / 6.5, SEED + 565).yz * 0.07 * k0 * a; if (on == SCREE && steep > 0.05) { vec2 dn = n / max(1e-3, length(n)); hollow += 0.22 * told(1.2, px) * noise(vec2(dot(p, vec2(-dn.y, dn.x)) / 1.6, dot(p, dn) / 21.0), SEED + 574); } } /* (It lies in the runs it came down in.) */
  else if (on == LAVA || on == GLOW) { float a = on == GLOW ? 1.0 - 0.9 * smooth1((m.snow - 0.80) / 0.2) : 1.0; vec2 w = 0.22 * vec2(noise(p / 0.9, SEED + 951), noise(p / 0.9 + 5.0, SEED + 952)); for (int mm = 0; mm < 2; mm += 1) { float size = mm == 0 ? 4.6 : 1.5; k0 = told(size * 0.8, px); if (k0 <= 0.0) continue; vec4 pl = plate((p + w) / size, SEED + 957 + mm); dent += k0 * a * 0.55 * (vec2(pl.x, fract(pl.x * 17.3)) - 0.5); hollow += k0 * a * (0.42 * (1.0 - smooth1(pl.y / 0.07)) + 0.16 * (fract(pl.x * 7.7) - 0.5)); } k0 = told(0.8, px); if (k0 > 0.0) { vec3 b = bumps(p / 0.8, SEED + 961); dent += b.yz * 0.55 * k0 * a; hollow += a * k0 * smooth1((-b.x - 0.1) / 0.4) * 0.35; } k0 = told(0.25, px); if (k0 > 0.0) dent += bumps(p / 0.25, SEED + 962).yz * 0.4 * k0 * a; k0 = told(4.5, px); if (k0 > 0.0) { vec3 b = bumps(p / 4.5, SEED + 963); dent += b.yz * 0.3 * k0 * a; hollow += a * k0 * smooth1((-b.x - 0.2) / 0.4) * 0.2; } }
  else if (on == ICE) { k0 = told(1.1, px); if (k0 > 0.0) dent += bumps(p / vec2(1.6, 0.9), SEED + 964).yz * 0.16 * k0; k0 = told(5.0, px); if (k0 > 0.0) dent += bumps(p / 5.0, SEED + 965).yz * 0.16 * k0; k0 = told(23.0, px); if (k0 > 0.0) dent += bumps(p / 23.0, SEED + 966).yz * 0.10 * k0; }
  else if (on == SNOW) { k0 = told(0.7, px); if (k0 > 0.0) dent += bumps(vec2(p.x * 0.8 + p.y * 0.6, (p.y * 0.8 - p.x * 0.6) * 0.3) / 0.5, SEED + 967).yz * 0.10 * k0; k0 = told(3.4, px); if (k0 > 0.0) dent += bumps(vec2(p.x * 0.8 + p.y * 0.6, (p.y * 0.8 - p.x * 0.6) * 0.4) / 3.4, SEED + 968).yz * 0.12 * k0; }
  else if (on == DUST) { for (int mm = 0; mm < 5; mm += 1) { float net = mm == 0 ? 9.0 : mm == 1 ? 3.6 : mm == 2 ? 1.4 : mm == 3 ? 0.5 : 0.18; if (mm < 2 && px < net * 0.03) continue; k0 = told(net * 0.4, px); if (k0 <= 0.0) continue; vec2 f = floor(p / net); for (int q = 0; q < 9; q += 1) { vec2 c = f + vec2(q % 3 - 1, q / 3 - 1); int ci = int(c.x), cj = int(c.y); float h = rnd(ci, cj, SEED + 901 + mm); if (h > 0.8) continue; float rr = net * (0.12 + 0.3 * rnd(ci, cj, SEED + 911 + mm)); vec2 o = p - (c + vec2(rnd(ci, cj, SEED + 921 + mm), rnd(ci, cj, SEED + 931 + mm))) * net; float t = length(o) / rr; if (t < 1.6) { float f2 = 0.2 + 0.8 * h * h * 1.56; dent += (o / max(1e-3, length(o))) * k0 * f2 * (t < 1.0 ? 0.85 * t : -0.35 * smooth1((1.6 - t) / 0.6)); } } }
    k0 = told(0.35, px); if (k0 > 0.0) dent += bumps(p / 0.35, SEED + 969).yz * 0.12 * k0; k0 = told(6.0, px); if (k0 > 0.0) dent += bumps(p / 6.0, SEED + 970).yz * 0.06 * k0; }
  else if (on == MAT) { k0 = told(0.35, px); if (k0 > 0.0) { vec3 b = bumps(p / 0.35, SEED + 971); dent += b.yz * 0.24 * k0; hollow += k0 * smooth1((-b.x - 0.1) / 0.3) * 0.12; } k0 = told(0.11, px); if (k0 > 0.0) dent += bumps(p / 0.11, SEED + 972).yz * 0.2 * k0; }
  else if (on == SOIL && LIFE < 2) { k0 = told(1.6, px); if (k0 > 0.0) dent += bumps(p / 1.6, SEED + 973).yz * 0.16 * k0; k0 = told(0.4, px); if (k0 > 0.0) dent += bumps(p / 0.4, SEED + 974).yz * 0.14 * k0; }
  else if (on == SAND) { k0 = told(0.3, px); if (k0 > 0.0) dent += bumps(vec2(p.x * 0.6 + p.y * 0.8, (p.y * 0.6 - p.x * 0.8) * 0.28) / 0.13 + 0.7 * noise(p / 0.9, SEED + 566), SEED + 567).yz.xx * vec2(0.6, 0.8) * 0.13 * k0; }
  else if (on == ROCK) { vec3 b = breaks(across, z, px); vec2 out_ = steep > 0.05 ? n / max(1e-3, length(n)) : vec2(0); float much = smooth1((steep - 0.25) / 0.5); vec2 al = vec2(-out_.y, out_.x); n += (al * b.x * 0.55 - out_ * b.y * 0.34) * much; hollow += b.z * 0.55 * much; k0 = told(1.3, px); if (k0 > 0.0) dent += bumps(p / 1.3, SEED + 568).yz * 0.25 * k0 * (1.0 - much);
    // (Water runs down it in streaks, dark; lichen likes the light and dry of it, moss the wet and the shade.)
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
  if (on == SOIL && cut > 0.05 && cut < 0.75 && loose < 0.03 && m.soil > 0.2) { float a = across / 0.17 + 0.9 * noise(vec2(across / 0.4, z / 0.23), SEED + 583), i = floor(a), k = told(0.05, px); if (k > 0.0 && rnd(int(i), 3, SEED + 584) > 0.35 && cut < 0.12 + 0.6 * rnd(int(i), 4, SEED + 585) && abs(a - i - 0.5) < 0.07) ink = mix(ink, vec3(0.56, 0.46, 0.33), k); } /* (Roots, hanging out of it.) */
  return Skin(ink, n, s, m.snow, m.open, on);
}
/** ...and the light on it. */
vec3 litSkin(Skin k, vec2 p, vec3 r, float px, bool things) {
  vec2 n = k.n; float nz = sqrt(max(0.02, 1.0 - dot(n, n))), nl = max(0.0, dot(vec3(n, nz), uSun)), lit = 0.0; if (nl > 0.0) { lit = farLit(p, 0.0); if (things && lit > 0.0) lit *= nearLit(r + vec3(0, 0, 0.01), nl); }
#if STRUCKW
  { vec3 v = normalize(r); float nv = max(0.05, -dot(v, vec3(n, nz))); nl = mix(nl, 1.1 * nl / (nl + nv), 0.45) * (1.0 + 0.35 * smooth1((dot(v, -uSun) - 0.80) / 0.2)); } /* (Broken dust sends light back the way it came: round one's own shadow it is brightest, and it does not darken toward its edge.) */
#endif
  vec3 hot = vec3(0);
#if LAVAW
  if (k.on == GLOW) hot = glowing(p, k.heat, px);
#endif
  bool green = k.on >= GRASS && k.on <= REED;
  return hot + inked(k.ink, nl * lit * 1.22, (0.55 + 0.45 * nz) * mix(0.55, 1.0, k.open), k.s, k.on == SAND || k.on == DUST || k.on == SNOW || k.on == SOIL || (green && px < 0.03) ? 24.0 : 5.0, bounced(p, nz, 1.0 - k.open));
}
vec3 groundInk(vec2 p, float z, vec2 n, float cut, float over, float px, float dampDug, float loose, vec3 r, bool things, out int on) { Skin k = skinOf(p, z, n, cut, over, px, dampDug, loose); on = k.on; return litSkin(k, p, r, px, things); }
`;

const groundV = `
uniform vec3 uTile; /* its corner from the eye */ uniform vec4 uAt; /* its corner in the world, its step, its reach (0: it never goes over) */ uniform float uOver;
layout(location=0) in vec2 aZ; layout(location=1) in vec4 aN; layout(location=2) in vec4 aC; layout(location=3) in vec2 aD;
out vec3 vR; out vec2 vP; out vec2 vN; out vec4 vC; out vec2 vD; out float vGrow;
void main() {
  vec2 g = vec2(gl_VertexID % 33, gl_VertexID / 33) * uAt.z; vec3 r = vec3(uTile.xy + g, 0.0); float d = sqrt(dot(r.xy, r.xy) + uOver * uOver), m = clamp((d / uAt.w - 0.66) / 0.30, 0.0, 1.0);
  r.z = mix(aZ.x, aZ.y, m) - uEye.z; vN = mix(aN.xy, aN.zw, m); vC = vec4(mix(aC.x, aC.y, m) * 8.0, aC.z * 4.0 - 2.0, 0, 0); vD = aD;
  vGrow = aC.w * 2.0 * smooth1((d - 22.0) / 45.0); r.z += vGrow * 0.55 * (1.0 - 0.8 * smooth1((length(r) - 900.0) / 1200.0)); /* (From afar the meadow's body is the ground's own shape: the blades that are left stand in it.) */
  vR = r; vP = uAt.xy + g; gl_Position = place(r);
}`;
const groundF = `
in vec3 vR; in vec2 vP; in vec2 vN; in vec4 vC; in vec2 vD; in float vGrow; layout(location=0) out vec4 oC;
void main() {
  float d = length(vR); int on; vec3 c = groundInk(vP, vR.z + uEye.z, vN, vC.x, vC.y, d / uLens.w * 1.3, vD.x, vD.y * 0.25, vR, true, on);
  if (uMode == 1) c = LEVEL[levelOf(d, rnd(int(floor(vP.x / (d * 0.01 + 0.02))), int(floor(vP.y / (d * 0.01 + 0.02))), 5))] * (0.45 + 0.55 * dot(c, vec3(0.4, 0.5, 0.1)) / 0.4);
  else if (uMode == 2) { oC = vec4(1.0, d, float(on), 1); return; } else c = hazed(c, d, vR.xy);
  oC = vec4(c, 1);
}`;
/** THE GROUND, KEPT: a square's own look is worked out once and laid by, as it is seen from the near end of its stretch (`uEnd` 0) and from the far end (1). Between the two the picture goes over as the square's shape does; and one square's far end is the next
 *  coarser one's near end, so there is no line where they meet. */
const bakeV = `
uniform vec4 uAt; uniform float uEnd, uSide;
layout(location=0) in vec2 aZ; layout(location=1) in vec4 aN; layout(location=2) in vec4 aC; layout(location=3) in vec2 aD; out vec2 vP; out vec2 vN; out vec4 vC; out vec2 vD; out float vZ;
void main() { vec2 g = vec2(gl_VertexID % 33, gl_VertexID / 33); vP = uAt.xy + g * uAt.z; vN = mix(aN.xy, aN.zw, uEnd); vC = vec4(mix(aC.x, aC.y, uEnd) * 8.0, aC.z * 4.0 - 2.0, 0, 0); vD = aD; vZ = mix(aZ.x, aZ.y, uEnd); gl_Position = vec4(g / 16.0 - 1.0, 0, 1); }`;
const bakeF = `
in vec2 vP; in vec2 vN; in vec4 vC; in vec2 vD; in float vZ; uniform float uPx; layout(location=0) out vec4 oC; layout(location=1) out vec4 oW;
void main() { Skin k = skinOf(vP, vZ, vN, vC.x, vC.y, uPx, vD.x, vD.y * 0.25); oC = vec4(k.ink, k.s * 0.2 + 0.5); oW = vec4(k.n * 0.5 + 0.5, (float(k.on) + 0.5) / 32.0, k.open); }`;
const keptV = groundV.replace('out float vGrow;', 'out float vGrow; out vec3 vG;').replace('vR = r; vP = uAt.xy + g;', 'vG = vec3(g / (uAt.z * 32.0), m); vR = r; vP = uAt.xy + g;');
const keptF = `
in vec3 vR; in vec2 vP; in vec2 vN; in vec4 vC; in vec2 vD; in float vGrow; in vec3 vG; layout(location=0) out vec4 oC; uniform highp sampler2DArray uInk, uWay; uniform float uLayer, uSide;
void main() {
  float d = length(vR), px = d / uLens.w * 1.3; vec2 at = vG.xy; vec4 a = mix(texture(uInk, vec3(at, uLayer)), texture(uInk, vec3(at, uLayer + 1.0)), vG.z), w = mix(texture(uWay, vec3(at, uLayer)), texture(uWay, vec3(at, uLayer + 1.0)), vG.z);
  Skin k = Skin(a.rgb, w.xy * 2.0 - 1.0, (a.a - 0.5) * 5.0, 0.0, w.a, int(texelFetch(uWay, ivec3(clamp(at * uSide, vec2(0), vec2(uSide - 1.0)), int(uLayer + (vG.z > 0.5 ? 1.0 : 0.0))), 0).b * 32.0));
#if LAVAW
  if (k.on == GLOW) k.heat = matterAt(vP).snow;
#endif
  if (uWind > 0.0 && k.on >= GRASS && k.on <= REED && px > 0.03) k.n -= vec2(0.8, 0.6) * uWind * noise(vec2(dot(vP, vec2(0.8, 0.6)) / 11.0 - uTime * 0.42, dot(vP, vec2(-0.6, 0.8)) / 26.0), 78) * 0.13 * smooth1((px - 0.03) / 0.1);
  k.n *= min(1.0, 0.98 / max(1e-3, length(k.n))); vec3 c = litSkin(k, vP, vR, px, true);
  if (uMode == 1) c = LEVEL[levelOf(d, rnd(int(floor(vP.x / (d * 0.01 + 0.02))), int(floor(vP.y / (d * 0.01 + 0.02))), 5))] * (0.45 + 0.55 * dot(c, vec3(0.4, 0.5, 0.1)) / 0.4);
  else if (uMode == 2) { oC = vec4(1.0, d, float(k.on), 1); return; } else c = hazed(c, d, vR.xy);
  oC = vec4(c, 1);
}`;
const plainF = `#version 300 es
precision mediump float; void main() { }`;

/** A stone's net, near by: a ball of 20 faces, of 80, of 320; where its corners truly lie is told by its history (`shape`), which each net only asks more finely. */
const ball = (() => {
  const g = (1 + Math.sqrt(5)) / 2, gl = Math.sqrt(1 + g * g), V = [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]].map((v) => v.map((c) => c / gl)), F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  const mids = new Map(), mid = (a, b) => { const k = a < b ? a * 999 + b : b * 999 + a; if (!mids.has(k)) { const v = [0, 1, 2].map((c) => (V[a][c] + V[b][c]) / 2), l = Math.hypot(...v); V.push(v.map((c) => c / l)); mids.set(k, V.length - 1); } return mids.get(k); }, cut = (L) => L.flatMap(([a, b, c]) => { const x = mid(a, b), y = mid(b, c), z = mid(c, a); return [[a, x, z], [b, y, x], [c, z, y], [x, y, z]]; });
  const F80 = cut(F), F320 = cut(F80); return { corners: Float32Array.from(V.flat()), few: Uint16Array.from(F.flat()), many: Uint16Array.from(F80.flat()), most: Uint16Array.from(F320.flat()) };
})();
const STONES = `
uniform vec3 uTile; uniform float uTell; /* how small a thing is still told, by the page's rung (1: all) */ uniform vec2 uSpan; /* which it draws: from so many cells wide to so many */
layout(location=1) in vec4 aS; layout(location=2) in vec4 aH; /* place and width; number, lean, and how high it lies over the water beside it */
struct Stone { vec3 r; float over, size, own, cells, round; int h; vec2 n; };
Stone stoneOf() { Stone s; s.r = vec3(uTile.xy + aS.xy, aS.z - uEye.z); s.round = aS.w < 0.0 ? 1.0 : 0.0; s.size = abs(aS.w); s.h = int(aH.x); s.n = aH.yz; s.over = aH.w; s.own = float((s.h >> 16) & 255) / 255.0; s.cells = s.size * uLens.w / uCell / max(0.3, length(s.r)); return s; }
/** Each grows in at its own moment, by its own number, over a third of its way. */
float come(Stone s) { return smooth1((s.cells * uTell - 0.62 - 0.42 * fract(s.own * 7.31)) / 0.55); }
`;
const stoneV = `
layout(location=0) in vec3 aV; flat out float vRound, vOwn; out vec3 vR; out vec3 vNo; out vec3 vL; out vec2 vP; flat out float vBase; flat out int vH; out float vOver; uniform vec2 uAt2;
/** What became of a stone. It broke out of its bed, so two of its faces lie flat, one over the other; along the cracks that crossed the bed, so its sides stand steep; corners were knocked off it on the way. Then it lay sharp in the scree, or the river
 *  rolled it until all of that had run together into one round thing. keen: how much of it is left. How far its skin lies from its middle, the way v. */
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
  vNo = vec3(aV.x * cu - aV.y * su, aV.x * su + aV.y * cu, aV.z / flat_); vL = l; vR = r; vRound = s.round; vH = h; vOwn = fract(s.own * 3.77 + spin); vBase = s.r.z; vOver = s.over + r.z - s.r.z; vP = uAt2 + aS.xy + X; gl_Position = place(r);
}`;
/** What a stone's face shows, near or far: one light for both. */
const STONEINK = `
/** How wet it is: all of it under the water; over it up to where the water stood, its foot longer than its top, for it dries from above; and each stone in its own time. */
float wetOf(float over, float o, float up) { return over > 1.9 ? 0.0 : smooth1((0.05 + 0.10 * o - over - 0.05 * up) / 0.05); }
/** A height laid on a face, as the way it turns the face (its slopes are read from cell to cell). */
vec3 raised(vec3 n, vec3 r, float up) { vec3 a = dFdx(r), b = dFdy(r), x = cross(b, n), y = cross(n, a); float d = dot(a, x); vec3 g = sign(d) * (dFdx(up) * x + dFdy(up) * y); return normalize(abs(d) * n - g); }
/** How much moss lies there (0: none told). */
float mossOf(vec3 n, float round, vec2 p, vec3 r, float hollow, out float lichen) {
  lichen = 0.0;
#if LIFE > 1
  Matter m = matterAt(p); float old = round > 0.5 ? smooth1((m.soil - 0.05) / 0.1) : 1.0, px = length(r) / uLens.w * 1.3; if (old <= 0.0) return 0.0; vec2 at_ = vec2(p.x + p.y * 0.55, r.z + uEye.z + p.y * 0.35);
  float a = 0.75 * noise(at_ / 0.47, SEED + 581) + 0.4 * noise(at_ / 0.13, SEED + 586) * told(0.13, px); lichen = old * 0.55 * (1.0 - smooth1((m.wet - 0.3) / 0.3)) * told(0.12, px) * smooth1((noise(at_ / 0.085, SEED + 582) - 0.3) / 0.12);
  /* (It keeps to where water stays: the top, the side the sun does not reach, the cracks and hollows; and grows out from there.) */
  return old * smooth1((m.wet - 0.36) / 0.3) * smooth1((a + n.z * 0.8 - dot(n.xy, uSun.xy) * 0.55 + hollow * 0.9 - 0.42) / 0.38);
#else
  return 0.0;
#endif
}
vec3 stoneInk(vec3 n, float o, float round, vec2 p, vec3 r, float up, float wetTo, float hollow) {
  float lichen, moss = wetTo <= 0.0 ? mossOf(n, round, p, r, hollow, lichen) : 0.0, px = length(r) / uLens.w * 1.3; vec3 ink = INKS[round > 0.5 ? GRAVEL : SCREE] * (0.74 + 0.5 * o); if (o > 0.8) ink.r *= 1.08; if (o < 0.25) ink.b *= 1.08; if (wetTo > 0.0) lichen = 0.0;
  ink *= 1.0 - 0.5 * hollow; if (moss > 0.0) { vec2 at_ = vec2(p.x + p.y * 0.55, r.z + uEye.z + p.y * 0.35); float tuft = noise(at_ / 0.021, SEED + 587) * told(0.021, px); if (px < 0.02) n = raised(n, r, 0.022 * moss + 0.004 * tuft * moss); ink = mix(ink, mix(vec3(0.27, 0.38, 0.14), vec3(0.42, 0.50, 0.20), 0.5 + 0.5 * tuft), smooth1((moss - 0.12) / 0.3)); }
  ink = mix(ink, vec3(0.66, 0.65, 0.52), lichen); ink *= 1.0 - 0.45 * wetTo; float nl = max(0.0, dot(n, uSun));
  float lit = nl > 0.0 ? farLit(p, up) * nearLit(r + n * 0.012, nl) : 0.0; return inked(ink, nl * lit * 1.15, 0.45 + 0.55 * clamp(0.5 + n.z * 0.5, 0.0, 1.0), 0.0, 5.0, bounced(p, n.z, 0.3));
}`;
const stoneF = `
flat in float vRound, vOwn; flat in int vH; in vec3 vR; in vec3 vNo; in vec3 vL; in vec2 vP; flat in float vBase; in float vOver; layout(location=0) out vec4 oC;
void main() { vec3 f = normalize(cross(dFdx(vR), dFdy(vR))); if (dot(f, vR) > 0.0) f = -f; vec3 n = vRound > 0.5 ? normalize(vNo * 0.75 + f * 0.25) : f; float d = length(vR), px = d / uLens.w * 1.3, hollow = 0.0;
  /* A broken one shows its beds as fine lines round it, a crack or two that have not parted yet, and the rough of the break; a rolled one is smooth but for the scars of its last knocks. */
  float off = float(vH & 255); vec2 a = abs(f.z) > 0.7 ? vL.xy : vec2(vL.x + vL.y, vL.z); float up = 0.0, k = told(0.05, px);
  if (k > 0.0) up += k * (vRound > 0.5 ? 0.0012 : 0.005) * noise(a / 0.05 + off, 41); k = told(0.17, px); if (k > 0.0) up += k * (vRound > 0.5 ? 0.002 : 0.014) * noise(a / 0.17 + off, 42);
  if (vRound < 0.5) { k = told(0.035, px); if (k > 0.0) { float t = (vL.z + 0.18 * vL.x) / 0.085 + 0.5 * noise(a / 0.4 + off, 43), i = floor(t), e = t - i, some = step(0.45, rnd(int(i), vH, 44)); hollow += k * some * (1.0 - smooth1(abs(e - 0.5) / 0.12)) * 0.55; up -= k * some * 0.006 * (1.0 - smooth1(abs(e - 0.5) / 0.2)); }
    for (int m = 0; m < 2; m += 1) { float an = 6.28 * rnd(vH, m, 45), wd = abs(vL.x * cos(an) + vL.y * sin(an) + 0.35 * vL.z - (rnd(vH, m, 46) - 0.5) * 0.35 + 0.05 * noise(a / 0.11 + off, 47)), th = 0.006 + 0.35 * px; if (rnd(vH, m, 48) < 0.7 && wd < 3.0 * th) { float c = 1.0 - smooth1(wd / th / 1.6); hollow += c * told(0.06, px); up -= 0.01 * c; } } }
  if (px < 0.05 && up != 0.0) n = raised(n, vR, up); hollow = clamp(hollow, 0.0, 1.0);
  vec3 c = stoneInk(n, vOwn, vRound, vP, vR, vR.z - vBase, wetOf(vOver, vOwn, n.z), hollow); if (uMode == 1) c = LEVEL[levelOf(d, vOwn)] * (0.45 + 0.55 * c.g / 0.5); else if (uMode == 2) { oC = vec4(2.0, d, vOwn, 1); return; } else c = hazed(c, d, vR.xy); oC = vec4(c, 1); }`;
/** ...from farther off: the same stone as a disc toward the eye, its roundness worked out. (Two faces and not twenty.) */
const pebbleV = `
layout(location=0) in vec2 aQ; flat out float vRound, vOwn, vFlat; flat out int vH; out vec2 vQ; out vec3 vR; out vec2 vP; flat out float vOver; uniform vec2 uAt2;
void main() {
  Stone s = stoneOf(); float g = come(s); if (s.cells < uSpan.x || s.cells >= uSpan.y) g = 0.0; if (g <= 0.0) { gl_Position = vec4(0, 0, -9, 1); return; }
  float fl = 0.5 + 0.35 * float((s.h >> 8) & 255) / 255.0, wide = 0.86 + 0.14 * s.own, R = s.size * 0.5 * g * (s.round > 0.5 ? 1.0 : 0.92); vec3 to = uLight > 0.5 ? uSun : normalize(-s.r), side = normalize(vec3(-to.y, to.x, 0.0)), up = cross(to, side); float tall = sqrt(fl * fl * (1.0 - to.z * to.z) + to.z * to.z * wide * wide);
  vec3 r = s.r + vec3(0, 0, R * fl * 0.45) + side * aQ.x * R * wide + up * aQ.y * R * tall + (uLight > 0.5 ? vec3(0) : to * R * 0.6); vOver = s.over; vR = r; vQ = aQ; vRound = s.round; vOwn = fract(s.own * 3.77 + float(s.h & 255) / 255.0); vFlat = fl; vH = s.h; vP = uAt2 + aS.xy; gl_Position = place(r);
}`;
const pebbleS = `flat in float vRound; flat in int vH; in vec2 vQ; void main() { if (dot(vQ, vQ) > 1.0) discard; }`;
const pebbleF = `
flat in float vRound, vOwn, vFlat; flat in int vH; in vec2 vQ; in vec3 vR; in vec2 vP; flat in float vOver; layout(location=0) out vec4 oC;
void main() { float q = dot(vQ, vQ); if (vRound < 0.5) { vec2 a = abs(vQ); q = max(q * 0.92, a.x + a.y * 0.72 - 0.12 * float(vH & 3)); } if (q > 1.0) discard; vec3 to = normalize(-vR), side = normalize(vec3(-to.y, to.x, 0.0)), up = cross(to, side), n = side * vQ.x + up * vQ.y + to * sqrt(max(0.0, 1.0 - dot(vQ, vQ))); n.z /= vFlat;
  if (vRound < 0.5) n = floor(n * 1.6 + vec3(vH & 7, (vH >> 3) & 7, (vH >> 6) & 7) / 8.0) + 0.5; n = normalize(n); float d = length(vR);
  vec3 c = stoneInk(n, vOwn, vRound, vP, vR, 0.05, wetOf(vOver, vOwn, n.z), 0.0); if (uMode == 1) c = LEVEL[levelOf(d, vOwn)] * (0.45 + 0.55 * c.g / 0.5); else if (uMode == 2) { oC = vec4(2.0, d, vOwn, 1); return; } else c = hazed(c, d, vR.xy); oC = vec4(c, 1); }`;

/** What grows, a tuft at a time: its blades are worked out from its own number. Farther off fewer are left, the same ones always, and those a little broader for those that went. */
const bladeV = `
uniform vec3 uTile; uniform vec2 uAt2; uniform float uTell, uBlades; /* of its blades, how many are drawn here (1: all; fewer, each for its neighbours too) */
layout(location=1) in vec4 aT; layout(location=2) in vec3 aU; /* x, y, z, what; rank, tall, number */
out vec3 vR; out vec2 vP; flat out int vOn; flat out float vTone; out float vUp; flat out float vOwn; out vec2 vWay; out float vEdge; flat out float vBloom, vShape; layout(location=3) in float aB;
const float WIDE[13] = float[13](0.0, 0.0, 0.0, 0.0, 0.0, 0.020, 0.014, 0.026, 0.020, 0.026, 0.0, 0.0, 0.020), LEAN[13] = float[13](0.0, 0.0, 0.0, 0.0, 0.0, 0.55, 0.75, 0.95, 0.6, 0.2, 0.0, 0.0, 5.5), MANY[13] = float[13](0.0, 0.0, 0.0, 0.0, 0.0, 9.0, 11.0, 13.0, 10.0, 6.0, 0.0, 0.0, 7.0);
uniform vec2 uFull; /* how far all of them stand; and how far the last */
void main() {
  gl_Position = vec4(0, 0, -9, 1); int id = gl_VertexID, b = id / 5, k = id % 5; vOn = int(aT.w); int h = int(aU.z);
  float many = max(3.0, floor(MANY[vOn] * uBlades + 0.5)); if (float(b) >= many) return;
  vec3 r0 = vec3(uTile.xy + aT.xy, aT.z - uEye.z); float d = length(r0), full = uFull.x * (vOn == REED ? 1.6 : 1.0), u = min(1.0, full * full / (d * d)) * smooth1((uFull.y - d) / (uFull.y * 0.33)), size = smooth1((u - aU.x) / (0.35 * u + 1e-9)); if (size <= 0.0) return;
  float broad = (1.0 + 1.3 * (1.0 - sqrt(u))) * (uBlades > 0.39 && uTell > 0.99 ? MANY[vOn] / many : pow(MANY[vOn] / many, 0.62)), tall = aU.y * size, least = 0.8 * d / uLens.w, wide = max(WIDE[vOn] * (0.6 + 0.4 * size) * broad, least * (uLight > 0.5 ? 0.0 : 1.0));
  float a = rnd(h, b, 1), a2 = rnd(h, b, 2), a3 = rnd(h, b, 3), t = a * 4.0; int q = int(t); float f = t - float(q); vec2 c = normalize(q == 0 ? vec2(1.0 - f, f) : q == 1 ? vec2(-f, 1.0 - f) : q == 2 ? vec2(f - 1.0, -f) : vec2(f, f - 1.0));
  float up = tall * (0.55 + 0.45 * a2), lean = LEAN[vOn] * up * (0.25 + 0.75 * a3), base = 0.05 * broad * (0.4 + a3); vec2 P0 = uAt2 + aT.xy;
  /* The wind goes over the meadow in waves: what it reaches bends, and comes back. */
  float gust = uWind <= 0.0 ? 0.0 : uWind * (0.35 + 0.9 * smooth1(0.5 + 0.9 * noise(vec2(dot(P0, vec2(0.8, 0.6)) / 11.0 - uTime * 0.42, dot(P0, vec2(-0.6, 0.8)) / 26.0), 78)) + 0.25 * noise(vec2(P0.x * 0.9 + uTime * 1.3, P0.y * 0.9 + a * 0.7), 77)); vec2 sway = vec2(0.8, 0.6) * up * 0.26 * gust;
  vec2 side = uLight > 0.5 ? uSU.xy : normalize(uRight.xy * (dot(uRight.xy, vec2(-c.y, c.x)) < 0.0 ? -1.0 : 1.0) + 0.8 * vec2(-c.y, c.x)); float w = wide * 0.5 * (k < 2 ? 1.0 : 0.85); if (uLight > 0.5) w = max(w, 0.6 / (uLight < 1.5 ? uS0.w : uS1.w) / uHalf);
  vec3 r = r0 + vec3(c * base, -0.03); vUp = 0.0; if (k > 1) { r = r0 + vec3(c * (base + lean * 0.35) + sway * 0.35, up * 0.62); vUp = 0.62; } if (k == 4) { r = r0 + vec3(c * (base + lean) + sway, up * (1.0 - 0.18 * a3) * (1.0 - 0.12 * gust * gust)); vUp = 1.0; w = 0.0; }
  /* (A herb's stem carries its flower over the grass: which kind, the place says; how many stand in bloom, each by its own number.) */
  vShape = smooth1((WIDE[vOn] * uLens.w / uCell / max(0.5, d) - 0.18) / 0.95); /* (what is thinner than a cell is no shape any more but a colour: its own light and dark run together into their mean) */
  vBloom = -1.0; float hdOf = 0.0; if (aB >= 0.0 && b < 2 && vOn != 12) { vBloom = aB; float hd = (0.013 + 0.014 * a3) * size * sqrt(broad), top = tall * (1.05 + 0.25 * a2); vec2 at0 = c * (base + 0.12 * top * a3) + sway * 1.1; w = max(hd, least * 0.5); if (k > 1) { r = r0 + vec3(at0, top); vUp = 0.95; } if (k == 4) { r = r0 + vec3(at0, top + hd * 0.45); vUp = 1.0; w = 0.0; } hdOf = hd / top; }
  r.xy += side * ((k & 1) == 0 ? -w : w); vEdge = k == 4 ? 0.0 : (k & 1) == 0 ? -1.0 : 1.0;
  float own = float((h >> 9) & 255) / 255.0; vTone = own * 0.6 + a2 * 0.4; vOwn = aU.x; vR = r; vP = P0; vWay = vBloom >= 0.0 ? vec2(hdOf, 0) : c; gl_Position = place(r);
}`;
const bladeF = `
in vec3 vR; in vec2 vP; flat in int vOn; flat in float vTone; in float vUp; flat in float vOwn; in vec2 vWay; in float vEdge; flat in float vBloom, vShape; layout(location=0) out vec4 oC;
void main() {
  if (vBloom >= 0.0 && vUp < 0.95) { float from_ = 0.95 - 0.95 * vWay.x * 1.2; if (abs(vEdge) > max(0.16, (vUp - from_) / (0.95 - from_))) discard; }
  float bloom_h = vUp, h = mix(0.64, vUp, 0.22 + 0.78 * vShape), o = mix(0.5, vTone, 0.25 + 0.75 * vShape), d = length(vR); vec3 ink = (vOn == 12 ? mix(vec3(0.42, 0.33, 0.24), vec3(0.66, 0.60, 0.50), o) : INKS[vOn]) * (vOn == 12 ? 1.0 : 0.68 + 0.42 * h + (o - 0.5) * 0.34); if (o > 0.78) ink.r *= 1.16; ink.b *= 0.94; if (vBloom >= 0.0 && bloom_h > 0.95 - 1.1 * vWay.x) ink = BLOOM[int(vBloom)] * (0.82 + 0.3 * o);
  float lit = farLit(vP, 0.2) * nearLit(vR + vec3(0, 0, 0.02), 0.6), through_ = max(0.0, dot(normalize(vR), uSun)); through_ *= through_; /* (Against the sun a blade lets it through, yellower.) */
  vec3 c = inked(ink * mix(vec3(1), vec3(1.12, 1.08, 0.7), through_), lit * (0.42 + 0.5 * uSun.z + 0.22 * h + 0.55 * through_ * h), 0.45 + 0.55 * h, 0.0, 5.0, bounced(vP, 0.6, 0.3) * h);
  if (uMode == 1) c = LEVEL[levelOf(d, 1.0 - vOwn)] * (0.45 + 0.55 * c.g / 0.45); else if (uMode == 2) { oC = vec4(3.0, d, vOwn, 1); return; } else c = hazed(c, d, vR.xy); oC = vec4(c, 1);
}`;

/** A branch: a face turned to the eye, round by its light. The thinnest are let go before they are a third of a cell wide. */
const woodV = `
uniform vec2 uSwap; uniform vec3 uTile; uniform vec2 uAt2; layout(location=1) in vec4 aA; layout(location=2) in vec4 aB; out vec3 vR; out vec2 vP; out float vAcross; flat out vec3 vSide; flat out vec3 vTo; flat out float vDead; flat out int vKind; out float vAlong;
void main() { vKind = int(aB.w / 10.0); float k = float(gl_VertexID >> 1), e = float(gl_VertexID & 1) * 2.0 - 1.0; vec3 a = vec3(uTile.xy + aA.xy, aA.z - uEye.z), b = vec3(uTile.xy + aB.xy, aB.z - uEye.z), r = mix(a, b, k), to = uLight > 0.5 ? uSun : normalize(-r), side = normalize(cross(b - a + vec3(0, 0, 1e-4), to)); if (uLight < 0.5 && (uSwap.y > 0.5) != (length(a.xy) >= uSwap.x)) { gl_Position = vec4(0, 0, -9, 1); return; } float w = mix(abs(aA.w), aB.w - 10.0 * float(vKind), k), cells = 2.0 * smooth1((length(r) - 0.45) / 0.4) * abs(aA.w) * uLens.w / uCell / max(0.5, length(r)); if (uLight < 0.5) w = max(w * smooth1((cells - 0.16) / 0.16), cells > 0.24 ? 0.3 * length(r) / uLens.w : 0.0); vec2 P0 = uAt2 + mix(aA.xy, aB.xy, k); r += side * e * w; vR = r; vP = P0; vAcross = e; vSide = side; vTo = to; vDead = aA.w < 0.0 ? 1.0 : 0.0; vAlong = r.z + uEye.z; gl_Position = place(r); }`;
const woodF = `
in vec3 vR; in vec2 vP; in float vAcross; flat in vec3 vSide; flat in vec3 vTo; flat in float vDead; flat in int vKind; in float vAlong; layout(location=0) out vec4 oC;
void main() { float d = length(vR); vec3 n = normalize(vSide * vAcross + vTo * sqrt(max(0.05, 1.0 - vAcross * vAcross))); float nl = max(0.0, dot(n, uSun)), lit = nl > 0.0 ? farLit(vP, 0.3) * nearLit(vR + n * 0.03, nl) : 0.0, px = d / uLens.w * 1.3, g = told(0.12, px) > 0.0 ? told(0.12, px) * noise(vec2(vAcross * 2.0 + vP.x * 9.0, vAlong / 0.16), SEED + 751) : 0.0; Matter m = matterAt(vP);
  const vec3 BARK[4] = vec3[4](vec3(0.36, 0.31, 0.27), vec3(0.44, 0.40, 0.29), vec3(0.47, 0.31, 0.22), vec3(0.42, 0.40, 0.38)); vec3 ink = mix(BARK[vKind], vec3(0.58, 0.55, 0.51), vDead); ink = mix(ink, vec3(0.38, 0.44, 0.24), 0.6 * smooth1((m.wet - 0.4) / 0.4) * smooth1((-dot(n.xy, uSun.xy) + 0.1) / 0.5)); /* (Moss on the side the sun does not reach.) */
  vec3 c = inked(ink, nl * lit * 1.15, 0.5 + 0.3 * n.z, g, 5.0, bounced(vP, n.z, 0.4)); if (uMode == 1) c = LEVEL[levelOf(d, 0.5)] * (0.45 + 0.55 * c.g / 0.4); else if (uMode == 2) { oC = vec4(4.0, d, 0, 1); return; } else c = hazed(c, d, vR.xy); oC = vec4(c, 1); }`;
/** Leaves. Each has its own number: far off only the lowest are left, always the same ones, each as much broader as makes up for those that went; so a crown keeps its shape, its gaps and its tone. */
const leafV = `
uniform vec3 uTile; uniform vec2 uAt2; uniform float uSky, uLeaf; uniform vec2 uSwap; /* from how far on the thinned square stands for the whole one, and which this is */ uniform int uSingle; layout(location=1) in vec4 aA; layout(location=2) in vec4 aB; out vec3 vR; out vec2 vP; out float vTip; flat out vec3 vN; flat out vec3 vL; flat out float vOwn; flat out int vKind;
const vec2 C[6] = vec2[6](vec2(0, -1), vec2(0.56, -0.1), vec2(-0.56, -0.1), vec2(0.56, -0.1), vec2(0, 1), vec2(-0.56, -0.1));
void main() {
  gl_Position = vec4(0, 0, -9, 1); vec3 r = vec3(uTile.xy + aA.xy, aA.z - uEye.z); float sw = length(uTile.xy + aA.xy); if (uLight < 0.5 && (uSwap.y > 0.5) != (sw >= uSwap.x)) return; float d = max(0.5, length(r)), one = 0.15 * uLens.w / uCell / d, u = min(1.0, one * one / (uLight > 0.5 ? max(6.0, uLeaf) : uLeaf) * uSky), size = smooth1((u * 1.3 - aA.w) / (0.35 * u)); if (uLight < 0.5) size *= smooth1((d - 0.62) / 0.6); /* (nothing stands nearer to the eye than an arm's length) */ if (size <= 0.0) return;
  int h = int(aB.w); vKind = h >> 21; int l = gl_VertexID / 6, k = gl_VertexID % 6; float a = rnd(h, l, 1), b = rnd(h, l, 2) * 2.0 - 1.0; vec3 n = normalize(vec3(aB.xy, (aB.z < 0.0 ? -1.0 : 1.0) * sqrt(max(0.0, 1.0 - dot(aB.xy, aB.xy)))));
  float s = 0.082 * size / sqrt(u) * (0.8 + 0.5 * a); if (uSingle > 1) { s *= 0.66; r += vec3(rnd(h, l, 3) - 0.5, rnd(h, l, 4) - 0.5, rnd(h, l, 5) - 0.5) * 0.17; }
  vec2 P0 = uAt2 + aA.xy; if (uWind > 0.0) { float g = uWind * (0.4 + 0.8 * noise(vec2(dot(P0, vec2(0.8, 0.6)) / 11.0 - uTime * 0.42, dot(P0, vec2(-0.6, 0.8)) / 26.0), 78)); r.xy += vec2(0.8, 0.6) * g * 0.045 * noise(vec2(P0.x * 0.7 + uTime * 0.9, aA.z * 0.7 + b), 79) * min(1.0, 40.0 / d); }
  vec3 to = uLight > 0.5 ? uSun : -r / d, x = normalize(cross(to, vec3(0.02, 0.01, 1))), y = cross(x, to); vec2 w = normalize(vec2(b, a - 0.75)); vec2 q = C[k] * s; if (vKind == 1) q *= vec2(0.5, 1.45); else if (vKind == 2) { q *= vec2(0.62, 1.35); } else if (vKind == 3) q *= vec2(0.95, 0.72); r += x * (q.x * w.y + q.y * w.x) + y * (q.y * w.y - q.x * w.x);
  vN = normalize(n + vec3(a - 0.5, b * 0.5, rnd(h, l, 6) - 0.3) * 0.7); vL = vec3(abs(aB.z), a, float(h & 255) / 255.0); vOwn = aA.w; vTip = C[k].y; vR = r; vP = P0; gl_Position = place(r);
}`;
const leafF = `
in vec3 vR; in vec2 vP; in float vTip; flat in vec3 vN; flat in vec3 vL; flat in float vOwn; flat in int vKind; layout(location=0) out vec4 oC;
void main() { float d = length(vR), o = vL.y, nl = dot(vN, uSun), thr = max(0.0, dot(vR / d, uSun)); thr *= thr; float open = 0.3 + 0.7 * vL.x, lit = landLit(vP, 2.5) * (0.25 + 0.75 * mix(nearLit(vR + uSun * 0.25, 0.7), 0.5, smooth1((d - 45.0) / 25.0)));
  const vec3 L0[4] = vec3[4](vec3(0.34, 0.47, 0.20), vec3(0.44, 0.54, 0.34), vec3(0.17, 0.31, 0.21), vec3(0.40, 0.44, 0.17)), L1[4] = vec3[4](vec3(0.50, 0.60, 0.26), vec3(0.62, 0.68, 0.47), vec3(0.29, 0.43, 0.27), vec3(0.58, 0.56, 0.23)); vec3 ink = mix(L0[vKind], L1[vKind], o) * (0.86 + 0.22 * vL.z); ink *= mix(vec3(1), vec3(1.2, 1.12, 0.6), thr * 0.8);
  vec3 c = inked(ink, lit * open * (0.30 + 0.85 * max(0.0, nl) + 0.5 * thr), open * (0.62 + 0.38 * vN.z), (vTip * 0.12 + o - 0.5) * 0.5, 5.0, bounced(vP, vN.z, 0.3) * 0.7); if (uMode == 1) c = LEVEL[levelOf(d, 1.0 - vOwn)] * (0.45 + 0.55 * c.g / 0.4); else if (uMode == 2) { oC = vec4(5.0, d, vOwn, 1); return; } else c = hazed(c, d, vR.xy); oC = vec4(c, 1); }`;

/** The running water: its skin over what lies under it. */
const waterV = `
layout(location=0) in vec4 aW; layout(location=1) in vec4 aX; layout(location=2) in vec2 aE; /* x, y, z, along; across, fall, how deep, how much mud; and how far its true edge lies from here */
out vec3 vR; out vec2 vP; out vec4 vX; out float vMud;
void main() { vec3 r = aW.xyz - uEye; float d = length(r), far = smooth1((d - 45.0) / 40.0); r.xy += aE * far; vMud = aX.w; vX = vec4(aW.w, aX.xyz); vP = aW.xy + aE * far; vR = r; gl_Position = place(r);
  /* (Far off the mesh of the ground is coarser than the bank: there the water's face ends where the water does, and lies a little nearer to the eye than the ground.) */
  gl_Position.z -= far * (0.35 + d * 0.004) * 2.0 * uLens.z / max(gl_Position.w, 1.0) * 1.0; }`;
const MIRROR = `
uniform sampler2D uHigh, uWideZ, uToneN, uToneW; uniform int uMirror; /* how many looks for what is mirrored */
float highAt(vec2 p) { float s = share(p), z = 0.0; if (s > 0.0) z = s * texture(uHigh, (p + uLand.x + 0.5) / (2.0 * uLand.x)).r; if (s < 1.0) z += (1.0 - s) * texture(uWideZ, (p + uLand.yz + 6.0) / uLand.w).r; return z; }
/** What a mirrored way sees: the land it meets, by its tone, or the sky. p: from there; e: how high over the eye's zero. */
vec3 mirrored(vec3 p, vec3 v) {
  float t = 0.8, was = 0.0;
  for (int n = 0; n < uMirror; n += 1) {
    vec3 q = p + v * t; float h = highAt(q.xy);
    if (q.z < h) { for (int m = 0; m < 4; m += 1) { float T = (was + t) * 0.5; vec3 k = p + v * T; if (k.z < highAt(k.xy)) t = T; else was = T; } vec2 a = p.xy + v.xy * t; float e = 1.5 + t * 0.01, c = highAt(a); vec3 no = normalize(vec3(c - highAt(a + vec2(e, 0)), c - highAt(a + vec2(0, e)), e)); float s = share(a);
      vec3 ink = mix(texture(uToneW, (a + uLand.yz + 6.0) / uLand.w).rgb, texture(uToneN, (a + uLand.x) / (2.0 * uLand.x)).rgb, s); return hazed(inked(ink, max(0.0, dot(no, uSun)) * farLit(a, 0.0) * 1.22, 0.55 + 0.45 * no.z, 0.0, 5.0, vec3(0)), t, v.xy); }
    was = t; t = t * (uMirror > 20 ? 1.34 : uMirror > 8 ? 1.9 : 2.6) + 0.3; if (q.z > 900.0) break;
  }
  return skyAt(vec3(v.xy, max(0.01, v.z)), 0.5, vec2(0), false);
}`;
const waterF = `
in vec3 vR; in vec2 vP; in vec4 vX; in float vMud; layout(location=0) out vec4 oC; uniform sampler2D uUnder, uDepth; uniform vec2 uSize; /* the picture without the water, and its depth */
const vec3 DEEP = ${v3([20, 58, 74])}, FOAM = ${v3([226, 236, 240])};
void main() {
  ivec2 at = ivec2(gl_FragCoord.xy); float d = length(vR), wd = dot(vR, uAhead), px = d / uLens.w * 1.3; vec3 v = vR / d; float s2 = vX.x, n2 = vX.y, fall = vX.z, farK = smooth1((d - 45.0) / 40.0);
  float run = 0.35 + 5.0 * sqrt(fall), ro = 0.05 + 0.6 * fall, a1 = told(0.7, px), a2 = told(0.24, px), q1 = a1 > 0.0 ? a1 * noise(vec2((s2 - uTime * run) / 0.8, n2 / 0.3), SEED + 601) : 0.0, q2 = a2 > 0.0 ? a2 * noise(vec2((s2 - uTime * run * 1.25) / 0.27, n2 / 0.1), SEED + 602) : 0.0; vec2 m = ro * vec2(q1 + q2, q2 - q1);
  /* What lies under it, bent a little by its waves; its way through the water by how deep it lies. */
  ivec2 bent = clamp(at + ivec2(m * uLens.w / max(1.0, d) * 0.22), ivec2(0), ivec2(uSize) - 1); float z = texelFetch(uDepth, bent, 0).r * 2.0 - 1.0, deep = 2.0 * uLens.z / max(1e-7, 1.0 - z); if (deep < wd) { bent = at; z = texelFetch(uDepth, at, 0).r * 2.0 - 1.0; deep = 2.0 * uLens.z / max(1e-7, 1.0 - z); }
  vec4 below = texelFetch(uUnder, bent, 0); float under = max(0.0, (deep / wd - 1.0) * -vR.z), goes = min((deep - wd) * d / wd, under * 2.6 + 0.02); float own = max(0.03, vX.w); under = mix(under, own, farK); goes = mix(goes, min(own * 2.6, own / max(0.05, -v.z)), farK); goes = max(0.0, goes);
  vec3 k = exp(-goes * vec3(0.95, 0.42, 0.36)); float li = uGlow.y + uGlow.x * 0.5 * clamp(uSun.z * 1.4, 0.0, 1.0); vec3 c = below.rgb * k * vec3(0.93, 0.95, 0.96) + DEEP * li * (1.0 - k);
  if (vMud > 0.0) { float t = 1.0 - exp(-goes * vMud * 14.0); t = floor(t * 6.0 + 0.5) / 6.0; c = mix(c, vec3(0.50, 0.39, 0.28) * li, t); } /* (Water that carries earth.) */
  float dt = dot(v.xy, m) + v.z, up = max(0.02, v.z - 2.0 * dt), away = 1.0 + v.z, f0 = clamp(0.02 + 0.98 * away * away * away * away * away * (1.0 - 1.5 * min(0.5, fall * 3.0)), 0.0, 0.9);
  if (f0 > 0.03) c = mix(c, mirrored(vec3(vP, vR.z + uEye.z), normalize(vec3(v.xy - 2.0 * dt * m, up))), f0);
  float br = fall > 0.012 ? smooth1((fall - 0.012) / 0.05) * smooth1((0.55 - under) / 0.4) : 0.0;
  if (br > 0.0) { float w0 = noise(vec2(s2 / 3.6, n2 / 1.1), SEED + 605) + 0.5 * noise(vec2(s2 / 1.2, n2 / 0.5), SEED + 604), w1 = noise(vec2((s2 - uTime * run * 1.1) / 0.34, n2 / 0.10), SEED + 603) + 0.7 * noise(vec2((s2 - uTime * run * 1.3) / 0.11, n2 / 0.045), SEED + 606) * a2, q = smooth1((w1 - 0.55 + 0.5 * br * smooth1((w0 + 0.1) / 0.5)) / 0.3) * smooth1((w0 - 0.12) / 0.3) * 0.75 * br; c = mix(c, FOAM * (uGlow.y + uGlow.x * 0.8 * farLit(vP, 0.0)), q); }
  if (uMode == 1) c = LEVEL[levelOf(d, 0.5)] * (0.5 + 0.5 * c.g / 0.4); else if (uMode == 2) { oC = vec4(9.0, d, 0, 1); return; } else c = hazed(c, d, vR.xy); oC = vec4(c, 1);
}`;

/** Every cell the middle of its looks, and the sky where nothing is. */
const cellV = `#version 300 es
void main() { gl_Position = vec4(gl_VertexID == 1 ? 3 : -1, gl_VertexID == 2 ? 3 : -1, 0, 1); }`;
const cellF = `
uniform sampler2D uDepth, uRiver, uHazeInk; uniform float uMist, uTime2; uniform vec4 uLand; uniform vec3 uSunInk, uSkyInk; uniform vec4 uGlow;
/** Mist over the river in the cool of the morning: it lies on the water and drifts out over the meadow, thick low down, gone some metres up. How much of it there is on the way to what one sees. */
float mist(vec3 v, float d) { float sum = 0.0, was = 0.0; for (int n = 0; n < 9; n += 1) { float t = min(d, 5.0 * pow(1.75, float(n))), m = (was + t) * 0.5; vec3 q = uEye + v * m; vec2 w = texture(uRiver, (q.xy + uLand.x) / (2.0 * uLand.x)).rg; float thick = exp(-max(0.0, q.z - w.x - 0.4) / 2.6) * smooth1((95.0 - w.y) / 80.0) * clamp(0.45 + 1.3 * noise(vec2(q.x - uTime2 * 0.5, q.y - uTime2 * 0.3) / 19.0, SEED + 591), 0.0, 1.2); sum += thick * (t - was); was = t; if (t >= d) break; } return 1.0 - exp(-sum * 0.022 * uMist); }
uniform sampler2D uPic; uniform int uLooks; uniform vec2 uCells; layout(location=0) out vec4 oC;
void main() { ivec2 c = ivec2(gl_FragCoord.xy); vec4 s = vec4(0); for (int y = 0; y < uLooks; y += 1) for (int x = 0; x < uLooks; x += 1) s += texelFetch(uPic, c * uLooks + ivec2(x, y), 0); s /= float(uLooks * uLooks);
  if (uMode == 2) { oC = texelFetch(uPic, c * uLooks + uLooks / 2, 0); return; }
  if (s.a < 0.999) { vec2 p = vec2(gl_FragCoord.x, uCells.y - gl_FragCoord.y), slope = (p - uCells * 0.5) * uCell / uLens.w; vec3 v = normalize(way(slope)); s.rgb += (1.0 - s.a) * skyAt(v, bayer(ivec2(p)), slope, true); } 
  if (uMist > 0.0) { vec2 p = vec2(gl_FragCoord.x, uCells.y - gl_FragCoord.y), slope = (p - uCells * 0.5) * uCell / uLens.w; vec3 v = way(slope); float l = length(v), z = texelFetch(uDepth, c * uLooks + uLooks / 2, 0).r * 2.0 - 1.0, w = z > 0.99999 ? 900.0 : min(900.0, 2.0 * uLens.z / max(1e-7, 1.0 - z)), k = mist(v / l, w * l); k = floor(k * 14.0 + 0.5 + (bayer(ivec2(p)) - 0.5) * 0.55) / 14.0; float to = max(0.0, dot(v / l, uSun)); s.rgb = mix(s.rgb, (uSkyInk * uGlow.y + uSunInk * uGlow.x * (0.22 + 0.5 * to * to * to)) * vec3(0.86, 0.88, 0.90), min(0.9, k)); }
  oC = vec4(s.rgb, 1); }`;

/** A program that knows every kind of ground is so long that a card's driver builds at it for many seconds. So the looks are laid by with three shorter ones, each for a family of grounds (what is of another, it leaves), and each without the kinds this world has not. */
const ALL = Object.keys(ON).filter((k) => !['MOSS'].includes(k)), kindsOf = (W) => ALL.filter((k) => (['GRASS', 'DRY', 'HEATH', 'SEDGE', 'REED'].includes(k) ? W.life >= 2 && !W.struck : k === 'ICE' ? W.frozen : k === 'LAVA' || k === 'GLOW' ? W.lava : k === 'DUST' ? W.struck : k === 'MAT' ? W.life === 1 : k === 'SNOW' ? !W.lava && !W.struck : ['GRAVEL', 'SAND', 'SOIL', 'ROCK'].includes(k) ? !W.struck : true));
const FAMILIES = [['GRASS', 'DRY', 'HEATH', 'SEDGE', 'REED'], ['ROCK', 'SCREE'], ['GRAVEL', 'SAND', 'SOIL', 'SNOW', 'ICE', 'LAVA', 'GLOW', 'DUST', 'MAT']];
/** The ground's words without the branches of the kinds not in `keep`. */
function only(text, keep) {
  const has = (k) => keep.includes(k), green = FAMILIES[0].some(has), cut = (from, to) => text.slice(0, from) + to + text.slice(shut(text.indexOf('{', from)));
  const shut = (at) => { let n = 0; for (let k = at; k < text.length; k += 1) { if (text[k] === '{') n += 1; else if (text[k] === '}') { n -= 1; if (n === 0) return k + 1; } } throw new Error('a brace is open'); };
  for (let at = 0; ;) { const m = /(else )?if \((on == [A-Z]+(?: \|\| on == [A-Z]+)*)(?: && LIFE < 2)?\) \{/g; m.lastIndex = at; const f = m.exec(text); if (!f) break; at = f.index + 5; if ([...f[2].matchAll(/on == ([A-Z]+)/g)].some((q) => has(q[1]))) continue; text = cut(f.index, f[1] ? '' : 'if (false) { }'); at = f.index; }
  if (!green) for (const head of ['  if (whole > 0.0) {', '  if (green) { k0 = told(0.55, px);', '  if (green) { k0 = smooth1(']) { const at = text.indexOf(head); if (at < 0) throw new Error(`the ground has changed: ${head}`); text = cut(at, '  if (false) { }'); }
  { const at = text.indexOf('else if (on == ROCK) {', text.indexOf('float grain(')); if (at > 0 && at < text.indexOf('vec3 bumps(')) text = cut(at, ''); } /* (rock has its own grain, `breaks`) */ return text;
}
/** For counting (cost.cjs): each program gives out how many sums of noise its look took, and a one. */
const counted = (P) => Object.fromEntries(Object.entries(P).map(([k, [v, f]]) => [k, [v, k.endsWith('S') || k === 'cell' || k.startsWith('bake') ? f : f.replace(/void main\(\) \{/g, 'void main_() {').replace(/\}\s*$/, '}\nvoid main() { main_(); oC = vec4(SUMS_, 1.0, 0.0, 1.0); }')]]));
const programs = (seed, W) => { const P = made(seed, W); return W.count ? counted(P) : P; };
const made = (seed, W) => { const S = SUMS(seed, W), F = S + EYE + LIGHT + GROUND(W); return {
  ground: [S + EYE + groundV, F + groundF], ...Object.fromEntries(FAMILIES.map((f, n) => [f.filter((k) => kindsOf(W).includes(k)), n]).filter(([f]) => f.length).map(([f, n]) => [`bake${n}`, [S + EYE + bakeV, S + EYE + LIGHT + only(GROUND(W), f) + bakeF.replace('oC = vec4(k.ink', `if (!(${f.map((k) => `k.on == ${k}`).join(' || ')})) discard; oC = vec4(k.ink`)]])), kept: [S + EYE + keptV, F + keptF], groundS: [S + EYE + groundV, plainF], stone: [S + EYE + STONES + stoneV, F + STONEINK + stoneF], stoneS: [S + EYE + STONES + stoneV, plainF], pebbleS: [S + EYE + STONES + pebbleV, S + pebbleS], pebble: [S + EYE + STONES + pebbleV, F + STONEINK + pebbleF],
  blade: [S + EYE + bladeV, F + bladeF], bladeS: [S + EYE + bladeV, plainF], wood: [S + EYE + woodV, F + woodF], woodS: [S + EYE + woodV, plainF], leaf: [S + EYE + leafV, F + leafF], leafS: [S + EYE + leafV, plainF], water: [S + EYE + waterV, F + SKY + MIRROR + waterF], cell: [cellV, S + EYE + SKY + cellF] }; };
module.exports = { programs, ball, FAMILIES };
